import type { PlaceId } from './places.ts'
import type { RoundState, Trick } from './round.ts'
import type { ItemId, Placement } from './types.ts'

/** Скільки помилок можна зробити в соло, поки гра не закінчиться. */
export const SOLO_LIVES = 3

/** Id гравця в соло. У кімнатах id випадкові, тож вони не перетнуться. */
export const SOLO_PLAYER_ID = 'solo'

/** Підсумок раунду соло. Справжню розстановку гравець бачить лише тут. */
export type SoloResult = {
  placeId: PlaceId
  /** Як було до темряви. */
  actual: Placement
  placed: Placement
  correct: ItemId[]
  /** null - злодій нічого не зробив. */
  trick: Trick | null
  /** Усе стоїть правильно і зайвого немає. */
  isPassed: boolean
}

/**
 * Соло очима гравця. Поки йде раунд, round - той самий погляд, що й у грі з
 * друзями: погляд, темрява або відновлення. Після раунду round порожній, а
 * result - підсумок.
 */
export type SoloState = {
  /** Рівень, починаючи з 1. */
  level: number
  lives: number
  /** Правильні предмети за всі раунди. */
  score: number
  round: RoundState | null
  result: SoloResult | null
  /** Серця скінчилися. */
  isOver: boolean
  /** Гравець відкрив меню: час стоїть, кімнату не видно. */
  isPaused: boolean
}
