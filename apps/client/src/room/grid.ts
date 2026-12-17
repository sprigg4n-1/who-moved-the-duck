export const COLS = 6
export const ROWS = 4

/** Клітинка підлоги: col росте із заходу на схід, row - з півночі на південь. */
export type Cell = { col: number; row: number }

/** Центр клітинки у світі. Одна клітинка - 1x1, центр кімнати - (0, 0). */
export function cellToWorld({ col, row }: Cell): { x: number; z: number } {
  return { x: col - (COLS - 1) / 2, z: row - (ROWS - 1) / 2 }
}

export const CELLS: Cell[] = Array.from({ length: COLS * ROWS }, (_, i) => ({
  col: i % COLS,
  row: Math.floor(i / COLS),
}))
