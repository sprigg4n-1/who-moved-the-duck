export const COLS = 6
export const ROWS = 4

/** Клітинка підлоги: col росте із заходу на схід, row - з півночі на південь. */
export type Cell = { col: number; row: number }

/** Центр клітинки у світі. Одна клітинка - 1x1, центр кімнати - (0, 0). */
export function cellToWorld({ col, row }: Cell): { x: number; z: number } {
  return { x: col - (COLS - 1) / 2, z: row - (ROWS - 1) / 2 }
}

/** Клітинка, над якою лежить точка. Точка на краю кімнати належить крайній клітинці. */
export function worldToCell({ x, z }: { x: number; z: number }): Cell {
  const clamp = (value: number, count: number) => Math.min(count - 1, Math.max(0, Math.floor(value)))
  return { col: clamp(x + COLS / 2, COLS), row: clamp(z + ROWS / 2, ROWS) }
}

export function isSameCell(a: Cell, b: Cell): boolean {
  return a.col === b.col && a.row === b.row
}

export const CELLS: Cell[] = Array.from({ length: COLS * ROWS }, (_, i) => ({
  col: i % COLS,
  row: Math.floor(i / COLS),
}))
