import { CELLS, cellToWorld, type Vec3 } from './grid.ts'
import { type Cell, type ItemId } from './types.ts'

// Місця: меблі, висоти й набори предметів. Потрібні обом: клієнт їх малює,
// а сервер перевіряє, куди можна ставити і що видно з кожного боку.
export const PLACE_IDS = ['apartment', 'cafe', 'museum'] as const

export type PlaceId = (typeof PLACE_IDS)[number]

/** Що можна обрати в лобі. random - щораунду інше місце, і заздалегідь його не знає ніхто. */
export const PLACE_CHOICES = [...PLACE_IDS, 'random'] as const

export type PlaceChoice = (typeof PLACE_CHOICES)[number]

/** Деталь меблів. Затуляє все, крім скла. kind - з чого вона, колір обирає клієнт. */
export type Solid = {
  kind: 'wood' | 'cushion' | 'frame' | 'counter' | 'marble' | 'stone' | 'panel' | 'cabinet' | 'glass'
  size: Vec3
  at: Vec3
}

/** Меблі, на які можна ставити предмети. */
type Surface = { cells: Cell[]; height: number; shiftZ?: number }

/**
 * Шафа, стелаж або вітрина: дві клітинки біля північної стіни, 2 полиці по 2 місця,
 * відчинена з півдня. x - середина.
 */
export type Cabinet = { cells: [Cell, Cell]; x: number; hasDoors: boolean; panels: Solid[] }

export type Place = {
  id: PlaceId
  items: readonly ItemId[]
  surfaces: Surface[]
  solids: Solid[]
  cabinet: Cabinet
}

/** Передній край шафи. */
export const CABINET_FRONT = -1.1

const SHELF_TOPS = [0.06, 1.02]
const SHELF_Z = -1.475

/** На полицях предмети менші, щоб уміщалися. */
const SHELF_SCALE = 0.75

/**
 * Порожниста: задня стінка, боки, дно, полиця й дах. У вітрини все, крім дна й
 * полиці, зі скла, тож її вміст видно з усіх боків.
 */
function createCabinet(cells: [Cell, Cell], look: 'doors' | 'open' | 'glass'): Cabinet {
  const x = (cellToWorld(cells[0]).x + cellToWorld(cells[1]).x) / 2
  const wall = look === 'glass' ? 'glass' : 'cabinet'
  const panel = (size: Vec3, [left, y, z]: Vec3, kind: Solid['kind'] = wall): Solid => ({
    kind,
    size,
    at: [x + left, y, z],
  })
  return {
    cells,
    x,
    hasDoors: look === 'doors',
    panels: [
      panel([1.78, 2, 0.05], [0, 1, -1.875]),
      panel([0.06, 2, 0.8], [-0.92, 1, -1.5]),
      panel([0.06, 2, 0.8], [0.92, 1, -1.5]),
      panel([1.78, 0.06, 0.75], [0, 0.03, SHELF_Z], 'cabinet'),
      panel([1.78, 0.06, 0.75], [0, 0.99, SHELF_Z], 'cabinet'),
      panel([1.78, 0.06, 0.75], [0, 1.97, SHELF_Z]),
    ],
  }
}

const APARTMENT: Place = {
  id: 'apartment',
  items: [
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
  ],
  surfaces: [
    { cells: [{ col: 0, row: 1 }, { col: 0, row: 2 }], height: 0.75 }, // стіл
    { cells: [{ col: 3, row: 2 }, { col: 4, row: 2 }], height: 0.4, shiftZ: -0.1 }, // диван
  ],
  solids: [
    // Ніжки столу надто тонкі, щоб щось затуляти.
    { kind: 'wood', size: [0.9, 0.1, 1.9], at: [-2.5, 0.7, 0] },
    { kind: 'cushion', size: [1.9, 0.4, 0.85], at: [1, 0.2, 0.5] },
    { kind: 'frame', size: [1.9, 0.5, 0.2], at: [1, 0.65, 0.825] },
    { kind: 'frame', size: [0.18, 0.25, 0.65], at: [0.14, 0.525, 0.4] },
    { kind: 'frame', size: [0.18, 0.25, 0.65], at: [1.86, 0.525, 0.4] },
  ],
  cabinet: createCabinet([{ col: 2, row: 0 }, { col: 3, row: 0 }], 'doors'),
}

