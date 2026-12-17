import { CABINET_FRONT, type Cell, COLS, type Place, ROWS, spotAt } from '@duck/shared'

const TOLERANCE = 0.005

/** Нутро шафи: сюди влучає лише натиск крізь відчинені дверцята. */
const INSIDE = { halfWidth: 0.89, back: -1.85, top: 1.94 }

/**
 * Клітинка, у поверхню якої влучив натиск. Спинка дивана, боки меблів і підлога
 * під столом - не поверхня клітинки, тому для них null. У шафі досить влучити
 * в саме відділення: полиці вузькі.
 */
export function cellAt(place: Place, point: { x: number; y: number; z: number }): Cell | null {
  const clamp = (value: number, count: number) => Math.min(count - 1, Math.max(0, Math.floor(value)))
  const cell = { col: clamp(point.x + COLS / 2, COLS), row: clamp(point.z + ROWS / 2, ROWS) }
  const isInside =
    Math.abs(point.x - place.cabinet.x) < INSIDE.halfWidth + TOLERANCE &&
    point.z > INSIDE.back - TOLERANCE &&
    point.z < CABINET_FRONT - TOLERANCE &&
    point.y < INSIDE.top + TOLERANCE
  if (isInside) {
    const shelf = point.y < spotAt(place, { ...place.cabinet.cells[0], shelf: 1 })![1] - TOLERANCE ? 0 : 1
    return { ...cell, shelf }
  }

  const spot = spotAt(place, cell)
  return spot && Math.abs(point.y - spot[1]) < TOLERANCE ? cell : null
}
