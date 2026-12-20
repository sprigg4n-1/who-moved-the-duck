import { MAX_PLACED } from '@duck/shared'
import type { SoloSceneSize } from '../scenes/arrange.ts'

export type SoloLevel = SoloSceneSize & {
  lookSeconds: number
  /** Наскільки хитро обирає злодій: 0 - майже навмання, 1 - найпідступніше. */
  cunning: number
}

/** Найкоротший погляд, далі рівні вже не скорочують його. */
const MIN_LOOK_SECONDS = 8
/** З якого рівня предмети бувають у шафі. */
const SHELVES_FROM = 4
/** На якому рівні злодій стає найхитрішим. */
const FULL_CUNNING_AT = 7

/** Чим вищий рівень, тим більше предметів, коротший погляд і хитріший злодій. */
export function getSoloLevel(level: number): SoloLevel {
  const step = Math.max(0, level - 1)
  return {
    items: Math.min(MAX_PLACED, 4 + Math.floor(step / 2)),
    lookSeconds: Math.max(MIN_LOOK_SECONDS, 20 - 2 * step),
    shelves: level >= SHELVES_FROM,
    extraItems: Math.min(4, 2 + Math.floor(step / 3)),
    cunning: Math.min(1, step / (FULL_CUNNING_AT - 1)),
  }
}
