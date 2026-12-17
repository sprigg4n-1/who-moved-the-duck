import { createServer } from 'node:http'
import { Server } from 'socket.io'
import { config } from './config.ts'
import { type GameServer, registerRooms } from './rooms/handlers.ts'

const SEAT_HOLD_MS = 60_000
/** Найбільше повідомлення від клієнта, у байтах. Нашим вистачає з великим запасом. */
const MAX_MESSAGE = 10_000

const http = createServer((_request, response) => response.end('ok'))
const io: GameServer = new Server(http, { maxHttpBufferSize: MAX_MESSAGE })

registerRooms(io, {
  minPlayers: config.MIN_PLAYERS,
  seatHoldMs: SEAT_HOLD_MS,
  timing: {
    roleMs: 6_000,
    lookMs: 15_000,
    trickFromMs: 5_000,
    trickToMs: 7_000,
    darkMs: 2_000,
    afterDarkMs: 5_000,
    rebuildMs: 180_000,
    voteMs: 45_000,
    lastVoteMs: 5_000,
    holdMs: 5_000,
  },
})

http.listen(config.PORT, () => {
  console.log(`Сервер гри: порт ${config.PORT}, гравців щонайменше ${config.MIN_PLAYERS}`)
})
