import { otherLanguage, switchLanguage } from '../i18n'
import { Button } from './Button'

/** Назви мов не перекладаємо: кожен має впізнати свою. */
const NAMES = {
  uk: { short: 'UA', full: 'Українська' },
  en: { short: 'EN', full: 'English' },
}

/** На кнопці мова, яка ввімкнеться після натиску. */
export function LanguageButton({ className = '' }: { className?: string }) {
  const { short, full } = NAMES[otherLanguage]
  return (
    <Button
      look="plain"
      lang={otherLanguage}
      aria-label={full}
      title={full}
      onClick={switchLanguage}
      className={`px-3! ${className}`}
    >
      {short}
    </Button>
  )
}
