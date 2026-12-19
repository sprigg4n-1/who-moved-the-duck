import { type Cell, DEFAULT_RULES, PLACES, type Placement } from '@duck/shared'
import { describe, expect, it } from 'vitest'
import { Game, type Participant } from './Game.ts'
import { formatReport, getTrickKind, REPORT_MARK } from './report.ts'

// Без перемішування злодій - перший, тобто a.
const PLAYERS = ['a', 'b', 'c', 'd'].map((id): Participant => ({ id, name: id, avatar: 'cat' }))
const cell = (col: number): Cell => ({ col, row: 0 })
const actual: Placement = { ball: cell(0), cake: cell(1) }
const arrange = () => ({ placeId: 'cafe' as const, placement: actual, items: [...PLACES.cafe.items] })

const newGame = () => new Game(PLAYERS, arrange, (list) => list)
const untilVote = (game: Game) => {
  while (game.phase !== 'vote') game.nextPhase()
}

describe('підсумок гри', () => {
  it('називає дію злодія одним словом', () => {
    expect(getTrickKind(null)).toBe('none')
    expect(getTrickKind({ kind: 'change', item: 'ball', from: cell(0), to: cell(1) })).toBe('move')
    expect(getTrickKind({ kind: 'change', item: 'ball', from: cell(0), to: null })).toBe('take')
    expect(getTrickKind({ kind: 'change', item: 'ball', from: null, to: cell(1) })).toBe('add')
    expect(getTrickKind({ kind: 'swap', items: ['ball', 'cake'] })).toBe('swap')
    expect(getTrickKind({ kind: 'bluff' })).toBe('bluff')
  })

  it('три раунди без викриття: правильні предмети й голоси по раундах', () => {
    const game = newGame()
    for (let round = 0; round < 3; round++) {
      untilVote(game)
      game.vote('b', 'a')
      game.vote('c', 'd')
      game.nextPhase()
    }
    expect(game.getRecord()).toEqual({
      players: 4,
      left: 0,
      ending: 'thief',
      caughtRound: null,
      hasDetective: false,
      checks: [],
      rounds: Array(3).fill({ place: 'cafe', correct: 0, possible: 2, trick: 'none', thiefVotes: 1, voters: 2 }),
    })
  })

  it('гра, яку покинули до розв’язки, - abandoned, навіть якщо раунди вже були', () => {
    const game = newGame()
    untilVote(game)
    game.nextPhase()
    game.removePlayer('d')
    expect(game.getRecord()).toMatchObject({ ending: 'abandoned', left: 1, rounds: [{ voters: 0 }] })
  })

  it('рядок у лозі починається з мітки й читається назад', () => {
    const report = {
      ...newGame().getRecord(),
      at: '2026-12-19T12:00:00.000Z',
      version: 'abc1234',
      choice: 'random' as const,
      rules: DEFAULT_RULES,
    }
    const line = formatReport(report)
    expect(line.startsWith(`${REPORT_MARK} {`)).toBe(true)
    expect(JSON.parse(line.slice(REPORT_MARK.length + 1))).toEqual(report)
  })
})
