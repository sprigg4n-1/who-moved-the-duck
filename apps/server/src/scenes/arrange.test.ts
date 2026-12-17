import { type ItemId, MAX_PLACED, type Placement, SIDES } from '@duck/shared'
import { describe, expect, it } from 'vitest'
import { arrange, isGoodRoom } from './arrange.ts'
import { getVisibleItems, getVisibleShare } from './visibility.ts'

describe('arrange', () => {
  it('щоразу складає хорошу кімнату з 6 предметів на різних клітинках', () => {
    for (let i = 0; i < 30; i++) {
      const placement = arrange()
      const cells = Object.values(placement).map(({ col, row }) => `${col}-${row}`)
      expect(Object.keys(placement)).toHaveLength(MAX_PLACED)
      expect(new Set(cells).size).toBe(MAX_PLACED)
      expect(isGoodRoom(placement)).toBe(true)
    }
  })

  it('обирає різні предмети', () => {
    const items = new Set<string>()
    for (let i = 0; i < 20; i++) for (const id of Object.keys(arrange())) items.add(id)
    expect(items.size).toBeGreaterThan(MAX_PLACED)
  })
})

describe('видимість', () => {
  it('предмет на столі видно звідусіль', () => {
    for (const side of SIDES) {
      expect(getVisibleShare('cake', { col: 0, row: 1 }, side)).toBeGreaterThan(0.9)
    }
  })

  it('шафа затуляє з півночі те, що стоїть за нею', () => {
    const cell = { col: 2, row: 1 }
    expect(getVisibleShare('pie', cell, 'north')).toBeLessThan(0.5)
    expect(getVisibleShare('pie', cell, 'south')).toBeGreaterThan(0.9)
  })

  it('не віддає предмети, яких з цього боку не видно зовсім', () => {
    const everything: [ItemId, Placement[ItemId]][] = [['ball', { col: 2, row: 0 }]]
    expect(getVisibleItems(Object.fromEntries(everything), 'north')).toEqual({})
  })
})
