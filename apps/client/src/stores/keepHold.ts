import type { ItemId } from '@duck/shared'
import { useEffect } from 'react'
import { useRound } from './round'

const REPEAT_EVERY = 1000

/**
 * Сервер забирає предмет після 5 секунд бездіяльності. Поки гравець рухає мишкою
 * чи пальцем, наприклад крутить кімнату, нагадуємо, що предмет ще в нього.
 */
export function useKeepHold(item: ItemId | null) {
  const hold = useRound((state) => state.hold)

  useEffect(() => {
    if (!item) return
    let last = Date.now()
    const remind = () => {
      if (Date.now() - last < REPEAT_EVERY) return
      last = Date.now()
      hold(item)
    }
    addEventListener('pointermove', remind)
    return () => removeEventListener('pointermove', remind)
  }, [item, hold])
}
