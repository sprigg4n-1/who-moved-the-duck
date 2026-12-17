import { type ItemId, MAX_PLACED, type Placement, SHELF_CELLS, type Side, SIDES } from '@duck/shared'
import { describe, expect, it } from 'vitest'
import { arrange, isGoodRoom } from './arrange.ts'
import { getVisibleItems, getVisibleShare } from './visibility.ts'

describe('arrange', () => {
  it('щоразу складає хорошу кімнату з 6 предметів на різних клітинках', () => {
    for (let i = 0; i < 30; i++) {
      const placement = arrange()
      const cells = Object.values(placement).map(({ col, row, shelf }) => `${col}-${row}-${shelf}`)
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
    expect(getVisibleItems(Object.fromEntries(everything), 'north', true)).toEqual({})
  })

  it('у шафі буває від 0 до 2 предметів', () => {
    const counts = new Set<number>()
    for (let i = 0; i < 40; i++) {
      counts.add(Object.values(arrange()).filter(({ shelf }) => shelf !== undefined).length)
    }
    expect([...counts].sort()).toEqual([0, 1, 2])
  })

  it('полиці видно добре з півдня, збоку - далеку половину, а з півночі нічого', () => {
    for (const cell of SHELF_CELLS) {
      const seen = (side: Side) => getVisibleShare('duck', cell, side)
      const [far, near]: Side[] = cell.col === 2 ? ['east', 'west'] : ['west', 'east']
      expect(seen('south')).toBeGreaterThan(0.9)
      expect(seen(far)).toBeGreaterThan(0.9)
      expect(seen(near)).toBeLessThan(0.5)
      expect(seen(near)).toBeGreaterThan(0)
      expect(seen('north')).toBe(0)
    }
  })

  it('вміст зачиненої шафи не віддає нікому', () => {
    const room: Placement = { duck: SHELF_CELLS[0], cake: { col: 2, row: 3 } }
    expect(getVisibleItems(room, 'south', false)).toEqual({ cake: room.cake })
    expect(getVisibleItems(room, 'south', true)).toEqual(room)
  })
})
