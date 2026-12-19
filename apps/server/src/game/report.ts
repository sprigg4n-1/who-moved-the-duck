import type { CheckKind, PlaceChoice, PlaceId, Rules, Trick } from '@duck/shared'

/** abandoned - гру покинули до кінця, thiefLeft - злодій вийшов. */
export type Ending = 'team' | 'thief' | 'thiefLeft' | 'abandoned'

/** Що зробив злодій у темряві, одним словом. */
export type TrickKind = 'none' | 'take' | 'move' | 'add' | 'swap' | 'print' | 'bluff'

export type RoundReport = {
  place: PlaceId
  correct: number
  possible: number
  trick: TrickKind
  /** Скільки голосів отримав злодій і скільки всього проголосувало. */
  thiefVotes: number
  voters: number
}

/** Підсумок гри з того, що знає сама гра. */
export type GameRecord = {
  players: number
  left: number
  ending: Ending
  /** У якому раунді викрили злодія, null - не викрили. */
  caughtRound: number | null
  hasDetective: boolean
  /** Які картки відкрив детектив і в якому раунді. Що вони відповіли, не пишемо. */
  checks: { kind: CheckKind; round: number }[]
  rounds: RoundReport[]
}

/**
 * Рядок для балансу. Лише числа про гру: ні імен, ні коду кімнати,
 * ні будь-чого, що вказує на людину.
 */
export type GameReport = GameRecord & {
  at: string
  version: string
  /** Що обрав ведучий: місце або random. Що випало, видно в раундах. */
  choice: PlaceChoice
  rules: Rules
}

export const REPORT_MARK = 'game:end'

export function getTrickKind(trick: Trick | null): TrickKind {
  if (!trick) return 'none'
  if (trick.kind !== 'change') return trick.kind
  if (!trick.from) return 'add'
  return trick.to ? 'move' : 'take'
}

export const formatReport = (report: GameReport) => `${REPORT_MARK} ${JSON.stringify(report)}`
