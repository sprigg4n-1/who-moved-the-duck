import { getSpotCells, isSameCell, type ItemId, MAX_PLACED, PLACE_IDS, PLACES, type Placement } from '@duck/shared'
import { describe, expect, it } from 'vitest'
import { arrangeSolo } from '../scenes/arrange.ts'
import { applyTrick } from '../scenes/tricks.ts'
import { listBotOptions, pickBotTrick, planBotTrick } from './bot.ts'
import { getSoloLevel } from './levels.ts'

/** Передбачувані «випадкові» числа, щоб тест не залежав від удачі. */
function seeded(seed: number) {
  let state = seed
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648
    return state / 2147483648
  }
}

describe('рівні соло', () => {
  it('з рівнем більше предметів, коротший погляд і хитріший злодій', () => {
    const first = getSoloLevel(1)
    const later = getSoloLevel(7)
    expect(first).toMatchObject({ items: 4, lookSeconds: 20, shelves: false, cunning: 0 })
    expect(later).toMatchObject({ items: MAX_PLACED, lookSeconds: 8, shelves: true, cunning: 1 })
    expect(getSoloLevel(30).lookSeconds).toBe(8)
  })

  it('розстановка має стільки предметів, скільки каже рівень, і шафу лише з 4-го', () => {
    for (const placeId of PLACE_IDS) {
      const early = arrangeSolo(placeId, getSoloLevel(1))
      expect(Object.keys(early.placement)).toHaveLength(4)
      expect(Object.values(early.placement).every((cell) => cell.shelf === undefined)).toBe(true)
      const late = arrangeSolo(placeId, getSoloLevel(7))
      expect(Object.keys(late.placement)).toHaveLength(MAX_PLACED)
      expect(late.items.length).toBeGreaterThan(MAX_PLACED)
    }
  })
})

describe('злодій-бот', () => {
  it('робить лише дозволені ходи', () => {
    const random = seeded(7)
    for (let game = 0; game < 30; game++) {
      const placeId = PLACE_IDS[game % PLACE_IDS.length]
      const place = PLACES[placeId]
      const { placement, items } = arrangeSolo(placeId, getSoloLevel(1 + (game % 8)))
      const trick = planBotTrick(place, items, placement, game % 2, random)
      if (!trick) continue
      const after: Placement = applyTrick(placement, trick)
      const cells = Object.values(after)
      // Як і в грі з друзями, злодій може підкинути сьомий: відновлювати однаково те, що було до темряви.
      expect(cells.length).toBeLessThanOrEqual(MAX_PLACED + 1)
      // Ніде два предмети в одній клітинці, і всі стоять там, де можна стояти.
      cells.forEach((cell, index) => {
        expect(getSpotCells(place).some((spot) => isSameCell(spot, cell))).toBe(true)
        expect(cells.slice(index + 1).some((other) => isSameCell(other, cell))).toBe(false)
      })
      for (const item of Object.keys(after) as ItemId[]) expect(items).toContain(item)
    }
  })

  it('хитрий злодій обирає помітно підступніші ходи', () => {
    const place = PLACES.apartment
    const { placement, items } = arrangeSolo('apartment', getSoloLevel(5))
    const options = listBotOptions(place, items, placement)
    const sneakOf = (cunning: number) => {
      const random = seeded(42)
      let sum = 0
      let count = 0
      for (let i = 0; i < 300; i++) {
        const trick = pickBotTrick(options, cunning, random)
        const option = options.find((one) => JSON.stringify(one.trick) === JSON.stringify(trick))
        if (!option) continue
        sum += option.sneak
        count += 1
      }
      return sum / count
    }
    expect(sneakOf(1)).toBeGreaterThan(sneakOf(0) + 0.1)
  })

  it('іноді нічого не робить або лише вдає', () => {
    const place = PLACES.cafe
    const { placement, items } = arrangeSolo('cafe', getSoloLevel(1))
    expect(planBotTrick(place, items, placement, 0, () => 0.01)).toBeNull()
    expect(planBotTrick(place, items, placement, 0, () => 0.1)).toEqual({ kind: 'bluff' })
  })
})
