import type { ItemId } from '@duck/shared'

type Vec3 = [x: number, y: number, z: number]

type Common = { color: string; at: Vec3; turn?: Vec3; stretch?: Vec3 }

/** Одна деталь предмета. Предмет стоїть на y = 0 і дивиться на південь (+z). */
export type Part = Common &
  (
    | { kind: 'box'; size: Vec3 }
    | { kind: 'ball'; size: [radius: number] }
    | { kind: 'tube'; size: [top: number, bottom: number, height: number] }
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
    { kind: 'tube', size: [0.3, 0.22, 0.42], at: [0, 0.21, 0], color: '#5fa8d3' },
    { kind: 'ring', size: [0.3, 0.03], at: [0, 0.42, 0], turn: [QUARTER, 0, 0], color: '#3d7ea6' },
    { kind: 'tube', size: [0.27, 0.27, 0.01], at: [0, 0.425, 0], color: '#27506b' },
    { kind: 'ring', size: [0.29, 0.02, HALF], at: [0, 0.42, 0], color: '#6b7280' },
  ],
  basket: [
    { kind: 'tube', size: [0.32, 0.25, 0.32], at: [0, 0.16, 0], color: '#c08a4b' },
    { kind: 'ring', size: [0.29, 0.025], at: [0, 0.16, 0], turn: [QUARTER, 0, 0], color: '#94622c' },
    { kind: 'ring', size: [0.32, 0.04], at: [0, 0.32, 0], turn: [QUARTER, 0, 0], color: '#94622c' },
    { kind: 'tube', size: [0.28, 0.28, 0.01], at: [0, 0.33, 0], color: '#5c3b18' },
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
}
