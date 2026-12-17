import type { ClientToServerEvents, ServerToClientEvents } from '@duck/shared'
import { io, type Socket } from 'socket.io-client'

export const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io()
