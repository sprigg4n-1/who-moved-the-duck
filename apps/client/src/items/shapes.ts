import type { ItemId } from '@duck/shared'

type Vec3 = [x: number, y: number, z: number]

type Common = { color: string; at: Vec3; turn?: Vec3; stretch?: Vec3 }

/** Одна деталь предмета. Предмет стоїть на y = 0 і дивиться на південь (+z). */
export type Part = Common &
  (
    | { kind: 'box'; size: Vec3 }
    | { kind: 'ball'; size: [radius: number] }
    /** open - без кришок, як справжнє відро: видно стінки зсередини. */
    | { kind: 'tube'; size: [top: number, bottom: number, height: number]; open?: boolean }
    | { kind: 'ring'; size: [radius: number, thickness: number, arc?: number] }
  )

const QUARTER = Math.PI / 2
const HALF = Math.PI

function eyes(x: number, y: number, z: number): Part[] {
  return [-x, x].map((side) => ({ kind: 'ball', size: [0.03], at: [side, y, z], color: '#2b2118' }))
}

function bird(color: string, wing: string): Part[] {
  return [
    { kind: 'ball', size: [0.26], stretch: [0.95, 0.85, 1.2], at: [0, 0.22, 0], color },
    { kind: 'ball', size: [0.17], at: [0, 0.53, 0.18], color },
    { kind: 'tube', size: [0, 0.1, 0.2], at: [0, 0.34, -0.32], turn: [-0.8, 0, 0], color },
    { kind: 'ball', size: [0.15], stretch: [0.35, 0.7, 1.1], at: [-0.24, 0.25, 0], color: wing },
    { kind: 'ball', size: [0.15], stretch: [0.35, 0.7, 1.1], at: [0.24, 0.25, 0], color: wing },
    ...eyes(0.08, 0.58, 0.32),
  ]
}

function strings(body: string, neck: string, scale: number): Part[] {
  const s = (n: number) => n * scale
  return [
    { kind: 'ball', size: [s(0.27)], stretch: [1, 0.9, 0.35], at: [0, s(0.25), 0], color: body },
    { kind: 'ball', size: [s(0.2)], stretch: [1, 0.9, 0.42], at: [0, s(0.52), 0], color: body },
    { kind: 'box', size: [s(0.08), s(0.6), s(0.06)], at: [0, s(0.86), s(0.05)], color: neck },
    { kind: 'box', size: [s(0.15), s(0.14), s(0.07)], at: [0, s(1.18), s(0.05)], color: neck },
  ]
}

/** Тулуб, голова й лапи: спільне для кота й собаки. */
function sittingPet(color: string, chest: string): Part[] {
  return [
    { kind: 'ball', size: [0.24], stretch: [0.95, 1.15, 1.05], at: [0, 0.26, -0.06], color },
    { kind: 'ball', size: [0.15], stretch: [0.85, 1.2, 0.6], at: [0, 0.3, 0.12], color: chest },
    { kind: 'ball', size: [0.2], at: [0, 0.64, 0.1], color },
    { kind: 'ball', size: [0.08], stretch: [1, 0.7, 1.4], at: [-0.12, 0.05, 0.18], color: chest },
    { kind: 'ball', size: [0.08], stretch: [1, 0.7, 1.4], at: [0.12, 0.05, 0.18], color: chest },
    ...eyes(0.08, 0.69, 0.28),
  ]
}

