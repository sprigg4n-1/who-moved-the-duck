/** Предмети всіх місць. Набір кожного місця - у places.ts. */
export const ITEM_IDS = [
  'ball',
  'basket',
  'book',
  'broom',
  'bucket',
  'cactus',
  'cake',
  'cane',
  'cat',
  'chicken',
  'crab',
  'crown',
  'cup',
  'dog',
  'duck',
  'flashlight',
  'globe',
  'guitar',
  'hat',
  'helmet',
  'lamp',
  'lobster',
  'mask',
  'melon',
  'mirror',
  'mop',
  'penguin',
  'phone',
  'pie',
  'pizza',
  'radio',
  'sandwich',
  'snowman',
  'suitcase',
  'teapot',
  'umbrella',
  'vase',
  'violin',
  'watermelon',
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

/** Чи поставлено вже стільки предметів, скільки було в кімнаті. */
export function isFull(placed: Placement, max = MAX_PLACED): boolean {
  return Object.keys(placed).length >= max
}
