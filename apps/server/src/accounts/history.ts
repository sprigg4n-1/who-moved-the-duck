import type { History, Outcome, PlaceId, Role } from '@duck/shared'
import type { Ending, GameReport } from '../game/report.ts'
import type { SoloReport } from '../solo/SoloRunner.ts'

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
  /** Статистика за весь час і останні limit ігор кожного виду, від найновіших. */
  getHistory: (accountId: string, limit: number) => Promise<History>
}

/** Статистика з повного списку ігор. Нею рахує сховище в пам'яті, а тести звіряють з Postgres-логікою. */
export function summarize(games: GameResult[], solos: SoloResult[]): History['stats'] {
  const count = (list: GameResult[], check: (game: GameResult) => boolean) => list.filter(check).length
  const thief = games.filter((game) => game.role === 'thief')
  const team = games.filter((game) => game.role !== 'thief')
  return {
    games: games.length,
    wins: count(games, (game) => game.outcome === 'win'),
    thiefGames: thief.length,
    thiefWins: count(thief, (game) => game.outcome === 'win'),
    teamGames: team.length,
    teamWins: count(team, (game) => game.outcome === 'win'),
    caught: count(team, (game) => game.caughtRound !== null),
    correct: games.reduce((sum, game) => sum + game.correct, 0),
    rounds: games.reduce((sum, game) => sum + game.rounds, 0),
    soloGames: solos.length,
    soloBest: Math.max(0, ...solos.map((solo) => solo.score)),
    soloLevels: solos.reduce((sum, solo) => sum + solo.passed, 0),
  }
}
