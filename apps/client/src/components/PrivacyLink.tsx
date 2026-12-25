import type { MouseEvent } from 'react'
import { texts } from '../i18n'
import { useRoute } from '../stores/route'

/** Посилання на «Приватність». Справжнє посилання, щоб його бачив і пошук, але без перезавантаження сторінки. */
export function PrivacyLink({ label = texts.privacy.link, className = '' }: { label?: string; className?: string }) {
  const goPrivacy = useRoute((state) => state.goPrivacy)
  const open = (event: MouseEvent) => {
    event.preventDefault()
    goPrivacy()
  }
  return (
    <a href="/privacy" onClick={open} className={`underline ${className}`}>
      {label}
    </a>
  )
}
