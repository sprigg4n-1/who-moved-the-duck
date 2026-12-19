import { type Cell, type ItemId, type Placement, PLACES, type RoundState } from '@duck/shared'
import { beforeEach, describe, expect, it } from 'vitest'
import { Game, type Participant } from './Game.ts'

// Без перемішування злодій - перший, тобто a.
const PLAYERS = ['a', 'b', 'c', 'd', 'e', 'f'].map(
  (id): Participant => ({ id, name: id, avatar: 'cat' }),
)
const FREE: Cell[] = [0, 1, 2, 3, 4, 5].map((col) => ({ col, row: 3 }))
const actual: Placement = { ball: { col: 0, row: 0 } }

const inApartment = (placement: Placement) => () => ({ placeId: 'apartment' as const, placement, items: [...PLACES.apartment.items] })

let round: Game
const view = () => {
  const state = round.viewFor('a', 0)
  if (state.phase !== 'rebuild') throw new Error(state.phase)
  return state
}
const change = (item: ItemId | null, cell: Cell | null) => ({ kind: 'change', item, cell }) as const
const put = (player: string, item: ItemId, cell: Cell) =>
  round.hold(player, item) && round.place(player, cell)

beforeEach(() => {
  round = new Game(PLAYERS, inApartment(actual), (list) => list)
  // Роль, погляд, темрява. Злодій нічого не змінив, тож другого погляду немає.
  for (let i = 0; i < 3; i++) round.nextPhase()
})

