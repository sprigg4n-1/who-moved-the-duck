import type { PlaceId, Solid } from '@duck/shared'
import type { FloorPattern } from './textures'

/** Кольори деталей меблів. */
export const SOLID_COLOR: Record<Exclude<Solid['kind'], 'cabinet' | 'glass'>, string> = {
  wood: '#f2a65a',
  cushion: '#6c63c7',
  frame: '#5a52b0',
  counter: '#b5523b',
  marble: '#f1e9dc',
  stone: '#d9d4ca',
  panel: '#7c2f3e',
}

type Look = {
  /** Довгі стіни та короткі: трохи різні, щоб було видно кути. */
  walls: [long: string, short: string]
  floor: [light: string, dark: string]
  pattern: FloorPattern
  /** Зріз стін і плінтуси. */
  trim: string
  /** Плита, на якій стоїть кімната. */
  base: string
  cabinet: string
}

export const LOOKS: Record<PlaceId, Look> = {
  apartment: {
    walls: ['#8fc7c2', '#7db8b3'],
    floor: ['#f0cf9c', '#e3b97f'],
    pattern: 'planks',
    trim: '#fff3dc',
    base: '#8a5a34',
    cabinet: '#a8623a',
  },
  cafe: {
    walls: ['#eec39a', '#e2b185'],
    floor: ['#f3ead8', '#a9c6bb'],
    pattern: 'tiles',
    trim: '#fff6e8',
    base: '#6e4f3a',
    cabinet: '#5f7f74',
  },
  museum: {
    walls: ['#a9a3c4', '#9992b8'],
    floor: ['#efe9df', '#c9bfd0'],
    pattern: 'stone',
    trim: '#f4efe6',
    base: '#4b4668',
    cabinet: '#4b4668',
  },
}
