import { en } from './en'
import { uk } from './uk'

// Поки немає налаштувань, мову беремо з браузера.
const language = navigator.language.toLowerCase().startsWith('uk') ? 'uk' : 'en'

export const texts = { uk, en }[language]

document.documentElement.lang = language
document.title = texts.title
