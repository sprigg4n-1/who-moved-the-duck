export const SIDES = ['north', 'east', 'south', 'west'] as const

export type Side = (typeof SIDES)[number]

/** Кут навколо кімнати, з якого гравець дивиться зі свого боку. */
export const SIDE_ANGLE: Record<Side, number> = {
  south: 0,
  east: Math.PI / 2,
  north: Math.PI,
  west: -Math.PI / 2,
}

export function pickSide(): Side {
  return SIDES[Math.floor(Math.random() * SIDES.length)]
}
