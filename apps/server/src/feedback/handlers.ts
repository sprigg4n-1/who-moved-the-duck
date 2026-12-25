import {
  type Feedback,
  FEEDBACK_CONTACT_MAX,
  FEEDBACK_KINDS,
  FEEDBACK_MAX,
  FEEDBACK_MIN,
  type FeedbackError,
  type Result,
} from '@duck/shared'
import { z } from 'zod'
import { addressOf } from '../address.ts'
import { Limiter } from '../accounts/Limiter.ts'
import type { GameServer } from '../rooms/handlers.ts'

const Short = z.string().max(40)
const FeedbackSchema = z.object({
  kind: z.enum(FEEDBACK_KINDS),
  text: z.string().trim().min(FEEDBACK_MIN).max(FEEDBACK_MAX),
  contact: z.string().trim().max(FEEDBACK_CONTACT_MAX),
  context: z.object({ screen: Short, look: Short, language: Short, viewport: Short }),
})

/** Відгуки з однієї адреси: досить, щоб дописати забуте, але не засипати пошту. */
const FEEDBACK_PER_ADDRESS = 3
const FEEDBACK_WINDOW_MS = 10 * 60_000
/** Браузер і пристрій - із заголовка User-Agent. Довші обрізаємо. */
const DEVICE_MAX = 300

/** Відгук разом з тим, що знає сам сервер. */
export type FeedbackRecord = Feedback & { device: string; version: string }

export type FeedbackStore = { saveFeedback: (record: FeedbackRecord) => Promise<void> }

export type FeedbackOptions = {
  /** Куди зберегти: база. null - бази немає. */
  store: FeedbackStore | null
  /** Як сповістити: лист розробникові. null - пошту не налаштовано. */
  notify: ((record: FeedbackRecord) => Promise<void>) | null
  version: string
  now?: () => number
  /** Не вдалося зберегти чи надіслати. Сам гравець бачить unavailable, лише якщо не вдалося нічого. */
  onError?: (error: unknown) => void
}

type Reply = (result: Result<null, FeedbackError>) => void

/**
 * Відгук спершу йде в базу, щоб не загубився, і паралельно - листом. Досить, щоб удалося одне з двох.
 */
export function registerFeedback(io: GameServer, { store, notify, version, now, onError }: FeedbackOptions): void {
  const limiter = new Limiter(FEEDBACK_PER_ADDRESS, FEEDBACK_WINDOW_MS, now)
  const targets = [store?.saveFeedback, notify].filter((target) => target !== null && target !== undefined)

  io.on('connection', (socket) => {
    const address = addressOf(socket)
    const device = (socket.handshake.headers['user-agent'] ?? '').slice(0, DEVICE_MAX)

    socket.on('feedback:send', async (data, reply) => {
      const send: Reply = typeof reply === 'function' ? reply : () => {}
      const request = FeedbackSchema.safeParse(data)
      if (!request.success) return send({ ok: false, error: 'invalid' })
      if (limiter.isBlocked(address)) return send({ ok: false, error: 'limited' })
      if (targets.length === 0) return send({ ok: false, error: 'unavailable' })
      limiter.count(address)
      const record: FeedbackRecord = { ...request.data, device, version }
      const results = await Promise.allSettled(targets.map((target) => target(record)))
      for (const result of results) if (result.status === 'rejected') onError?.(result.reason)
      send(results.some((result) => result.status === 'fulfilled') ? { ok: true, value: null } : { ok: false, error: 'unavailable' })
    })
  })
}
