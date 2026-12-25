import {
  ACCESSORY_IDS,
  ACCOUNT_NAME_PATTERN,
  type Account,
  type AccountError,
  AVATAR_IDS,
  HISTORY_LIMIT,
  LEADERBOARD_PERIODS,
  LEADERBOARD_SIZE,
  LEADERBOARD_WEEK_DAYS,
  NAME_MAX,
  NAME_MIN,
  PASSWORD_MAX,
  PASSWORD_MIN,
  type Result,
  unlockedAccessories,
} from '@duck/shared'
import { z } from 'zod'
import type { GameServer, GameSocket } from '../rooms/handlers.ts'
import { Limiter } from './Limiter.ts'
import { isRudeName } from './names.ts'
import { DUMMY_HASH, hashPassword, verifyPassword } from './passwords.ts'
import type { HistoryStore } from './history.ts'
import type { AccountStore, StoredAccount } from './store.ts'
import type { Tokens } from './tokens.ts'

const CredentialsSchema = z.object({
  name: z.string().min(NAME_MIN).max(NAME_MAX).regex(ACCOUNT_NAME_PATTERN),
  password: z.string().min(PASSWORD_MIN).max(PASSWORD_MAX),
})
const ResumeSchema = z.object({ token: z.string().max(2_000) })
const AvatarSchema = z.object({ avatar: z.enum(AVATAR_IDS) })
const AccessorySchema = z.object({ accessory: z.enum(ACCESSORY_IDS).nullable() })
const DeleteSchema = z.object({ password: z.string().max(PASSWORD_MAX) })
const LeaderboardSchema = z.object({ period: z.enum(LEADERBOARD_PERIODS) })

/** Невдалі спроби входу: з однієї адреси й на один нікнейм. */
const FAILS_PER_ADDRESS = 10
const FAILS_PER_NAME = 5
const FAIL_WINDOW_MS = 60_000
/** Нові акаунти з однієї адреси. */
const REGISTRATIONS = 5
const REGISTRATION_WINDOW_MS = 10 * 60_000
/** Запити таблиці рекордів з однієї адреси: досить, щоб гортати вкладки, але не смикати без кінця. */
const LEADERBOARD_REQUESTS = 30
const LEADERBOARD_WINDOW_MS = 60_000
const DAY_MS = 24 * 60 * 60_000

export type AccountOptions = {
  /** null - акаунти вимкнено: немає бази або секрету для токенів. */
  store: AccountStore | null
  tokens: Tokens | null
  /** Звідки брати «Мої справи». */
  history?: HistoryStore | null
  /** Для тестів: власний годинник обмежень. */
  now?: () => number
  /** Помилка бази. Сам гравець бачить лише unavailable. */
  onError?: (error: unknown) => void
}

type Reply<T> = (result: Result<T, AccountError>) => void

const fail = (error: AccountError) => ({ ok: false, error }) as const


/**
 * Адреса гравця. На Render перед сервером стоїть проксі, і справжню адресу він дописує
 * в кінець X-Forwarded-For. Початок заголовка може підробити сам клієнт, тому беремо кінець.
 */
function addressOf(socket: GameSocket): string {
  const forwarded = socket.handshake.headers['x-forwarded-for']
  const last = (Array.isArray(forwarded) ? forwarded.join(',') : forwarded)?.split(',').pop()?.trim()
  return last || socket.handshake.address
}

