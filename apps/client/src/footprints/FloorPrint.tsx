import { type Footprint, spotAt } from '@duck/shared'
import { usePlace } from '../room/place'
import { PRINT_COLOR, PRINT_SHAPES } from './shapes'

/** Слід на підлозі кімнати. */
export function FloorPrint({ footprint: { print, cell } }: { footprint: Footprint }) {
  const spot = spotAt(usePlace(), cell)
  if (!spot) return null
  const [x, y, z] = spot
  return (
    <group position={[x, y + 0.012, z]} rotation-x={-Math.PI / 2}>
      {PRINT_SHAPES[print].map(({ x: left, y: top, width, height, turn = 0 }, index) => (
        <mesh
          key={`${left},${top}`}
          position={[left, top, index * 0.001]}
          rotation-z={(turn * Math.PI) / 180}
          scale={[width, height, 1]}
        >
          <circleGeometry args={[0.5, 24]} />
          <meshBasicMaterial color={PRINT_COLOR} />
        </mesh>
      ))}
    </group>
  )
}
