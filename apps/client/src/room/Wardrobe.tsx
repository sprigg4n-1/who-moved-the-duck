import { CABINET_FRONT, type Vec3 } from '@duck/shared'
import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import type { Group } from 'three'
import { Box } from './Box'
import { resetCursor, showPointer } from './cursor'
import { LOOKS } from './looks'
import { prefersLessMotion } from './motion'
import { usePlace } from './place'
import { isTap } from './tap'
import { isWardrobeHit } from './wardrobeHit'

/** Відчинені дверцята лягають уздовж боків шафи, щоб не затуляти сусідніх клітинок. */
const OPEN_ANGLE = 1.5 * Math.PI
const SPEED = 12
const MAX_STEP = 1 / 30

const LEAF: Vec3 = [0.94, 1.92, 0.04]
const HINGE = { x: 0.97, y: 1, z: CABINET_FRONT + 0.02 }

/** Дверцята. hinge: -1 - петлі ліворуч, 1 - праворуч. */
function Door({ hinge, isOpen }: { hinge: -1 | 1; isOpen: boolean }) {
  const leaf = useRef<Group>(null)
  const invalidate = useThree((state) => state.invalidate)
  const target = isOpen ? hinge * OPEN_ANGLE : 0
  const [start] = useState(target)

  useEffect(() => invalidate(), [target, invalidate])

  useFrame((_, delta) => {
    if (!leaf.current) return
    const { rotation } = leaf.current
    const gap = target - rotation.y
    if (gap === 0) return
    const isClose = Math.abs(gap) < 0.01 || prefersLessMotion()
    rotation.y = isClose
      ? target
      : rotation.y + gap * Math.min(1, Math.min(delta, MAX_STEP) * SPEED)
    invalidate()
  })

  return (
    <group
      ref={leaf}
      position={[hinge * HINGE.x, HINGE.y, HINGE.z]}
      rotation-y={start}
    >
      <Box size={LEAF} position={[(-hinge * LEAF[0]) / 2, 0, 0]} color="#c47a4a" />
      <Box size={[0.05, 0.3, 0.05]} position={[-hinge * 0.85, 0, 0.035]} color="#ffd166" />
    </group>
  )
}

type Props = {
  isOpen: boolean
  /** Якщо не передати, натиски лишаються тому, хто тримає шафу в себе. */
  onTap?: () => void
}

/** Скло не ловить натисків: крізь нього дістаємо до полиць. */
const ignoreTaps = () => null

function Glass({ size, position }: { size: Vec3; position: Vec3 }) {
  return (
    <mesh position={position} raycast={ignoreTaps}>
      <boxGeometry args={size} />
      <meshStandardMaterial color="#cfe8f3" transparent opacity={0.22} depthWrite={false} />
    </mesh>
  )
}

/** Шафа з дверцятами, відкритий стелаж або скляна вітрина: залежить від місця. */
export function Wardrobe({ isOpen, onTap }: Props) {
  const place = usePlace()
  const { panels, hasDoors, x } = place.cabinet
  const handlers = onTap && {
    onClick: (event: ThreeEvent<MouseEvent>) => {
      if (!isWardrobeHit(place, event)) return
      event.stopPropagation()
      if (isTap(event)) onTap()
    },
    onPointerMove: (event: ThreeEvent<PointerEvent>) => {
      if (event.buttons === 0 && isWardrobeHit(place, event)) showPointer()
      else resetCursor()
    },
    onPointerOut: resetCursor,
  }

  return (
    <group {...handlers}>
      {panels.map(({ kind, size, at }) =>
        kind === 'glass' ? (
          <Glass key={at.join()} size={size} position={at} />
        ) : (
          <Box key={at.join()} size={size} position={at} color={LOOKS[place.id].cabinet} />
        ),
      )}
      {hasDoors && (
        <group position-x={x}>
          <Door hinge={-1} isOpen={isOpen} />
          <Door hinge={1} isOpen={isOpen} />
        </group>
      )}
    </group>
  )
}
