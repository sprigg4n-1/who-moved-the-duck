import { AVATAR_IDS, type Profile } from '@duck/shared'

const PROFILE_KEY = 'duck:profile'
const LANGUAGE_KEY = 'duck:language'
const VOLUME_KEY = 'duck:volume'
const SETTINGS_KEY = 'duck:settings'
const SOLO_BEST_KEY = 'duck:solo-best'
const ACCOUNT_KEY = 'duck:account'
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

/** Налаштування читаємо ще до першого екрана, тому заборонене сховище не має зламати гру. */
function loadSetting(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export const loadLanguage = () => loadSetting(LANGUAGE_KEY)
export const saveLanguage = (language: string) => localStorage.setItem(LANGUAGE_KEY, language)

function loadVolume(): number | null {
  const saved = loadSetting(VOLUME_KEY)
  const volume = Number(saved)
  return saved && volume >= 0 && volume <= 100 ? volume : null
}

/**
 * Збережене поле лишаємо, лише якщо воно того самого типу, що й стандартне.
 * Стару гучність, збережену до появи налаштувань, теж не губимо.
 */
export function loadSettings<T extends object>(defaults: T): T {
  let saved: Record<string, unknown> = {}
  try {
    saved = JSON.parse(loadSetting(SETTINGS_KEY) ?? '{}') ?? {}
  } catch {
    // Зіпсований запис: беремо стандартні.
  }
  const volume = loadVolume()
  const settings: Record<string, unknown> = { ...defaults, ...(volume === null ? {} : { volume }) }
  for (const [key, value] of Object.entries(defaults)) {
    if (typeof saved[key] === typeof value) settings[key] = saved[key]
  }
  return settings as T
}

export function saveSettings(settings: object) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    // Сховище заборонене: налаштування діють до перезавантаження.
  }
}

/** Найкращий рахунок у грі самому. Його знає лише цей браузер. */
export function loadSoloBest(): number {
  const best = Number(loadSetting(SOLO_BEST_KEY))
  return Number.isInteger(best) && best > 0 ? best : 0
}

export function saveSoloBest(score: number) {
  try {
    localStorage.setItem(SOLO_BEST_KEY, String(score))
  } catch {
    // Сховище заборонене: рекорд діє до перезавантаження.
  }
}

/** Токен входу в акаунт: з ним гравець лишається в акаунті після перезавантаження. */
export const loadAccountToken = () => loadSetting(ACCOUNT_KEY)

export function saveAccountToken(token: string) {
  try {
    localStorage.setItem(ACCOUNT_KEY, token)
  } catch {
    // Сховище заборонене: гравець у акаунті до перезавантаження.
  }
}

export function forgetAccountToken() {
  try {
    localStorage.removeItem(ACCOUNT_KEY)
  } catch {
    // Нічого не зберігалося.
  }
}

// Місце в кімнаті пам'ятає лише ця вкладка: воно переживе перезавантаження,
// а в сусідній вкладці можна зайти іншим гравцем.
export const loadToken = (code: string) => sessionStorage.getItem(tokenKey(code))
export const saveToken = (code: string, token: string) =>
  sessionStorage.setItem(tokenKey(code), token)
export const forgetToken = (code: string) => sessionStorage.removeItem(tokenKey(code))