/** Висока стійка ділить кімнату навпіл: за нею видно лише верхівки. */
const CAFE: Place = {
  id: 'cafe',
  items: [
    'book',
    'cane',
    'crab',
    'cup',
    'hat',
    'helmet',
    'lobster',
    'melon',
    'phone',
    'radio',
    'suitcase',
    'teapot',
    'umbrella',
    'watermelon',
  ],
  surfaces: [
    { cells: [1, 2, 3, 4].map((col) => ({ col, row: 2 })), height: 1.05 }, // стійка
    { cells: [{ col: 1, row: 0 }, { col: 0, row: 3 }], height: 0.75 }, // столики
  ],
  solids: [
    { kind: 'counter', size: [3.84, 0.95, 0.76], at: [0, 0.475, 0.5] },
    { kind: 'marble', size: [3.96, 0.1, 0.94], at: [0, 1, 0.5] },
    { kind: 'wood', size: [0.86, 0.08, 0.86], at: [-1.5, 0.71, -1.5] },
    { kind: 'wood', size: [0.86, 0.08, 0.86], at: [-2.5, 0.71, 1.5] },
  ],
  cabinet: createCabinet([{ col: 4, row: 0 }, { col: 5, row: 0 }], 'open'),
}

/** Скляна вітрина нічого не ховає, зате високий стенд ділить зал на схід і захід. */
const MUSEUM: Place = {
  id: 'museum',
  items: [
    'ball',
    'broom',
    'cat',
    'crown',
    'dog',
    'flashlight',
    'globe',
    'helmet',
    'mask',
    'mirror',
    'mop',
    'pizza',
    'sandwich',
    'vase',
  ],
  surfaces: [
    { cells: [{ col: 4, row: 1 }], height: 1.2 }, // постамент
    { cells: [{ col: 1, row: 2 }, { col: 2, row: 2 }], height: 0.45 }, // лава
  ],
  solids: [
    { kind: 'stone', size: [0.96, 0.16, 0.96], at: [1.5, 0.08, -0.5] },
    { kind: 'stone', size: [0.78, 0.94, 0.78], at: [1.5, 0.63, -0.5] },
    { kind: 'stone', size: [0.96, 0.1, 0.96], at: [1.5, 1.15, -0.5] },
    { kind: 'cushion', size: [1.9, 0.12, 0.8], at: [-1, 0.39, 0.5] },
    // Стенд із картинами стоїть на межі клітинок, тому місця не займає.
    { kind: 'panel', size: [0.1, 1.8, 2.8], at: [0, 0.9, 0.5] },
  ],
  cabinet: createCabinet([{ col: 1, row: 0 }, { col: 2, row: 0 }], 'glass'),
}

export const PLACES: Record<PlaceId, Place> = { apartment: APARTMENT, cafe: CAFE, museum: MUSEUM }

const covers = (furniture: Cell[], { col, row }: Cell) =>
  furniture.some((cell) => cell.col === col && cell.row === row)

const findSurface = (place: Place, cell: Cell) =>
  place.surfaces.find(({ cells }) => covers(cells, cell))

export function isOnFurniture(place: Place, cell: Cell): boolean {
  return cell.shelf === undefined && findSurface(place, cell) !== undefined
}

/** Чи видно тут підлогу: немає жодних меблів. */
export function isFloor(place: Place, cell: Cell): boolean {
  return !findSurface(place, cell) && !covers(place.cabinet.cells, cell)
}

/**
 * Точка, на якій стоятиме предмет, або null, якщо сюди ставити не можна.
 * На шафу не можна: предмет там погано видно. А в шафі місця є, на полицях.
 */
export function spotAt(place: Place, cell: Cell): Vec3 | null {
  const { x, z } = cellToWorld(cell)
  const isInCabinet = covers(place.cabinet.cells, cell)
  if (cell.shelf !== undefined) return isInCabinet ? [x, SHELF_TOPS[cell.shelf], SHELF_Z] : null
  if (!covers(CELLS, cell) || isInCabinet) return null
  const surface = findSurface(place, cell)
  return surface ? [x, surface.height, z + (surface.shiftZ ?? 0)] : [x, 0, z]
}

export function scaleAt(cell: Cell): number {
  return cell.shelf === undefined ? 1 : SHELF_SCALE
}

export function getShelfCells({ cabinet }: Place): Cell[] {
  return cabinet.cells.flatMap(({ col, row }) => [
    { col, row, shelf: 0 as const },
    { col, row, shelf: 1 as const },
  ])
}

/** Усі місця, де може стояти предмет: підлога, меблі й полиці. */
export function getSpotCells(place: Place): Cell[] {
  return [...CELLS.filter((cell) => spotAt(place, cell)), ...getShelfCells(place)]
}