describe('Game', () => {
  it('роздає всі чотири боки, а зайві гравці ділять їх. Детектив бока не забирає', () => {
    // Без перемішування детектив - останній, тобто f.
    expect(view().players.map((player) => player.side).slice(0, 5)).toEqual([
      'north',
      'east',
      'south',
      'west',
      'north',
    ])
    expect(view().players.map((player) => player.isDetective)).toEqual([false, false, false, false, false, true])
  })

  it('не дає рухати предмети під час погляду', () => {
    const early = new Game(PLAYERS, inApartment(actual), (list) => list)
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

  it('предмет з іншого місця взяти не можна', () => {
    expect(round.hold('a', 'crab')).toBe(false)
    expect(round.hold('a', 'duck')).toBe(true)
  })

  it('предмета поза набором раунду взяти не можна, і в наборі його не видно', () => {
    const items: ItemId[] = ['ball', 'cake', 'duck']
    round = new Game(PLAYERS, () => ({ ...inApartment(actual)(), items }), (list) => list)
    for (let i = 0; i < 3; i++) round.nextPhase()
    expect(view().items).toEqual(items)
    expect(round.hold('a', 'pie')).toBe(false)
    expect(round.hold('a', 'cake')).toBe(true)
  })

  it('прибраний предмет втрачає мітку', () => {
    put('a', 'duck', FREE[0])
    round.hold('b', 'duck')
    round.remove('b')
    expect(view()).toMatchObject({ placed: {}, movedBy: {}, heldBy: {} })
  })

  it('чекає «Готово» лише від тих, хто на зв’язку', () => {
    round.setDone('a', true)
    expect(round.isEveryoneFinished(['a', 'b'])).toBe(false)
    expect(round.isEveryoneFinished(['a'])).toBe(true)
    expect(round.isEveryoneFinished([])).toBe(false)
  })
})

describe('шафа', () => {
  const room: Placement = { duck: { col: 2, row: 0, shelf: 1 }, ball: { col: 1, row: 3 } }
  const look = (id: string) => {
    const state = round.viewFor(id, 0)
    if (state.phase !== 'look') throw new Error(state.phase)
    return state.visible
  }

  beforeEach(() => {
    round = new Game(PLAYERS, inApartment(room), (list) => list)
    round.nextPhase()
  })

  it('вміст отримує лише той, хто її відчинив і стоїть не з півночі', () => {
    // c - південь, a - північ, d - захід.
    expect(look('c')).toEqual({ ball: room.ball })
    expect(round.openWardrobe('c')).toBe(true)
    expect(look('c')).toEqual(room)
    expect(look('d')).not.toHaveProperty('duck')
    round.openWardrobe('a')
    expect(look('a')).not.toHaveProperty('duck')
  })

  it('перед другим поглядом знову зачинена', () => {
    round.openWardrobe('c')
    round.nextPhase()
    expect(round.openWardrobe('c')).toBe(false)
    round.planTrick('a', { kind: 'bluff' })
    round.nextPhase()
    expect(look('c')).not.toHaveProperty('duck')
    round.openWardrobe('c')
    expect(look('c')).toHaveProperty('duck')
  })

  it('під час відновлення на кожну полицю стає один предмет', () => {
    for (let i = 0; i < 2; i++) round.nextPhase()
    expect(put('a', 'duck', { col: 2, row: 0, shelf: 1 })).toBe(true)
    expect(put('b', 'cake', { col: 2, row: 0, shelf: 1 })).toBe(false)
    expect(put('b', 'cake', { col: 2, row: 0, shelf: 0 })).toBe(true)
    expect(put('b', 'pie', { col: 1, row: 0, shelf: 0 })).toBe(false)
  })
})

describe('ролі та голосування', () => {
  const startVote = () => round.nextPhase()
  const reveal = () => {
    while (round.phase !== 'reveal') round.nextPhase()
    const state = round.viewFor('b', 0)
    if (state.phase !== 'reveal') throw new Error(state.phase)
    return state
  }

  it('злодій один, і свою роль бачить лише він сам', () => {
    const fresh = new Game(PLAYERS, inApartment(actual), (list) => list)
    const roles = PLAYERS.map(({ id }) => fresh.viewFor(id, 0))
    expect(roles[0]).toEqual({ phase: 'role', endsIn: 0, role: 'thief' })
    expect(roles[5]).toEqual({ phase: 'role', endsIn: 0, role: 'detective' })
    for (const state of roles.slice(1, 5)) {
      expect(state).toEqual({ phase: 'role', endsIn: 0, role: 'witness' })
    }
  })

  it('до розв’язки не видає ні злодія, ні чужих голосів', () => {
    expect(view()).not.toHaveProperty('thiefId')
    startVote()
    round.vote('b', 'a')
    const state = round.viewFor('c', 0)
    expect(state).toMatchObject({ voted: ['b'], myVote: null })
    expect(state).not.toHaveProperty('votes')
    expect(state).not.toHaveProperty('thiefId')
  })

  it('голос можна змінити, а за себе голосувати не можна', () => {
    startVote()
    expect(round.vote('b', 'b')).toBe(false)
    round.vote('b', 'c')
    round.vote('b', 'a')
    expect(round.viewFor('b', 0)).toMatchObject({ voted: ['b'], myVote: 'a' })
  })

  it('більше половини голосів викривають злодія, і гра закінчується одразу', () => {
    startVote()
    for (const voter of ['b', 'c', 'd', 'e']) round.vote(voter, 'a')
    round.nextPhase()
    expect(round.viewFor('b', 0)).toMatchObject({
      phase: 'reveal',
      winner: 'team',
      thiefId: 'a',
      isCaught: true,
    })
  })

  it('не викрили - перерва, яка нічого не видає, і новий раунд з тим самим злодієм', () => {
    put('a', 'duck', FREE[0])
    startVote()
    // Троє з шести - ще не більше половини.
    for (const voter of ['b', 'c', 'd']) round.vote(voter, 'a')
    round.nextPhase()
    expect(round.viewFor('b', 5)).toEqual({ phase: 'break', endsIn: 5, nextRound: 2 })
    round.nextPhase()
    expect(round.viewFor('b', 0)).toMatchObject({ phase: 'look', isAgain: false })
    round.nextPhase()
    expect(round.isThiefTurn('a')).toBe(true)
    round.nextPhase()
    expect(view()).toMatchObject({ placed: {}, movedBy: {}, done: [] })
    round.nextPhase()
    expect(round.viewFor('b', 0)).toMatchObject({ phase: 'vote', round: 2, votesNeeded: 4, voted: [] })
  })

  it('після третього раунду рахує предмети з усіх раундів', () => {
    const cells = [0, 1, 4, 5].map((col): Cell => ({ col, row: 0 }))
    const items: ItemId[] = ['ball', 'basket', 'bucket', 'cactus']
    const four: Placement = Object.fromEntries(items.map((item, i) => [item, cells[i]]))
    const play = (correct: number[]) => {
      round = new Game(PLAYERS, inApartment(four), (list) => list)
      for (const count of correct) {
        while (round.phase !== 'rebuild') round.nextPhase()
        items.slice(0, count).forEach((item, i) => put('b', item, cells[i]))
        startVote()
        round.nextPhase()
      }
      return reveal()
    }
    expect(play([4, 4, 4])).toMatchObject({
      winner: 'team',
      total: { correct: 12, possible: 12, needed: 12 },
      isCaught: false,
    })
    expect(reveal().rounds.map(({ correct }) => correct.length)).toEqual([4, 4, 4])
    expect(play([4, 4, 3])).toMatchObject({ winner: 'thief', total: { correct: 11 } })
  })

  it('після голосування проголосувати не можна', () => {
    startVote()
    reveal()
    expect(round.vote('b', 'a')).toBe(false)
  })

  it('вихід свідка скасовує його голос і голоси за нього', () => {
    startVote()
    round.vote('b', 'a')
    round.vote('c', 'b')
    round.removePlayer('b')
    expect(round.vote('d', 'b')).toBe(false)
    const state = round.viewFor('c', 0)
    expect(state).toMatchObject({ phase: 'vote', voted: [], votesNeeded: 3 })
    expect(reveal().players[1]).toMatchObject({ id: 'b', hasLeft: true })
  })

  it('вихід злодія закінчує раунд без переможця', () => {
    round.removePlayer('a')
    expect(round.viewFor('b', 0)).toMatchObject({ phase: 'reveal', winner: null, thiefId: 'a' })
  })

  it('вихід злодія вже в розв’язці нічого не міняє', () => {
    startVote()
    reveal()
    round.removePlayer('a')
    expect(round.viewFor('b', 0)).toMatchObject({ winner: 'thief' })
  })

  it('хто виходить у розв’язці, переможця вже не змінить', () => {
    const voteAndFinish = () => {
      while (round.phase !== 'vote') round.nextPhase()
      // Троє з шести: злодія не викрито, але з п'ятьох вистачило б.
      for (const voter of ['b', 'c', 'd']) round.vote(voter, 'a')
      round.nextPhase()
    }
    for (let i = 0; i < 3; i++) voteAndFinish()
    round.removePlayer('e')
    expect(reveal()).toMatchObject({ winner: 'thief', isCaught: false })
    expect(reveal().rounds).toHaveLength(3)
  })

  it('злодій вийшов посеред другого раунду: розв’язка показує обидва', () => {
    startVote()
    round.nextPhase()
    round.removePlayer('b')
    round.nextPhase()
    round.removePlayer('a')
    expect(reveal()).toMatchObject({ winner: null })
    expect(reveal().rounds).toHaveLength(2)
  })

  it('наодинці голосування пропускає', () => {
    const solo = new Game(PLAYERS.slice(0, 1), inApartment(actual), (list) => list)
    for (let i = 0; i < 4; i++) solo.nextPhase()
    expect(solo.phase).toBe('break')
  })
})

describe('темрява', () => {
  // Злодій a стоїть з півночі й дістає лише до рядів 0 та 1.
  const room: Placement = { ball: { col: 1, row: 1 }, cake: { col: 1, row: 3 } }
  const near: Cell = { col: 4, row: 1 }
  let dark: Game

  const startDark = (placement: Placement) => {
    const fresh = new Game(PLAYERS, inApartment(placement), (list) => list)
    fresh.nextPhase()
    fresh.nextPhase()
    return fresh
  }
  const view = <P extends RoundState['phase']>(player: string, phase: P) => {
    const state = dark.viewFor(player, 0)
    if (state.phase !== phase) throw new Error(state.phase)
    return state as Extract<RoundState, { phase: P }>
  }
  const finish = () => {
    while (dark.phase !== 'vote') dark.nextPhase()
    for (const voter of ['b', 'c', 'd', 'e']) dark.vote(voter, 'a')
    dark.nextPhase()
    return view('b', 'reveal').rounds[0]
  }

  beforeEach(() => {
    dark = startDark(room)
  })

  it('злодій переставляє предмет, але правильною лишається кімната до темряви', () => {
    expect(dark.planTrick('a', change('ball', near))).toBe(true)
    dark.nextPhase()
    expect(view('b', 'look')).toMatchObject({ isAgain: true, visible: { ball: near } })
    expect(finish()).toMatchObject({
      actual: room,
      trick: { item: 'ball', from: room.ball, to: near },
    })
  })

  it('злодій забирає предмет або підкидає зайвий', () => {
    expect(dark.planTrick('a', change('ball', null))).toBe(true)
    expect(view('a', 'dark').thiefTurn?.room).toEqual({ cake: room.cake })
    dark.cancelTrick('a')
    expect(dark.planTrick('a', change(null, near))).toBe(true)
    expect(Object.keys(view('a', 'dark').thiefTurn!.room)).toHaveLength(3)
    expect(finish().trick).toMatchObject({ from: null, to: near })
  })

  it('усю кімнату бачить лише злодій і лише в темряві', () => {
    // М'яч у шафі з півночі не видно. Злодій a та свідок e стоять там обоє.
    const hidden: Placement = { ball: { col: 2, row: 0 } }
    const look = new Game(PLAYERS, inApartment(hidden), (list) => list)
    look.nextPhase()
    expect(look.viewFor('a', 0)).toEqual({
      phase: 'look',
      placeId: 'apartment',
      endsIn: 0,
      side: 'north',
      visible: {},
      isAgain: false,
      footprint: null,
      desk: null,
    })
    dark = startDark(hidden)
    expect(view('a', 'dark').thiefTurn?.room).toEqual(hidden)
    expect(view('e', 'dark')).toEqual({
      phase: 'dark',
      placeId: 'apartment',
      side: 'north',
      items: PLACES.apartment.items,
      thiefTurn: null,
      desk: null,
    })
  })

  it('під час першого погляду злодій нічого не змінює', () => {
    const look = new Game(PLAYERS, inApartment(room), (list) => list)
    look.nextPhase()
    expect(look.planTrick('a', change('ball', null))).toBe(false)
  })

  it('зміна лише одна, але її можна скасувати', () => {
    dark.planTrick('a', change('ball', near))
    expect(dark.planTrick('a', change('ball', null))).toBe(false)
    expect(dark.cancelTrick('b')).toBe(false)
    expect(dark.cancelTrick('a')).toBe(true)
    expect(view('a', 'dark').thiefTurn).toMatchObject({ trick: null, footprint: null })
    expect(view('a', 'dark').thiefTurn?.room).toEqual(room)
    dark.planTrick('a', change('ball', near))
    dark.nextPhase()
    expect(dark.cancelTrick('a')).toBe(false)
  })

  it('не дістає до чужої половини, зайнятої клітинки й шафи', () => {
    expect(dark.planTrick('a', change('cake', null))).toBe(false)
    expect(dark.planTrick('a', change('ball', { col: 4, row: 3 }))).toBe(false)
    expect(dark.planTrick('a', change(null, { col: 1, row: 1 }))).toBe(false)
    expect(dark.planTrick('a', change(null, { col: 2, row: 0 }))).toBe(false)
    expect(dark.planTrick('a', change(null, null))).toBe(false)
  })

  it('свідок нічого не може змінити', () => {
    expect(dark.planTrick('b', change('ball', null))).toBe(false)
    expect(dark.isThiefTurn('b')).toBe(false)
  })

  it('під час відновлення всі знають лише те, що зміна була', () => {
    dark.planTrick('a', change('ball', near))
    dark.nextPhase()
    dark.nextPhase()
    expect(view('b', 'rebuild').wasChanged).toBe(true)
    expect(view('b', 'rebuild')).not.toHaveProperty('trick')
  })

  it('без зміни відновлення починається одразу', () => {
    dark.nextPhase()
    expect(view('b', 'rebuild').wasChanged).toBe(false)
    expect(finish().trick).toBeNull()
  })

  describe('сліди й обман', () => {
    // a - злодій із великими лапами, як і b. У c та d - маленькі.
    const avatars = ['bear', 'lion', 'cat', 'mouse'] as const
    const team = avatars.map((avatar, i): Participant => ({ id: 'abcd'[i], name: avatar, avatar }))
    const full: Placement = { ball: { col: 1, row: 1 }, cake: { col: 4, row: 1 } }

    beforeEach(() => {
      dark = new Game(team, inApartment(full), (list) => list)
      dark.nextPhase()
      dark.nextPhase()
    })

    it('зміна лишає поруч слід злодія', () => {
      dark.planTrick('a', change('ball', null))
      const { footprint } = view('a', 'dark').thiefTurn!
      expect(footprint?.print).toBe('big')
      expect(Math.abs(footprint!.cell.col - 1)).toBeLessThanOrEqual(1)
      dark.nextPhase()
      // З півдня (c) цю частину підлоги видно.
      expect(view('c', 'look').footprint).toEqual(footprint)
    })

    it('скасована зміна сліду не лишає', () => {
      dark.planTrick('a', change('ball', null))
      dark.cancelTrick('a')
      expect(view('a', 'dark').thiefTurn?.footprint).toBeNull()
    })

    it('міняє місцями два предмети зі своєї половини', () => {
      expect(dark.planTrick('a', { kind: 'swap', items: ['ball', 'ball'] })).toBe(false)
      expect(dark.planTrick('a', { kind: 'swap', items: ['ball', 'duck'] })).toBe(false)
      expect(dark.planTrick('a', { kind: 'swap', items: ['ball', 'cake'] })).toBe(true)
      expect(view('a', 'dark').thiefTurn?.room).toEqual({ ball: full.cake, cake: full.ball })
      expect(finish()).toMatchObject({ actual: full, trick: { kind: 'swap' } })
    })

    it('злодій з півдня ховає предмет у шафу й лишає слід перед нею', () => {
      // Список боків починаємо з півдня, решту не чіпаємо.
      const fromSouth = <T>(list: T[]) =>
        list[0] === 'north' ? [...list.slice(2), ...list.slice(0, 2)] : list
      const room: Placement = { ball: { col: 1, row: 3 }, cake: { col: 2, row: 0, shelf: 0 } }
      const shelf: Cell = { col: 3, row: 0, shelf: 1 }
      dark = new Game(team, inApartment(room), fromSouth)
      dark.nextPhase()
      dark.nextPhase()
      expect(dark.planTrick('a', change('ball', { ...shelf, col: 1 }))).toBe(false)
      expect(dark.planTrick('a', { kind: 'swap', items: ['ball', 'cake'] })).toBe(true)
      dark.cancelTrick('a')
      expect(dark.planTrick('a', change('cake', shelf))).toBe(true)
      const { room: changed, footprint } = view('a', 'dark').thiefTurn!
      expect(changed).toEqual({ ...room, cake: shelf })
      expect(footprint?.cell.row).toBe(1)
    })

    it('злодій з півночі до шафи не дістає', () => {
      expect(dark.planTrick('a', change('ball', { col: 2, row: 0, shelf: 0 }))).toBe(false)
    })

    it('чужий слід - лише той, що є в інших, і лише на підлозі своєї половини', () => {
      const cell: Cell = { col: 5, row: 1 }
      const leave = (print: 'big' | 'small' | 'odd', at: Cell) =>
        dark.planTrick('a', { kind: 'print', print, cell: at })
      expect(view('a', 'dark').thiefTurn?.fakePrints).toEqual(['small'])
      expect(leave('big', cell)).toBe(false)
      expect(leave('odd', cell)).toBe(false)
      expect(leave('small', { col: 5, row: 3 })).toBe(false)
      expect(leave('small', { col: 0, row: 1 })).toBe(false)
      expect(leave('small', cell)).toBe(true)
      expect(view('a', 'dark').thiefTurn).toMatchObject({
        room: full,
        footprint: { print: 'small', cell },
      })
      dark.nextPhase()
      // Свідок бачить слід, але не те, що він чужий.
      expect(JSON.stringify(view('c', 'look'))).not.toMatch(/trick|fake/)
    })

    it('обманка показує ту саму кімнату вдруге', () => {
      expect(dark.planTrick('a', { kind: 'bluff' })).toBe(true)
      dark.nextPhase()
      expect(view('c', 'look')).toMatchObject({ isAgain: true, footprint: null, visible: full })
      dark.nextPhase()
      expect(view('c', 'rebuild').wasChanged).toBe(true)
      expect(finish().trick).toEqual({ kind: 'bluff' })
    })
  })
})
