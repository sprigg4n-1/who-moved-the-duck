import { loadLanguage, saveLanguage } from '../net/memory'
import { en } from './en'
import { uk } from './uk'

const dictionaries = { uk, en }

export type Language = keyof typeof dictionaries

const isLanguage = (value: string | null): value is Language =>
  value !== null && value in dictionaries

/** Вибір гравця, а поки його немає - мова браузера. */
function pickLanguage(): Language {
  const saved = loadLanguage()
  if (isLanguage(saved)) return saved
  return navigator.language.toLowerCase().startsWith('uk') ? 'uk' : 'en'
}

const language = pickLanguage()

export const otherLanguage: Language = language === 'uk' ? 'en' : 'uk'

export const texts = dictionaries[language]

document.documentElement.lang = language
document.title = texts.title

/** Тексти беруться один раз на старті, тому сторінку перезавантажуємо. Місце в кімнаті зберігається. */
export function switchLanguage() {
  saveLanguage(otherLanguage)
  location.reload()
}
