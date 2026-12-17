import type { Cell } from './types.ts'

export type Vec3 = [x: number, y: number, z: number]

// Сітка підлоги однакова в усіх місцях, різняться лише меблі на ній.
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
