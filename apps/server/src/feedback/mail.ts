import type { FeedbackKind } from '@duck/shared'
import type { FeedbackRecord } from './handlers.ts'

const RESEND_URL = 'https://api.resend.com/emails'
const TIMEOUT_MS = 10_000
const SUBJECT_TEXT = 60
const KIND_NAMES: Record<FeedbackKind, string> = { bug: 'Баг', idea: 'Ідея', other: 'Відгук' }
/** Схоже на пошту: тоді «Відповісти» в листі одразу піде гравцеві. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export type MailOptions = {
  apiKey: string
  /** Куди слати: пошта гри. */
  to: string
  /** Від кого. Без власного домену Resend дозволяє лише onboarding@resend.dev і лише на пошту свого акаунта. */
  from: string
  fetch?: typeof fetch
}

export function formatFeedbackMail({ kind, text, contact, context, device, version }: FeedbackRecord) {
  const firstLine = text.split('\n')[0]
  const short = firstLine.length > SUBJECT_TEXT ? `${firstLine.slice(0, SUBJECT_TEXT)}…` : firstLine
  return {
    subject: `[${KIND_NAMES[kind]}] ${short}`,
    text: [
      text,
      '',
      '---',
      `Контакт: ${contact || 'не вказано'}`,
      `Екран: ${context.screen}`,
      `Стиль: ${context.look}, мова: ${context.language}, вікно: ${context.viewport}`,
      `Пристрій: ${device || 'невідомо'}`,
      `Версія: ${version}`,
    ].join('\n'),
    replyTo: EMAIL.test(contact) ? contact : undefined,
  }
}

/** Лист через Resend: звичайний запит до їхнього API, без бібліотеки. */
export function createMailer({ apiKey, to, from, fetch: send = fetch }: MailOptions) {
  return async (record: FeedbackRecord) => {
    const mail = formatFeedbackMail(record)
    const response = await send(RESEND_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [to], subject: mail.subject, text: mail.text, reply_to: mail.replyTo }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    // Лише код: тіло відповіді може повторювати частину листа.
    if (!response.ok) throw Object.assign(new Error('resend'), { code: `resend-${response.status}` })
  }
}
