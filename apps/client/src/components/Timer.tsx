import { useEffect, useState } from 'react'
import { useRound } from '../stores/round'

const secondsUntil = (moment: number) => Math.max(0, Math.ceil((moment - Date.now()) / 1000))

/** Скільки секунд лишається, коли табло стає червоним. */
const URGENT_SECONDS = 10

type Props = {
  endsAt: number
  /** board - окреме табло, яке червоніє наприкінці. */
  look?: 'plain' | 'board'
}

export function Timer({ endsAt, look = 'board' }: Props) {
  const [ticking, setSeconds] = useState(() => secondsUntil(endsAt))
  // Пауза буває лише в грі самому: тоді табло стоїть на тому, що лишилося.
  const pausedLeft = useRound((state) => state.pausedLeft)
  const seconds = pausedLeft === null ? ticking : Math.ceil(pausedLeft / 1000)

  useEffect(() => {
    if (pausedLeft !== null) return
    const interval = setInterval(() => setSeconds(secondsUntil(endsAt)), 200)
    return () => clearInterval(interval)
  }, [endsAt, pausedLeft])

  const minutes = String(Math.floor(seconds / 60)).padStart(2, '0')
  const rest = String(seconds % 60).padStart(2, '0')
  const isUrgent = seconds <= URGENT_SECONDS
  const lookClass =
    look === 'board'
      ? `inline-block rounded-xl border-3 border-ink px-2 py-0.5 font-display text-base tracking-wider sm:px-3 sm:text-xl shadow-[0_3px_0_var(--color-ink),inset_0_2px_6px_rgb(0_0_0/0.5)] short:py-0 ${
          isUrgent
            ? 'bg-thread text-paper shadow-[0_0_18px_var(--color-thread)] motion-safe:animate-pulse'
            : 'bg-night text-sticker'
        }`
      : ''
  return (
    <span role="timer" className={`font-bold tabular-nums ${look === 'plain' ? 'text-2xl' : ''} ${lookClass}`}>
      {minutes}:{rest}
    </span>
  )
}
