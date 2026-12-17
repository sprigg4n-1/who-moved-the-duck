import { randomInt } from 'node:crypto'
import {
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

/** Де раунд і що там насправді стоїть. */
export type Scene = { placeId: PlaceId; placement: Placement }

/** Справжня розстановка нового раунду: 6 випадкових предметів із набору місця. */
export function arrange(placeId: PlaceId): Scene {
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
  return { placeId, placement }
}
