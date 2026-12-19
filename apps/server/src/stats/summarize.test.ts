import { DEFAULT_RULES } from '@duck/shared'
import { describe, expect, it } from 'vitest'
import { formatReport, type GameReport } from '../game/report.ts'
import { parseReports, summarize } from './summarize.ts'

const round = { place: 'apartment' as const, correct: 3, possible: 6, trick: 'move' as const, thiefVotes: 1, voters: 3 }
const report = (changes: Partial<GameReport>): GameReport => ({
  at: '2026-12-19T12:00:00.000Z',
  version: 'abc1234',
  choice: 'apartment',
  rules: DEFAULT_RULES,
  players: 4,
  left: 0,
  ending: 'thief',
  caughtRound: null,
  hasDetective: false,
  checks: [],
  rounds: [round, round, round],
  ...changes,
})

describe('статистика', () => {
  it('знаходить підсумки серед інших рядків логу, навіть з префіксом Render', () => {
    const text = [
      'Сервер гри: порт 3001',
      `2026-12-19T12:00:00Z ${formatReport(report({}))}`,
      'game:end {обрізаний',
      formatReport(report({ ending: 'team', caughtRound: 2 })),
    ].join('\n')
    expect(parseReports(text).map(({ ending }) => ending)).toEqual(['thief', 'team'])
  })

  it('рахує перемоги злодія лише серед дограних ігор і ділить за правилами', () => {
    const text = summarize([
      report({}),
      report({ ending: 'team', caughtRound: 1, rules: { ...DEFAULT_RULES, lookSeconds: 20 } }),
      report({ ending: 'abandoned' }),
    ])
    expect(text).toContain('Ігор: 3. Дограли: 2, покинули: 1')
    expect(text).toContain('Злодій виграв: 1 з 2 (50%)')
    expect(text).toContain('Викрили злодія в раунді 1/2/3: 1 / 0 / 0')
    expect(text).toContain('в середньому 9.0 з 18.0')
    expect(text).toContain('стандартні: злодій виграв 1 з 1 (100%)')
    expect(text).toContain('погляд 20 с: злодій виграв 0 з 1 (0%)')
  })

  it('без підсумків каже, що шукати', () => {
    expect(summarize([])).toContain('game:end')
  })
})
