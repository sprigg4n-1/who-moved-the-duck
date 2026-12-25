import { createServer, type Server as HttpServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import {
  AVATAR_IDS,
  type ChatMessage,
  type ClientToServerEvents,
  type ClosedReason,
  DEFAULT_RULES,
  type Profile,
  type Result,
  type Role,
  PLACE_IDS,
  type PlaceId,
  type RoomState,
  type RoundState,
  type Seat,
  type ServerToClientEvents,
  type SoloState,
} from '@duck/shared'
import { Server } from 'socket.io'
import { io as connect, type Socket } from 'socket.io-client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { registerAccounts } from '../accounts/handlers.ts'
import { createMemoryStore, type MemoryStore } from '../accounts/store.ts'
import { createTokens } from '../accounts/tokens.ts'
import type { GameReport } from '../game/report.ts'
import type { SoloReport } from '../solo/SoloRunner.ts'
import { type GameServer, registerRooms } from './handlers.ts'

type Client = Socket<ServerToClientEvents, ClientToServerEvents>

const SEAT_HOLD_MS = 150
const TIMING = {
  roleMs: 50,
  secondMs: 6,
  darkMs: 300,
  againMs: 150,
  voteMs: 800,
  lastVoteMs: 100,
  breakMs: 100,
  holdMs: 200,
}

let http: HttpServer
let io: GameServer
let clients: Client[] = []
let reports: GameReport[] = []
let soloReports: SoloReport[] = []
let store: MemoryStore

beforeEach(async () => {
  http = createServer()
  io = new Server(http)
  // Ігри з попередніх тестів ще можуть доходити до кінця: кожен тест пише у свій список.
  const mine: GameReport[] = []
  reports = mine
  const onGameEnd = (report: GameReport) => mine.push(report)
  const solos: SoloReport[] = []
  soloReports = solos
  const onSoloEnd = (report: SoloReport) => solos.push(report)
  store = createMemoryStore()
  registerAccounts(io, { store, history: store, tokens: createTokens('s'.repeat(32)) })
  registerRooms(io, {
    minPlayers: 2,
    seatHoldMs: SEAT_HOLD_MS,
    timing: TIMING,
    onGameEnd,
    onSoloEnd,
    version: 'test',
    history: store,
  })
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
  const seen: {
    room?: RoomState
    round?: RoundState
    closed?: ClosedReason
    roles: Role[]
    left: string[]
    chat: ChatMessage[]
    history?: ChatMessage[]
  } = { roles: [], left: [], chat: [] }
  socket.on('chat:message', (message) => seen.chat.push(message))
  socket.on('chat:history', (messages) => {
    seen.history = messages
  })
  socket.on('room:state', (room) => {
    seen.room = room
  })
  socket.on('round:state', (round) => {
    seen.round = round
    if (round.phase === 'role') seen.roles.push(round.role)
  })
  socket.on('room:left', (name) => seen.left.push(name))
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

/** Входить в акаунт і повертає його id. */
async function signIn(socket: Client, name: string): Promise<string> {
  const result = await socket.emitWithAck('account:register', { name, password: 'пароль-1234' })
  if (!result.ok) throw new Error(result.error)
  return result.value.account.id
}

async function createRoom(client = createClient()): Promise<ReturnType<typeof createClient> & { seat: Seat }> {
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
    // З'єднання різні, тож чекаємо, поки сервер обробить спробу ведучого.
    await host.socket.emitWithAck('room:peek', { code })
    guest.socket.emit('room:ready', { isReady: true })
    guest.socket.emit('room:start')
    await vi.waitFor(() => expect(host.seen.room?.players.every((p) => p.isReady)).toBe(true))
    expect(host.seen.room?.phase).toBe('lobby')

    host.socket.emit('room:start')
    await vi.waitFor(() => expect(guest.seen.room?.phase).toBe('playing'))
  })

  it('місце обирає лише ведучий, і гра починається саме там', async () => {
    const host = await createRoom()
    const guest = await joinRoom(host.seat.room.code, 1)
    expect(host.seat.room.placeId).toBe('apartment')
    guest.socket.emit('room:place', { placeId: 'cafe' })
    await guest.socket.emitWithAck('room:peek', { code: host.seat.room.code })
    host.socket.emit('room:ready', { isReady: true })
    await vi.waitFor(() => expect(guest.seen.room?.players[0].isReady).toBe(true))
    expect(guest.seen.room?.placeId).toBe('apartment')

    host.socket.emit('room:place', { placeId: 'cafe' })
    await vi.waitFor(() => expect(guest.seen.room?.placeId).toBe('cafe'))
    guest.socket.emit('room:ready', { isReady: true })
    await vi.waitFor(() => expect(host.seen.room?.players.every((p) => p.isReady)).toBe(true))
    host.socket.emit('room:start')
    await vi.waitFor(() => expect(guest.seen.round).toMatchObject({ placeId: 'cafe' }))
  })

  it('випадкове місце до погляду не знає ніхто', async () => {
    const host = await createRoom()
    const states: unknown[] = []
    host.socket.on('round:state', (round) => states.push(round))
    host.socket.emit('room:place', { placeId: 'random' })
    host.socket.emit('room:ready', { isReady: true })
    const guest = await joinRoom(host.seat.room.code, 1)
    guest.socket.emit('room:ready', { isReady: true })
    await vi.waitFor(() => expect(host.seen.room?.players.filter((p) => p.isReady)).toHaveLength(2))
    expect(host.seen.room?.placeId).toBe('random')
    host.socket.emit('room:start')
    await vi.waitFor(() => expect(host.seen.round?.phase).toBe('look'))
    const role = states.filter((state) => (state as RoundState).phase === 'role')
    expect(role.length).toBeGreaterThan(0)
    expect(JSON.stringify(role)).not.toContain('placeId')
    expect(PLACE_IDS).toContain((host.seen.round as { placeId: PlaceId }).placeId)
  })

  it('правила змінює лише ведучий, і гра йде за ними', async () => {
    const host = await createRoom()
    const guest = await joinRoom(host.seat.room.code, 1)
    const rules = { lookSeconds: 10, rebuildMinutes: 2, extraItems: 4, correctToWin: 14 } as const
    expect(host.seat.room.rules).toEqual(DEFAULT_RULES)
    guest.socket.emit('room:rules', rules)
    await guest.socket.emitWithAck('room:peek', { code: host.seat.room.code })
    // Чужого числа сервер не приймає навіть від ведучого.
    host.socket.emit('room:rules', { ...rules, lookSeconds: 99 } as never)
    host.socket.emit('room:ready', { isReady: true })
    await vi.waitFor(() => expect(guest.seen.room?.players[0].isReady).toBe(true))
    expect(guest.seen.room?.rules).toEqual(DEFAULT_RULES)

    host.socket.emit('room:rules', rules)
    await vi.waitFor(() => expect(guest.seen.room?.rules).toEqual(rules))
    guest.socket.emit('room:ready', { isReady: true })
    await vi.waitFor(() => expect(host.seen.room?.players.every((p) => p.isReady)).toBe(true))
    host.socket.emit('room:start')
    await vi.waitFor(() => expect(guest.seen.round?.phase).toBe('look'))
    expect((guest.seen.round as { endsIn: number }).endsIn).toBeLessThanOrEqual(10 * TIMING.secondMs)
    await vi.waitFor(() => expect(guest.seen.round?.phase).toBe('dark'))
    expect((guest.seen.round as { items: string[] }).items).toHaveLength(10)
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

describe('чат', () => {
  it('повідомлення бачать усі в кімнаті, а хто зайшов пізніше, отримує історію', async () => {
    const host = await createRoom()
    const guest = await joinRoom(host.seat.room.code, 1)
    const stranger = await createRoom()
    host.socket.emit('chat:send', { text: '  привіт  ' })
    await vi.waitFor(() => expect(guest.seen.chat).toHaveLength(1))
    expect(guest.seen.chat[0]).toMatchObject({ playerId: host.seat.playerId, name: 'Гравець 0', text: 'привіт' })
    expect(host.seen.chat).toHaveLength(1)
    expect(stranger.seen.chat).toEqual([])
    const late = await joinRoom(host.seat.room.code, 2)
    await vi.waitFor(() => expect(late.seen.history).toHaveLength(1))
  })

  it('без місця в кімнаті й з поганими даними писати не можна', async () => {
    const host = await createRoom()
    const outsider = createClient()
    outsider.socket.emit('chat:send', { text: 'я ззовні' })
    host.socket.emit('chat:send', { text: 42 } as never)
    host.socket.emit('chat:send', { text: 'я'.repeat(500) })
    await host.socket.emitWithAck('room:peek', { code: 'ZZZZ' })
    host.socket.emit('chat:send', { text: 'так можна' })
    await vi.waitFor(() => expect(host.seen.chat).toHaveLength(1))
    expect(host.seen.chat[0].text).toBe('так можна')
  })
})

describe('раунд', () => {
  type Player = Pick<ReturnType<typeof createClient>, 'seen'>

  async function startGame(hostClient = createClient()) {
    const host = await createRoom(hostClient)
    const { code } = host.seat.room
    const joined = await joinRoom(code, 1)
    const guest = { ...joined, seat: unwrap(joined.result) }
    host.socket.emit('room:ready', { isReady: true })
    guest.socket.emit('room:ready', { isReady: true })
    await vi.waitFor(() => expect(host.seen.room?.players.every((p) => p.isReady)).toBe(true))
    host.socket.emit('room:start')
    const roleOf = async ({ seen }: Player) => {
      await vi.waitFor(() => expect(seen.roles).toHaveLength(1))
      return seen.roles[0]
    }
    const roles = { host: await roleOf(host), guest: await roleOf(guest) }
    await vi.waitFor(() => expect(guest.seen.round?.phase).toBe('look'))
    return { host: { ...host, role: roles.host }, guest: { ...guest, role: roles.guest }, code }
  }

  function rebuild({ seen }: Player) {
    if (seen.round?.phase !== 'rebuild') throw new Error(`фаза ${seen.round?.phase}`)
    return seen.round
  }
  const untilPhase = (player: Player, phase: RoundState['phase']) =>
    vi.waitFor(() => expect(player.seen.round?.phase).toBe(phase), { timeout: 3000 })

  type Seated = Awaited<ReturnType<typeof startGame>>['host']

  /** Свідок одразу викриває злодія: удвох вистачає одного голосу. */
  async function catchThief(host: Seated, guest: Seated) {
    await untilPhase(host, 'vote')
    host.socket.emit('round:vote', { playerId: guest.seat.playerId })
    guest.socket.emit('round:vote', { playerId: host.seat.playerId })
    await untilPhase(host, 'reveal')
  }

  it('вп’ятьох є детектив: під час погляду кімнати він не отримує, а картку відкриває', async () => {
    const host = await createRoom()
    const guests = await Promise.all([1, 2, 3, 4].map((index) => joinRoom(host.seat.room.code, index)))
    const everyone = [host, ...guests]
    for (const { socket } of everyone) socket.emit('room:ready', { isReady: true })
    await vi.waitFor(() => expect(host.seen.room?.players.filter((p) => p.isReady)).toHaveLength(5))
    host.socket.emit('room:start')
    await vi.waitFor(() => expect(everyone.every(({ seen }) => seen.roles.length === 1)).toBe(true))
    const detectives = everyone.filter(({ seen }) => seen.roles[0] === 'detective')
    expect(detectives).toHaveLength(1)
    const [detective] = detectives
    await untilPhase(detective, 'look')
    expect(detective.seen.round).toMatchObject({ visible: {}, desk: { checks: [] } })
    await untilPhase(detective, 'rebuild')
    const item = rebuild(detective).items[0]
    detective.socket.emit('round:check', { kind: 'item', item })
    await vi.waitFor(() => expect(rebuild(detective).desk?.checks).toHaveLength(1))
    // Решта не бачить ні відповіді, ні того, що картку відкрито.
    const others = everyone.filter((one) => one !== detective)
    expect(others.map((one) => rebuild(one).desk)).toEqual([null, null, null, null])
  })

  it('під час погляду чат мовчить, а в темряві знову працює', async () => {
    const { host, guest } = await startGame()
    host.socket.emit('chat:send', { text: 'качка зліва' })
    await untilPhase(guest, 'dark')
    host.socket.emit('chat:send', { text: 'темно' })
    await vi.waitFor(() => expect(guest.seen.chat).toHaveLength(1))
    expect(guest.seen.chat[0].text).toBe('темно')
  })

  it('до розв’язки не надсилає справжню розстановку', async () => {
    const { host, guest } = await startGame()
    const messages: RoundState[] = []
    host.socket.on('round:state', (round) => messages.push(round))
    await catchThief(host, guest)
    const before = messages.filter((round) => round.phase !== 'reveal')
    expect(before.length).toBeGreaterThan(0)
    expect(JSON.stringify(before)).not.toMatch(/"(actual|thiefId|votes|total|rounds)":/)
    expect(messages.at(-1)).toHaveProperty('rounds.0.actual')
  })

  it('шафа відчиняється лише для того, хто її відчинив', async () => {
    const { host, guest } = await startGame()
    const opened = vi.fn()
    const other = vi.fn()
    host.socket.on('round:state', opened)
    guest.socket.on('round:state', other)
    host.socket.emit('round:open-wardrobe')
    await vi.waitFor(() => expect(opened).toHaveBeenCalled())
    expect(opened.mock.calls[0][0].phase).toBe('look')
    // Погляд міг уже скінчитися, тому дивимося на фази: нового погляду гість не отримав.
    expect(other.mock.calls.map(([round]) => round.phase)).not.toContain('look')
  })

  /** Злодій пробує підкинути зайвий предмет у кожну клітинку: спрацює перша вільна. */
  function plantSomething(thief: Pick<ReturnType<typeof createClient>, 'socket'>) {
    const cells = Array.from({ length: 24 }, (_, i) => ({ col: i % 6, row: Math.floor(i / 6) }))
    for (const cell of cells) thief.socket.emit('round:trick', { kind: 'change', item: null, cell })
  }

  async function startDark() {
    const { host, guest } = await startGame()
    const [thief, witness] = host.role === 'thief' ? [host, guest] : [guest, host]
    const seen: RoundState[] = []
    witness.socket.on('round:state', (round) => seen.push(round))
    await untilPhase(witness, 'dark')
    return { thief, witness, seen }
  }

  it('злодій закінчує свій хід, і всі дивляться вдруге', async () => {
    const { thief, witness, seen } = await startDark()
    plantSomething(thief)
    thief.socket.emit('round:trick-done')
    await untilPhase(witness, 'look')
    expect(witness.seen.round).toMatchObject({ isAgain: true })
    await untilPhase(witness, 'rebuild')
    expect(rebuild(witness).wasChanged).toBe(true)
    // Поки темно, свідок не отримує ні кімнати, ні того, що злодій уже щось зробив.
    const dark = seen.filter((round) => round.phase === 'dark')
    expect(dark.length).toBeGreaterThan(0)
    for (const round of dark) {
      expect(Object.keys(round).sort()).toEqual(['desk', 'items', 'phase', 'placeId', 'side', 'thiefTurn'])
      expect(round).toMatchObject({ thiefTurn: null, desk: null })
    }
  })

  it('якщо злодій нічого не змінив, другого погляду немає', async () => {
    const { thief, witness, seen } = await startDark()
    plantSomething(thief)
    thief.socket.emit('round:untrick')
    thief.socket.emit('round:trick-done')
    await untilPhase(witness, 'rebuild')
    expect(seen.filter((round) => round.phase === 'look')).toEqual([])
    expect(rebuild(witness).wasChanged).toBe(false)
  })

  it('свідок не може закінчити хід злодія, а забутий хід закінчується сам', async () => {
    const { witness } = await startDark()
    witness.socket.emit('round:trick-done')
    await new Promise((resolve) => setTimeout(resolve, TIMING.darkMs / 3))
    expect(witness.seen.round?.phase).toBe('dark')
    await untilPhase(witness, 'rebuild')
  })

  it('те, що поставив один, бачать усі, разом із тим, хто це зробив', async () => {
    const { host, guest } = await startGame()
    await untilPhase(host, 'rebuild')
    host.socket.emit('round:hold', { item: 'duck' })
    await vi.waitFor(() => expect(rebuild(guest).heldBy.duck).toBe(host.seat.playerId))
    host.socket.emit('round:place', { cell: { col: 1, row: 3 } })
    await vi.waitFor(() => expect(rebuild(guest).placed.duck).toEqual({ col: 1, row: 3 }))
    expect(rebuild(guest).movedBy.duck).toBe(host.seat.playerId)
    expect(rebuild(guest).heldBy).toEqual({})
  })

  it('предмет, який хтось тримає, інший не візьме, поки він не звільниться', async () => {
    const { host, guest } = await startGame()
    await untilPhase(host, 'rebuild')
    host.socket.emit('round:hold', { item: 'duck' })
    await vi.waitFor(() => expect(rebuild(guest).heldBy.duck).toBe(host.seat.playerId))
    guest.socket.emit('round:hold', { item: 'duck' })
    guest.socket.emit('round:place', { cell: { col: 1, row: 3 } })
    await vi.waitFor(() => expect(rebuild(guest).heldBy).toEqual({}))
    expect(rebuild(guest).placed).toEqual({})
    guest.socket.emit('round:hold', { item: 'duck' })
    await vi.waitFor(() => expect(rebuild(host).heldBy.duck).toBe(guest.seat.playerId))
  })

  it('закінчує відновлення, коли всі готові', async () => {
    const { host, guest } = await startGame()
    await untilPhase(host, 'rebuild')
    host.socket.emit('round:done', { isDone: true })
    await vi.waitFor(() => expect(rebuild(guest).done).toEqual([host.seat.playerId]))
    guest.socket.emit('round:done', { isDone: true })
    await vi.waitFor(() => expect(guest.seen.round?.phase).toBe('vote'), { timeout: 500 })
  })

  it('хто зайшов посеред гри, чекає і грає в наступній грі', async () => {
    const { host, guest, code } = await startGame()
    const late = await joinRoom(code, 2)
    unwrap(late.result)
    await untilPhase(late, 'waiting')
    late.socket.emit('room:start')
    await catchThief(host, guest)
    host.socket.emit('room:start')
    await untilPhase(late, 'look')
  })

  it('після перезавантаження гравець бачить поточну фазу зі свого боку', async () => {
    const { guest, code } = await startGame()
    await untilPhase(guest, 'rebuild')
    const { side } = rebuild(guest)
    guest.socket.disconnect()
    const again = createClient()
    await again.socket.emitWithAck('room:resume', { code, token: guest.seat.token })
    await untilPhase(again, 'rebuild')
    expect(rebuild(again).side).toBe(side)
  })

  it('якщо гравців лишилося замало, повертає в лобі', async () => {
    const { host, guest } = await startGame()
    // Якщо виходить злодій, раунд закінчується інакше, тому виходить свідок.
    const [witness, thief] = guest.role === 'witness' ? [guest, host] : [host, guest]
    witness.socket.emit('room:leave')
    await vi.waitFor(() => expect(thief.seen.room?.phase).toBe('lobby'))
    expect(thief.seen.room?.players[0].isReady).toBe(false)
    expect(reports).toMatchObject([{ ending: 'abandoned', players: 2, version: 'test' }])
  })

  it('після розв’язки ведучий може повернути всіх у лобі', async () => {
    const { host, guest } = await startGame()
    guest.socket.emit('room:lobby')
    host.socket.emit('room:lobby')
    await catchThief(host, guest)
    expect(host.seen.room?.phase).toBe('playing')
    host.socket.emit('room:lobby')
    await vi.waitFor(() => expect(guest.seen.room?.phase).toBe('lobby'))
  })

  it('коли проголосували всі, голосування закінчується раніше', async () => {
    const { host, guest } = await startGame()
    await untilPhase(host, 'vote')
    const started = Date.now()
    host.socket.emit('round:vote', { playerId: guest.seat.playerId })
    guest.socket.emit('round:vote', { playerId: host.seat.playerId })
    await untilPhase(host, 'reveal')
    expect(Date.now() - started).toBeLessThan(TIMING.voteMs / 2)
    expect(host.seen.round).toMatchObject({ winner: 'team', isSkipped: false })
  })

  it('після кінця гри записує один підсумок без імен і коду кімнати', async () => {
    const { host, guest, code } = await startGame()
    await catchThief(host, guest)
    // Повернення в лобі після розв'язки - не покинута гра, другого запису немає.
    host.socket.emit('room:lobby')
    await vi.waitFor(() => expect(guest.seen.room?.phase).toBe('lobby'))
    expect(reports).toHaveLength(1)
    expect(reports[0]).toMatchObject({
      version: 'test',
      choice: 'apartment',
      rules: DEFAULT_RULES,
      players: 2,
      left: 0,
      ending: 'team',
      caughtRound: 1,
      rounds: [{ place: 'apartment', thiefVotes: 1, voters: 2, trick: 'none' }],
    })
    const line = JSON.stringify(reports[0])
    for (const secret of [code, 'Гравець', host.seat.playerId, AVATAR_IDS[0]]) expect(line).not.toContain(secret)
  })

  it('гра пишеться в історію лише тому, хто в акаунті, з його роллю й результатом', async () => {
    const hostClient = createClient()
    const accountId = await signIn(hostClient.socket, 'Ведучий')
    const stickers: string[][] = []
    hostClient.socket.on('account:stickers', (ids) => stickers.push(ids))
    const { host, guest } = await startGame(hostClient)
    await catchThief(host, guest)
    await vi.waitFor(() => expect(store.saved.games).toHaveLength(1))
    // Перша гра з друзями - перша наліпка. Гість без акаунта нічого не отримує.
    await vi.waitFor(() => expect(stickers).toEqual([['firstCase']]))
    const [[owner, result]] = store.saved.games
    expect(owner).toBe(accountId)
    expect(result).toMatchObject({
      role: host.role,
      outcome: host.role === 'thief' ? 'loss' : 'win',
      ending: 'team',
      players: 2,
      rounds: 1,
      caughtRound: 1,
      places: ['apartment'],
    })
  })

  it('прикраса гравця - з його акаунта, а та, що надіслав сам клієнт, не діє', async () => {
    const hostClient = createClient()
    const accountId = await signIn(hostClient.socket, 'Ведучий')
    await store.saveGame(accountId, {
      at: '2026-12-25T10:00:00.000Z',
      role: 'witness',
      outcome: 'win',
      ending: 'team',
      players: 4,
      rounds: 1,
      correct: 3,
      correctToWin: 12,
      caughtRound: 1,
      places: ['apartment'],
    })
    expect(await hostClient.socket.emitWithAck('account:accessory', { accessory: 'fedora' })).toEqual({ ok: true, value: null })
    const host = await createRoom(hostClient)
    const guest = await joinRoom(host.seat.room.code, 1)
    unwrap(guest.result)
    // Гість без акаунта пробує дописати корону у свій профіль.
    const sneaky = createClient()
    const forged = { code: host.seat.room.code, profile: { ...profile(2), accessory: 'crown' } }
    unwrap(await sneaky.socket.emitWithAck('room:join', forged as never))
    await vi.waitFor(() => expect(host.seen.room?.players).toHaveLength(3))
    expect(host.seen.room?.players.map((player) => player.accessory)).toEqual(['fedora', null, null])
  })

  it('гру без переможця в історію не пишемо, навіть коли пішов саме злодій', async () => {
    const hostClient = createClient()
    await signIn(hostClient.socket, 'Ведучий')
    const { guest } = await startGame(hostClient)
    guest.socket.emit('room:leave')
    // Пішов злодій - thiefLeft, свідок - abandoned. Обидва без переможця.
    await vi.waitFor(() => expect(reports).toHaveLength(1))
    expect(['abandoned', 'thiefLeft']).toContain(reports[0].ending)
    expect(store.saved.games).toHaveLength(0)
  })

  it('якщо злодія не викрито, після перерви починається новий раунд', async () => {
    const { host, guest } = await startGame()
    await untilPhase(host, 'break')
    expect(Object.keys(host.seen.round!).sort()).toEqual(['endsIn', 'nextRound', 'phase'])
    await untilPhase(guest, 'look')
    await untilPhase(guest, 'vote')
    expect(guest.seen.round).toMatchObject({ round: 2 })
  })

  it('злодій вийшов: гру закінчено без переможця, решта про це дізнається', async () => {
    const { host, guest } = await startGame()
    const [thief, witness] = guest.role === 'thief' ? [guest, host] : [host, guest]
    thief.socket.emit('room:leave')
    await untilPhase(witness, 'reveal')
    expect(witness.seen.round).toMatchObject({ winner: null })
    expect(witness.seen.left).toHaveLength(1)
    expect(reports).toMatchObject([{ ending: 'thiefLeft', left: 1 }])
  })

  it('пропустити розв’язку може лише ведучий', async () => {
    const { host, guest } = await startGame()
    await catchThief(host, guest)
    guest.socket.emit('round:skip')
    await guest.socket.emitWithAck('room:peek', { code: 'ZZZZ' })
    expect(host.seen.round).toMatchObject({ isSkipped: false })
    host.socket.emit('round:skip')
    await vi.waitFor(() => expect(guest.seen.round).toMatchObject({ isSkipped: true }))
  })
})

describe('соло', () => {
  function startSolo() {
    const client = createClient()
    const states: SoloState[] = []
    client.socket.on('solo:state', (state) => states.push(state))
    client.socket.emit('solo:start')
    const last = () => states.at(-1)
    const until = (check: (state: SoloState | undefined) => boolean) =>
      vi.waitFor(() => expect(check(last())).toBe(true), { timeout: 3000 })
    return { ...client, states, last, until }
  }

  it('проходить раунд: погляд, відновлення, підсумок, новий рівень', async () => {
    const solo = startSolo()
    await solo.until((state) => state?.round?.phase === 'look')
    expect(solo.last()).toMatchObject({ level: 1, lives: 3, score: 0, result: null })
    await solo.until((state) => state?.round?.phase === 'rebuild')
    solo.socket.emit('round:done', { isDone: true })
    // Нічого не поставив - мінус серце, а справжню розстановку видно лише тепер.
    await solo.until((state) => state?.result !== null)
    expect(solo.last()).toMatchObject({ lives: 2, round: null, result: { isPassed: false } })
    solo.socket.emit('solo:next')
    await solo.until((state) => state?.level === 2 && state.round?.phase === 'look')
  })

  it('пауза зупиняє час фази, а поки вона триває, у кімнаті нічого не змінюється', async () => {
    const solo = startSolo()
    await solo.until((state) => state?.round?.phase === 'look')
    solo.socket.emit('solo:pause')
    await solo.until((state) => state?.isPaused === true)
    const paused = solo.last()
    const left = paused?.round && 'endsIn' in paused.round ? paused.round.endsIn : 0
    // Погляд у тестах - менше 0,1 с. Чекаємо втричі довше: фаза мала б скінчитися.
    await new Promise((resolve) => setTimeout(resolve, 300))
    expect(solo.last()?.round?.phase).toBe('look')
    expect(solo.last()?.isPaused).toBe(true)

    solo.socket.emit('solo:resume')
    await solo.until((state) => state?.isPaused === false)
    const resumed = solo.last()
    expect(resumed?.round && 'endsIn' in resumed.round ? resumed.round.endsIn : -1).toBeLessThanOrEqual(left)
    await solo.until((state) => state?.round?.phase === 'rebuild')

    // На паузі «Готово» не діє.
    solo.socket.emit('solo:pause')
    await solo.until((state) => state?.isPaused === true)
    solo.socket.emit('round:done', { isDone: true })
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(solo.last()?.round?.phase).toBe('rebuild')
    solo.socket.emit('solo:resume')
    solo.socket.emit('round:done', { isDone: true })
    await solo.until((state) => state?.result !== null)
    // Після раунду годинника немає: пауза нічого не робить.
    solo.socket.emit('solo:pause')
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(solo.last()?.isPaused).toBe(false)
  })

  it('зіграний рівень пишеться в історію акаунта й дає рекорд, а гра гостя - ні', async () => {
    const client = createClient()
    const accountId = await signIn(client.socket, 'Сова')
    const solo = { ...client, states: [] as SoloState[] }
    solo.socket.on('solo:state', (state) => solo.states.push(state))
    solo.socket.emit('solo:start')
    await vi.waitFor(() => expect(solo.states.at(-1)?.round?.phase).toBe('rebuild'), { timeout: 3000 })
    solo.socket.emit('round:done', { isDone: true })
    await vi.waitFor(() => expect(solo.states.at(-1)?.result).not.toBeNull(), { timeout: 3000 })
    solo.socket.emit('solo:leave')
    await vi.waitFor(() => expect(store.saved.solos).toHaveLength(1))
    expect(store.saved.solos[0]).toEqual([accountId, expect.objectContaining({ levels: 1, passed: 0, ending: 'abandoned' })])

    // Гість, що лише подивився й пішов, нічого не записує.
    const guest = startSolo()
    await guest.until((state) => state?.round?.phase === 'look')
    guest.socket.emit('solo:leave')
    await vi.waitFor(() => expect(soloReports).toHaveLength(2))
    expect(store.saved.solos).toHaveLength(1)
  })

  it('кімната соло нікому не заважає, а вихід записує підсумок без імен', async () => {
    const solo = startSolo()
    await solo.until((state) => state?.round?.phase === 'look')
    const host = await createRoom()
    expect(host.seat.room.players).toHaveLength(1)
    solo.socket.emit('solo:leave')
    await vi.waitFor(() => expect(soloReports).toMatchObject([{ ending: 'abandoned', version: 'test' }]))
    expect(JSON.stringify(soloReports)).not.toMatch(/name|avatar|token/)
  })

  it('створити кімнату - значить покинути соло', async () => {
    const solo = startSolo()
    await solo.until((state) => state?.round?.phase === 'look')
    unwrap(await solo.socket.emitWithAck('room:create', profile(0)))
    await vi.waitFor(() => expect(soloReports).toHaveLength(1))
  })
})
