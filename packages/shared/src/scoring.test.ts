import { describe, expect, it } from 'vitest'
import { getCorrectItems, getTopSuspect, getWinner } from './scoring.ts'
import type { Placement } from './types.ts'

// Вигадана розстановка. Справжні лежать лише на сервері.
const actual: Placement = {
  ball: { col: 0, row: 0 },
  basket: { col: 1, row: 0 },
  lamp: { col: 2, row: 0 },
  penguin: { col: 3, row: 0 },
  pie: { col: 4, row: 0 },
  vase: { col: 5, row: 0 },
}

describe('getCorrectItems', () => {
  it('рахує всі предмети, коли все на місці', () => {
    expect(getCorrectItems({ ...actual }, actual)).toHaveLength(6)
  })

  it('нічого не рахує в порожній кімнаті', () => {
    expect(getCorrectItems({}, actual)).toEqual([])
  })

  it('не рахує предмет, якщо збігається лише стовпчик або лише рядок', () => {
    const placed: Placement = { ball: { col: 0, row: 1 }, basket: { col: 2, row: 0 } }
    expect(getCorrectItems(placed, actual)).toEqual([])
  })

  it('не рахує предмети, переплутані місцями', () => {
    const placed: Placement = { ...actual, ball: actual.basket, basket: actual.ball }
    expect(getCorrectItems(placed, actual)).toEqual(['lamp', 'penguin', 'pie', 'vase'])
  })

  it('не рахує зайвий предмет на правильній клітинці', () => {
    expect(getCorrectItems({ duck: actual.ball }, actual)).toEqual([])
  })

  it('зайвий предмет не віднімає правильних', () => {
    const placed: Placement = { ball: actual.ball, duck: { col: 3, row: 3 } }
    expect(getCorrectItems(placed, actual)).toEqual(['ball'])
  })
})

describe('getWinner', () => {
  it.each([
    { correctCount: 6, thiefCaught: false, winner: 'team' },
    { correctCount: 4, thiefCaught: false, winner: 'team' },
    { correctCount: 3, thiefCaught: false, winner: 'thief' },
    { correctCount: 0, thiefCaught: false, winner: 'thief' },
    { correctCount: 3, thiefCaught: true, winner: 'team' },
    { correctCount: 0, thiefCaught: true, winner: 'team' },
  ])('правильних $correctCount, злодія викрито: $thiefCaught -> $winner', ({ winner, ...round }) => {
    expect(getWinner(round)).toBe(winner)
  })
})

describe('getTopSuspect', () => {
  it('називає того, хто набрав найбільше голосів', () => {
    expect(getTopSuspect({ a: 'b', b: 'c', c: 'b', d: 'a' })).toBe('b')
  })

  it('вистачає одного голосу, якщо решта не голосувала', () => {
    expect(getTopSuspect({ a: 'b' })).toBe('b')
  })

  it('нікого не називає, коли перше місце поділили', () => {
    expect(getTopSuspect({ a: 'b', b: 'a' })).toBeNull()
    expect(getTopSuspect({ a: 'b', b: 'a', c: 'b', d: 'a', e: 'c' })).toBeNull()
  })

  it('нікого не називає, коли ніхто не голосував', () => {
    expect(getTopSuspect({})).toBeNull()
  })
})