export function registerAccounts(io: GameServer, { store, tokens, history, now, onError }: AccountOptions): void {
  const fails = new Limiter(FAILS_PER_ADDRESS, FAIL_WINDOW_MS, now)
  const nameFails = new Limiter(FAILS_PER_NAME, FAIL_WINDOW_MS, now)
  const registrations = new Limiter(REGISTRATIONS, REGISTRATION_WINDOW_MS, now)
  const boards = new Limiter(LEADERBOARD_REQUESTS, LEADERBOARD_WINDOW_MS, now)
  const clock = now ?? Date.now

  /** Відкриті прикраси рахуються зі статистики. Без історії відкритого немає. */
  const getAccessories = async (id: string) =>
    history ? unlockedAccessories((await history.getHistory(id, 0)).stats) : []

  /** Що бачить сам гравець. Надіта прикраса, яку вже не відкрито (не має статися), не показується. */
  const publicAccount = async ({ id, name, avatar, soloBest, accessory }: StoredAccount): Promise<Account> => {
    const accessories = await getAccessories(id)
    return { id, name, avatar, soloBest, accessory: accessory && accessories.includes(accessory) ? accessory : null, accessories }
  }

  io.on('connection', (socket) => {
    const address = `address:${addressOf(socket)}`

    /** Обгортка: відповідає рівно раз, а збій бази перетворює на unavailable. */
    const handle = <T>(reply: unknown, run: (store: AccountStore, tokens: Tokens) => Promise<Result<T, AccountError>>) => {
      const send: Reply<T> = typeof reply === 'function' ? (reply as Reply<T>) : () => {}
      if (!store || !tokens) return send(fail('unavailable'))
      run(store, tokens).then(send, (error: unknown) => {
        onError?.(error)
        send(fail('unavailable'))
      })
    }

    const signIn = async (stored: StoredAccount, tokens: Tokens) => {
      const account = await publicAccount(stored)
      socket.data.account = { id: account.id, accessory: account.accessory }
      return { ok: true, value: { token: await tokens.sign(account.id), account } } as const
    }

    socket.on('account:register', (data, reply) =>
      handle(reply, async (store, tokens) => {
        const request = CredentialsSchema.safeParse(data)
        if (!request.success) return fail('invalid')
        if (isRudeName(request.data.name)) return fail('rude')
        if (registrations.isBlocked(address)) return fail('limited')
        const account = await store.create(request.data.name, await hashPassword(request.data.password))
        if (account === 'taken') return fail('taken')
        registrations.count(address)
        return signIn(account, tokens)
      }),
    )

    socket.on('account:login', (data, reply) =>
      handle(reply, async (store, tokens) => {
        const request = CredentialsSchema.safeParse(data)
        // Неправильний формат - теж просто «не підходить»: так не видно, які нікнейми можливі.
        if (!request.success) return fail('wrong')
        const nameKey = `name:${request.data.name.toLowerCase()}`
        if (fails.isBlocked(address) || nameFails.isBlocked(nameKey)) return fail('limited')

        const account = await store.findByName(request.data.name)
        // Пароль перевіряємо й тоді, коли акаунта немає: за часом відповіді не видно, чи він є.
        const isRight = await verifyPassword(request.data.password, account?.passwordHash ?? DUMMY_HASH)
        if (!account || !isRight) {
          fails.count(address)
          nameFails.count(nameKey)
          return fail('wrong')
        }
        nameFails.reset(nameKey)
        return signIn(account, tokens)
      }),
    )

    socket.on('account:resume', (data, reply) =>
      handle(reply, async (store, tokens) => {
        const request = ResumeSchema.safeParse(data)
        const id = request.success ? await tokens.verify(request.data.token) : null
        // Акаунт могли видалити, поки токен ще дійсний.
        const account = id ? await store.findById(id) : null
        if (!account) return fail('wrong')
        const value = await publicAccount(account)
        socket.data.account = { id: value.id, accessory: value.accessory }
        return { ok: true, value } as const
      }),
    )

    socket.on('account:logout', () => {
      socket.data.account = undefined
    })

    socket.on('account:avatar', (data) => {
      const id = socket.data.account?.id
      const request = AvatarSchema.safeParse(data)
      if (!store || !id || !request.success) return
      store.setAvatar(id, request.data.avatar).catch((error: unknown) => onError?.(error))
    })

    socket.on('account:accessory', (data, reply) =>
      handle(reply, async (store) => {
        const signedIn = socket.data.account
        const request = AccessorySchema.safeParse(data)
        if (!signedIn || !request.success) return fail('invalid')
        const { accessory } = request.data
        if (accessory && !(await getAccessories(signedIn.id)).includes(accessory)) return fail('invalid')
        await store.setAccessory(signedIn.id, accessory)
        // Той самий об'єкт міг уже змінитися: гравець вийшов, поки чекали базу.
        if (socket.data.account?.id === signedIn.id) socket.data.account.accessory = accessory
        return { ok: true, value: null } as const
      }),
    )

    socket.on('account:history', (reply) =>
      handle(reply, async () => {
        const id = socket.data.account?.id
        if (!history) return fail('unavailable')
        if (!id) return fail('invalid')
        return { ok: true, value: await history.getHistory(id, HISTORY_LIMIT) } as const
      }),
    )

    socket.on('account:leaderboard', (data, reply) =>
      handle(reply, async () => {
        const request = LeaderboardSchema.safeParse(data)
        if (!history) return fail('unavailable')
        if (!request.success) return fail('invalid')
        if (boards.isBlocked(address)) return fail('limited')
        boards.count(address)
        const since =
          request.data.period === 'week' ? new Date(clock() - LEADERBOARD_WEEK_DAYS * DAY_MS).toISOString() : null
        const board = await history.getLeaderboard({
          since,
          size: LEADERBOARD_SIZE,
          accountId: socket.data.account?.id ?? null,
        })
        return { ok: true, value: board } as const
      }),
    )

    socket.on('account:delete', (data, reply) =>
      handle(reply, async (store) => {
        const id = socket.data.account?.id
        const request = DeleteSchema.safeParse(data)
        if (!id || !request.success) return fail('invalid')
        if (fails.isBlocked(address)) return fail('limited')
        const account = await store.findById(id)
        if (!account || !(await verifyPassword(request.data.password, account.passwordHash))) {
          fails.count(address)
          return fail('wrong')
        }
        await store.remove(id)
        socket.data.account = undefined
        return { ok: true, value: null } as const
      }),
    )
  })
}
