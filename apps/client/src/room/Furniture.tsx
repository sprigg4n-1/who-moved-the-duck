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
}

/** Усі меблі, крім шафи: вона окремо, бо може відчинятися. */
export function Furniture() {
  const place = usePlace()
  return (
    <>
      {place.solids.map(
        ({ kind, size, at }) =>
          kind !== 'cabinet' && (
            <Box key={at.join()} size={size} position={at} color={SOLID_COLOR[kind]} />
          ),
      )}
      {DETAILS[place.id].map(({ size, at, color }) => (
        <Box key={at.join()} size={size} position={at} color={color} />
      ))}
    </>
  )
}
