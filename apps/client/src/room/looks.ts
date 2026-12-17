import type { PlaceId, Solid } from '@duck/shared'

/** Кольори деталей меблів. */
export const SOLID_COLOR: Record<Exclude<Solid['kind'], 'cabinet'>, string> = {
  wood: '#f2a65a',
  cushion: '#6c63c7',
  frame: '#5a52b0',
  counter: '#b5523b',
  marble: '#f1e9dc',
}

type Look = {
  /** Довгі стіни та короткі: трохи різні, щоб було видно кути. */
  walls: [long: string, short: string]
  floor: [light: string, dark: string]
  cabinet: string
}

export const LOOKS: Record<PlaceId, Look> = {
  apartment: {
    walls: ['#8fc7c2', '#7db8b3'],
    floor: ['#f3dcb5', '#e5c08c'],
    cabinet: '#a8623a',
  },
  cafe: {
    walls: ['#eec39a', '#e2b185'],
    floor: ['#f3ead8', '#a9c6bb'],
    cabinet: '#5f7f74',
  },
}
