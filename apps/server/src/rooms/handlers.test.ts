import { createServer, type Server as HttpServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import {
  AVATAR_IDS,
  type ClientToServerEvents,
  type ClosedReason,
  type Profile,
  type Result,
  type RoomState,
  type Seat,
  type ServerToClientEvents,
} from '@duck/shared'
import { Server } from 'socket.io'
import { io as connect, type Socket } from 'socket.io-client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { type GameServer, registerRooms } from './handlers.ts'

type Client = Socket<ServerToClientEvents, ClientToServerEvents>

const SEAT_HOLD_MS = 150

let http: HttpServer
let io: GameServer
let clients: Client[] = []

beforeEach(async () => {
  http = createServer()
  io = new Server(http)
  registerRooms(io, { minPlayers: 2, seatHoldMs: SEAT_HOLD_MS })
  await new Promise<void>((resolve) => http.listen(0, resolve))
})

afterEach(async () => {
  for (const client of clients) client.disconnect()
  clients = []
  await io.close()
})

/** Гравець, який запам'ятовує останній стан кімнати. */
function createClient() {
  const { port } = http.address() as AddressInfo
  const socket: Client = connect(`http://localhost:${port}`, { transports: ['websocket'] })
  clients.push(socket)
  const seen: { room?: RoomState; closed?: ClosedReason } = {}
  socket.on('room:state', (room) => {
    seen.room = room
  })
  socket.on('room:closed', (reason) => {
    seen.closed = reason
  })
  return { socket, seen }
}

const profile = (index: number): Profile => ({ name: `Гравець ${index}`, avatar: AVATAR_IDS[index] })

function unwrap<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(result.error)
  return result.value
}

async function createRoom(): Promise<ReturnType<typeof createClient> & { seat: Seat }> {
  const client = createClient()
  const seat = unwrap(await client.socket.emitWithAck('room:create', profile(0)))
  return { ...client, seat }
}

async function joinRoom(code: string, index: number) {
  const client = createClient()
  const result = await client.socket.emitWithAck('room:join', { code, profile: profile(index) })
  return { ...client, result }
}

describe('вхід', () => {
  it('перший гравець стає ведучим, другого бачать обоє', async () => {
    const host = await createRoom()
    const { code } = host.seat.room
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{4}$/)

    const guest = await joinRoom(code.toLowerCase(), 1)
    const seat = unwrap(guest.result)
    expect(seat.room.hostId).toBe(host.seat.playerId)
    await vi.waitFor(() => expect(host.seen.room?.players).toHaveLength(2))
  })

  it('не видає чужих секретів', async () => {
    const host = await createRoom()
    const guest = await joinRoom(host.seat.room.code, 1)
    expect(JSON.stringify(unwrap(guest.result).room)).not.toContain(host.seat.token)
  })

  it('не пускає в неіснуючу кімнату', async () => {
    expect((await joinRoom('ZZZZ', 1)).result).toEqual({ ok: false, error: 'not-found' })
  })

  it('не пускає сьомого', async () => {
    const { seat } = await createRoom()
    for (let index = 1; index < 6; index++) unwrap((await joinRoom(seat.room.code, index)).result)
    expect((await joinRoom(seat.room.code, 6)).result).toEqual({ ok: false, error: 'full' })
  })

  it('не дає взяти зайнятий аватар і показує, які зайняті', async () => {
    const { seat } = await createRoom()
    const { socket, result } = await joinRoom(seat.room.code, 0)
    expect(result).toEqual({ ok: false, error: 'avatar-taken' })
    const peek = unwrap(await socket.emitWithAck('room:peek', { code: seat.room.code }))
    expect(peek.takenAvatars).toEqual([AVATAR_IDS[0]])
  })

  it('відкидає погані дані й не падає', async () => {
    const { socket } = createClient()
    const bad = [{ name: ' Я ', avatar: 'cat' }, { name: 'Оля', avatar: 'dragon' }, null, 'x']
    for (const data of bad) {
      expect(await socket.emitWithAck('room:create', data as Profile)).toEqual({
        ok: false,
        error: 'invalid',
      })
    }
    // Без функції відповіді.
    ;(socket as unknown as { emit: (event: string, data: unknown) => void }).emit('room:create', null)
    unwrap(await socket.emitWithAck('room:create', profile(0)))
  })
})

