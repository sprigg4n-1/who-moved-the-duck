import type { AvatarId, Profile, RoomState } from './room.ts'
import type { RoundState } from './round.ts'
import type { Cell, ItemId } from './types.ts'

export type RoomError = 'not-found' | 'full' | 'avatar-taken' | 'invalid'

/** Чому сервер закрив гравцеві кімнату: прибрав ведучий або місце зайняла інша вкладка. */
export type ClosedReason = 'kicked' | 'replaced'

/** Місце в кімнаті. token - секрет гравця: з ним він повертається після перезавантаження. */
export type Seat = { playerId: string; token: string; room: RoomState }

export type Result<T> = { ok: true; value: T } | { ok: false; error: RoomError }

type Reply<T> = (result: Result<T>) => void

export type ClientToServerEvents = {
  'room:create': (profile: Profile, reply: Reply<Seat>) => void
  /** Чи можна зайти і які аватари вже зайняті. */
  'room:peek': (data: { code: string }, reply: Reply<{ takenAvatars: AvatarId[] }>) => void
  'room:join': (data: { code: string; profile: Profile }, reply: Reply<Seat>) => void
  'room:resume': (data: { code: string; token: string }, reply: Reply<Seat>) => void
  'room:ready': (data: { isReady: boolean }) => void
  'room:kick': (data: { playerId: string }) => void
  'room:start': () => void
  /** Ведучий повертає всіх у лобі після розв'язки. */
  'room:lobby': () => void
  'room:leave': () => void
  /**
   * Злодій щось змінює. Сам бачить це одразу, решта - коли він закінчить. item без cell - забрати, item і cell -
   * переставити, лише cell - підкинути туди випадковий зайвий предмет.
   */
  'round:trick': (data: { item: ItemId | null; cell: Cell | null }) => void
  /** Злодій скасовує свою зміну. */
  'round:untrick': () => void
  /** Злодій закінчив, навіть якщо нічого не змінив. */
  'round:trick-done': () => void
  /** Взяти предмет або відпустити (null). Повтор продовжує тримання. */
  'round:hold': (data: { item: ItemId | null }) => void
  /** Поставити предмет, який тримаю. */
  'round:place': (data: { cell: Cell }) => void
  /** Прибрати з кімнати предмет, який тримаю. */
  'round:remove': () => void
  'round:done': (data: { isDone: boolean }) => void
  'round:vote': (data: { playerId: string }) => void
  /** Ведучий пропускає анімацію розв'язки. */
  'round:skip': () => void
}

export type ServerToClientEvents = {
  'room:state': (room: RoomState) => void
  /** Гравець вийшов назовсім. */
  'room:left': (name: string) => void
  'round:state': (round: RoundState) => void
  'room:closed': (reason: ClosedReason) => void
}
