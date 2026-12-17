import { type Cell, COLS, ROWS, spotAt } from '@duck/shared'

const TOLERANCE = 0.005

/**
 * Клітинка, у поверхню якої влучив натиск. Спинка дивана, боки меблів і підлога
 * під столом - не поверхня клітинки, тому для них null.
 */
export function cellAt(point: { x: number; y: number; z: number }): Cell | null {
  const clamp = (value: number, count: number) => Math.min(count - 1, Math.max(0, Math.floor(value)))
  const cell = { col: clamp(point.x + COLS / 2, COLS), row: clamp(point.z + ROWS / 2, ROWS) }
  const spot = spotAt(cell)
  return spot && Math.abs(point.y - spot[1]) < TOLERANCE ? cell : null
}
