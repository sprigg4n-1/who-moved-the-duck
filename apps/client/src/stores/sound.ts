import { create } from 'zustand'
import { loadVolume, saveVolume } from '../net/memory'

const DEFAULT_VOLUME = 80

type SoundStore = {
  /** Від 0 (тиша) до 100. */
  volume: number
  setVolume: (volume: number) => void
}

export const useSound = create<SoundStore>()((set) => ({
  volume: loadVolume() ?? DEFAULT_VOLUME,
  setVolume: (volume) => {
    saveVolume(volume)
    set({ volume })
  },
}))
