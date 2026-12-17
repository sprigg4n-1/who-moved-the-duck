import { ITEM_IDS, type ItemId, isSameCell, type Placement } from './types.ts'

/** Найбільше раундів у грі. Якщо злодія викрито, вона закінчується раніше. */
export const ROUNDS = 3

export type Winner = 'team' | 'thief'

/** Предмети, які команда поставила в ті самі клітинки, що й насправді. */
export function getCorrectItems(placed: Placement, actual: Placement): ItemId[] {
  return ITEM_IDS.filter((id) => {
    const guess = placed[id]
    const truth = actual[id]
    return guess !== undefined && truth !== undefined && isSameCell(guess, truth)
  })
}

type Outcome = { correctCount: number; correctToWin: number; thiefCaught: boolean }

/** Хто виграв гру. correctCount - сума за всі раунди. */
export function getWinner({ correctCount, correctToWin, thiefCaught }: Outcome): Winner {
  return correctCount >= correctToWin || thiefCaught ? 'team' : 'thief'
}

/**
 * Скільки голосів викривають злодія: більше половини гравців. За себе голосувати не
 * можна, тому вдвох вистачає одного.
 */
export function getVotesNeeded(playerCount: number): number {
  return Math.max(1, Math.min(playerCount - 1, Math.floor(playerCount / 2) + 1))
}

export function isCaught(
  votes: Record<string, string>,
  suspectId: string,
  playerCount: number,
): boolean {
  const count = Object.values(votes).filter((id) => id === suspectId).length
  return count >= getVotesNeeded(playerCount)
}
