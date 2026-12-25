import type { AvatarId } from './room.ts'
import type { RoundState } from './round.ts'
import type { AccessoryId } from './stickers.ts'

/** Найдовше повідомлення в символах. */
export const CHAT_MAX_LENGTH = 200
/** Скільки останніх повідомлень сервер пам'ятає для тих, хто зайшов пізніше. */
export const CHAT_HISTORY = 50
/** Не частіше одного повідомлення за стільки мілісекунд. */
export const CHAT_INTERVAL_MS = 1000

/** Ім'я й аватар записані в повідомлення: автор міг уже вийти. */
export type ChatMessage = {
  id: number
  playerId: string
  name: string
  avatar: AvatarId
  accessory: AccessoryId | null
  text: string
}

/**
 * Під час погляду мовчать усі: інакше свідки просто передиктують, що бачать.
 * Другий погляд клієнт теж отримує як look. Сервер перевіряє те саме в GameRunner.isLooking.
 */
export const isChatClosed = (phase: RoundState['phase'] | null): boolean => phase === 'look'
