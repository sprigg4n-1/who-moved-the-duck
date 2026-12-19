import { loadLanguage, saveLanguage } from '../net/memory'
import { en } from './en'
import { uk } from './uk'

const dictionaries = { uk, en }

export type Language = keyof typeof dictionaries

/** Назви мов не перекладаємо: кожен має впізнати свою. */
export const LANGUAGE_NAMES: Record<Language, { short: string; full: string }> = {
  uk: { short: 'UA', full: 'Українська' },
  en: { short: 'EN', full: 'English' },
}

const isLanguage = (value: string | null): value is Language =>
  value !== null && value in dictionaries

/** Вибір гравця, а поки його немає - мова браузера. */
function pickLanguage(): Language {
  const saved = loadLanguage()
  if (isLanguage(saved)) return saved
  return navigator.language.toLowerCase().startsWith('uk') ? 'uk' : 'en'
}

export let language = pickLanguage()

/**
 * Один спільний об'єкт: зміна мови переписує його вміст, тому старі посилання
 * на `texts` бачать нові рядки. Брати `texts.щось` треба під час рендеру, не при завантаженні модуля.
 */
export const texts = { ...dictionaries[language] }

const listeners = new Set<() => void>()

/** Для useSyncExternalStore: корінь застосунку перемальовується, коли мова змінилася. */
export function subscribeLanguage(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const getLanguage = () => language

function apply() {
  Object.assign(texts, dictionaries[language])
  document.documentElement.lang = language
  document.title = texts.title
}

apply()

/** Без перезавантаження: гра, кімната й з'єднання лишаються як були. */
export function switchLanguage(to: Language) {
  if (to === language) return
  language = to
  saveLanguage(to)
  apply()
  for (const listener of listeners) listener()
}
