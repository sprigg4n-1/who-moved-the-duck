import type { Placement } from '@duck/shared'
import { create } from 'zustand'
import { pickSide, type Side } from '../room/sides'
import { pickArrangement } from '../scenes/arrangements'
import { usePlacement } from './placement'

// ТИМЧАСОВО: фази, час, бік і розстановку визначає клієнт.
// На задачі 6 усе це надсилатиме сервер, а клієнт лише показуватиме.
const LOOK_TIME = 15_000
const REBUILD_TIME = 180_000

type Phase = 'start' | 'look' | 'rebuild' | 'reveal'

type RoundStore = {
  phase: Phase
  /** Коли закінчиться фаза. null, якщо вона без таймера. */
  endsAt: number | null
  side: Side
  actual: Placement | null
  startRound: () => void
  finishRebuild: () => void
  /** Зупиняє раунд, коли гравець виходить із кімнати. */
  stop: () => void
}

let timer: ReturnType<typeof setTimeout> | undefined

export const useRound = create<RoundStore>()((set, get) => {
  const enter = (phase: Phase, duration?: number, next?: () => void) => {
    clearTimeout(timer)
    set({ phase, endsAt: duration ? Date.now() + duration : null })
    if (duration && next) timer = setTimeout(next, duration)
  }

  const startRebuild = () => enter('rebuild', REBUILD_TIME, get().finishRebuild)

  return {
    phase: 'start',
    endsAt: null,
    side: 'south',
    actual: null,

    startRound: () => {
      usePlacement.getState().reset()
      set({ side: pickSide(), actual: pickArrangement(get().actual) })
      enter('look', LOOK_TIME, startRebuild)
    },

    finishRebuild: () => enter('reveal'),

    stop: () => enter('start'),
  }
})
