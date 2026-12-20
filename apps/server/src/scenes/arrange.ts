import { randomInt } from 'node:crypto'
import {
  type Cell,
  CELLS,
  getShelfCells,
  isOnFurniture,
  type ItemId,
  MAX_PLACED,
  type Place,
  type PlaceId,
  type Placement,
  PLACES,
  SIDES,
  spotAt,
} from '@duck/shared'
import { getVisibleShare } from './visibility.ts'

/** Від цієї частки вважаємо, що предмет видно добре. */
const WELL_SEEN = 0.5
const MIN_HIDDEN = 2
const MIN_SEEN_PER_SIDE = 3
const MAX_TRIES = 500
/** Найбільше предметів у шафі. Буває й порожня: відчиняти її - ризик змарнувати час. */
const MAX_IN_WARDROBE = 2

function pickRandom<T>(list: readonly T[], count: number): T[] {
  const pool = [...list]
  return Array.from({ length: count }, () => pool.splice(randomInt(pool.length), 1)[0])
}

/** Правила хорошої кімнати з плану дизайну, розділ 7. */
export function isGoodRoom(place: Place, placement: Placement): boolean {
  const items = Object.keys(placement) as ItemId[]
  const seenFrom = items.map((item) =>
    SIDES.filter((side) => getVisibleShare(place, item, placement[item]!, side) >= WELL_SEEN),
  )
  const hidden = seenFrom.filter((sides) => sides.length < SIDES.length).length
  const isSeenByAll = SIDES.every(
    (side) => seenFrom.filter((sides) => sides.includes(side)).length >= MIN_SEEN_PER_SIDE,
  )
  return (
    hidden >= MIN_HIDDEN &&
    isSeenByAll &&
    seenFrom.every((sides) => sides.length > 0) &&
    Object.values(placement).some((cell) => isOnFurniture(place, cell))
  )
}

/** Де раунд, що там насправді стоїть і з чого гравці обирають. */
export type Scene = { placeId: PlaceId; placement: Placement; items: ItemId[] }

/** Справжні предмети разом із зайвими. Порядок - як у місця, щоб він не видав справжніх. */
function pickItems(place: Place, placement: Placement, extraItems: number): ItemId[] {
  const extra = pickRandom(
    place.items.filter((id) => !placement[id]),
    extraItems,
  )
  return place.items.filter((id) => placement[id] || extra.includes(id))
}

/** Справжня розстановка нового раунду: 6 випадкових предметів із набору місця. */
export function arrange(placeId: PlaceId, extraItems: number): Scene {
  const place = PLACES[placeId]
  const cells = CELLS.filter((cell) => spotAt(place, cell))
  const inWardrobe = randomInt(MAX_IN_WARDROBE + 1)
  let placement: Placement = {}
  for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
    const spots = [
      ...pickRandom(getShelfCells(place), inWardrobe),
      ...pickRandom(cells, MAX_PLACED - inWardrobe),
    ]
    placement = Object.fromEntries(pickRandom(place.items, MAX_PLACED).map((id, i) => [id, spots[i]]))
    if (isGoodRoom(place, placement)) break
  }
  return { placeId, placement, items: pickItems(place, placement, extraItems) }
}

/** Скільки предметів і чи бувають вони в шафі: це росте з рівнем соло. */
export type SoloSceneSize = { items: number; shelves: boolean; extraItems: number }

/**
 * Розстановка для соло. Гравець бачить кімнату з усіх боків, тож правила боків
 * тут ні до чого. Але кожен предмет мусить бути добре видно хоча б звідкись.
 */
export function arrangeSolo(placeId: PlaceId, { items: count, shelves, extraItems }: SoloSceneSize): Scene {
  const place = PLACES[placeId]
  const cells = CELLS.filter((cell) => spotAt(place, cell))
  const isSeen = (item: ItemId, cell: Cell) =>
    SIDES.some((side) => getVisibleShare(place, item, cell, side) >= WELL_SEEN)
  let placement: Placement = {}
  for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
    const inWardrobe = shelves ? randomInt(MAX_IN_WARDROBE + 1) : 0
    const spots = [...pickRandom(getShelfCells(place), inWardrobe), ...pickRandom(cells, count - inWardrobe)]
    placement = Object.fromEntries(pickRandom(place.items, count).map((id, i) => [id, spots[i]]))
    const entries = Object.entries(placement) as [ItemId, Cell][]
    if (entries.every(([item, cell]) => isSeen(item, cell))) break
  }
  return { placeId, placement, items: pickItems(place, placement, extraItems) }
}
