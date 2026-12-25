import {
  type AccessoryId,
  type ClientToServerEvents,
  hasSticker,
  type Result,
  type RoomError,
  type Seat,
  type ServerToClientEvents,
  STICKERS,
} from '@duck/shared'
import type { Server, Socket } from 'socket.io'
import { type HistoryStore, toGameResult, toSoloResult } from '../accounts/history.ts'
import { GameRunner, type GameTiming } from '../game/GameRunner.ts'
import type { GameReport } from '../game/report.ts'
import { type SoloReport, SoloRunner } from '../solo/SoloRunner.ts'
import { createCode } from './code.ts'
import { type Member, Room } from './Room.ts'
import {
  ChatSchema,
  CheckSchema,
  DoneSchema,
  HoldSchema,
  JoinSchema,
  KickSchema,
  PeekSchema,
  PlaceChoiceSchema,
  PlaceSchema,
  ProfileSchema,
  ReadySchema,
  ResumeSchema,
  RulesSchema,
  TrickSchema,
  VoteSchema,
} from './schemas.ts'

type SocketData = {
  seat?: { room: Room; playerId: string }
  solo?: SoloRunner
  /** Акаунт, якщо гравець увійшов. Гра без акаунта працює так само. */
  account?: { id: string; accessory: AccessoryId | null }
}
type NoEvents = Record<string, never>

export type GameServer = Server<ClientToServerEvents, ServerToClientEvents, NoEvents, SocketData>
export type GameSocket = Socket<ClientToServerEvents, ServerToClientEvents, NoEvents, SocketData>

type Options = {
  minPlayers: number
  /** Скільки тримати місце гравця, у якого зник зв'язок. */
  seatHoldMs: number
  timing: GameTiming
  /** Підсумок кожної гри для балансу. */
  onGameEnd?: (report: GameReport) => void
  /** Підсумок кожної гри самому. */
  onSoloEnd?: (report: SoloReport) => void
  /** Версія гри в підсумку: коміт або local. */
  version?: string
  /** Куди писати результати тих, хто в акаунті. Без нього історії немає. */
  history?: HistoryStore | null
  onHistoryError?: (error: unknown) => void
}

/** Темрява в соло: злодій «думає», а гравець чекає. */
const SOLO_DARK_SECONDS = 3
const SOLO_AGAIN_SECONDS = 5
const SOLO_REBUILD_SECONDS = 120

/** Якщо в раунді лишилося менше гравців, грати вже нема з ким. */
const MIN_TO_CONTINUE = 3

const fail = (error: RoomError): { ok: false; error: RoomError } => ({ ok: false, error })

/** Клієнт міг не передати функцію відповіді. Тоді відповідати нікому. */
function safe<T>(reply: (result: Result<T>) => void): (result: Result<T>) => void {
  return typeof reply === 'function' ? reply : () => {}
}

