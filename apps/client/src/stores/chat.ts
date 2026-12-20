import { CHAT_INTERVAL_MS, type ChatMessage } from '@duck/shared'
import { create } from 'zustand'
import { socket } from '../net/socket'
import { useRoom } from './room'

type ChatStore = {
  messages: ChatMessage[]
  /** Скільки нових прийшло, поки чат закритий. */
  unread: number
  isOpen: boolean
  /** Останнє чуже повідомлення для короткої підказки, поки чат закритий. */
  latest: ChatMessage | null
  /** Чиї повідомлення я приховав. Лише в цій вкладці, інші про це не знають. */
  muted: string[]
  /** Коли можна надіслати наступне: сервер однаково відкине частіші. */
  nextAt: number
  open: () => void
  close: () => void
  send: (text: string) => void
  toggleMute: (playerId: string) => void
}

/** Скільки показувати підказку про нове повідомлення. */
const TOAST_MS = 3000

const myId = () => {
  const { view } = useRoom.getState()
  return view.kind === 'inside' ? view.myId : null
}

export const useChat = create<ChatStore>()((set, get) => {
  socket.on('chat:history', (messages) => set({ messages, unread: 0, latest: null }))
  socket.on('chat:message', (message) => {
    const { messages, isOpen, muted, unread } = get()
    const isQuiet = isOpen || message.playerId === myId() || muted.includes(message.playerId)
    set({ messages: [...messages, message], unread: isQuiet ? unread : unread + 1 })
    if (isQuiet) return
    set({ latest: message })
    setTimeout(() => get().latest === message && set({ latest: null }), TOAST_MS)
  })
  // Вийшов із кімнати - її чат більше не потрібен.
  useRoom.subscribe(({ view }, previous) => {
    const code = (v: typeof view) => (v.kind === 'inside' ? v.room.code : null)
    if (code(view) !== code(previous.view)) set({ messages: [], unread: 0, latest: null, isOpen: false, muted: [] })
  })

  return {
    messages: [],
    unread: 0,
    isOpen: false,
    latest: null,
    muted: [],
    nextAt: 0,
    open: () => set({ isOpen: true, unread: 0, latest: null }),
    close: () => set({ isOpen: false }),
    send: (text) => {
      socket.emit('chat:send', { text })
      set({ nextAt: Date.now() + CHAT_INTERVAL_MS })
    },
    toggleMute: (playerId) => {
      const { muted } = get()
      set({ muted: muted.includes(playerId) ? muted.filter((id) => id !== playerId) : [...muted, playerId] })
    },
  }
})
