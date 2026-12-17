import { COLS, ROWS, type Vec3 } from './apartment.ts'
import type { Cell } from './types.ts'

export const SIDES = ['north', 'east', 'south', 'west'] as const

export type Side = (typeof SIDES)[number]

/** Кут навколо кімнати, з якого гравець дивиться зі свого боку. */
export const SIDE_ANGLE: Record<Side, number> = {
  south: 0,
  east: Math.PI / 2,
  north: Math.PI,
  west: -Math.PI / 2,
}

/**
 * Межі камери під час погляду. Їх дотримується клієнт, а сервер за ними рахує,
 * що гравець узагалі може побачити.
 */
export const LOOK = {
  target: [0, 0.6, 0] as Vec3,
  /** 20 градусів у кожен бік, разом 40. Якщо більше, з краю видно майже все. */
  halfAngle: Math.PI / 9,
  minTilt: 1,
  maxTilt: 1.3,
  minDistance: 6,
  maxDistance: 14,
}

/** Де стоїть камера, якщо дивиться на target під цим кутом. tilt - нахил від вертикалі. */
export function cameraPosition(angle: number, tilt: number, distance: number): Vec3 {
  const [x, y, z] = LOOK.target
  const flat = distance * Math.sin(tilt)
  return [x + flat * Math.sin(angle), y + distance * Math.cos(tilt), z + flat * Math.cos(angle)]
}

/**
 * Чи дістає злодій до клітинки: лише у своїй половині кімнати. Правило знають
 * усі, тому те, що змінилося в темряві, підказує, з якого боку стояв злодій.
 */
export function isInReach(side: Side, { col, row, shelf }: Cell): boolean {
  // Дверцята шафи дивляться на південь: звідти видно все, а з півночі не дістати.
  if (shelf !== undefined && (side === 'north' || side === 'south')) return side === 'south'
  switch (side) {
    case 'north':
      return row < ROWS / 2
    case 'south':
      return row >= ROWS / 2
    case 'west':
      return col < COLS / 2
    case 'east':
      return col >= COLS / 2
  }
}
