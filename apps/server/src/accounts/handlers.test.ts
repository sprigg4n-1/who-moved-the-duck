import { createServer, type Server as HttpServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { type ClientToServerEvents, HISTORY_LIMIT, LEADERBOARD_SIZE, type ServerToClientEvents } from '@duck/shared'
import type { GameResult } from './history.ts'
import { Server } from 'socket.io'
import { io as connect, type Socket } from 'socket.io-client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { GameServer } from '../rooms/handlers.ts'
import { type AccountOptions, registerAccounts } from './handlers.ts'
import { createMemoryStore, type MemoryStore } from './store.ts'
import { createTokens } from './tokens.ts'

type Client = Socket<ServerToClientEvents, ClientToServerEvents>

const KIT = { name: 'Кіт', password: 'мяу-мяу-мяу' }

let http: HttpServer
let io: GameServer
let store: MemoryStore
let clients: Client[] = []
let time = 0

async function start(options: Partial<AccountOptions> = {}) {
  http = createServer()
  io = new Server(http)
  store = createMemoryStore()
  registerAccounts(io, { store, history: store, tokens: createTokens('s'.repeat(32)), now: () => time, ...options })
  await new Promise<void>((resolve) => http.listen(0, resolve))
}

beforeEach(async () => {
  time = 0
  await start()
})

afterEach(async () => {
  for (const client of clients) client.disconnect()
  clients = []
  await io.close()
})

function createClient(): Client {
  const { port } = http.address() as AddressInfo
  const client: Client = connect(`http://localhost:${port}`, { transports: ['websocket'] })
  clients.push(client)
  return client
}

const register = (client: Client, data = KIT) => client.emitWithAck('account:register', data)
const login = (client: Client, data = KIT) => client.emitWithAck('account:login', data)

describe('акаунти', () => {
  it('реєстрація входить одразу, нікнейм не можна зайняти вдруге навіть іншими літерами', async () => {
    const result = await register(createClient())
    expect(result).toMatchObject({ ok: true, value: { account: { name: 'Кіт', avatar: null } } })
    expect(JSON.stringify(result)).not.toContain(KIT.password)
    expect(await register(createClient(), { ...KIT, name: 'кІТ' })).toEqual({ ok: false, error: 'taken' })
  })

  it('відкидає закороткий пароль, пробіли й задовгий нікнейм', async () => {
    const client = createClient()
    for (const data of [
      { name: 'Кіт', password: 'коротко' },
      { name: 'Рудий кіт', password: KIT.password },
      { name: 'Дуже-довгий-нік', password: KIT.password },
    ]) {
      expect(await register(client, data)).toEqual({ ok: false, error: 'invalid' })
    }
  })

  it('вхід: правильний пароль пускає, неправильний і неіснуючий нікнейм - однаково wrong', async () => {
    await register(createClient())
    const client = createClient()
    expect(await login(client, { ...KIT, password: 'не-той-пароль' })).toEqual({ ok: false, error: 'wrong' })
    expect(await login(client, { ...KIT, name: 'Пес' })).toEqual({ ok: false, error: 'wrong' })
    expect(await login(client, { ...KIT, name: 'кіт' })).toMatchObject({ ok: true, value: { account: { name: 'Кіт' } } })
  })

  it('токен повертає в акаунт після перезавантаження, підроблений - ні', async () => {
    const result = await register(createClient())
    if (!result.ok) throw new Error(result.error)
    const client = createClient()
    expect(await client.emitWithAck('account:resume', { token: result.value.token })).toMatchObject({
      ok: true,
      value: { name: 'Кіт' },
    })
    expect(await client.emitWithAck('account:resume', { token: `${result.value.token}x` })).toEqual({
      ok: false,
      error: 'wrong',
    })
  })

  it('забагато невдалих спроб на один нікнейм - limited, навіть із правильним паролем, поки не мине хвилина', async () => {
    await register(createClient())
    const client = createClient()
    for (let i = 0; i < 5; i++) await login(client, { ...KIT, password: 'не-той-пароль' })
    expect(await login(client)).toEqual({ ok: false, error: 'limited' })
    time = 60_000
    expect(await login(client)).toMatchObject({ ok: true })
  })

  it('аватар запам\'ятовується, видалення вимагає пароль і стирає акаунт', async () => {
    const client = createClient()
    const result = await register(client)
    if (!result.ok) throw new Error(result.error)
    client.emit('account:avatar', { avatar: 'owl' })
    expect(await login(createClient())).toMatchObject({ ok: true, value: { account: { avatar: 'owl' } } })

    expect(await client.emitWithAck('account:delete', { password: 'не-той-пароль' })).toEqual({ ok: false, error: 'wrong' })
    expect(await client.emitWithAck('account:delete', { password: KIT.password })).toEqual({ ok: true, value: null })
    expect(await store.findByName('Кіт')).toBeNull()
    expect(await createClient().emitWithAck('account:resume', { token: result.value.token })).toEqual({
      ok: false,
      error: 'wrong',
    })
  })

  it('вхід повертає рекорд соло, а видалення стирає й історію', async () => {
    const result = await register(createClient())
    if (!result.ok) throw new Error(result.error)
    const { id } = result.value.account
    expect(result.value.account.soloBest).toBe(0)
    const solo = { at: 'зараз', levels: 3, passed: 2, ending: 'over' } as const
    await store.saveSolo(id, { ...solo, score: 7 })
    await store.saveSolo(id, { ...solo, score: 12 })
    expect(await login(createClient())).toMatchObject({ ok: true, value: { account: { soloBest: 12 } } })

    const client = createClient()
    await login(client)
    await client.emitWithAck('account:delete', { password: KIT.password })
    expect(store.saved.solos).toHaveLength(0)
  })

  it('«Мої справи»: лише своя історія, статистика за весь час і останні ігри від найновішої', async () => {
    const client = createClient()
    expect(await client.emitWithAck('account:history')).toEqual({ ok: false, error: 'invalid' })

    const result = await register(client)
    if (!result.ok) throw new Error(result.error)
    const { id } = result.value.account
    const empty = await client.emitWithAck('account:history')
    expect(empty).toMatchObject({ ok: true, value: { games: [], solos: [], stats: { games: 0, soloBest: 0 } } })

    const game: GameResult = {
      at: '',
      role: 'witness',
      outcome: 'win',
      ending: 'team',
      players: 4,
      rounds: 2,
      correct: 9,
      correctToWin: 12,
      caughtRound: 2,
      places: ['cafe', 'museum'],
    }
    for (let day = 1; day <= HISTORY_LIMIT + 2; day++) {
      const at = `2026-12-${String(day).padStart(2, '0')}T10:00:00.000Z`
      await store.saveGame(id, day % 2 ? { ...game, at } : { ...game, at, role: 'thief', outcome: 'loss', caughtRound: 1 })
    }
    await store.saveSolo(id, { at: '2026-12-01T10:00:00.000Z', score: 5, levels: 2, passed: 1, ending: 'over' })
    // Чужа гра не має потрапити в мою історію.
    const other = await register(createClient(), { name: 'Пес', password: KIT.password })
    if (!other.ok) throw new Error(other.error)
    await store.saveSolo(other.value.account.id, { at: '2026-12-02T10:00:00.000Z', score: 99, levels: 9, passed: 9, ending: 'over' })

    const history = await client.emitWithAck('account:history')
    if (!history.ok) throw new Error(history.error)
    const { stats, games, solos } = history.value
    expect(games).toHaveLength(HISTORY_LIMIT)
    expect(games[0].at).toBe('2026-12-22T10:00:00.000Z')
    expect(games[0]).not.toHaveProperty('ending')
    expect(solos).toEqual([{ at: '2026-12-01T10:00:00.000Z', score: 5, levels: 2, passed: 1 }])
    expect(stats).toEqual({
      games: 22,
      wins: 11,
      thiefGames: 11,
      thiefWins: 0,
      teamGames: 11,
      teamWins: 11,
      caught: 11,
      correct: 22 * 9,
      rounds: 44,
      soloGames: 1,
      soloBest: 5,
      soloLevels: 1,
    })
  })

  it('рекорди бачить і гість, а своє місце - лише той, хто увійшов', async () => {
    time = Date.parse('2026-12-24T12:00:00.000Z')
    const solo = { levels: 3, passed: 2, ending: 'over' as const }
    // Останнього реєструємо як справжнього гравця, решту - одразу в сховищі: реєстрацій з адреси небагато.
    const last = createClient()
    const lastName = `Гравець${LEADERBOARD_SIZE + 1}`
    for (let index = 0; index < LEADERBOARD_SIZE + 2; index++) {
      const name = `Гравець${index}`
      const result = name === lastName ? await register(last, { name, password: KIT.password }) : { ok: true, value: { account: await store.create(name, 'hash') } }
      if (!result.ok) throw new Error('не вдалося створити гравця')
      const account = result.value.account
      if (account === 'taken') throw new Error('taken')
      // Чим далі гравець, тим менший рахунок; перший грав давно, тож у тижневу таблицю не потрапляє.
      const at = index === 0 ? '2026-12-01T10:00:00.000Z' : '2026-12-23T10:00:00.000Z'
      await store.saveSolo(account.id, { ...solo, at, score: 100 - index })
    }

    const guest = createClient()
    const all = await guest.emitWithAck('account:leaderboard', { period: 'all' })
    if (!all.ok) throw new Error(all.error)
    expect(all.value.top).toHaveLength(LEADERBOARD_SIZE)
    expect(all.value.top[0]).toEqual({ place: 1, name: 'Гравець0', avatar: null, score: 100, isMe: false })
    expect(all.value.me).toBeNull()

    const week = await guest.emitWithAck('account:leaderboard', { period: 'week' })
    if (!week.ok) throw new Error(week.error)
    expect(week.value.top[0]).toMatchObject({ place: 1, name: 'Гравець1' })

    const mine = await last.emitWithAck('account:leaderboard', { period: 'all' })
    if (!mine.ok) throw new Error(mine.error)
    expect(mine.value.me).toMatchObject({ place: LEADERBOARD_SIZE + 2, isMe: true })
    expect(mine.value.top.some((entry) => entry.isMe)).toBe(false)

    expect(await guest.emitWithAck('account:leaderboard', { period: 'year' as 'all' })).toEqual({ ok: false, error: 'invalid' })
  })

  it('таблицю рекордів не можна смикати без кінця', async () => {
    const client = createClient()
    let last
    for (let index = 0; index <= 30; index++) last = await client.emitWithAck('account:leaderboard', { period: 'all' })
    expect(last).toEqual({ ok: false, error: 'limited' })
    time += 60_000
    expect(await client.emitWithAck('account:leaderboard', { period: 'all' })).toMatchObject({ ok: true })
  })

  it('прикраси відкривають наліпки, а надіти можна лише відкриту', async () => {
    const guest = createClient()
    expect(await guest.emitWithAck('account:accessory', { accessory: null })).toEqual({ ok: false, error: 'invalid' })

    const client = createClient()
    const result = await register(client)
    if (!result.ok) throw new Error(result.error)
    expect(result.value.account).toMatchObject({ accessory: null, accessories: [] })
    expect(await client.emitWithAck('account:accessory', { accessory: 'fedora' })).toEqual({ ok: false, error: 'invalid' })
    expect(await client.emitWithAck('account:accessory', { accessory: 'cape' as 'fedora' })).toEqual({ ok: false, error: 'invalid' })

    const game: GameResult = {
      at: '2026-12-25T10:00:00.000Z',
      role: 'thief',
      outcome: 'win',
      ending: 'thief',
      players: 4,
      rounds: 3,
      correct: 5,
      correctToWin: 12,
      caughtRound: null,
      places: ['apartment'],
    }
    await store.saveGame(result.value.account.id, game)
    expect(await client.emitWithAck('account:accessory', { accessory: 'eyepatch' })).toEqual({ ok: true, value: null })

    // Після перезавантаження сторінки прикраса та сама.
    const again = await createClient().emitWithAck('account:resume', { token: result.value.token })
    expect(again).toMatchObject({ ok: true, value: { accessory: 'eyepatch', accessories: ['fedora', 'eyepatch'] } })
    expect(await client.emitWithAck('account:accessory', { accessory: null })).toEqual({ ok: true, value: null })
  })

  it('грубий нікнейм не реєструється', async () => {
    expect(await register(createClient(), { name: 'Fuck_you', password: KIT.password })).toEqual({ ok: false, error: 'rude' })
  })

  it('після виходу видалити акаунт не можна', async () => {
    const client = createClient()
    await register(client)
    client.emit('account:logout')
    expect(await client.emitWithAck('account:delete', { password: KIT.password })).toEqual({ ok: false, error: 'invalid' })
  })

  it('без бази акаунти вимкнено, а збій бази - unavailable', async () => {
    await io.close()
    await start({ store: null })
    expect(await register(createClient())).toEqual({ ok: false, error: 'unavailable' })

    await io.close()
    const errors: unknown[] = []
    const broken = createMemoryStore()
    broken.findByName = () => Promise.reject(new Error('база спить'))
    await start({ store: broken, onError: (error) => errors.push(error) })
    expect(await login(createClient())).toEqual({ ok: false, error: 'unavailable' })
    expect(errors).toHaveLength(1)
  })
})
