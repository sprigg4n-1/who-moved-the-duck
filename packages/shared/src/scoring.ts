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

/** Гравець із найбільшою кількістю голосів або null, якщо перше місце поділили. */
export function getTopSuspect(votes: Record<string, string>): string | null {
  const counts = new Map<string, number>()
  for (const suspect of Object.values(votes)) counts.set(suspect, (counts.get(suspect) ?? 0) + 1)
  const [first, second] = [...counts].sort(([, a], [, b]) => b - a)
  if (!first || first[1] === second?.[1]) return null
  return first[0]
}
