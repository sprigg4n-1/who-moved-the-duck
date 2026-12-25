import {
  type AccessoryId,
  type Account,
  type AccountError,
  type AvatarId,
  type Credentials,
  type History,
  type Leaderboard,
  type LeaderboardPeriod,
  type Result,
  type Session,
  STICKERS,
  type StickerId,
  unlockedAccessories,
} from '@duck/shared'
import { create } from 'zustand'
import { forgetAccountToken, loadAccountToken, saveAccountToken } from '../net/memory'
import { socket } from '../net/socket'

const REPLY_TIMEOUT = 8_000

export type AccountProblem = AccountError | 'no-answer'
export type AccountMode = 'login' | 'register'

type AccountStore = {
  /** null - гравець не увійшов. Грати можна й так. */
  account: Account | null
  /** Наліпки, отримані щойно після гри: про них ще треба сказати. */
  newStickers: StickerId[]
  /** Гравець побачив першу з нових наліпок. */
  dismissSticker: () => void
  enter: (mode: AccountMode, credentials: Credentials) => Promise<AccountProblem | null>
  logout: () => void
  remove: (password: string) => Promise<AccountProblem | null>
  /** Запам'ятати аватар, з яким гравець щойно сів грати. */
  rememberAvatar: (avatar: AvatarId) => void
  /** «Мої справи»: щоразу свіжі з сервера. */
  loadHistory: () => Promise<Result<History, AccountProblem>>
  /** Рекорди гри самому. Працює й для гостя. */
  loadLeaderboard: (period: LeaderboardPeriod) => Promise<Result<Leaderboard, AccountProblem>>
  /** Надіти прикрасу з наліпок або зняти (null). */
  setAccessory: (accessory: AccessoryId | null) => Promise<AccountProblem | null>
  /** Гра самому закінчилася: рекорд в акаунті міг вирости. */
  noteSoloScore: (score: number) => void
}

async function ask<T>(request: Promise<Result<T, AccountError>>): Promise<Result<T, AccountProblem>> {
  try {
    return await request
  } catch {
    return { ok: false, error: 'no-answer' }
  }
}

const server = () => socket.timeout(REPLY_TIMEOUT)

export const useAccount = create<AccountStore>()((set, get) => {
  // Після кожного підключення, і після обриву теж, сервер має знову дізнатися, хто це.
  const resume = async () => {
    const token = loadAccountToken()
    if (!token) return
    const result = await ask<Account>(server().emitWithAck('account:resume', { token }))
    if (result.ok) set({ account: result.value })
    // Токен прострочений або акаунт видалено. Якщо ж база тимчасово спить, токен лишаємо.
    else if (result.error === 'wrong') {
      forgetAccountToken()
      set({ account: null })
    }
  }
  socket.on('connect', resume)
  socket.on('account:stickers', (ids) => {
    const { account, newStickers } = get()
    if (!account) return
    const opened = STICKERS.filter((sticker) => ids.includes(sticker.id)).map((sticker) => sticker.accessory)
    const accessories = [...new Set([...account.accessories, ...opened])]
    set({ account: { ...account, accessories }, newStickers: [...newStickers, ...ids] })
  })
  // Сховище могло створитися вже після першого підключення.
  if (socket.connected) void resume()

  return {
    account: null,
    newStickers: [],
    dismissSticker: () => set({ newStickers: get().newStickers.slice(1) }),
    enter: async (mode, credentials) => {
      const event = mode === 'login' ? 'account:login' : 'account:register'
      const result = await ask<Session>(server().emitWithAck(event, credentials))
      if (!result.ok) return result.error
      saveAccountToken(result.value.token)
      set({ account: result.value.account })
      return null
    },
    logout: () => {
      socket.emit('account:logout')
      forgetAccountToken()
      set({ account: null, newStickers: [] })
    },
    remove: async (password) => {
      const result = await ask<null>(server().emitWithAck('account:delete', { password }))
      if (!result.ok) return result.error
      forgetAccountToken()
      set({ account: null })
      return null
    },
    loadHistory: async () => {
      const result = await ask<History>(server().emitWithAck('account:history'))
      // Після нових ігор могли відкритися прикраси: статистика - найсвіжіше джерело.
      const { account } = get()
      if (result.ok && account) set({ account: { ...account, accessories: unlockedAccessories(result.value.stats) } })
      return result
    },
    setAccessory: async (accessory) => {
      const result = await ask<null>(server().emitWithAck('account:accessory', { accessory }))
      if (!result.ok) return result.error
      const { account } = get()
      if (account) set({ account: { ...account, accessory } })
      return null
    },
    loadLeaderboard: (period) => ask<Leaderboard>(server().emitWithAck('account:leaderboard', { period })),
    noteSoloScore: (score) => {
      const { account } = get()
      if (account && score > account.soloBest) set({ account: { ...account, soloBest: score } })
    },
    rememberAvatar: (avatar) => {
      const { account } = get()
      if (!account || account.avatar === avatar) return
      socket.emit('account:avatar', { avatar })
      set({ account: { ...account, avatar } })
    },
  }
})
