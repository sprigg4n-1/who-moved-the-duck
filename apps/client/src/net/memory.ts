import { AVATAR_IDS, type Profile } from '@duck/shared'

const PROFILE_KEY = 'duck:profile'
const LANGUAGE_KEY = 'duck:language'
const tokenKey = (code: string) => `duck:token:${code}`

/** Ім'я й аватар пам'ятає браузер, щоб не вводити їх щоразу. */
export function loadProfile(): Profile | null {
  try {
    const saved = JSON.parse(localStorage.getItem(PROFILE_KEY) ?? 'null')
    const isValid = typeof saved?.name === 'string' && AVATAR_IDS.includes(saved.avatar)
    return isValid ? { name: saved.name, avatar: saved.avatar } : null
  } catch {
    return null
  }
}

export function saveProfile(profile: Profile) {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile))
}

/** Мову питаємо ще до першого екрана, тому заборонене сховище не має зламати гру. */
export function loadLanguage(): string | null {
  try {
    return localStorage.getItem(LANGUAGE_KEY)
  } catch {
    return null
  }
}

export const saveLanguage = (language: string) => localStorage.setItem(LANGUAGE_KEY, language)

// Місце в кімнаті пам'ятає лише ця вкладка: воно переживе перезавантаження,
// а в сусідній вкладці можна зайти іншим гравцем.
export const loadToken = (code: string) => sessionStorage.getItem(tokenKey(code))
export const saveToken = (code: string, token: string) =>
  sessionStorage.setItem(tokenKey(code), token)
export const forgetToken = (code: string) => sessionStorage.removeItem(tokenKey(code))
