import { useEffect, useState } from 'react'

const secondsUntil = (moment: number) => Math.max(0, Math.ceil((moment - Date.now()) / 1000))

/** Скільки секунд лишається, коли табло стає червоним. */
const URGENT_SECONDS = 10

type Props = {
  endsAt: number
  /** board - окреме табло, яке червоніє наприкінці. */
  look?: 'plain' | 'board'
}

export function Timer({ endsAt, look = 'plain' }: Props) {
  const [seconds, setSeconds] = useState(() => secondsUntil(endsAt))

  useEffect(() => {
    const interval = setInterval(() => setSeconds(secondsUntil(endsAt)), 200)
    return () => clearInterval(interval)
  }, [endsAt])

  const minutes = String(Math.floor(seconds / 60)).padStart(2, '0')
  const rest = String(seconds % 60).padStart(2, '0')
  const isUrgent = seconds <= URGENT_SECONDS
  const lookClass =
    look === 'board'
      ? `rounded-xl border-4 border-ink px-4 py-1 shadow-[0_3px_0_var(--color-ink)] short:py-0 ${
          isUrgent
            ? 'bg-thread text-paper shadow-[0_0_18px_var(--color-thread)] motion-safe:animate-pulse'
            : 'bg-night text-sticker'
        }`
      : ''
  return (
    <span role="timer" className={`text-2xl font-bold tabular-nums ${lookClass}`}>
      {minutes}:{rest}
    </span>
  )
}