export const SHAPES: Record<ItemId, Part[]> = {
  duck: [
    ...bird('#ffd23f', '#f5b700'),
    { kind: 'box', size: [0.16, 0.05, 0.16], at: [0, 0.5, 0.38], color: '#f77f00' },
  ],
  chicken: [
    ...bird('#fff3d6', '#e8cfa0'),
    { kind: 'tube', size: [0, 0.05, 0.13], at: [0, 0.52, 0.38], turn: [QUARTER, 0, 0], color: '#f77f00' },
    { kind: 'ball', size: [0.06], at: [0, 0.7, 0.24], color: '#d62839' },
    { kind: 'ball', size: [0.07], at: [0, 0.72, 0.15], color: '#d62839' },
    { kind: 'ball', size: [0.05], at: [0, 0.42, 0.35], color: '#d62839' },
  ],
  cake: [
    { kind: 'tube', size: [0.34, 0.34, 0.2], at: [0, 0.1, 0], color: '#8d5535' },
    { kind: 'tube', size: [0.35, 0.35, 0.08], at: [0, 0.23, 0], color: '#ff9ebb' },
    { kind: 'tube', size: [0.23, 0.23, 0.18], at: [0, 0.35, 0], color: '#8d5535' },
    { kind: 'tube', size: [0.24, 0.24, 0.07], at: [0, 0.46, 0], color: '#ff9ebb' },
    { kind: 'ball', size: [0.08], at: [0, 0.55, 0], color: '#d62839' },
  ],
  pie: [
    { kind: 'tube', size: [0.36, 0.28, 0.2], at: [0, 0.1, 0], color: '#d9a441' },
    { kind: 'tube', size: [0.32, 0.32, 0.04], at: [0, 0.2, 0], color: '#a4243b' },
    { kind: 'ring', size: [0.34, 0.05], at: [0, 0.21, 0], turn: [QUARTER, 0, 0], color: '#e8b85a' },
    ...[-0.14, 0, 0.14].flatMap((shift): Part[] => [
      { kind: 'box', size: [0.07, 0.04, 0.62], at: [shift, 0.23, 0], color: '#e8b85a' },
      { kind: 'box', size: [0.62, 0.04, 0.07], at: [0, 0.24, shift], color: '#e8b85a' },
    ]),
  ],
  snowman: [
    { kind: 'ball', size: [0.28], at: [0, 0.26, 0], color: '#f4f9ff' },
    { kind: 'ball', size: [0.2], at: [0, 0.62, 0], color: '#f4f9ff' },
    { kind: 'ring', size: [0.16, 0.05], at: [0, 0.48, 0], turn: [QUARTER, 0, 0], color: '#3a86ff' },
    { kind: 'tube', size: [0, 0.04, 0.2], at: [0, 0.62, 0.27], turn: [QUARTER, 0, 0], color: '#f77f00' },
    { kind: 'tube', size: [0.18, 0.18, 0.03], at: [0, 0.78, 0], color: '#2b2118' },
    { kind: 'tube', size: [0.12, 0.12, 0.16], at: [0, 0.87, 0], color: '#2b2118' },
    { kind: 'ball', size: [0.03], at: [0, 0.32, 0.27], color: '#2b2118' },
    { kind: 'ball', size: [0.03], at: [0, 0.2, 0.27], color: '#2b2118' },
    ...eyes(0.07, 0.69, 0.17),
  ],
  penguin: [
    { kind: 'ball', size: [0.28], stretch: [1, 1.15, 0.95], at: [0, 0.34, 0], color: '#2f3a56' },
    { kind: 'ball', size: [0.23], stretch: [0.9, 1.15, 0.6], at: [0, 0.32, 0.15], color: '#f4f9ff' },
    { kind: 'ball', size: [0.2], at: [0, 0.72, 0], color: '#2f3a56' },
    { kind: 'ball', size: [0.14], stretch: [1.1, 0.8, 0.6], at: [0, 0.7, 0.13], color: '#f4f9ff' },
    { kind: 'tube', size: [0, 0.05, 0.14], at: [0, 0.67, 0.26], turn: [QUARTER, 0, 0], color: '#f77f00' },
    { kind: 'ball', size: [0.18], stretch: [0.3, 1.1, 0.6], at: [-0.29, 0.38, 0], turn: [0, 0, -0.3], color: '#2f3a56' },
    { kind: 'ball', size: [0.18], stretch: [0.3, 1.1, 0.6], at: [0.29, 0.38, 0], turn: [0, 0, 0.3], color: '#2f3a56' },
    { kind: 'box', size: [0.14, 0.05, 0.2], at: [-0.12, 0.025, 0.16], color: '#f77f00' },
    { kind: 'box', size: [0.14, 0.05, 0.2], at: [0.12, 0.025, 0.16], color: '#f77f00' },
    ...eyes(0.07, 0.76, 0.2),
  ],
  cactus: [
    { kind: 'tube', size: [0.22, 0.16, 0.26], at: [0, 0.13, 0], color: '#c8553d' },
    { kind: 'tube', size: [0.25, 0.25, 0.07], at: [0, 0.26, 0], color: '#b3452f' },
    { kind: 'tube', size: [0.12, 0.12, 0.5], at: [0, 0.52, 0], color: '#3a9d5d' },
    { kind: 'ball', size: [0.12], at: [0, 0.77, 0], color: '#3a9d5d' },
    { kind: 'tube', size: [0.06, 0.06, 0.2], at: [0.17, 0.5, 0], turn: [0, 0, QUARTER], color: '#3a9d5d' },
    { kind: 'tube', size: [0.06, 0.06, 0.2], at: [0.26, 0.58, 0], color: '#3a9d5d' },
    { kind: 'ball', size: [0.06], at: [0.26, 0.68, 0], color: '#3a9d5d' },
    { kind: 'tube', size: [0.06, 0.06, 0.18], at: [-0.16, 0.6, 0], turn: [0, 0, QUARTER], color: '#3a9d5d' },
    { kind: 'tube', size: [0.06, 0.06, 0.16], at: [-0.24, 0.66, 0], color: '#3a9d5d' },
    { kind: 'ball', size: [0.06], at: [-0.24, 0.74, 0], color: '#3a9d5d' },
    { kind: 'ball', size: [0.06], at: [0, 0.9, 0], color: '#ff6fa3' },
  ],
  vase: [
    { kind: 'ball', size: [0.22], at: [0, 0.2, 0], color: '#2a9d8f' },
    { kind: 'tube', size: [0.13, 0.1, 0.22], at: [0, 0.45, 0], color: '#2a9d8f' },
    { kind: 'ring', size: [0.13, 0.03], at: [0, 0.56, 0], turn: [QUARTER, 0, 0], color: '#e9f5db' },
    { kind: 'tube', size: [0.02, 0.02, 0.26], at: [0, 0.67, 0], color: '#3a9d5d' },
    { kind: 'tube', size: [0.02, 0.02, 0.24], at: [-0.1, 0.63, 0], turn: [0, 0, 0.5], color: '#3a9d5d' },
    { kind: 'tube', size: [0.02, 0.02, 0.24], at: [0.1, 0.63, 0], turn: [0, 0, -0.5], color: '#3a9d5d' },
    { kind: 'ball', size: [0.09], at: [0, 0.83, 0], color: '#ff6fa3' },
    { kind: 'ball', size: [0.08], at: [-0.17, 0.75, 0], color: '#ffd166' },
    { kind: 'ball', size: [0.08], at: [0.17, 0.75, 0], color: '#ffd166' },
  ],
  bucket: [
    { kind: 'tube', size: [0.3, 0.22, 0.42], at: [0, 0.21, 0], color: '#5fa8d3', open: true },
    { kind: 'ring', size: [0.3, 0.03], at: [0, 0.42, 0], turn: [QUARTER, 0, 0], color: '#3d7ea6' },
    { kind: 'tube', size: [0.285, 0.281, 0.02], at: [0, 0.33, 0], color: '#27506b' },
    { kind: 'ring', size: [0.29, 0.02, HALF], at: [0, 0.42, 0], color: '#6b7280' },
  ],
  basket: [
    { kind: 'tube', size: [0.32, 0.25, 0.32], at: [0, 0.16, 0], color: '#c08a4b', open: true },
    { kind: 'ring', size: [0.29, 0.025], at: [0, 0.16, 0], turn: [QUARTER, 0, 0], color: '#94622c' },
    { kind: 'ring', size: [0.32, 0.04], at: [0, 0.32, 0], turn: [QUARTER, 0, 0], color: '#94622c' },
    { kind: 'tube', size: [0.305, 0.3, 0.02], at: [0, 0.24, 0], color: '#5c3b18' },
    { kind: 'ring', size: [0.3, 0.035, HALF], at: [0, 0.32, 0], color: '#94622c' },
  ],
  guitar: [
    ...strings('#e07a2f', '#4a2c1a', 0.82),
    { kind: 'tube', size: [0.07, 0.07, 0.02], at: [0, 0.36, 0.09], turn: [QUARTER, 0, 0], color: '#2b2118' },
    { kind: 'box', size: [0.16, 0.03, 0.04], at: [0, 0.17, 0.09], color: '#2b2118' },
  ],
  violin: [
    ...strings('#8c2f1b', '#2b2118', 0.68),
    { kind: 'box', size: [0.03, 0.1, 0.02], at: [-0.07, 0.24, 0.08], color: '#2b2118' },
    { kind: 'box', size: [0.03, 0.1, 0.02], at: [0.07, 0.24, 0.08], color: '#2b2118' },
    { kind: 'tube', size: [0.015, 0.015, 0.8], at: [0.27, 0.4, 0], turn: [0, 0, 0.12], color: '#e8cfa0' },
  ],
  lamp: [
    { kind: 'tube', size: [0.16, 0.2, 0.06], at: [0, 0.03, 0], color: '#7b5ea7' },
    { kind: 'tube', size: [0.03, 0.03, 0.5], at: [0, 0.3, 0], color: '#7b5ea7' },
    { kind: 'tube', size: [0.15, 0.3, 0.32], at: [0, 0.66, 0], color: '#ffe08a' },
  ],
  ball: [
    { kind: 'ball', size: [0.3], at: [0, 0.3, 0], color: '#ef6f4c' },
    { kind: 'ring', size: [0.295, 0.02], at: [0, 0.3, 0], color: '#fff8e7' },
    { kind: 'ring', size: [0.295, 0.02], at: [0, 0.3, 0], turn: [0, QUARTER, 0], color: '#fff8e7' },
    { kind: 'ring', size: [0.295, 0.02], at: [0, 0.3, 0], turn: [QUARTER, 0, 0], color: '#fff8e7' },
  ],
  book: [
    { kind: 'box', size: [0.56, 0.03, 0.7], at: [0, 0.015, 0], color: '#2f6690' },
    { kind: 'box', size: [0.52, 0.12, 0.66], at: [0.02, 0.09, 0], color: '#fff8e7' },
    { kind: 'box', size: [0.56, 0.03, 0.7], at: [0, 0.165, 0], color: '#2f6690' },
    { kind: 'box', size: [0.04, 0.18, 0.7], at: [-0.28, 0.09, 0], color: '#24506f' },
    { kind: 'box', size: [0.3, 0.03, 0.12], at: [0, 0.195, -0.12], color: '#ffd166' },
  ],
  suitcase: [
    { kind: 'box', size: [0.74, 0.5, 0.28], at: [0, 0.27, 0], color: '#9c5b34' },
    { kind: 'box', size: [0.07, 0.52, 0.3], at: [-0.22, 0.27, 0], color: '#5c3b18' },
    { kind: 'box', size: [0.07, 0.52, 0.3], at: [0.22, 0.27, 0], color: '#5c3b18' },
    { kind: 'ring', size: [0.11, 0.025, HALF], at: [0, 0.52, 0], color: '#5c3b18' },
    { kind: 'box', size: [0.1, 0.08, 0.02], at: [0, 0.42, 0.15], color: '#ffd166' },
  ],
  crab: [
    { kind: 'ball', size: [0.27], stretch: [1.1, 0.6, 0.85], at: [0, 0.22, 0], color: '#ef6f4c' },
    ...[-1, 1].flatMap((side): Part[] => [
      { kind: 'tube', size: [0.035, 0.035, 0.2], at: [side * 0.28, 0.3, 0.14], turn: [0, 0, side * -0.9], color: '#ef6f4c' },
      { kind: 'ball', size: [0.12], stretch: [1, 0.8, 1.1], at: [side * 0.33, 0.42, 0.18], color: '#d9532f' },
      { kind: 'tube', size: [0.015, 0.02, 0.14], at: [side * 0.09, 0.4, 0.14], color: '#ef6f4c' },
      ...[-0.14, 0, 0.14].map((z): Part => ({
        kind: 'tube', size: [0.03, 0.015, 0.22], at: [side * 0.31, 0.1, z], turn: [0, 0, side * 0.6], color: '#d9532f',
      })),
    ]),
    ...eyes(0.09, 0.48, 0.14).map((eye) => ({ ...eye, size: [0.045] }) as Part),
  ],
  lobster: [
    { kind: 'ball', size: [0.2], stretch: [0.9, 0.75, 1.3], at: [0, 0.2, 0.06], color: '#d62839' },
    { kind: 'ball', size: [0.15], stretch: [1, 0.75, 0.9], at: [0, 0.17, -0.2], color: '#b81f2f' },
    { kind: 'ball', size: [0.12], stretch: [1, 0.75, 0.9], at: [0, 0.14, -0.32], color: '#d62839' },
    { kind: 'box', size: [0.3, 0.04, 0.12], at: [0, 0.1, -0.41], color: '#b81f2f' },
    ...[-1, 1].flatMap((side): Part[] => [
      { kind: 'tube', size: [0.035, 0.035, 0.26], at: [side * 0.2, 0.28, 0.22], turn: [0.5, 0, side * -0.6], color: '#d62839' },
      { kind: 'ball', size: [0.12], stretch: [0.75, 1.3, 0.8], at: [side * 0.28, 0.46, 0.26], color: '#b81f2f' },
      { kind: 'tube', size: [0.01, 0.012, 0.5], at: [side * 0.1, 0.5, 0.24], turn: [-0.2, 0, side * -0.2], color: '#b81f2f' },
      ...[-0.06, 0.06, 0.18].map((z): Part => ({
        kind: 'tube', size: [0.025, 0.012, 0.2], at: [side * 0.21, 0.09, z], turn: [0, 0, side * 0.6], color: '#b81f2f',
      })),
    ]),
    ...eyes(0.07, 0.33, 0.24),
  ],
  teapot: [
    { kind: 'ball', size: [0.27], stretch: [1, 0.85, 1], at: [0, 0.25, 0], color: '#4f9ccf' },
    { kind: 'tube', size: [0.15, 0.18, 0.04], at: [0, 0.02, 0], color: '#f4f9ff' },
    { kind: 'tube', size: [0.12, 0.17, 0.06], at: [0, 0.47, 0], color: '#f4f9ff' },
    { kind: 'ball', size: [0.045], at: [0, 0.53, 0], color: '#4f9ccf' },
    { kind: 'tube', size: [0.035, 0.07, 0.28], at: [0.31, 0.34, 0], turn: [0, 0, -0.75], color: '#4f9ccf' },
    { kind: 'ring', size: [0.13, 0.03], at: [-0.28, 0.28, 0], color: '#f4f9ff' },
  ],
  cup: [
    { kind: 'tube', size: [0.36, 0.22, 0.05], at: [0, 0.025, 0], color: '#f4f9ff' },
    { kind: 'tube', size: [0.25, 0.16, 0.32], at: [0, 0.21, 0], color: '#4f9ccf', open: true },
    { kind: 'ring', size: [0.24, 0.02], at: [0, 0.37, 0], turn: [QUARTER, 0, 0], color: '#f4f9ff' },
    { kind: 'tube', size: [0.235, 0.231, 0.02], at: [0, 0.31, 0], color: '#6b3f22' },
    { kind: 'ring', size: [0.1, 0.03], at: [-0.28, 0.22, 0], color: '#f4f9ff' },
  ],
  umbrella: [
    { kind: 'tube', size: [0.02, 0.01, 0.12], at: [0, 0.06, 0], color: '#2b2118' },
    { kind: 'tube', size: [0.15, 0.03, 0.6], at: [0, 0.4, 0], color: '#7b5ea7' },
    { kind: 'ring', size: [0.11, 0.02], at: [0, 0.5, 0], turn: [QUARTER, 0, 0], color: '#ffd166' },
    { kind: 'tube', size: [0.02, 0.15, 0.06], at: [0, 0.73, 0], color: '#634a8a' },
    { kind: 'tube', size: [0.022, 0.022, 0.22], at: [0, 0.85, 0], color: '#8d5535' },
    { kind: 'ring', size: [0.08, 0.025, HALF], at: [0.08, 0.96, 0], color: '#8d5535' },
  ],
  cane: [
    { kind: 'tube', size: [0.035, 0.03, 0.06], at: [0, 0.03, 0], color: '#2b2118' },
    { kind: 'tube', size: [0.032, 0.026, 0.92], at: [0, 0.48, 0], color: '#8d5535' },
    { kind: 'tube', size: [0.042, 0.042, 0.06], at: [0, 0.84, 0], color: '#ffd166' },
    { kind: 'ring', size: [0.1, 0.034, HALF], at: [0.1, 0.94, 0], color: '#8d5535' },
    { kind: 'ball', size: [0.04], at: [0.2, 0.93, 0], color: '#ffd166' },
  ],
  hat: [
    { kind: 'tube', size: [0.4, 0.4, 0.04], at: [0, 0.03, 0], color: '#6b4a2f' },
    { kind: 'tube', size: [0.25, 0.26, 0.2], at: [0, 0.14, 0], color: '#6b4a2f' },
    { kind: 'ball', size: [0.25], stretch: [1, 0.75, 1], at: [0, 0.24, 0], color: '#6b4a2f' },
    { kind: 'tube', size: [0.265, 0.27, 0.07], at: [0, 0.09, 0], color: '#d62839' },
  ],
  helmet: [
    { kind: 'tube', size: [0.31, 0.33, 0.07], at: [0, 0.035, 0], color: '#6b7280' },
    { kind: 'tube', size: [0.28, 0.29, 0.18], at: [0, 0.14, 0], color: '#a9b4c2' },
    { kind: 'ball', size: [0.28], stretch: [1, 0.85, 1], at: [0, 0.23, 0], color: '#a9b4c2' },
    { kind: 'box', size: [0.4, 0.06, 0.04], at: [0, 0.2, 0.27], color: '#2b2118' },
    { kind: 'box', size: [0.05, 0.22, 0.5], at: [0, 0.48, -0.02], color: '#d62839' },
  ],
  watermelon: [
    { kind: 'ball', size: [0.32], stretch: [1.1, 0.95, 1], at: [0, 0.3, 0], color: '#4caf50' },
    ...[0, 1, 2, 3].map((i): Part => ({
      kind: 'ring', size: [0.318, 0.022], stretch: [1.1, 0.95, 1], at: [0, 0.3, 0], turn: [0, (i * HALF) / 4, 0], color: '#1f6b33',
    })),
    { kind: 'tube', size: [0.015, 0.025, 0.1], at: [0, 0.64, 0], turn: [0, 0, 0.4], color: '#7a5230' },
  ],
  melon: [
    { kind: 'ball', size: [0.3], stretch: [1.2, 0.95, 1], at: [0, 0.285, 0], color: '#f2c14e' },
    ...[0, 1, 2].map((i): Part => ({
      kind: 'ring', size: [0.3, 0.012], stretch: [1.05, 0.95, 1], at: [0, 0.285, 0], turn: [0, (i * HALF) / 3, 0], color: '#d99a2b',
    })),
    { kind: 'tube', size: [0.015, 0.025, 0.1], at: [0, 0.61, 0], turn: [0, 0, 0.4], color: '#7a9a3a' },
  ],
  phone: [
    { kind: 'box', size: [0.56, 0.16, 0.44], at: [0, 0.08, 0], color: '#d62839' },
    { kind: 'box', size: [0.36, 0.2, 0.3], at: [0, 0.24, -0.04], color: '#d62839' },
    { kind: 'tube', size: [0.13, 0.13, 0.04], at: [0, 0.23, 0.14], turn: [1.1, 0, 0], color: '#fff8e7' },
    { kind: 'tube', size: [0.05, 0.05, 0.05], at: [0, 0.235, 0.15], turn: [1.1, 0, 0], color: '#2b2118' },
    { kind: 'box', size: [0.6, 0.07, 0.1], at: [0, 0.43, -0.04], color: '#9e1b2a' },
    { kind: 'ball', size: [0.1], stretch: [1, 0.8, 1], at: [-0.28, 0.38, -0.04], color: '#9e1b2a' },
    { kind: 'ball', size: [0.1], stretch: [1, 0.8, 1], at: [0.28, 0.38, -0.04], color: '#9e1b2a' },
  ],
  radio: [
    { kind: 'box', size: [0.68, 0.42, 0.26], at: [0, 0.23, 0], color: '#d62839' },
    { kind: 'tube', size: [0.14, 0.14, 0.03], at: [-0.16, 0.23, 0.135], turn: [QUARTER, 0, 0], color: '#fff8e7' },
    { kind: 'tube', size: [0.05, 0.05, 0.04], at: [-0.16, 0.23, 0.14], turn: [QUARTER, 0, 0], color: '#2b2118' },
    { kind: 'box', size: [0.24, 0.1, 0.02], at: [0.16, 0.32, 0.135], color: '#fff8e7' },
    { kind: 'tube', size: [0.04, 0.04, 0.04], at: [0.1, 0.14, 0.14], turn: [QUARTER, 0, 0], color: '#ffd166' },
    { kind: 'tube', size: [0.04, 0.04, 0.04], at: [0.23, 0.14, 0.14], turn: [QUARTER, 0, 0], color: '#ffd166' },
    { kind: 'ring', size: [0.18, 0.025, HALF], at: [0, 0.43, 0], color: '#9e1b2a' },
    { kind: 'tube', size: [0.01, 0.014, 0.4], at: [0.26, 0.62, -0.08], turn: [0, 0, 0.2], color: '#6b7280' },
  ],
  crown: [
    { kind: 'tube', size: [0.3, 0.27, 0.2], at: [0, 0.1, 0], color: '#f5b700', open: true },
    { kind: 'ring', size: [0.28, 0.035], at: [0, 0.04, 0], turn: [QUARTER, 0, 0], color: '#d99a00' },
    { kind: 'tube', size: [0.289, 0.287, 0.02], at: [0, 0.12, 0], color: '#a4243b' },
    ...Array.from({ length: 6 }, (_, i) => (i * HALF) / 3).flatMap((angle): Part[] => {
      const [x, z] = [0.26 * Math.sin(angle), 0.26 * Math.cos(angle)]
      return [
        { kind: 'tube', size: [0, 0.09, 0.24], at: [x, 0.3, z], color: '#f5b700' },
        { kind: 'ball', size: [0.045], at: [x, 0.43, z], color: '#d62839' },
      ]
    }),
  ],
  cat: [
    ...sittingPet('#f4a259', '#fff3d6'),
    ...[-1, 1].map((side): Part => ({
      kind: 'tube', size: [0, 0.08, 0.17], at: [side * 0.12, 0.83, 0.08], turn: [0, 0, side * -0.2], color: '#f4a259',
    })),
    { kind: 'ball', size: [0.03], at: [0, 0.6, 0.31], color: '#ff6fa3' },
    { kind: 'tube', size: [0.035, 0.045, 0.42], at: [0.2, 0.3, -0.24], turn: [-0.3, 0, -0.3], color: '#d97b2f' },
  ],
  dog: [
    ...sittingPet('#c98b4f', '#fff3d6'),
    ...[-1, 1].map((side): Part => ({
      kind: 'ball', size: [0.12], stretch: [0.45, 1.3, 0.8], at: [side * 0.21, 0.6, 0.08], turn: [0, 0, side * 0.25], color: '#7a4a24',
    })),
    { kind: 'ball', size: [0.09], stretch: [1, 0.8, 1.2], at: [0, 0.58, 0.29], color: '#fff3d6' },
    { kind: 'ball', size: [0.04], at: [0, 0.62, 0.39], color: '#2b2118' },
    { kind: 'ring', size: [0.15, 0.03], at: [0, 0.46, 0.06], turn: [QUARTER, 0, 0], color: '#d62839' },
    { kind: 'tube', size: [0.03, 0.04, 0.22], at: [0.08, 0.2, -0.3], turn: [-0.9, 0, 0], color: '#7a4a24' },
  ],
  sandwich: [
    { kind: 'box', size: [0.58, 0.1, 0.52], at: [0, 0.05, 0], color: '#e0a96d' },
    { kind: 'box', size: [0.64, 0.03, 0.58], at: [0, 0.115, 0], color: '#6fbf4b' },
    { kind: 'box', size: [0.56, 0.05, 0.5], at: [0, 0.155, 0], color: '#e5736b' },
    { kind: 'box', size: [0.6, 0.03, 0.54], at: [0, 0.195, 0], color: '#ffd23f' },
    { kind: 'box', size: [0.58, 0.12, 0.52], at: [0, 0.27, 0], color: '#e0a96d' },
    { kind: 'tube', size: [0.012, 0.012, 0.2], at: [0, 0.42, 0], color: '#8d5535' },
    { kind: 'ball', size: [0.05], at: [0, 0.52, 0], color: '#4f7f2f' },
  ],
  pizza: [
    { kind: 'tube', size: [0.4, 0.4, 0.06], at: [0, 0.03, 0], color: '#e0a96d' },
    { kind: 'ring', size: [0.38, 0.045], at: [0, 0.06, 0], turn: [QUARTER, 0, 0], color: '#c98b4f' },
    { kind: 'tube', size: [0.36, 0.36, 0.03], at: [0, 0.07, 0], color: '#ffd23f' },
    ...[[0, 0], [0.2, 0.1], [-0.19, 0.12], [0.1, -0.2], [-0.13, -0.18], [0.02, 0.24]].map(([x, z]): Part => ({
      kind: 'tube', size: [0.065, 0.065, 0.03], at: [x, 0.09, z], color: '#c8372d',
    })),
    { kind: 'ball', size: [0.035], at: [0.11, 0.1, -0.04], color: '#4f7f2f' },
    { kind: 'ball', size: [0.035], at: [-0.08, 0.1, 0.06], color: '#4f7f2f' },
  ],
  broom: [
    { kind: 'tube', size: [0.12, 0.24, 0.34], at: [0, 0.17, 0], color: '#e3b04b' },
    { kind: 'tube', size: [0.125, 0.135, 0.06], at: [0, 0.32, 0], color: '#d62839' },
    { kind: 'tube', size: [0.04, 0.12, 0.08], at: [0, 0.38, 0], color: '#e3b04b' },
    { kind: 'tube', size: [0.03, 0.03, 0.66], at: [0, 0.72, 0], color: '#8d5535' },
  ],
  mop: [
    ...Array.from({ length: 8 }, (_, i) => (i * HALF) / 4).map((angle, i): Part => ({
      kind: 'ball', size: [0.09], stretch: [1, 1.5, 1], at: [0.15 * Math.sin(angle), 0.13, 0.15 * Math.cos(angle)], color: i % 2 ? '#e9e4d8' : '#cfd8dc',
    })),
    { kind: 'ball', size: [0.14], stretch: [1, 0.8, 1], at: [0, 0.22, 0], color: '#e9e4d8' },
    { kind: 'tube', size: [0.06, 0.09, 0.1], at: [0, 0.34, 0], color: '#3a86ff' },
    { kind: 'tube', size: [0.03, 0.03, 0.68], at: [0, 0.71, 0], color: '#8d5535' },
  ],
  mask: [
    { kind: 'tube', size: [0.16, 0.2, 0.05], at: [0, 0.025, 0], color: '#2b2118' },
    { kind: 'tube', size: [0.025, 0.025, 0.3], at: [0, 0.18, -0.04], color: '#2b2118' },
    { kind: 'ball', size: [0.28], stretch: [0.85, 1.1, 0.35], at: [0, 0.54, 0], color: '#f4f0e6' },
    { kind: 'ball', size: [0.06], stretch: [1.2, 0.7, 0.5], at: [-0.1, 0.6, 0.085], color: '#2b2118' },
    { kind: 'ball', size: [0.06], stretch: [1.2, 0.7, 0.5], at: [0.1, 0.6, 0.085], color: '#2b2118' },
    { kind: 'ring', size: [0.09, 0.02, HALF], at: [0, 0.46, 0.09], turn: [0, 0, HALF], color: '#d62839' },
  ],
  mirror: [
    { kind: 'tube', size: [0.16, 0.2, 0.05], at: [0, 0.025, 0], color: '#b08d57' },
    { kind: 'tube', size: [0.03, 0.03, 0.26], at: [0, 0.16, 0], color: '#b08d57' },
    { kind: 'ball', size: [0.27], stretch: [0.85, 1.1, 0.1], at: [0, 0.54, 0], color: '#bfe3f2' },
    { kind: 'ring', size: [0.27, 0.035], stretch: [0.87, 1.1, 1], at: [0, 0.54, 0], color: '#d9a441' },
  ],
  globe: [
    { kind: 'tube', size: [0.16, 0.2, 0.05], at: [0, 0.025, 0], color: '#8d5535' },
    { kind: 'tube', size: [0.03, 0.03, 0.12], at: [0, 0.1, 0], color: '#8d5535' },
    { kind: 'ball', size: [0.27], at: [0, 0.44, 0], color: '#3a86c8' },
    { kind: 'ball', size: [0.16], stretch: [1, 1.2, 0.5], at: [0.03, 0.5, 0.2], color: '#5cb85c' },
    { kind: 'ball', size: [0.16], stretch: [0.5, 1.1, 1], at: [-0.2, 0.42, -0.03], color: '#5cb85c' },
    { kind: 'ball', size: [0.15], stretch: [1.2, 0.8, 0.5], at: [0.05, 0.4, -0.21], color: '#5cb85c' },
    { kind: 'ball', size: [0.12], stretch: [0.5, 1.2, 1], at: [0.23, 0.36, 0], color: '#5cb85c' },
    { kind: 'ring', size: [0.3, 0.02, HALF], at: [0, 0.44, 0], turn: [0, 0, -QUARTER], color: '#d9a441' },
  ],
  flashlight: [
    { kind: 'tube', size: [0.09, 0.09, 0.42], at: [0, 0.21, 0], color: '#2f3a56' },
    { kind: 'tube', size: [0.17, 0.1, 0.16], at: [0, 0.49, 0], color: '#ffd166' },
    { kind: 'tube', size: [0.18, 0.18, 0.06], at: [0, 0.59, 0], color: '#2f3a56' },
    { kind: 'tube', size: [0.15, 0.15, 0.02], at: [0, 0.62, 0], color: '#fff8e7' },
    { kind: 'box', size: [0.05, 0.1, 0.04], at: [0, 0.28, 0.09], color: '#d62839' },
  ],
}
