import { CHAT_HISTORY, CHAT_INTERVAL_MS, CHAT_MAX_LENGTH, type ChatMessage } from '@duck/shared'
import type { Member } from './Room.ts'

/** Керівні символи й переноси стають пробілами, кілька пробілів - одним. */
export function cleanText(text: string): string {
  return text
    .replace(/[\p{Cc}\p{Cf}\u2028\u2029]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Чат однієї кімнати. Живе лише в пам'яті й зникає разом із кімнатою. */
export class Chat {
  #messages: ChatMessage[] = []
  #nextId = 1
  #lastAt = new Map<string, number>()

  get history(): ChatMessage[] {
    return this.#messages
  }

  /** Нове повідомлення або null, якщо воно порожнє, задовге чи надіслане зарано. */
  add(author: Member, text: string, now: number): ChatMessage | null {
    const clean = cleanText(text)
    if (clean === '' || [...clean].length > CHAT_MAX_LENGTH) return null
    const last = this.#lastAt.get(author.id)
    if (last !== undefined && now - last < CHAT_INTERVAL_MS) return null
    this.#lastAt.set(author.id, now)

    const message: ChatMessage = {
      id: this.#nextId++,
      playerId: author.id,
      name: author.name,
      avatar: author.avatar,
      accessory: author.accessory,
      text: clean,
    }
    this.#messages = [...this.#messages, message].slice(-CHAT_HISTORY)
    return message
  }
}
