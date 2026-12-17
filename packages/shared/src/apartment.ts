import type { Cell } from './types.ts'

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

/** Шафа порожниста: стінки, дно, полиця й дах. Відчинена спереду, з півдня. */
export const WARDROBE_PANELS: { size: Vec3; at: Vec3 }[] = [
  { size: [1.78, 2, 0.05], at: [0, 1, -1.875] },
  { size: [0.06, 2, 0.8], at: [-0.92, 1, -1.5] },
  { size: [0.06, 2, 0.8], at: [0.92, 1, -1.5] },
  { size: [1.78, 0.06, 0.75], at: [0, 0.03, -1.475] },
  { size: [1.78, 0.06, 0.75], at: [0, 0.99, -1.475] },
  { size: [1.78, 0.06, 0.75], at: [0, 1.97, -1.475] },
]

/** Передній край шафи. */
export const WARDROBE_FRONT = -1.1

const SHELF_TOPS = [0.06, 1.02]
const SHELF_Z = -1.475

/** У шафі предмети менші, щоб уміщалися на полиці. */
const SHELF_SCALE = 0.75

export function scaleAt(cell: Cell): number {
  return cell.shelf === undefined ? 1 : SHELF_SCALE
}

export const SHELF_CELLS: Cell[] = WARDROBE.flatMap(({ col, row }) => [
  { col, row, shelf: 0 as const },
  { col, row, shelf: 1 as const },
])

const covers = (furniture: Cell[], { col, row }: Cell) =>
  furniture.some((cell) => cell.col === col && cell.row === row)

export function isOnFurniture(cell: Cell): boolean {
  return covers(TABLE, cell) || covers(SOFA, cell)
}

/** Чи видно тут підлогу: немає ні шафи, ні столу, ні дивана. */
export function isFloor(cell: Cell): boolean {
  return !isOnFurniture(cell) && !covers(WARDROBE, cell)
}

/**
 * Точка, на якій стоятиме предмет, або null, якщо сюди ставити не можна.
 * На шафу не можна: предмет там погано видно. А в шафі місця є, на полицях.
 */
export function spotAt(cell: Cell): Vec3 | null {
  const { x, z } = cellToWorld(cell)
  if (cell.shelf !== undefined) {
    return covers(WARDROBE, cell) ? [x, SHELF_TOPS[cell.shelf], SHELF_Z] : null
  }
  if (!covers(CELLS, cell) || covers(WARDROBE, cell)) return null
  if (covers(TABLE, cell)) return [x, TABLE_TOP, z]
  if (covers(SOFA, cell)) return [x, SOFA_SEAT, z + SOFA_SEAT_SHIFT]
  return [x, 0, z]
}

/** Усі місця, де може стояти предмет: підлога, меблі й полиці шафи. */
export const SPOT_CELLS: Cell[] = [...CELLS.filter((cell) => spotAt(cell)), ...SHELF_CELLS]
