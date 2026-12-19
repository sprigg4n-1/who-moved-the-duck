import { texts } from '../i18n'

/** Значок детектива біля імені. isDecorative - якщо поруч уже написано «детектив». */
export function Magnifier({ isDecorative = false, className = 'size-5' }: { isDecorative?: boolean; className?: string }) {
  const label = isDecorative
    ? { 'aria-hidden': true }
    : { role: 'img', 'aria-label': texts.detective.badge }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      className={`inline-block shrink-0 ${className}`}
      {...label}
    >
      {!isDecorative && <title>{texts.detective.badge}</title>}
      <circle cx="10" cy="10" r="6" />
      <path d="M14.5 14.5L20 20" />
    </svg>
  )
}
