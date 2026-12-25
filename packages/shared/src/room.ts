import type { PlaceChoice } from './places.ts'
import type { Rules } from './rules.ts'
import type { AccessoryId } from './stickers.ts'

export const MAX_PLAYERS = 6
export const NAME_MIN = 2
export const NAME_MAX = 12

export const CODE_LENGTH = 4
/** Без схожих символів: O та 0, I та 1. */
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export const AVATAR_IDS = [
  'bear',
  'cat',
  'elephant',
  'frog',
  'lion',
  'mouse',
  'owl',
  'rabbit',
] as const

export type AvatarId = (typeof AVATAR_IDS)[number]

export type Profile = { name: string; avatar: AvatarId }

export type Player = Profile & {
  id: string
  /** Прикраса з наліпок. Бере сервер з акаунта, клієнт її не надсилає. */
  accessory: AccessoryId | null
  isReady: boolean
  /** false, поки гравець без зв'язку, але його місце ще тримається. */
  isOnline: boolean
}

/** Те, що про кімнату знають усі гравці. */
export type RoomState = {
  code: string
  phase: 'lobby' | 'playing'
  hostId: string
  /** Де буде гра. Обирає ведучий. */
  placeId: PlaceChoice
  /** Правила, які обрав ведучий. */
  rules: Rules
  players: Player[]
  minPlayers: number
}

/** Скількох гравців бракує, щоб почати. */
export function getMissingCount(room: RoomState): number {
  return Math.max(0, room.minPlayers - room.players.length)
}

/** Гравці, на яких ще чекаємо: не готові або без зв'язку. */
export function getUnreadyPlayers(room: RoomState): Player[] {
  return room.players.filter((player) => !player.isReady || !player.isOnline)
}

export function canStart(room: RoomState): boolean {
  return (
    room.phase === 'lobby' && getMissingCount(room) === 0 && getUnreadyPlayers(room).length === 0
  )
}
