import type { AvatarId, Profile, RoomState } from './room.ts'

export type RoomError = 'not-found' | 'full' | 'playing' | 'avatar-taken' | 'invalid'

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
  'room:leave': () => void
}

export type ServerToClientEvents = {
  'room:state': (room: RoomState) => void
  'room:closed': (reason: ClosedReason) => void
}
