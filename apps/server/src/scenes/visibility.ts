import {
  cameraPosition,
  type Cell,
  cellToWorld,
  type ItemId,
  LOOK,
  type Placement,
  SIDE_ANGLE,
  type Side,
  spotAt,
  scaleAt,
  type Vec3,
  WARDROBE_PANELS,
} from '@duck/shared'

type Box = { min: Vec3; max: Vec3 }

const box = ([x, y, z]: Vec3, [width, height, depth]: Vec3): Box => ({
  min: [x - width / 2, y - height / 2, z - depth / 2],
  max: [x + width / 2, y + height / 2, z + depth / 2],
})

/** Меблі квартири, які щось затуляють. Ніжки столу надто тонкі. */
const BLOCKERS: Box[] = [
  ...WARDROBE_PANELS.map(({ at, size }) => box(at, size)),
  box([-2.5, 0.7, 0], [0.9, 0.1, 1.9]), // стільниця
  box([1, 0.2, 0.5], [1.9, 0.4, 0.85]), // сидіння дивана
  box([1, 0.65, 0.825], [1.9, 0.5, 0.2]), // спинка
  box([0.14, 0.525, 0.4], [0.18, 0.25, 0.65]), // бильця
  box([1.86, 0.525, 0.4], [0.18, 0.25, 0.65]),
]

/** Радіус і висота предметів. Якщо міняєш модель у клієнті, онови й тут. */
const SIZE: Record<ItemId, { radius: number; height: number }> = {
  ball: { radius: 0.32, height: 0.61 },
  basket: { radius: 0.36, height: 0.66 },
  bucket: { radius: 0.33, height: 0.73 },
  cactus: { radius: 0.32, height: 0.96 },
  cake: { radius: 0.35, height: 0.63 },
  chicken: { radius: 0.44, height: 0.79 },
  duck: { radius: 0.47, height: 0.7 },
  guitar: { radius: 0.22, height: 1.02 },
  lamp: { radius: 0.3, height: 0.82 },
  penguin: { radius: 0.37, height: 0.92 },
  pie: { radius: 0.39, height: 0.26 },
  snowman: { radius: 0.37, height: 0.95 },
  vase: { radius: 0.25, height: 0.92 },
  violin: { radius: 0.33, height: 0.85 },
}

/** Точки на циліндрі, у який вміщається предмет. */
function samplePoints(item: ItemId, [x, y, z]: Vec3, scale: number): Vec3[] {
  const radius = SIZE[item].radius * scale
  const height = SIZE[item].height * scale
  return [0.05, 0.35, 0.65, 1].flatMap((part) =>
    Array.from({ length: 8 }, (_, i): Vec3 => {
      const angle = (i * Math.PI) / 4
      return [x + radius * Math.sin(angle), y + height * part, z + radius * Math.cos(angle)]
    }),
  )
}

/** Усі крайні й проміжні положення камери, які гравець може зайняти зі свого боку. */
const CAMERAS = Object.fromEntries(
  Object.entries(SIDE_ANGLE).map(([side, center]) => [
    side,
    [-1, -0.5, 0, 0.5, 1].flatMap((shift) =>
      [LOOK.minTilt, (LOOK.minTilt + LOOK.maxTilt) / 2, LOOK.maxTilt].flatMap((tilt) =>
        [LOOK.minDistance, LOOK.maxDistance].map((distance) =>
          cameraPosition(center + shift * LOOK.halfAngle, tilt, distance),
        ),
      ),
    ),
  ]),
) as Record<Side, Vec3[]>

/** Чи перетинає відрізок коробку. */
function isBlocked(from: Vec3, to: Vec3, { min, max }: Box): boolean {
  let enter = 0
  let exit = 1
  for (const axis of [0, 1, 2] as const) {
    const length = to[axis] - from[axis]
    if (Math.abs(length) < 1e-9) {
      if (from[axis] < min[axis] || from[axis] > max[axis]) return false
      continue
    }
    const a = (min[axis] - from[axis]) / length
    const b = (max[axis] - from[axis]) / length
    enter = Math.max(enter, Math.min(a, b))
    exit = Math.min(exit, Math.max(a, b))
  }
  // Запас, щоб предмет не затуляла поверхня, на якій він сам стоїть.
  return exit - enter > 0.002
}

/** Яку частку предмета видно з цього боку в найкращому положенні камери: від 0 до 1. */
export function getVisibleShare(item: ItemId, cell: Cell, side: Side): number {
  const spot = spotAt(cell)
  if (!spot) return 0
  const points = samplePoints(item, spot, scaleAt(cell))
  const shares = CAMERAS[side].map((camera) => {
    const seen = points.filter((point) => !BLOCKERS.some((b) => isBlocked(camera, point, b)))
    return seen.length / points.length
  })
  return Math.max(...shares)
}

/**
 * Предмети, від яких з цього боку видно хоч щось. Решту клієнт не отримує взагалі,
 * зокрема й те, що стоїть у зачиненій шафі.
 */
export function getVisibleItems(
  placement: Placement,
  side: Side,
  isWardrobeOpen: boolean,
): Placement {
  const entries = Object.entries(placement) as [ItemId, Cell][]
  return Object.fromEntries(
    entries.filter(([item, cell]) => {
      const isShut = cell.shelf !== undefined && !isWardrobeOpen
      return !isShut && getVisibleShare(item, cell, side) > 0
    }),
  )
}

const PRINT_RADIUS = 0.3

/** Чи видно з цього боку хоч частину підлоги в клітинці. */
export function isCellVisible(cell: Cell, side: Side): boolean {
  const { x, z } = cellToWorld(cell)
  const points = Array.from({ length: 8 }, (_, i): Vec3 => {
    const angle = (i * Math.PI) / 4
    return [x + PRINT_RADIUS * Math.sin(angle), 0.02, z + PRINT_RADIUS * Math.cos(angle)]
  })
  return CAMERAS[side].some((camera) =>
    points.some((point) => !BLOCKERS.some((blocker) => isBlocked(camera, point, blocker))),
  )
}
