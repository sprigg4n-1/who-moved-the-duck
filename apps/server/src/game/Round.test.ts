import type { Cell, ItemId, Placement } from '@duck/shared'
import { beforeEach, describe, expect, it } from 'vitest'
import { Round } from './Round.ts'

const PLAYERS = ['a', 'b', 'c', 'd', 'e', 'f']
const FREE: Cell[] = [0, 1, 2, 3, 4, 5].map((col) => ({ col, row: 3 }))
const actual: Placement = { ball: { col: 0, row: 0 } }

let round: Round
const view = () => {
  const state = round.viewFor('a', 0)
  if (state.phase !== 'rebuild') throw new Error(state.phase)
  return state
}
const put = (player: string, item: ItemId, cell: Cell) =>
  round.hold(player, item) && round.place(player, cell)

beforeEach(() => {
  round = new Round(PLAYERS, actual, (list) => list)
  round.nextPhase()
})

describe('Round', () => {
  it('роздає всі чотири боки, а зайві гравці ділять їх', () => {
    expect(Object.values(view().sides)).toEqual(['north', 'east', 'south', 'west', 'north', 'east'])
  })

  it('не дає рухати предмети під час погляду', () => {
    const early = new Round(PLAYERS, actual, (list) => list)
    expect(early.hold('a', 'duck')).toBe(false)
  })

  it('гравець тримає лише один предмет', () => {
    round.hold('a', 'duck')
    round.hold('a', 'cake')
    expect(view().heldBy).toEqual({ cake: 'a' })
  })

  it('не ставить на шафу, у зайняту клітинку й без предмета в руках', () => {
    expect(round.place('a', FREE[0])).toBe(false)
    expect(put('a', 'duck', { col: 2, row: 0 })).toBe(false)
    expect(put('a', 'duck', FREE[0])).toBe(true)
    expect(put('b', 'cake', FREE[0])).toBe(false)
  })

  it('не пускає сьомий предмет, навіть якщо його взяли раніше', () => {
    const items: ItemId[] = ['ball', 'basket', 'bucket', 'cactus', 'cake']
    items.forEach((item, i) => put('a', item, FREE[i]))
    round.hold('b', 'duck')
    put('a', 'pie', FREE[5])
    expect(round.place('b', { col: 1, row: 1 })).toBe(false)
    expect(round.hold('c', 'vase')).toBe(false)
    expect(put('c', 'ball', { col: 1, row: 1 })).toBe(true)
  })

  it('прибраний предмет втрачає мітку', () => {
    put('a', 'duck', FREE[0])
    round.hold('b', 'duck')
    round.remove('b')
    expect(view()).toMatchObject({ placed: {}, movedBy: {}, heldBy: {} })
  })

  it('чекає «Готово» лише від тих, хто на зв’язку', () => {
    round.setDone('a', true)
    expect(round.isEveryoneDone(['a', 'b'])).toBe(false)
    expect(round.isEveryoneDone(['a'])).toBe(true)
    expect(round.isEveryoneDone([])).toBe(false)
  })
})
