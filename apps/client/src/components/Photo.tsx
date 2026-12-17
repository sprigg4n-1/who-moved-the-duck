import type { ReactNode } from 'react'

/** Фото висять трохи криво, але для того самого місця завжди однаково. */
const TILTS = [-2, 1.5, -1, 2, -1.5, 1]

export function Pin({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`size-4 rounded-full bg-thread shadow-[inset_-2px_-2px_0_rgb(0_0_0/0.2),0_3px_3px_rgb(43_33_24/0.35)] ${className}`}
    />
  )
}

type Props = {
  /** Яке це фото за рахунком: від цього залежить нахил. */
  index: number
  /** Гойдатися весь час, а не лише коли з'явилося. */
  isSwinging?: boolean
  className?: string
  children: ReactNode
}

/** Фото, приколоте до дошки кнопкою. */
export function Photo({ index, isSwinging = false, className = '', children }: Props) {
  const swing = isSwinging ? 'motion-safe:animate-swing' : 'motion-safe:animate-settle'
  return (
    <div
      style={{ rotate: `${TILTS[index % TILTS.length]}deg` }}
      className={`relative origin-top rounded-md bg-white shadow-[0_4px_8px_rgb(43_33_24/0.3)] ${swing} ${className}`}
    >
      <Pin className="absolute -top-2 left-1/2 z-10 -translate-x-1/2" />
      {children}
    </div>
  )
}
