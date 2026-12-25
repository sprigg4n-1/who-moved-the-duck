import { createServer, type Server as HttpServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import type { ClientToServerEvents, Feedback, ServerToClientEvents } from '@duck/shared'
import { Server } from 'socket.io'
import { io as connect, type Socket } from 'socket.io-client'
import { afterEach, describe, expect, it } from 'vitest'
import type { GameServer } from '../rooms/handlers.ts'
import { type FeedbackOptions, type FeedbackRecord, registerFeedback } from './handlers.ts'
import { createMailer, formatFeedbackMail } from './mail.ts'

type Client = Socket<ServerToClientEvents, ClientToServerEvents>

const BUG: Feedback = {
  kind: 'bug',
  text: 'Предмет не ставиться на шафу',
  contact: 'kit@example.com',
  context: { screen: 'rebuild', look: 'noir', language: 'uk', viewport: '390x844' },
}

let http: HttpServer
let io: GameServer
let clients: Client[] = []

async function start(options: Partial<FeedbackOptions>) {
  http = createServer()
  io = new Server(http)
  registerFeedback(io, { store: null, notify: null, version: 'abc1234', ...options })
  await new Promise<void>((resolve) => http.listen(0, resolve))
  const { port } = http.address() as AddressInfo
  const client: Client = connect(`http://localhost:${port}`, { transports: ['websocket'], extraHeaders: { 'user-agent': 'test-agent' } })
  clients.push(client)
  return client
}

afterEach(async () => {
  for (const client of clients) client.disconnect()
  clients = []
  await io.close()
})

describe('відгуки', () => {
  it('зберігає й надсилає відгук разом з версією, без адреси гравця', async () => {
    const saved: FeedbackRecord[] = []
    const sent: FeedbackRecord[] = []
    const client = await start({
      store: { saveFeedback: async (record) => void saved.push(record) },
      notify: async (record) => void sent.push(record),
    })
    expect(await client.emitWithAck('feedback:send', BUG)).toEqual({ ok: true, value: null })
    expect(saved).toEqual(sent)
    expect(saved[0]).toMatchObject({ ...BUG, version: 'abc1234', device: 'test-agent' })
    expect(JSON.stringify(saved[0])).not.toMatch(/127\.0\.0\.1|::1/)
  })

  it('відкидає порожній чи задовгий відгук і невідомий тип', async () => {
    const client = await start({ notify: async () => {} })
    for (const bad of [{ ...BUG, text: '   ' }, { ...BUG, text: 'а'.repeat(1001) }, { ...BUG, kind: 'spam' }]) {
      expect(await client.emitWithAck('feedback:send', bad as Feedback)).toEqual({ ok: false, error: 'invalid' })
    }
  })

  it('не більше трьох відгуків за десять хвилин з однієї адреси', async () => {
    const client = await start({ notify: async () => {} })
    for (let i = 0; i < 3; i++) expect((await client.emitWithAck('feedback:send', BUG)).ok).toBe(true)
    expect(await client.emitWithAck('feedback:send', BUG)).toEqual({ ok: false, error: 'limited' })
  })

  it('досить, щоб удалося одне: лист не пішов, але відгук у базі', async () => {
    const errors: unknown[] = []
    const client = await start({
      store: { saveFeedback: async () => {} },
      notify: async () => Promise.reject(new Error('down')),
      onError: (error) => errors.push(error),
    })
    expect(await client.emitWithAck('feedback:send', BUG)).toEqual({ ok: true, value: null })
    expect(errors).toHaveLength(1)
  })

  it('без бази й пошти каже, що зараз не вийде', async () => {
    const client = await start({})
    expect(await client.emitWithAck('feedback:send', BUG)).toEqual({ ok: false, error: 'unavailable' })
  })
})

describe('лист з відгуком', () => {
  const record: FeedbackRecord = { ...BUG, device: 'Тест', version: 'abc1234' }

  it('тема з типом і початком тексту, відповідь - гравцеві, якщо він лишив пошту', () => {
    const mail = formatFeedbackMail(record)
    expect(mail.subject).toBe('[Баг] Предмет не ставиться на шафу')
    expect(mail.text).toContain('Екран: rebuild')
    expect(mail.replyTo).toBe('kit@example.com')
    expect(formatFeedbackMail({ ...record, contact: '@kit' }).replyTo).toBeUndefined()
  })

  it('надсилає через Resend і падає з кодом, якщо Resend відмовив', async () => {
    const calls: [string, RequestInit][] = []
    let status = 200
    const fake = (async (url: string, init: RequestInit) => {
      calls.push([url, init])
      return new Response('{}', { status })
    }) as typeof fetch
    const mail = createMailer({ apiKey: 'key', to: 'game@example.com', from: 'Duck <a@b.c>', fetch: fake })
    await mail(record)
    expect(calls[0][0]).toBe('https://api.resend.com/emails')
    expect(JSON.parse(calls[0][1].body as string)).toMatchObject({ to: ['game@example.com'], reply_to: 'kit@example.com' })
    status = 403
    await expect(mail(record)).rejects.toMatchObject({ code: 'resend-403' })
  })
})