export function registerRooms(
  io: GameServer,
  { minPlayers, seatHoldMs, timing, onGameEnd, onSoloEnd, version, history, onHistoryError }: Options,
): void {
  const rooms = new Map<string, Room>()
  const games = new Map<Room, GameRunner>()
  const connections = new Map<string, GameSocket>()
  const seatTimers = new Map<string, NodeJS.Timeout>()

  const broadcast = (room: Room) => io.to(room.code).emit('room:state', room.toState())

  /** Кожному гравцеві - лише його погляд на раунд. */
  const sendRound = (room: Room, playerId: string) => {
    const game = games.get(room)
    if (game) connections.get(playerId)?.emit('round:state', game.viewFor(playerId))
  }

  const broadcastRound = (room: Room) => {
    for (const playerId of room.onlineIds) sendRound(room, playerId)
  }

  const saveHistory = (save: () => Promise<void>) => {
    save().catch((error: unknown) => onHistoryError?.(error))
  }

  /** Записує гру й каже гравцеві, які наліпки він щойно отримав. */
  const saveWithStickers = (
    store: HistoryStore,
    accountId: string,
    socketOf: () => GameSocket | undefined,
    save: () => Promise<void>,
  ) => {
    saveHistory(async () => {
      const before = (await store.getHistory(accountId, 0)).stats
      await save()
      const after = (await store.getHistory(accountId, 0)).stats
      const earned = STICKERS.filter((sticker) => hasSticker(after, sticker) && !hasSticker(before, sticker))
      const socket = socketOf()
      // Гравець міг уже вийти з акаунта або зайти в інший.
      if (earned.length > 0 && socket?.data.account?.id === accountId) {
        socket.emit('account:stickers', earned.map((sticker) => sticker.id))
      }
    })
  }

  /** Хто з гравців в акаунті на початку гри. Один акаунт у двох вкладках рахуємо раз. */
  const getAccounts = (room: Room) => {
    const accounts = new Map<string, string>()
    for (const { id } of room.onlinePlayers) {
      const accountId = connections.get(id)?.data.account?.id
      if (accountId && ![...accounts.values()].includes(accountId)) accounts.set(id, accountId)
    }
    return accounts
  }

  const startRound = (room: Room) => {
    games.get(room)?.stop()
    const onChange = () => broadcastRound(room)
    const accounts = getAccounts(room)
    const onEnd = (report: GameReport) => {
      onGameEnd?.(report)
      // В історію - лише ігри з переможцем. Коли хтось пішов (навіть злодій у першому
      // погляді), гра обривається, і такий запис нічого б не сказав.
      if (!history || (report.ending !== 'team' && report.ending !== 'thief')) return
      for (const [playerId, accountId] of accounts) {
        saveWithStickers(
          history,
          accountId,
          () => connections.get(playerId),
          () => history.saveGame(accountId, toGameResult(report, game.roleOf(playerId))),
        )
      }
    }
    const game: GameRunner = new GameRunner(room.onlinePlayers, room.placeId, room.rules, timing, onChange, onEnd, version)
    games.set(room, game)
    broadcast(room)
    broadcastRound(room)
  }

  const endRound = (room: Room) => {
    games.get(room)?.abandon()
    games.delete(room)
  }

  const returnToLobby = (room: Room) => {
    endRound(room)
    room.returnToLobby()
    broadcast(room)
  }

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

    const name = room.getName(playerId)
    room.remove(playerId)
    if (room.isEmpty) {
      endRound(room)
      rooms.delete(room.code)
      return
    }
    broadcast(room)
    if (name) io.to(room.code).emit('room:left', name)

    const game = games.get(room)
    if (!game) return
    game.removePlayer(playerId, room.onlineIds)
    const needed = Math.min(MIN_TO_CONTINUE, minPlayers)
    if (!game.isOver && game.playerCount < needed) returnToLobby(room)
  }

  const leaveCurrentRoom = (socket: GameSocket) => {
    const { seat } = socket.data
    if (seat) removePlayer(seat.room, seat.playerId)
  }

  const soloTiming = {
    secondMs: timing.secondMs,
    darkMs: SOLO_DARK_SECONDS * timing.secondMs,
    againMs: SOLO_AGAIN_SECONDS * timing.secondMs,
    rebuildMs: SOLO_REBUILD_SECONDS * timing.secondMs,
  }

  const leaveSolo = (socket: GameSocket) => {
    socket.data.solo?.abandon()
    socket.data.solo = undefined
  }

  const takeSeat = (socket: GameSocket, room: Room, member: Member): Result<Seat> => {
    leaveSolo(socket)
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
    sendRound(room, member.id)
    socket.emit('chat:history', room.chat.history)
    return { ok: true, value: { playerId: member.id, token: member.token, room: room.toState() } }
  }

  io.on('connection', (socket) => {
    socket.on('room:create', (data, reply) => {
      const profile = ProfileSchema.safeParse(data)
      if (!profile.success) return safe(reply)(fail('invalid'))

      leaveCurrentRoom(socket)
      const room = new Room(createCode((code) => rooms.has(code)), minPlayers)
      const member = room.join(profile.data, socket.data.account?.accessory ?? null)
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

      const member = room.join(request.data.profile, socket.data.account?.accessory ?? null)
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

    socket.on('room:place', (data) => {
      const { seat } = socket.data
      const request = PlaceChoiceSchema.safeParse(data)
      if (!seat || !request.success) return
      if (seat.room.setPlace(seat.playerId, request.data.placeId)) broadcast(seat.room)
    })

    socket.on('room:rules', (data) => {
      const { seat } = socket.data
      const request = RulesSchema.safeParse(data)
      if (!seat || !request.success) return
      if (seat.room.setRules(seat.playerId, request.data)) broadcast(seat.room)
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
      if (!seat) return
      const { room, playerId } = seat
      const isNextRound = games.get(room)?.isOver && room.canPlayAgain(playerId)
      if (isNextRound || room.start(playerId)) startRound(room)
    })

    socket.on('room:lobby', () => {
      const { seat } = socket.data
      if (!seat?.room.isHost(seat.playerId) || !games.get(seat.room)?.isOver) return
      returnToLobby(seat.room)
    })

    socket.on('round:open-wardrobe', () => {
      const { seat, solo } = socket.data
      if (solo) return solo.openWardrobe()
      if (seat && games.get(seat.room)?.openWardrobe(seat.playerId)) {
        sendRound(seat.room, seat.playerId)
      }
    })

    socket.on('round:trick', (data) => {
      const { seat } = socket.data
      const request = TrickSchema.safeParse(data)
      if (seat && request.success) games.get(seat.room)?.planTrick(seat.playerId, request.data)
    })

    socket.on('round:untrick', () => {
      const { seat } = socket.data
      if (seat) games.get(seat.room)?.cancelTrick(seat.playerId)
    })

    socket.on('round:trick-done', () => {
      const { seat } = socket.data
      if (seat) games.get(seat.room)?.finishTrick(seat.playerId)
    })

    socket.on('round:hold', (data) => {
      const { seat } = socket.data
      const request = HoldSchema.safeParse(data)
      if (socket.data.solo && request.success) return socket.data.solo.hold(request.data.item)
      if (seat && request.success) games.get(seat.room)?.hold(seat.playerId, request.data.item)
    })

    socket.on('round:place', (data) => {
      const { seat } = socket.data
      const request = PlaceSchema.safeParse(data)
      if (socket.data.solo && request.success) return socket.data.solo.place(request.data.cell)
      if (seat && request.success) games.get(seat.room)?.place(seat.playerId, request.data.cell)
    })

    socket.on('round:remove', () => {
      const { seat, solo } = socket.data
      if (solo) return solo.remove()
      if (seat) games.get(seat.room)?.remove(seat.playerId)
    })

    socket.on('round:done', (data) => {
      const { seat } = socket.data
      const request = DoneSchema.safeParse(data)
      if (socket.data.solo && request.success) return request.data.isDone ? socket.data.solo.finish() : undefined
      if (!seat || !request.success) return
      const { room, playerId } = seat
      games.get(room)?.setDone(playerId, request.data.isDone, room.onlineIds)
    })

    socket.on('round:vote', (data) => {
      const { seat } = socket.data
      const request = VoteSchema.safeParse(data)
      if (!seat || !request.success) return
      const { room, playerId } = seat
      games.get(room)?.vote(playerId, request.data.playerId, room.onlineIds)
    })

    socket.on('round:check', (data) => {
      const { seat } = socket.data
      const request = CheckSchema.safeParse(data)
      if (seat && request.success) games.get(seat.room)?.check(seat.playerId, request.data)
    })

    socket.on('round:skip', () => {
      const { seat } = socket.data
      const game = seat && games.get(seat.room)
      if (game?.isOver && seat?.room.isHost(seat.playerId)) game.skipReveal()
    })

    socket.on('chat:send', (data) => {
      const { seat } = socket.data
      const request = ChatSchema.safeParse(data)
      if (!seat || !request.success) return
      const { room, playerId } = seat
      const author = room.getMember(playerId)
      if (!author || games.get(room)?.isLooking) return
      const message = room.chat.add(author, request.data.text, Date.now())
      if (message) io.to(room.code).emit('chat:message', message)
    })

    socket.on('room:leave', () => leaveCurrentRoom(socket))

    socket.on('solo:start', () => {
      leaveCurrentRoom(socket)
      leaveSolo(socket)
      const onEnd = (report: SoloReport) => {
        onSoloEnd?.(report)
        const accountId = socket.data.account?.id
        if (history && accountId && report.rounds.length > 0) {
          saveWithStickers(history, accountId, () => socket, () => history.saveSolo(accountId, toSoloResult(report)))
        }
      }
      const solo: SoloRunner = new SoloRunner(
        soloTiming,
        () => socket.emit('solo:state', solo.view()),
        onEnd,
        version,
      )
      socket.data.solo = solo
      socket.emit('solo:state', solo.view())
    })

    socket.on('solo:next', () => socket.data.solo?.next())
    socket.on('solo:pause', () => socket.data.solo?.pause())
    socket.on('solo:resume', () => socket.data.solo?.resume())

    socket.on('solo:leave', () => leaveSolo(socket))

    socket.on('disconnect', () => {
      leaveSolo(socket)
      const { seat } = socket.data
      if (!seat) return
      const { room, playerId } = seat
      connections.delete(playerId)
      room.setOnline(playerId, false)
      broadcast(room)
      // Решта могла чекати лише на нього.
      games.get(room)?.update(room.onlineIds)
      seatTimers.set(
        playerId,
        setTimeout(() => removePlayer(room, playerId), seatHoldMs),
      )
    })
  })
}
