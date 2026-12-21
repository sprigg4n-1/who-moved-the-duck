import { type Cell, type ItemId, PLACES, type Placement, type RoundState, SOLO_LIVES, type Trick } from '@duck/shared'
import { beforeEach, describe, expect, it } from 'vitest'
import { SoloGame } from './SoloGame.ts'

const SHELF: Cell = { col: 2, row: 0, shelf: 1 }
const actual: Placement = { ball: { col: 0, row: 3 }, duck: { col: 5, row: 3 }, cake: SHELF }
const scene = { placeId: 'apartment' as const, placement: actual, items: [...PLACES.apartment.items] }

let trick: Trick | null = null
let game: SoloGame

const view = () => game.view(0)
function roundOf<P extends RoundState['phase']>(phase: P): Extract<RoundState, { phase: P }> {
  const round = view().round
  if (round?.phase !== phase) throw new Error(round?.phase ?? 'result')
  return round as Extract<RoundState, { phase: P }>
}
const put = (item: ItemId, cell: Cell) => game.hold(item) && game.place(cell)
/** Від погляду до відновлення. */
const toRebuild = () => {
  while (game.phase !== 'rebuild') game.nextPhase()
}
const rebuildRight = () => {
  toRebuild()
  for (const [item, cell] of Object.entries(actual)) put(item as ItemId, cell)
  game.nextPhase()
}

beforeEach(() => {
  trick = null
  game = new SoloGame({ arrange: () => scene, playThief: () => trick })
})

describe('SoloGame', () => {
  it('у погляді видно всю кімнату, а шафу - лише відчинену', () => {
    const look = roundOf('look')
    expect(Object.keys(look.visible).sort()).toEqual(['ball', 'duck'])
    expect(game.openWardrobe()).toBe(true)
    expect(Object.keys(roundOf('look').visible).sort()).toEqual(['ball', 'cake', 'duck'])
  })

  it('у темряві розстановки не видно, а другий погляд буває лише після зміни', () => {
    game.nextPhase()
    expect(JSON.stringify(view())).not.toContain('"col"')
    game.nextPhase()
    expect(game.phase).toBe('rebuild')

    game = new SoloGame({ arrange: () => scene, playThief: () => trick })
    trick = { kind: 'change', item: 'ball', from: actual.ball!, to: null }
    game.nextPhase()
    game.nextPhase()
    const again = roundOf('look')
    expect(again.isAgain).toBe(true)
    expect(again.visible.ball).toBeUndefined()
  })

  it('усе правильно: серця лишаються, рахунок росте, далі новий рівень', () => {
    rebuildRight()
    expect(view()).toMatchObject({ lives: SOLO_LIVES, score: 3, round: null, result: { isPassed: true } })
    game.nextPhase()
    expect(view()).toMatchObject({ level: 2, result: null, round: { phase: 'look' } })
  })

  it('зайвий предмет замість справжнього - теж помилка', () => {
    toRebuild()
    put('ball', actual.ball!)
    put('duck', actual.duck!)
    put('guitar', { col: 0, row: 2 })
    game.nextPhase()
    expect(view()).toMatchObject({ lives: SOLO_LIVES - 1, score: 2, result: { isPassed: false } })
  })

  it('поставити можна стільки предметів, скільки було в кімнаті', () => {
    toRebuild()
    expect(roundOf('rebuild').maxPlaced).toBe(3)
    for (const [item, cell] of Object.entries(actual)) put(item as ItemId, cell)
    expect(game.hold('guitar')).toBe(false)
    expect(game.hold('ball')).toBe(true)
  })

  it('без сердець гра закінчена і далі не йде', () => {
    for (let round = 0; round < SOLO_LIVES; round++) {
      toRebuild()
      game.nextPhase()
      if (round < SOLO_LIVES - 1) game.nextPhase()
    }
    expect(view()).toMatchObject({ lives: 0, isOver: true })
    game.nextPhase()
    expect(game.phase).toBe('result')
  })

  it('не дає рухати предмети поза відновленням і ставити в зайняту клітинку', () => {
    expect(game.hold('ball')).toBe(false)
    toRebuild()
    expect(put('ball', { col: 0, row: 0 })).toBe(true)
    expect(put('duck', { col: 0, row: 0 })).toBe(false)
    expect(roundOf('rebuild').heldBy).toEqual({ duck: 'solo' })
  })
})
