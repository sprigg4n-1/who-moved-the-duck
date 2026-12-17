import type { Print } from '@duck/shared'

/** Еліпс сліду в межах клітинки 1x1 із центром у нулі. turn - у градусах. */
export type Spot = { x: number; y: number; width: number; height: number; turn?: number }

function paw(x: number, y: number, size: number): Spot[] {
  const at = (dx: number, dy: number, width: number, height: number): Spot => ({
    x: x + dx * size,
    y: y + dy * size,
    width: width * size,
    height: height * size,
  })
  return [
    at(0, -0.14, 0.5, 0.4),
    at(-0.33, 0.1, 0.17, 0.23),
    at(-0.12, 0.27, 0.18, 0.25),
    at(0.12, 0.27, 0.18, 0.25),
    at(0.33, 0.1, 0.17, 0.23),
  ]
}

/** Один малюнок на всі місця: і підлогу кімнати, і значок на картці. */
export const PRINT_SHAPES: Record<Print, Spot[]> = {
  big: paw(0, 0, 1),
  small: [...paw(-0.2, -0.2, 0.5), ...paw(0.2, 0.2, 0.5)],
  odd: [
    { x: 0, y: -0.3, width: 0.16, height: 0.16 },
    { x: -0.2, y: 0.02, width: 0.12, height: 0.62, turn: 35 },
    { x: 0, y: 0.1, width: 0.12, height: 0.66 },
    { x: 0.2, y: 0.02, width: 0.12, height: 0.62, turn: -35 },
  ],
  smudged: [
    { x: -0.06, y: -0.12, width: 0.7, height: 0.28, turn: 20 },
    { x: 0.1, y: 0.14, width: 0.56, height: 0.2, turn: 12 },
    { x: -0.22, y: 0.24, width: 0.24, height: 0.12, turn: 30 },
  ],
}

export const PRINT_COLOR = '#5a2d16'
