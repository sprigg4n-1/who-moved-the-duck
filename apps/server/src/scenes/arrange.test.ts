import { getShelfCells, type ItemId, MAX_PLACED, type Placement, PLACE_IDS, PLACES, type Side, SIDES } from '@duck/shared'
import { describe, expect, it } from 'vitest'
import { arrange, isGoodRoom } from './arrange.ts'
import { getVisibleItems, getVisibleShare } from './visibility.ts'

const { apartment, cafe, museum } = PLACES
const SHELF_CELLS = getShelfCells(apartment)

describe.each(PLACE_IDS)('arrange: %s', (id) => {
  const getRoom = () => arrange(id, 8).placement

  it('щоразу складає хорошу кімнату з 6 предметів на різних клітинках', () => {
    for (let i = 0; i < 30; i++) {
      const placement = getRoom()
      const cells = Object.values(placement).map(({ col, row, shelf }) => `${col}-${row}-${shelf}`)
      expect(Object.keys(placement)).toHaveLength(MAX_PLACED)
      expect(new Set(cells).size).toBe(MAX_PLACED)
      expect(isGoodRoom(PLACES[id], placement)).toBe(true)
    }
  })

  it.each([4, 8])('додає до набору зайвих: %i, і порядок не видає справжніх', (extraItems) => {
    const { placement, items } = arrange(id, extraItems)
    expect(new Set(items).size).toBe(MAX_PLACED + extraItems)
    expect(items).toEqual(expect.arrayContaining(Object.keys(placement)))
    expect(items).toEqual(PLACES[id].items.filter((item) => items.includes(item)))
  })

  it('обирає різні предмети', () => {
    const items = new Set<string>()
    for (let i = 0; i < 20; i++) for (const id of Object.keys(getRoom())) items.add(id)
    expect(items.size).toBeGreaterThan(MAX_PLACED)
  })
})

describe('видимість', () => {
  it('предмет на столі видно звідусіль', () => {
    for (const side of SIDES) {
      expect(getVisibleShare(apartment, 'cake', { col: 0, row: 1 }, side)).toBeGreaterThan(0.9)
    }
  })

  it('шафа затуляє з півночі те, що стоїть за нею', () => {
    const cell = { col: 2, row: 1 }
    expect(getVisibleShare(apartment, 'pie', cell, 'north')).toBeLessThan(0.5)
    expect(getVisibleShare(apartment, 'pie', cell, 'south')).toBeGreaterThan(0.9)
  })

  it('не віддає предмети, яких з цього боку не видно зовсім', () => {
    const everything: [ItemId, Placement[ItemId]][] = [['ball', { col: 2, row: 0 }]]
    expect(getVisibleItems(apartment, Object.fromEntries(everything), 'north', true)).toEqual({})
  })

  it('у шафі буває від 0 до 2 предметів', () => {
    const counts = new Set<number>()
    for (let i = 0; i < 40; i++) {
      counts.add(Object.values(arrange('apartment', 8).placement).filter(({ shelf }) => shelf !== undefined).length)
    }
    expect([...counts].sort()).toEqual([0, 1, 2])
  })

  it('полиці видно добре з півдня, збоку - далеку половину, а з півночі нічого', () => {
    for (const cell of SHELF_CELLS) {
      const seen = (side: Side) => getVisibleShare(apartment, 'duck', cell, side)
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
    expect(getVisibleItems(apartment, room, 'south', false)).toEqual({ cake: room.cake })
    expect(getVisibleItems(apartment, room, 'south', true)).toEqual(room)
  })

  it('стелаж у кафе без дверцят: його вміст видно одразу, але не з півночі', () => {
    const room: Placement = { crab: getShelfCells(cafe)[0] }
    expect(getVisibleItems(cafe, room, 'south', false)).toEqual(room)
    expect(getVisibleItems(cafe, room, 'north', false)).toEqual({})
  })

  it('стійка в кафе ховає низькі предмети за собою', () => {
    const behind = { col: 2, row: 1 }
    expect(getVisibleShare(cafe, 'book', behind, 'south')).toBe(0)
    expect(getVisibleShare(cafe, 'book', behind, 'north')).toBeGreaterThan(0.9)
  })

  it('вітрина в музеї скляна: її вміст видно з усіх боків', () => {
    for (const cell of getShelfCells(museum)) {
      for (const side of SIDES) {
        expect(getVisibleShare(museum, 'crown', cell, side)).toBeGreaterThan(0.5)
      }
    }
  })

  it('стенд у музеї ховає східну половину від заходу й навпаки', () => {
    expect(getVisibleShare(museum, 'pizza', { col: 3, row: 2 }, 'west')).toBeLessThan(0.5)
    expect(getVisibleShare(museum, 'pizza', { col: 3, row: 2 }, 'east')).toBeGreaterThan(0.9)
    expect(getVisibleShare(museum, 'pizza', { col: 2, row: 3 }, 'east')).toBeLessThan(0.5)
  })
})
