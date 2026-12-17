import { create } from 'zustand'
import { socket } from '../net/socket'

type NoticeStore = { leftName: string | null; at: number; clear: () => void }

export const useNotice = create<NoticeStore>()((set) => {
  socket.on('room:left', (leftName) => set({ leftName, at: Date.now() }))
  return { leftName: null, at: 0, clear: () => set({ leftName: null }) }
})
