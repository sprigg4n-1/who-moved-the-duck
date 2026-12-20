import { texts } from '../i18n'

type Phase = 'dark' | 'rebuild' | 'vote'

function Lamp() {
  return (
    <svg viewBox="0 0 120 150" aria-hidden="true" className="mx-auto h-36 w-28 origin-top motion-safe:animate-swing short:h-24">
      <line x1="60" y1="0" x2="60" y2="70" stroke="#0e1424" strokeWidth="3" />
      <path d="M38 70h44l12 34H26z" fill="var(--color-ink)" stroke="#3a4a6e" strokeWidth="2" />
      <circle cx="60" cy="110" r="11" fill="var(--color-sticker)" className="motion-safe:animate-pulse" />
    </svg>
  )
}

/**
 * Коротка заставка на початку фази. Не заважає грі: на неї не можна натиснути,
 * а час фази однаково рахує сервер. Ставимо з key={phase}, тоді вона програється раз.
 */
export function Interlude({ phase, note: ownNote }: { phase: Phase; note?: string }) {
  const { title } = texts.interlude[phase]
  const note = ownNote ?? texts.interlude[phase].note
  const isDark = phase === 'dark'
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-40 flex animate-interlude flex-col items-center justify-center px-6 text-center ${isDark ? 'bg-night text-paper' : 'bg-ink/75 text-paper'}`}
    >
      {isDark ? (
        <Lamp />
      ) : (
        <p className="paper mb-3 -rotate-2 px-4 py-1 font-hand text-3xl text-stamp short:text-2xl">{note}</p>
      )}
      <h2 className="font-display text-5xl leading-none font-extrabold text-balance short:text-4xl">{title}</h2>
      {isDark && <p className="mt-4 max-w-xs text-lg text-balance opacity-90 short:mt-2">{note}</p>}
    </div>
  )
}
