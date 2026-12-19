import { LANGUAGE_NAMES, otherLanguage, switchLanguage } from '../i18n'
import { Button } from './Button'

type Props = {
  /** Писати назву мови повністю. */
  isFull?: boolean
  className?: string
}

/** На кнопці мова, яка ввімкнеться після натиску. */
export function LanguageButton({ isFull = false, className = '' }: Props) {
  const { short, full } = LANGUAGE_NAMES[otherLanguage]
  return (
    <Button
      look="plain"
      lang={otherLanguage}
      aria-label={full}
      title={full}
      onClick={() => switchLanguage()}
      className={`px-3! ${className}`}
    >
      {isFull ? full : short}
    </Button>
  )
}
