import type { SoloState } from '@duck/shared'
import { create } from 'zustand'
import { loadSoloBest, saveSoloBest } from '../net/memory'
import { socket } from '../net/socket'
import { useAccount } from './account'
import { useRound } from './round'

type SoloStore = {
  /** Останнє, що прислав сервер. null - гра ще не почалась. */
  solo: SoloState | null
  /** Зв'язок обірвався, і сервер гру забув. */
  isLost: boolean
  best: number
  /** Ця гра побила рекорд. */
  isRecord: boolean
  start: () => void
  next: () => void
  leave: () => void
}

/** Рекорд: свій у браузері або з акаунта, який більший. */
const getBest = (local: number) => Math.max(local, useAccount.getState().account?.soloBest ?? 0)

export const useSoloBest = () => {
  const local = useSolo((state) => state.best)
  const fromAccount = useAccount((state) => state.account?.soloBest ?? 0)
  return Math.max(local, fromAccount)
}

export const useSolo = create<SoloStore>()((set, get) => {
  socket.on('solo:state', (solo) => {
    const { round } = solo
    // Раунд показують ті самі екрани, що й у грі з друзями, тож кладемо його туди ж.
    useRound.setState({ round, endsAt: round && 'endsIn' in round ? Date.now() + round.endsIn : 0 })
    if (solo.isOver && solo.score > getBest(get().best)) {
      saveSoloBest(solo.score)
      set({ best: solo.score, isRecord: true })
      // Сервер уже записав гру в акаунт, тож рекорд там такий самий.
      useAccount.getState().noteSoloScore(solo.score)
    }
    set({ solo, isLost: false })
  })
  socket.on('disconnect', () => {
    if (get().solo) set({ isLost: true })
  })

  const reset = () => {
    set({ solo: null, isLost: false, isRecord: false })
    useRound.setState({ round: null, endsAt: 0 })
  }

  return {
    solo: null,
    isLost: false,
    best: loadSoloBest(),
    isRecord: false,
    start: () => {
      reset()
      socket.emit('solo:start')
    },
    next: () => socket.emit('solo:next'),
    leave: () => {
      socket.emit('solo:leave')
      reset()
    },
  }
})