describe('лобі', () => {
  it('починає лише ведучий і лише коли всі готові', async () => {
    const host = await createRoom()
    const { code } = host.seat.room
    const guest = await joinRoom(code, 1)

    host.socket.emit('room:ready', { isReady: true })
    host.socket.emit('room:start')
    guest.socket.emit('room:ready', { isReady: true })
    guest.socket.emit('room:start')
    await vi.waitFor(() => expect(host.seen.room?.players.every((p) => p.isReady)).toBe(true))
    expect(host.seen.room?.phase).toBe('lobby')

    host.socket.emit('room:start')
    await vi.waitFor(() => expect(guest.seen.room?.phase).toBe('playing'))
    expect((await joinRoom(code, 2)).result).toEqual({ ok: false, error: 'playing' })
  })

  it('прибрати гравця може лише ведучий', async () => {
    const host = await createRoom()
    const guest = await joinRoom(host.seat.room.code, 1)
    const { playerId } = unwrap(guest.result)

    guest.socket.emit('room:kick', { playerId: host.seat.playerId })
    host.socket.emit('room:kick', { playerId })
    await vi.waitFor(() => expect(guest.seen.closed).toBe('kicked'))
    await vi.waitFor(() => expect(host.seen.room?.players).toHaveLength(1))
    expect(host.seen.closed).toBeUndefined()
  })

  it('коли ведучий виходить, ним стає наступний', async () => {
    const host = await createRoom()
    const guest = await joinRoom(host.seat.room.code, 1)
    host.socket.emit('room:leave')
    const { playerId } = unwrap(guest.result)
    await vi.waitFor(() => expect(guest.seen.room?.hostId).toBe(playerId))
  })

  it('порожня кімната зникає', async () => {
    const host = await createRoom()
    host.socket.emit('room:leave')
    expect((await joinRoom(host.seat.room.code, 1)).result).toEqual({
      ok: false,
      error: 'not-found',
    })
  })
})

describe('зв’язок', () => {
  it('тримає місце, і гравець повертається на нього', async () => {
    const host = await createRoom()
    const { code } = host.seat.room
    const guest = await joinRoom(code, 1)
    const { token, playerId } = unwrap(guest.result)

    guest.socket.disconnect()
    await vi.waitFor(() => expect(host.seen.room?.players[1].isOnline).toBe(false))

    const again = createClient()
    const seat = unwrap(await again.socket.emitWithAck('room:resume', { code, token }))
    expect(seat.playerId).toBe(playerId)
    await new Promise((resolve) => setTimeout(resolve, SEAT_HOLD_MS * 2))
    expect(host.seen.room?.players).toHaveLength(2)
    expect(host.seen.room?.players[1].isOnline).toBe(true)
  })

  it('звільняє місце, якщо гравець не повернувся', async () => {
    const host = await createRoom()
    const guest = await joinRoom(host.seat.room.code, 1)
    guest.socket.disconnect()
    await vi.waitFor(() => expect(host.seen.room?.players).toHaveLength(1))
  })

  it('друга вкладка забирає місце в першої', async () => {
    const host = await createRoom()
    const { code } = host.seat.room
    const second = createClient()
    unwrap(await second.socket.emitWithAck('room:resume', { code, token: host.seat.token }))
    await vi.waitFor(() => expect(host.seen.closed).toBe('replaced'))

    host.socket.disconnect()
    await new Promise((resolve) => setTimeout(resolve, SEAT_HOLD_MS * 2))
    expect(second.seen.room?.players[0].isOnline).toBe(true)
  })
})
