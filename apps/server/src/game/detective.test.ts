import { type Cell, type ItemId, PLACES, type Placement, type RoundState } from '@duck/shared'
import { beforeEach, describe, expect, it } from 'vitest'
import { Game, type Participant } from './Game.ts'

// Без перемішування злодій - перший (a), детектив - останній з решти (e).
const five = (avatars: Participant['avatar'][]) =>
  ['a', 'b', 'c', 'd', 'e'].map((id, i): Participant => ({ id, name: id, avatar: avatars[i] }))
const PLAYERS = five(['cat', 'cat', 'bear', 'bear', 'mouse'])
const room: Placement = { ball: { col: 1, row: 1 }, cake: { col: 1, row: 4 } }
const near: Cell = { col: 4, row: 1 }
const arrange = () => ({ placeId: 'apartment' as const, placement: room, items: [...PLACES.apartment.items] })

let game: Game
const view = <P extends RoundState['phase']>(player: string, phase: P) => {
  const state = game.viewFor(player, 0)
  if (state.phase !== phase) throw new Error(state.phase)
  return state as Extract<RoundState, { phase: P }>
}
const until = (phase: Game['phase']) => {
  while (game.phase !== phase) game.nextPhase()
}

beforeEach(() => {
  game = new Game(PLAYERS, arrange, (list) => list)
})

describe('детектив', () => {
  it('є лише від п’яти гравців, і що це він, бачать усі', () => {
    const four = new Game(PLAYERS.slice(0, 4), arrange, (list) => list)
    expect(PLAYERS.slice(0, 4).map(({ id }) => four.viewFor(id, 0))).not.toContainEqual(
      expect.objectContaining({ role: 'detective' }),
    )
    expect(view('e', 'role').role).toBe('detective')
    until('rebuild')
    expect(view('b', 'rebuild').players.find((player) => player.isDetective)?.id).toBe('e')
  })

  it('під час погляду не отримує з кімнати нічого, а шафу не відчиняє', () => {
    game.nextPhase()
    expect(game.openWardrobe('e')).toBe(false)
    expect(view('e', 'look')).toMatchObject({ visible: {}, footprint: null, desk: { checks: [] } })
    expect(view('b', 'look').desk).toBeNull()
    game.nextPhase()
    game.planTrick('a', { kind: 'change', item: 'ball', cell: near })
    game.nextPhase()
    expect(view('e', 'look')).toMatchObject({ isAgain: true, visible: {}, footprint: null })
  })

  it('не ставить предметів, але натискає «Готово» і голосує', () => {
    until('rebuild')
    expect(game.hold('e', 'duck')).toBe(false)
    game.setDone('e', true)
    expect(view('b', 'rebuild').done).toEqual(['e'])
    game.nextPhase()
    expect(game.vote('e', 'a')).toBe(true)
  })

  it('слід детектива не рахується: спільний з ним слід не видав би злодія', () => {
    // Жаба лишає незвичайний слід одна: сова-детектив пари їй не складає, тож слід змазаний.
    game = new Game(five(['cat', 'cat', 'bear', 'frog', 'owl']), arrange, (list) => list)
    until('dark')
    expect(view('b', 'dark').items.length).toBeGreaterThan(0)
    game.nextPhase()
    expect(view('b', 'rebuild').players.map(({ print }) => print).slice(0, 4)).toEqual([
      'small',
      'small',
      'smudged',
      'smudged',
    ])
    // І чужим слідом злодій не підставить детектива.
    game = new Game(five(['cat', 'mouse', 'bear', 'bear', 'cat']), arrange, (list) => list)
    until('dark')
    expect(view('a', 'dark').thiefTurn?.fakePrints).toEqual(['big'])
  })

  it('картка предмета каже, чи чіпав його злодій у цьому раунді', () => {
    until('dark')
    game.planTrick('a', { kind: 'change', item: 'ball', cell: near })
    until('rebuild')
    expect(game.check('b', { kind: 'item', item: 'ball' })).toBe(false)
    expect(game.check('e', { kind: 'item', item: 'ball' })).toBe(true)
    expect(view('e', 'rebuild').desk?.checks).toEqual([{ kind: 'item', round: 1, item: 'ball', wasTouched: true }])
    expect(view('b', 'rebuild').desk).toBeNull()
    // Друга картка того самого виду вже не відкривається, навіть з іншим предметом.
    expect(game.check('e', { kind: 'item', item: 'cake' })).toBe(false)
  })

  it('картка набору каже про два предмети, чи були вони в кімнаті, але не де', () => {
    until('vote')
    const items: ItemId[] = ['ball', 'duck']
    expect(game.check('e', { kind: 'set', items: ['ball', 'ball'] })).toBe(false)
    expect(game.check('e', { kind: 'set', items: ['ball', 'crab'] })).toBe(false)
    expect(game.check('e', { kind: 'set', items })).toBe(true)
    expect(view('e', 'vote').desk?.checks).toEqual([
      {
        kind: 'set',
        round: 1,
        items: [
          { item: 'ball', wasInRoom: true },
          { item: 'duck', wasInRoom: false },
        ],
      },
    ])
  })

  it('картки відкриваються лише під час відновлення й голосування, а розв’язка показує всі', () => {
    game.nextPhase()
    expect(game.check('e', { kind: 'item', item: 'ball' })).toBe(false)
    until('vote')
    game.check('e', { kind: 'item', item: 'cake' })
    for (const voter of ['b', 'c', 'd', 'e']) game.vote(voter, 'a')
    game.nextPhase()
    expect(view('b', 'reveal').checks).toEqual([{ kind: 'item', round: 1, item: 'cake', wasTouched: false }])
    expect(game.getRecord()).toMatchObject({ hasDetective: true, checks: [{ kind: 'item', round: 1 }] })
  })
})
