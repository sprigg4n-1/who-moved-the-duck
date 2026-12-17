import { useEffect, useState } from 'react'

const secondsUntil = (moment: number) => Math.max(0, Math.ceil((moment - Date.now()) / 1000))

export function Timer({ endsAt }: { endsAt: number }) {
  const [seconds, setSeconds] = useState(() => secondsUntil(endsAt))

  useEffect(() => {
    const interval = setInterval(() => setSeconds(secondsUntil(endsAt)), 200)
    return () => clearInterval(interval)
  }, [endsAt])

  const minutes = String(Math.floor(seconds / 60)).padStart(2, '0')
  const rest = String(seconds % 60).padStart(2, '0')
  return (
    <span role="timer" className="text-2xl font-bold tabular-nums">
      {minutes}:{rest}
    </span>
  )
}
