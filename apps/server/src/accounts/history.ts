import type { PlaceId, Role } from '@duck/shared'
import type { Ending, GameReport } from '../game/report.ts'
import type { SoloReport } from '../solo/SoloRunner.ts'

/** none - гру перервано або злодій вийшов: переможця немає. */
export type Outcome = 'win' | 'loss' | 'none'

/** Гра з друзями очима одного гравця. Без імен і коду кімнати. */
export type GameResult = {
  at: string
  role: Role
  outcome: Outcome
  ending: Ending
  players: number
  rounds: number
  /** Скільки предметів команда поставила правильно за всю гру. */
  correct: number
  correctToWin: number
  /** У якому раунді викрили злодія, null - не викрили. */
  caughtRound: number | null
  places: PlaceId[]
}

export type SoloResult = {
  at: string
  score: number
  /** Скільки рівнів зіграно і скільки з них пройдено. */
  levels: number
  passed: number
  ending: SoloReport['ending']
}

function getOutcome(ending: Ending, role: Role): Outcome {
  if (ending === 'team') return role === 'thief' ? 'loss' : 'win'
  if (ending === 'thief') return role === 'thief' ? 'win' : 'loss'
  return 'none'
}

export function toGameResult(report: GameReport, role: Role): GameResult {
  return {
    at: report.at,
    role,
    outcome: getOutcome(report.ending, role),
    ending: report.ending,
    players: report.players,
    rounds: report.rounds.length,
    correct: report.rounds.reduce((sum, round) => sum + round.correct, 0),
    correctToWin: report.rules.correctToWin,
    caughtRound: report.caughtRound,
    places: report.rounds.map((round) => round.place),
  }
}

export function toSoloResult(report: SoloReport): SoloResult {
  return {
    at: report.at,
    score: report.score,
    levels: report.rounds.length,
    passed: report.rounds.filter((round) => round.isPassed).length,
    ending: report.ending,
  }
}

/** Куди сервер пише результати тих, хто в акаунті. */
export type HistoryStore = {
  saveGame: (accountId: string, result: GameResult) => Promise<void>
  saveSolo: (accountId: string, result: SoloResult) => Promise<void>
}
