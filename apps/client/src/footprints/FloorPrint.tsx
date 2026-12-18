import { type Footprint, spotAt } from '@duck/shared'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Mesh } from 'three'
import { usePlace } from '../room/place'
import { PRINT_COLOR, PRINT_SHAPES } from './shapes'

const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Кільце, що розходиться від сліду, щоб його помітили. */
function Ripple() {
  const ring = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    const mesh = ring.current
    if (!mesh) return
    const phase = (clock.elapsedTime % 1.4) / 1.4
    mesh.scale.setScalar(1 + phase * 0.6)
    const material = mesh.material as { opacity: number }
    material.opacity = 0.9 * (1 - phase)
  })
  return (
    <mesh ref={ring} position-z={-0.002}>
      <ringGeometry args={[0.52, 0.6, 40]} />
      <meshBasicMaterial color="#e5383b" transparent />
    </mesh>
  )
}

type Props = {
  footprint: Footprint
  /** Слід щойно з'явився: світла пляма під ним і кільце довкола. */
  isNew?: boolean
}

/** Слід на підлозі кімнати. */
export function FloorPrint({ footprint: { print, cell }, isNew = false }: Props) {
  const spot = spotAt(usePlace(), cell)
  if (!spot) return null
  const [x, y, z] = spot
  return (
    <group position={[x, y + 0.012, z]} rotation-x={-Math.PI / 2}>
      {isNew && (
        <>
          <mesh position-z={-0.004}>
            <circleGeometry args={[0.55, 32]} />
            <meshBasicMaterial color="#fff8e7" transparent opacity={0.7} />
          </mesh>
          {isCalm() ? (
            <mesh position-z={-0.002}>
              <ringGeometry args={[0.52, 0.6, 40]} />
              <meshBasicMaterial color="#e5383b" />
            </mesh>
          ) : (
            <Ripple />
          )}
        </>
      )}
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
