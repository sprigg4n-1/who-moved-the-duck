import { useEffect } from 'react'
import { texts } from '../i18n'
import { useNotice } from '../stores/notice'

const SHOW_TIME = 4000

/** Коротке повідомлення, що хтось вийшов. Зникає саме. */
export function Notice() {
  const { leftName, at, clear } = useNotice()

  useEffect(() => {
    if (!leftName) return
    const timer = setTimeout(clear, SHOW_TIME)
    return () => clearTimeout(timer)
  }, [leftName, at, clear])

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-16 z-20 text-center">
      {leftName && (
        <span className="inline-block rounded-xl bg-ink px-4 py-2 font-bold text-paper">
          {texts.playerLeft(leftName)}
        </span>
      )}
    </div>
  )
}
