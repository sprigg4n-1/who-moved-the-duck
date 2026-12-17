import { ITEM_IDS, type ItemId, isSameCell, type Placement } from './types.ts'

/** Скільки предметів має стояти правильно, щоб команда виграла. */
export const CORRECT_TO_WIN = 4

export type Winner = 'team' | 'thief'

/** Предмети, які команда поставила в ті самі клітинки, що й насправді. */
export function getCorrectItems(placed: Placement, actual: Placement): ItemId[] {
  return ITEM_IDS.filter((id) => {
    const guess = placed[id]
    const truth = actual[id]
    return guess !== undefined && truth !== undefined && isSameCell(guess, truth)
  })
}

export function getWinner(round: { correctCount: number; thiefCaught: boolean }): Winner {
  return round.correctCount >= CORRECT_TO_WIN || round.thiefCaught ? 'team' : 'thief'
}
