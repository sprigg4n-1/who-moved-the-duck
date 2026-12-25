import type {
  AccessoryId,
  AvatarId,
  ClosedReason,
  PlaceChoice,
  Player,
  Profile,
  Result,
  RoomError,
  RoomState,
  Rules,
  Seat,
} from '@duck/shared'
import { useCallback } from 'react'
import { create } from 'zustand'
import { forgetToken, loadToken, saveProfile, saveToken } from '../net/memory'
import { socket } from '../net/socket'
import { useRoute } from './route'

const REPLY_TIMEOUT = 5000

/** Усе, що може завадити бути в кімнаті. */
export type RoomProblem = RoomError | ClosedReason | 'no-answer'

type View =
  | { kind: 'outside' }
  | { kind: 'loading'; code: string }
  | { kind: 'form'; code: string; takenAvatars: AvatarId[] }
  | { kind: 'problem'; code: string; problem: RoomProblem }
  | { kind: 'inside'; room: RoomState; myId: string }

type RoomStore = {
  view: View
  isConnected: boolean
  /** Відкриває кімнату за адресою: повертає на своє місце або показує форму входу. */
  open: (code: string) => Promise<void>
  /** Виходить із кімнати, якщо гравець у ній був. */
  close: () => void
  /** Повертають проблему або null, якщо все вийшло. */
  createRoom: (profile: Profile) => Promise<RoomProblem | null>
  joinRoom: (code: string, profile: Profile) => Promise<RoomProblem | null>
  checkCode: (code: string) => Promise<RoomProblem | null>
  setReady: (isReady: boolean) => void
  /** Ведучий обирає, де буде гра. */
  setPlace: (placeId: PlaceChoice) => void
  setRules: (rules: Rules) => void
  kick: (playerId: string) => void
  start: () => void
  returnToLobby: () => void
}

type Answer<T> = { ok: true; value: T } | { ok: false; error: RoomProblem }

/** Якщо сервер мовчить, відповіддю стає проблема, а не вічне чекання. */
async function ask<T>(request: Promise<Result<T>>): Promise<Answer<T>> {
  try {
    return await request
  } catch {
    return { ok: false, error: 'no-answer' }
  }
}

const server = () => socket.timeout(REPLY_TIMEOUT)
const peek = (code: string) =>
  ask<{ takenAvatars: AvatarId[] }>(server().emitWithAck('room:peek', { code }))

export const useRoom = create<RoomStore>()((set, get) => {
  const sit = ({ playerId, token, room }: Seat) => {
    saveToken(room.code, token)
    set({ view: { kind: 'inside', room, myId: playerId } })
  }

  /** Поки чекали відповіді, гравець міг піти на іншу сторінку. */
  const isStillOn = (code: string) => useRoute.getState().code === code

  const open = async (code: string) => {
    const { view } = get()
    if (view.kind === 'inside' && view.room.code === code) return
    get().close()
    set({ view: { kind: 'loading', code } })

    const token = loadToken(code)
    if (token) {
      const seat = await ask<Seat>(server().emitWithAck('room:resume', { code, token }))
      if (!isStillOn(code)) return
      if (seat.ok) return sit(seat.value)
      if (seat.error === 'no-answer') {
        return set({ view: { kind: 'problem', code, problem: seat.error } })
      }
      forgetToken(code)
    }

    const answer = await peek(code)
    if (!isStillOn(code)) return
    set({
      view: answer.ok
        ? { kind: 'form', code, takenAvatars: answer.value.takenAvatars }
        : { kind: 'problem', code, problem: answer.error },
    })
  }

  socket.on('connect', async () => {
    set({ isConnected: true })
    const { view } = get()
    if (view.kind !== 'inside') return
    // Зв'язок відновився: сідаємо на своє місце, а якщо його вже немає, починаємо спочатку.
    const { code } = view.room
    const token = loadToken(code)
    const seat = token && (await ask<Seat>(server().emitWithAck('room:resume', { code, token })))
    if (!isStillOn(code)) return
    if (seat && seat.ok) return sit(seat.value)
    if (seat && seat.error === 'no-answer') return
    set({ view: { kind: 'outside' } })
    void open(code)
  })
  socket.on('disconnect', () => set({ isConnected: false }))
  socket.on('connect_error', () => set({ isConnected: false }))

  socket.on('room:state', (room) => {
    const { view } = get()
    if (view.kind === 'inside' && view.room.code === room.code) set({ view: { ...view, room } })
  })

  socket.on('room:closed', (problem) => {
    const { view } = get()
    if (view.kind !== 'inside') return
    const { code } = view.room
    forgetToken(code)
    set({ view: { kind: 'problem', code, problem } })
  })

  return {
    view: { kind: 'outside' },
    isConnected: true,
    open,

    close: () => {
      const { view } = get()
      if (view.kind === 'inside') {
        forgetToken(view.room.code)
        socket.emit('room:leave')
      }
      set({ view: { kind: 'outside' } })
    },

    createRoom: async (profile) => {
      const seat = await ask<Seat>(server().emitWithAck('room:create', profile))
      if (!seat.ok) return seat.error
      saveProfile(profile)
      sit(seat.value)
      useRoute.getState().goToRoom(seat.value.room.code)
      return null
    },

    joinRoom: async (code, profile) => {
      const seat = await ask<Seat>(server().emitWithAck('room:join', { code, profile }))
      if (seat.ok) {
        saveProfile(profile)
        sit(seat.value)
        return null
      }
      if (seat.error === 'avatar-taken') {
        const answer = await peek(code)
        if (answer.ok) set({ view: { kind: 'form', code, ...answer.value } })
      } else if (seat.error !== 'invalid' && seat.error !== 'no-answer') {
        set({ view: { kind: 'problem', code, problem: seat.error } })
      }
      return seat.error
    },

    checkCode: async (code) => {
      const answer = await peek(code)
      return answer.ok ? null : answer.error
    },

    setReady: (isReady) => socket.emit('room:ready', { isReady }),
    setPlace: (placeId) => socket.emit('room:place', { placeId }),
    setRules: (rules) => socket.emit('room:rules', rules),
    kick: (playerId) => socket.emit('room:kick', { playerId }),
    start: () => socket.emit('room:start'),
    returnToLobby: () => socket.emit('room:lobby'),
  }
})

export const useMyId = () => useRoom(({ view }) => (view.kind === 'inside' ? view.myId : null))

const NO_PLAYERS: Player[] = []

/** Прикраса гравця кімнати за його аватаром: аватари в кімнаті не повторюються. Поза кімнатою - жодної. */
export function useAccessories(): (avatar: AvatarId) => AccessoryId | null {
  const players = useRoom(({ view }) => (view.kind === 'inside' ? view.room.players : NO_PLAYERS))
  return useCallback((avatar) => players.find((player) => player.avatar === avatar)?.accessory ?? null, [players])
}
