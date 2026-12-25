import { DEFAULT_RULES } from '@duck/shared'
import { describe, expect, it } from 'vitest'
import type { GameReport } from '../game/report.ts'
import { rankSolos, toGameResult, toLeaderboard, toSoloResult } from './history.ts'

const round = { place: 'cafe', possible: 6, trick: 'move', thiefVotes: 1, voters: 4 } as const

const report = (ending: GameReport['ending']): GameReport => ({
  at: '2026-12-23T10:00:00.000Z',
  version: 'test',
  choice: 'random',
  rules: DEFAULT_RULES,
  players: 4,
  left: 0,
  ending,
  caughtRound: ending === 'team' ? 2 : null,
  hasDetective: false,
  checks: [],
  rounds: [
    { ...round, correct: 4 },
    { ...round, place: 'museum', correct: 5 },
  ],
})

describe('історія', () => {
  it('перемога й поразка залежать від ролі, а без переможця - none', () => {
    expect(toGameResult(report('team'), 'witness').outcome).toBe('win')
    expect(toGameResult(report('team'), 'detective').outcome).toBe('win')
    expect(toGameResult(report('team'), 'thief').outcome).toBe('loss')
    expect(toGameResult(report('thief'), 'thief').outcome).toBe('win')
    expect(toGameResult(report('thief'), 'witness').outcome).toBe('loss')
    expect(toGameResult(report('thiefLeft'), 'witness').outcome).toBe('none')
    expect(toGameResult(report('abandoned'), 'thief').outcome).toBe('none')
  })

  it('сумує правильні предмети за всі раунди й пам’ятає місця', () => {
    expect(toGameResult(report('team'), 'witness')).toMatchObject({
      correct: 9,
      correctToWin: DEFAULT_RULES.correctToWin,
      rounds: 2,
      caughtRound: 2,
      places: ['cafe', 'museum'],
    })
  })

  it('соло: скільки рівнів зіграно й пройдено', () => {
    const level = { place: 'cafe', level: 1, items: 4, correct: 4, trick: 'move' } as const
    expect(
      toSoloResult({
        at: 'зараз',
        version: 'test',
        ending: 'over',
        score: 11,
        rounds: [
          { ...level, isPassed: true },
          { ...level, level: 2, isPassed: false },
        ],
      }),
    ).toEqual({ at: 'зараз', score: 11, levels: 2, passed: 1, ending: 'over' })
  })
})

describe('рекорди', () => {
  const at = (day: number) => `2026-12-${String(day).padStart(2, '0')}T10:00:00.000Z`

  it('у кожного гравця лише найкращий рахунок, нулі й старі ігри не рахуються', () => {
    const solos = [
      { accountId: 'a', score: 5, at: at(1) },
      { accountId: 'a', score: 9, at: at(20) },
      { accountId: 'b', score: 7, at: at(19) },
      { accountId: 'c', score: 0, at: at(21) },
      { accountId: 'd', score: 12, at: at(2) },
    ]
    expect(rankSolos(solos, null)).toEqual([
      { accountId: 'd', score: 12, place: 1 },
      { accountId: 'a', score: 9, place: 2 },
      { accountId: 'b', score: 7, place: 3 },
    ])
    expect(rankSolos(solos, at(18)).map((row) => row.accountId)).toEqual(['a', 'b'])
  })

  it('за однакового рахунку вище той, хто набрав його раніше', () => {
    const solos = [
      { accountId: 'late', score: 8, at: at(10) },
      { accountId: 'early', score: 8, at: at(12) },
      { accountId: 'early', score: 8, at: at(3) },
    ]
    expect(rankSolos(solos, null).map((row) => row.accountId)).toEqual(['early', 'late'])
  })

  it('своє місце окремо, лише якщо воно нижче перших', () => {
    const rows = [1, 2, 3, 4].map((place) => ({ place, accountId: `p${place}`, name: `Гравець${place}`, avatar: null, score: 10 - place }))
    const query = { since: null, size: 2 }
    const low = toLeaderboard(rows, { ...query, accountId: 'p4' })
    expect(low.top.map((entry) => entry.place)).toEqual([1, 2])
    expect(low.me).toEqual({ place: 4, name: 'Гравець4', avatar: null, score: 6, isMe: true })
    const high = toLeaderboard(rows, { ...query, accountId: 'p2' })
    expect(high.me).toBeNull()
    expect(high.top[1].isMe).toBe(true)
    expect(high.top[0]).not.toHaveProperty('accountId')
  })
})
