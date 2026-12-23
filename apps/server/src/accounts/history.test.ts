import { DEFAULT_RULES } from '@duck/shared'
import { describe, expect, it } from 'vitest'
import type { GameReport } from '../game/report.ts'
import { toGameResult, toSoloResult } from './history.ts'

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
