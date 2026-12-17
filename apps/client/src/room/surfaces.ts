import { type Cell, isSameCell } from '@duck/shared'
import { cellToWorld, worldToCell } from './grid'

type Vec3 = [x: number, y: number, z: number]

// Меблі квартири. Шафа зависока: предмет на ній погано видно, тому туди не ставимо.
export const WARDROBE: [Cell, Cell] = [{ col: 2, row: 0 }, { col: 3, row: 0 }]
export const TABLE: [Cell, Cell] = [{ col: 0, row: 1 }, { col: 0, row: 2 }]
export const SOFA: [Cell, Cell] = [{ col: 3, row: 2 }, { col: 4, row: 2 }]

const TABLE_TOP = 0.75
const SOFA_SEAT = 0.4
const SOFA_SEAT_SHIFT = -0.1

const TOLERANCE = 0.005

const covers = (furniture: Cell[], cell: Cell) => furniture.some((c) => isSameCell(c, cell))

/** Точка, на якій стоятиме предмет, або null, якщо сюди ставити не можна. */
export function spotAt(cell: Cell): Vec3 | null {
  const { x, z } = cellToWorld(cell)
  if (covers(WARDROBE, cell)) return null
  if (covers(TABLE, cell)) return [x, TABLE_TOP, z]
  if (covers(SOFA, cell)) return [x, SOFA_SEAT, z + SOFA_SEAT_SHIFT]
  return [x, 0, z]
}

/**
 * Клітинка, у поверхню якої влучив натиск. Спинка дивана, боки меблів і підлога
 * під столом - не поверхня клітинки, тому для них null.
 */
export function cellAt(point: { x: number; y: number; z: number }): Cell | null {
  const cell = worldToCell(point)
  const spot = spotAt(cell)
  return spot && Math.abs(point.y - spot[1]) < TOLERANCE ? cell : null
}
