import {
  type Cell,
  getSpotCells,
  isFree,
  type ItemId,
  type Place,
  type Placement,
  SIDES,
  type Trick,
} from '@duck/shared'
import { getVisibleShare, ITEM_SIZE } from '../scenes/visibility.ts'

/** Хід злодія і наскільки він непомітний: від 0 до 1, більше - підступніше. */
export type BotOption = { trick: Trick; sneak: number }

/** Як часто злодій нічого не робить і як часто лише вдає, що зробив. */
const NOTHING_CHANCE = 0.08
const BLUFF_CHANCE = 0.08

const bulk = (item: ItemId) => ITEM_SIZE[item].radius * ITEM_SIZE[item].height
const BULKS = Object.keys(ITEM_SIZE).map((item) => bulk(item as ItemId))
const MIN_BULK = Math.min(...BULKS)
const BULK_RANGE = Math.max(...BULKS) - MIN_BULK

/** Маленький предмет помітити важче: 1 - найменший, 0 - найбільший. */
const smallness = (item: ItemId) => 1 - (bulk(item) - MIN_BULK) / BULK_RANGE

/** Клітинки поруч - майже непомітно. Перенести з полиці на підлогу - далеко. */
function distance(a: Cell, b: Cell): number {
  const shelfStep = (a.shelf === undefined) === (b.shelf === undefined) ? 0 : 1
  return Math.hypot(a.col - b.col, a.row - b.row) + shelfStep
}

const nearness = (a: Cell, b: Cell) => 1 / (1 + distance(a, b))

/** Усі ходи, які злодій може зробити в цій кімнаті. Дістає він усюди. */
export function listBotOptions(place: Place, items: ItemId[], actual: Placement): BotOption[] {
  const seen = new Map<string, number>()
  /** Наскільки сховано предмет у цій клітинці: 1 - не видно ні з якого боку. */
  const hidden = (item: ItemId, cell: Cell) => {
    const key = `${item}:${cell.col}:${cell.row}:${cell.shelf ?? '-'}`
    if (!seen.has(key)) seen.set(key, Math.max(...SIDES.map((side) => getVisibleShare(place, item, cell, side))))
    return 1 - seen.get(key)!
  }
  const inRoom = Object.entries(actual) as [ItemId, Cell][]
  const free = getSpotCells(place).filter((cell) => isFree(actual, cell))
  const extras = items.filter((item) => !actual[item])
  const options: BotOption[] = []

  for (const [item, from] of inRoom) {
    options.push({
      trick: { kind: 'change', item, from, to: null },
      sneak: 0.6 * smallness(item) + 0.3 * hidden(item, from),
    })
    for (const to of free) {
      options.push({
        trick: { kind: 'change', item, from, to },
        sneak: 0.4 * smallness(item) + 0.4 * nearness(from, to) + 0.2 * hidden(item, to),
      })
    }
  }
  for (const item of extras) {
    for (const to of free) {
      options.push({
        trick: { kind: 'change', item, from: null, to },
        sneak: 0.5 * smallness(item) + 0.4 * hidden(item, to),
      })
    }
  }
  for (const [index, [a, cellA]] of inRoom.entries()) {
    for (const [b, cellB] of inRoom.slice(index + 1)) {
      const alike = 1 - Math.abs(bulk(a) - bulk(b)) / BULK_RANGE
      options.push({
        trick: { kind: 'swap', items: [a, b] },
        sneak: 0.5 * alike + 0.3 * nearness(cellA, cellB) + 0.1 * (smallness(a) + smallness(b)),
      })
    }
  }
  return options
}

/**
 * Обирає хід зі списку. Легкий злодій (cunning 0) бере будь-який, хитрий -
 * переважно з найпідступніших. null - нічого не зробив.
 */
export function pickBotTrick(options: BotOption[], cunning: number, random: () => number): Trick | null {
  const chance = random()
  if (chance < NOTHING_CHANCE) return null
  if (chance < NOTHING_CHANCE + BLUFF_CHANCE) return { kind: 'bluff' }
  const sorted = [...options].sort((a, b) => b.sneak - a.sneak)
  // Що вищий степінь, то частіше випадає початок списку, тобто найпідступніші ходи.
  const index = Math.floor(random() ** (1 + 4 * cunning) * sorted.length)
  return sorted[Math.min(index, sorted.length - 1)]?.trick ?? null
}

/** Хід злодія в соло для цієї кімнати. */
export function planBotTrick(
  place: Place,
  items: ItemId[],
  actual: Placement,
  cunning: number,
  random: () => number = Math.random,
): Trick | null {
  return pickBotTrick(listBotOptions(place, items, actual), cunning, random)
}
