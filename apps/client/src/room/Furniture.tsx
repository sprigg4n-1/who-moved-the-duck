import type { PlaceId, Vec3 } from '@duck/shared'
import { Box } from './Box'
import { SOLID_COLOR } from './looks'
import { usePlace } from './place'

type Detail = { size: Vec3; at: Vec3; color: string }

const tableLeg = (x: number, z: number): Detail => ({
  size: [0.1, 0.65, 0.1],
  at: [x, 0.325, z],
  color: '#c97f3d',
})

/** Столик на одній ніжці. */
const bistroLeg = (x: number, z: number): Detail[] => [
  { size: [0.1, 0.67, 0.1], at: [x, 0.335, z], color: '#4a4f57' },
  { size: [0.46, 0.05, 0.46], at: [x, 0.025, z], color: '#4a4f57' },
]

const glassPost = (x: number, z: number): Detail => ({
  size: [0.05, 2, 0.05],
  at: [x, 1, z],
  color: '#b08d57',
})

/** Картина на стенді: рама й два кольори полотна. side - з якого боку стенда. */
const picture = (side: -1 | 1, z: number, colors: [string, string]): Detail[] => [
  { size: [0.02, 0.9, 1.1], at: [side * 0.06, 1.1, z], color: '#d9a441' },
  { size: [0.02, 0.74, 0.94], at: [side * 0.065, 1.1, z], color: colors[0] },
  { size: [0.02, 0.3, 0.94], at: [side * 0.07, 0.88, z], color: colors[1] },
]

/** Тонкі деталі для краси. Огляду вони не затуляють, тому сервер про них не знає. */
const DETAILS: Record<PlaceId, Detail[]> = {
  apartment: [
    tableLeg(-2.85, -0.85),
    tableLeg(-2.15, -0.85),
    tableLeg(-2.85, 0.85),
    tableLeg(-2.15, 0.85),
  ],
  cafe: [
    ...bistroLeg(-1.5, -1.5),
    ...bistroLeg(-2.5, 1.5),
    ...[-1.44, -0.48, 0.48, 1.44].map(
      (x): Detail => ({ size: [0.72, 0.6, 0.02], at: [x, 0.5, 0.885], color: '#d97b5f' }),
    ),
  ],
  museum: [
    glassPost(-1.93, -1.88),
    glassPost(-0.07, -1.88),
    glassPost(-1.93, -1.12),
    glassPost(-0.07, -1.12),
    { size: [0.1, 0.33, 0.6], at: [-1.75, 0.165, 0.5], color: '#4a4f57' },
    { size: [0.1, 0.33, 0.6], at: [-0.25, 0.165, 0.5], color: '#4a4f57' },
    ...picture(-1, -0.15, ['#8ecae6', '#3a9d5d']),
    ...picture(-1, 1.15, ['#ffb4a2', '#7b5ea7']),
    ...picture(1, -0.15, ['#ffd166', '#ef6f4c']),
    ...picture(1, 1.15, ['#cdb4db', '#2f6690']),
  ],
}

/** Усі меблі, крім шафи: вона окремо, бо може відчинятися. */
export function Furniture() {
  const place = usePlace()
  return (
    <>
      {place.solids.map(
        ({ kind, size, at }) =>
          kind !== 'cabinet' &&
          kind !== 'glass' && (
            <Box key={at.join()} size={size} position={at} color={SOLID_COLOR[kind]} />
          ),
      )}
      {DETAILS[place.id].map(({ size, at, color }) => (
        <Box key={at.join()} size={size} position={at} color={color} />
      ))}
    </>
  )
}
