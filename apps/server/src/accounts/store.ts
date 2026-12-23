import { type Account, AVATAR_IDS, type AvatarId } from '@duck/shared'

export type StoredAccount = Account & { passwordHash: string }

/** Де живуть акаунти. На сервері - Postgres, у тестах - пам'ять. */
export type AccountStore = {
  /** taken, якщо такий нікнейм уже є, без огляду на великі й малі літери. */
  create: (name: string, passwordHash: string) => Promise<StoredAccount | 'taken'>
  findByName: (name: string) => Promise<StoredAccount | null>
  findById: (id: string) => Promise<StoredAccount | null>
  setAvatar: (id: string, avatar: AvatarId) => Promise<void>
  remove: (id: string) => Promise<void>
}

/** «Кіт» і «кіт» - той самий нікнейм. */
export const nameKey = (name: string) => name.normalize('NFC').toLowerCase()

export const toAvatar = (value: unknown): AvatarId | null =>
  AVATAR_IDS.find((id) => id === value) ?? null

export function createMemoryStore(): AccountStore {
  const accounts = new Map<string, StoredAccount>()
  const find = (name: string) => [...accounts.values()].find((account) => nameKey(account.name) === nameKey(name))
  return {
    create: async (name, passwordHash) => {
      if (find(name)) return 'taken'
      const account = { id: crypto.randomUUID(), name, avatar: null, passwordHash }
      accounts.set(account.id, account)
      return { ...account }
    },
    findByName: async (name) => {
      const account = find(name)
      return account ? { ...account } : null
    },
    findById: async (id) => {
      const account = accounts.get(id)
      return account ? { ...account } : null
    },
    setAvatar: async (id, avatar) => {
      const account = accounts.get(id)
      if (account) account.avatar = avatar
    },
    remove: async (id) => {
      accounts.delete(id)
    },
  }
}
