import { CHAT_HISTORY, CHAT_INTERVAL_MS, CHAT_MAX_LENGTH } from '@duck/shared'
import { describe, expect, it } from 'vitest'
import { Chat, cleanText } from './Chat.ts'
import type { Member } from './Room.ts'

const member = (id: string): Member => ({
  id,
  token: 't-' + id,
  name: 'Гравець ' + id,
  avatar: 'cat',
  accessory: null,
  isReady: false,
  isOnline: true,
})
const ana = member('a')
const bo = member('b')

describe('чат', () => {
  it('прибирає переноси, керівні символи й зайві пробіли', () => {
    expect(cleanText('  привіт\n\n  всім\u0000!\u202e ')).toBe('привіт всім !')
  })

  it('записує автора разом з ім’ям і аватаром, бо він може вийти', () => {
    const chat = new Chat()
    expect(chat.add(ana, ' качка за диваном ', 0)).toEqual({
      id: 1,
      playerId: 'a',
      name: 'Гравець a',
      avatar: 'cat',
      accessory: null,
      text: 'качка за диваном',
    })
    expect(chat.history).toHaveLength(1)
  })

  it('не пускає порожніх і задовгих повідомлень', () => {
    const chat = new Chat()
    expect(chat.add(ana, '   \n ', 0)).toBeNull()
    expect(chat.add(ana, 'я'.repeat(CHAT_MAX_LENGTH + 1), 0)).toBeNull()
    // Емодзі - один символ, хоч у JavaScript він займає два.
    expect(chat.add(ana, '🦆'.repeat(CHAT_MAX_LENGTH), 0)).not.toBeNull()
  })

  it('не частіше одного повідомлення на секунду від кожного гравця', () => {
    const chat = new Chat()
    expect(chat.add(ana, 'раз', 0)).not.toBeNull()
    expect(chat.add(ana, 'два', CHAT_INTERVAL_MS - 1)).toBeNull()
    expect(chat.add(bo, 'а я можу', CHAT_INTERVAL_MS - 1)).not.toBeNull()
    expect(chat.add(ana, 'три', CHAT_INTERVAL_MS)).not.toBeNull()
  })

  it('пам’ятає лише останні повідомлення', () => {
    const chat = new Chat()
    for (let i = 0; i < CHAT_HISTORY + 5; i++) chat.add(ana, String(i), i * CHAT_INTERVAL_MS)
    expect(chat.history).toHaveLength(CHAT_HISTORY)
    expect(chat.history[0].text).toBe('5')
  })
})
