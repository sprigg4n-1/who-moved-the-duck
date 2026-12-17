import type {
  ClientToServerEvents,
  Result,
  RoomError,
  Seat,
  ServerToClientEvents,
} from '@duck/shared'
import type { Server, Socket } from 'socket.io'
import { createCode } from './code.ts'
import { type Member, Room } from './Room.ts'
import {
  JoinSchema,
  KickSchema,
  PeekSchema,
  ProfileSchema,
  ReadySchema,
  ResumeSchema,
} from './schemas.ts'

type SocketData = { seat?: { room: Room; playerId: string } }
type NoEvents = Record<string, never>

export type GameServer = Server<ClientToServerEvents, ServerToClientEvents, NoEvents, SocketData>
type GameSocket = Socket<ClientToServerEvents, ServerToClientEvents, NoEvents, SocketData>

type Options = {
  minPlayers: number
  /** Скільки тримати місце гравця, у якого зник зв'язок. */
  seatHoldMs: number
}

const fail = (error: RoomError): { ok: false; error: RoomError } => ({ ok: false, error })

/** Клієнт міг не передати функцію відповіді. Тоді відповідати нікому. */
function safe<T>(reply: (result: Result<T>) => void): (result: Result<T>) => void {
  return typeof reply === 'function' ? reply : () => {}
}

export function registerRooms(io: GameServer, { minPlayers, seatHoldMs }: Options): void {
  const rooms = new Map<string, Room>()
  const connections = new Map<string, GameSocket>()
  const seatTimers = new Map<string, NodeJS.Timeout>()

  const broadcast = (room: Room) => io.to(room.code).emit('room:state', room.toState())

  const stopSeatTimer = (playerId: string) => {
    clearTimeout(seatTimers.get(playerId))
    seatTimers.delete(playerId)
  }

  const detach = (socket: GameSocket, room: Room) => {
    socket.data.seat = undefined
    void socket.leave(room.code)
  }

  const removePlayer = (room: Room, playerId: string) => {
    stopSeatTimer(playerId)
    const socket = connections.get(playerId)
    connections.delete(playerId)
    if (socket) detach(socket, room)

    room.remove(playerId)
    if (room.isEmpty) rooms.delete(room.code)
    else broadcast(room)
  }

  const leaveCurrentRoom = (socket: GameSocket) => {
    const { seat } = socket.data
    if (seat) removePlayer(seat.room, seat.playerId)
  }

  const takeSeat = (socket: GameSocket, room: Room, member: Member): Result<Seat> => {
    const previous = connections.get(member.id)
    if (previous && previous !== socket) {
      detach(previous, room)
      previous.emit('room:closed', 'replaced')
    }
    stopSeatTimer(member.id)
    connections.set(member.id, socket)
    socket.data.seat = { room, playerId: member.id }
    room.setOnline(member.id, true)
    void socket.join(room.code)
    broadcast(room)
    return { ok: true, value: { playerId: member.id, token: member.token, room: room.toState() } }
  }

  io.on('connection', (socket) => {
    socket.on('room:create', (data, reply) => {
      const profile = ProfileSchema.safeParse(data)
      if (!profile.success) return safe(reply)(fail('invalid'))

      leaveCurrentRoom(socket)
      const room = new Room(createCode((code) => rooms.has(code)), minPlayers)
      const member = room.join(profile.data)
      if (typeof member === 'string') return safe(reply)(fail(member))
      rooms.set(room.code, room)
      safe(reply)(takeSeat(socket, room, member))
    })

    socket.on('room:peek', (data, reply) => {
      const request = PeekSchema.safeParse(data)
      const room = request.success ? rooms.get(request.data.code) : undefined
      if (!room) return safe(reply)(fail('not-found'))
      if (room.closedFor) return safe(reply)(fail(room.closedFor))
      safe(reply)({ ok: true, value: { takenAvatars: room.takenAvatars } })
    })

    socket.on('room:join', (data, reply) => {
      const request = JoinSchema.safeParse(data)
      if (!request.success) return safe(reply)(fail('invalid'))
      const room = rooms.get(request.data.code)
      if (!room) return safe(reply)(fail('not-found'))
      // Повторний натиск «Увійти» не має створити другого гравця.
      if (socket.data.seat?.room === room) return safe(reply)(fail('invalid'))

      const member = room.join(request.data.profile)
      if (typeof member === 'string') return safe(reply)(fail(member))
      leaveCurrentRoom(socket)
      safe(reply)(takeSeat(socket, room, member))
    })

    socket.on('room:resume', (data, reply) => {
      const request = ResumeSchema.safeParse(data)
      const room = request.success ? rooms.get(request.data.code) : undefined
      const member = request.success ? room?.findByToken(request.data.token) : undefined
      if (!room || !member) return safe(reply)(fail('not-found'))
      if (socket.data.seat && socket.data.seat.playerId !== member.id) leaveCurrentRoom(socket)
      safe(reply)(takeSeat(socket, room, member))
    })

    socket.on('room:ready', (data) => {
      const { seat } = socket.data
      const request = ReadySchema.safeParse(data)
      if (!seat || !request.success) return
      seat.room.setReady(seat.playerId, request.data.isReady)
      broadcast(seat.room)
    })

    socket.on('room:kick', (data) => {
      const { seat } = socket.data
      const request = KickSchema.safeParse(data)
      if (!seat || !request.success) return
      const { playerId } = request.data
      if (!seat.room.canKick(seat.playerId, playerId)) return
      connections.get(playerId)?.emit('room:closed', 'kicked')
      removePlayer(seat.room, playerId)
    })

    socket.on('room:start', () => {
      const { seat } = socket.data
      if (seat?.room.start(seat.playerId)) broadcast(seat.room)
    })

    socket.on('room:leave', () => leaveCurrentRoom(socket))

    socket.on('disconnect', () => {
      const { seat } = socket.data
      if (!seat) return
      const { room, playerId } = seat
      connections.delete(playerId)
      room.setOnline(playerId, false)
      broadcast(room)
      seatTimers.set(
        playerId,
        setTimeout(() => removePlayer(room, playerId), seatHoldMs),
      )
    })
  })
}
