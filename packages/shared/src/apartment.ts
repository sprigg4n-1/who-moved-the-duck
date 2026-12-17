import { type Cell, isSameCell } from './types.ts'

export type Vec3 = [x: number, y: number, z: number]

// Квартира: сітка, меблі й висоти. Потрібна обом: клієнт її малює,
// а сервер перевіряє, куди можна ставити і що видно з кожного боку.
export const COLS = 6
export const ROWS = 4

export const CELLS: Cell[] = Array.from({ length: COLS * ROWS }, (_, i) => ({
  col: i % COLS,
  row: Math.floor(i / COLS),
}))

/** Центр клітинки у світі. Одна клітинка - 1x1, центр кімнати - (0, 0). */
export function cellToWorld({ col, row }: Cell): { x: number; z: number } {
  return { x: col - (COLS - 1) / 2, z: row - (ROWS - 1) / 2 }
}

export const WARDROBE: [Cell, Cell] = [{ col: 2, row: 0 }, { col: 3, row: 0 }]
export const TABLE: [Cell, Cell] = [{ col: 0, row: 1 }, { col: 0, row: 2 }]
export const SOFA: [Cell, Cell] = [{ col: 3, row: 2 }, { col: 4, row: 2 }]

const TABLE_TOP = 0.75
const SOFA_SEAT = 0.4
const SOFA_SEAT_SHIFT = -0.1

const covers = (furniture: Cell[], cell: Cell) => furniture.some((c) => isSameCell(c, cell))

export function isOnFurniture(cell: Cell): boolean {
  return covers(TABLE, cell) || covers(SOFA, cell)
}

/** Чи видно тут підлогу: немає ні шафи, ні столу, ні дивана. */
export function isFloor(cell: Cell): boolean {
  return !isOnFurniture(cell) && !covers(WARDROBE, cell)
}

/**
 * Точка, на якій стоятиме предмет, або null, якщо сюди ставити не можна.
 * Шафа зависока: предмет на ній погано видно.
 */
export function spotAt(cell: Cell): Vec3 | null {
  if (!covers(CELLS, cell) || covers(WARDROBE, cell)) return null
  const { x, z } = cellToWorld(cell)
  if (covers(TABLE, cell)) return [x, TABLE_TOP, z]
  if (covers(SOFA, cell)) return [x, SOFA_SEAT, z + SOFA_SEAT_SHIFT]
  return [x, 0, z]
}
