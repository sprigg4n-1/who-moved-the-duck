/** Набір предметів квартири. Які з них справжні, знає лише сервер. */
export const ITEM_IDS = [
  'ball',
  'basket',
  'bucket',
  'cactus',
  'cake',
  'chicken',
  'duck',
  'guitar',
  'lamp',
  'penguin',
  'pie',
  'snowman',
  'vase',
  'violin',
] as const

export type ItemId = (typeof ITEM_IDS)[number]

/** Найбільше предметів, які можуть одночасно стояти в кімнаті. */
export const MAX_PLACED = 6

/** Полиця шафи: 0 - нижня, 1 - верхня. */
export type Shelf = 0 | 1

/**
 * Місце в кімнаті: col росте із заходу на схід, row - з півночі на південь.
 * shelf є лише в місць усередині шафи.
 */
export type Cell = { col: number; row: number; shelf?: Shelf }

export function isSameCell(a: Cell, b: Cell): boolean {
  return a.col === b.col && a.row === b.row && a.shelf === b.shelf
}

/** Розстановка: який предмет у якій клітинці. Чого немає в кімнаті, того немає і тут. */
export type Placement = Partial<Record<ItemId, Cell>>

/** Чи вільна клітинка. Чи є там на чому стояти, каже spotAt. */
export function isFree(placed: Placement, cell: Cell): boolean {
  return !Object.values(placed).some((taken) => isSameCell(taken, cell))
}

export function isFull(placed: Placement): boolean {
  return Object.keys(placed).length >= MAX_PLACED
}
