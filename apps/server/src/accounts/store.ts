import { ACCESSORY_IDS, type AccessoryId, type Account, AVATAR_IDS, type AvatarId } from '@duck/shared'
import { type GameResult, type HistoryStore, rankSolos, type SoloResult, summarize, toLeaderboard } from './history.ts'

/** Що лежить у сховищі. Відкриті прикраси рахуються зі статистики, тож тут їх немає. */
export type StoredAccount = Omit<Account, 'accessories'> & { passwordHash: string }

/** Де живуть акаунти. На сервері - Postgres, у тестах - пам'ять. */
export type AccountStore = {
  /** taken, якщо такий нікнейм уже є, без огляду на великі й малі літери. */
  create: (name: string, passwordHash: string) => Promise<StoredAccount | 'taken'>
  findByName: (name: string) => Promise<StoredAccount | null>
  findById: (id: string) => Promise<StoredAccount | null>
  setAvatar: (id: string, avatar: AvatarId) => Promise<void>
  setAccessory: (id: string, accessory: AccessoryId | null) => Promise<void>
  remove: (id: string) => Promise<void>
}

/** «Кіт» і «кіт» - той самий нікнейм. */
export const nameKey = (name: string) => name.normalize('NFC').toLowerCase()

export const toAvatar = (value: unknown): AvatarId | null =>
  AVATAR_IDS.find((id) => id === value) ?? null

export const toAccessory = (value: unknown): AccessoryId | null =>
  ACCESSORY_IDS.find((id) => id === value) ?? null

/** Сховище в пам'яті для тестів. saved - що записано в історію. */
export type MemoryStore = AccountStore &
  HistoryStore & { saved: { games: [string, GameResult][]; solos: [string, SoloResult][] } }

export function createMemoryStore(): MemoryStore {
  const accounts = new Map<string, Omit<StoredAccount, 'soloBest'>>()
  const saved: MemoryStore['saved'] = { games: [], solos: [] }
  const find = (name: string) => [...accounts.values()].find((account) => nameKey(account.name) === nameKey(name))
  const withBest = (account: Omit<StoredAccount, 'soloBest'> | undefined): StoredAccount | null => {
    if (!account) return null
    const scores = saved.solos.filter(([id]) => id === account.id).map(([, solo]) => solo.score)
    return { ...account, soloBest: Math.max(0, ...scores) }
  }
  return {
    saved,
    create: async (name, passwordHash) => {
      if (find(name)) return 'taken'
      const account = { id: crypto.randomUUID(), name, avatar: null, accessory: null, passwordHash }
      accounts.set(account.id, account)
      return withBest(account) ?? 'taken'
    },
    findByName: async (name) => withBest(find(name)),
    findById: async (id) => withBest(accounts.get(id)),
    setAvatar: async (id, avatar) => {
      const account = accounts.get(id)
      if (account) account.avatar = avatar
    },
    setAccessory: async (id, accessory) => {
      const account = accounts.get(id)
      if (account) account.accessory = accessory
    },
    remove: async (id) => {
      accounts.delete(id)
      saved.games = saved.games.filter(([owner]) => owner !== id)
      saved.solos = saved.solos.filter(([owner]) => owner !== id)
    },
    saveGame: async (id, result) => {
      if (accounts.has(id)) saved.games.push([id, result])
    },
    saveSolo: async (id, result) => {
      if (accounts.has(id)) saved.solos.push([id, result])
    },
    getHistory: async (id, limit) => {
      const mine = <T>(list: [string, T][]) => list.filter(([owner]) => owner === id).map(([, item]) => item)
      const games = mine(saved.games)
      const solos = mine(saved.solos)
      const latest = <T extends { at: string }>(list: T[]) =>
        [...list].sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit)
      return {
        stats: summarize(games, solos),
        games: latest(games).map(({ at, role, outcome, players, rounds, correct, correctToWin, caughtRound, places }) => ({
          at,
          role,
          outcome,
          players,
          rounds,
          correct,
          correctToWin,
          caughtRound,
          places,
        })),
        solos: latest(solos).map(({ at, score, levels, passed }) => ({ at, score, levels, passed })),
      }
    },
    getLeaderboard: async (query) => {
      const ranked = rankSolos(
        saved.solos.map(([accountId, solo]) => ({ accountId, score: solo.score, at: solo.at })),
        query.since,
      )
      const rows = ranked.flatMap(({ accountId, score, place }) => {
        const account = accounts.get(accountId)
        return account ? [{ place, accountId, name: account.name, avatar: account.avatar, score }] : []
      })
      return toLeaderboard(
        rows.filter((row) => row.place <= query.size || row.accountId === query.accountId),
        query,
      )
    },
  }
}
