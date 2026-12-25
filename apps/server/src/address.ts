import type { GameSocket } from './rooms/handlers.ts'

/**
 * Адреса гравця. На Render перед сервером стоїть проксі, і справжню адресу він дописує
 * в кінець X-Forwarded-For. Початок заголовка може підробити сам клієнт, тому беремо кінець.
 */
export function addressOf(socket: GameSocket): string {
  const forwarded = socket.handshake.headers['x-forwarded-for']
  const last = (Array.isArray(forwarded) ? forwarded.join(',') : forwarded)?.split(',').pop()?.trim()
  return last || socket.handshake.address
}
