import { type Cell, COLS, ROWS, SHELF_CELLS, spotAt, WARDROBE_FRONT } from '@duck/shared'

const TOLERANCE = 0.005

/** Нутро шафи: сюди влучає лише натиск крізь відчинені дверцята. */
const INSIDE = { halfWidth: 0.89, back: -1.85, top: 1.94 }

/**
 * Клітинка, у поверхню якої влучив натиск. Спинка дивана, боки меблів і підлога
 * під столом - не поверхня клітинки, тому для них null. У шафі досить влучити
 * в саме відділення: полиці вузькі.
 */
export function cellAt(point: { x: number; y: number; z: number }): Cell | null {
  const clamp = (value: number, count: number) => Math.min(count - 1, Math.max(0, Math.floor(value)))
  const cell = { col: clamp(point.x + COLS / 2, COLS), row: clamp(point.z + ROWS / 2, ROWS) }
  const isInside =
    Math.abs(point.x) < INSIDE.halfWidth + TOLERANCE &&
    point.z > INSIDE.back - TOLERANCE &&
    point.z < WARDROBE_FRONT - TOLERANCE &&
    point.y < INSIDE.top + TOLERANCE
  if (isInside) {
    const shelf = point.y < spotAt(SHELF_CELLS[1])![1] - TOLERANCE ? 0 : 1
    return { ...cell, shelf }
  }

  const spot = spotAt(cell)
  return spot && Math.abs(point.y - spot[1]) < TOLERANCE ? cell : null
}
