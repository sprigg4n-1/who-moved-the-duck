import { OrbitControls, PerspectiveCamera } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import { type ComponentProps, type ReactNode, useMemo } from 'react'
import { SIDE_ANGLE, type Side } from './sides'
import { Walls } from './Walls'

type Vec3 = [x: number, y: number, z: number]
type ControlsEvent = Parameters<NonNullable<ComponentProps<typeof OrbitControls>['onChange']>>[0]

const TARGET: Vec3 = [0, 0.6, 0]
const SHADOW_MAP: [number, number] = [1024, 1024]
const FOV = 42
const DISTANCE = 11.6
const START_TILT = 1.04

/** Під час вільного огляду починаємо трохи збоку: так кімната виглядає об'ємнішою. */
const FREE_SHIFT = 0.6

/**
 * Наскільки гравець може відхилитися від свого боку: 20 градусів у кожен бік, разом 40.
 * Якщо дати більше, з краю видно майже все, і свій бік втрачає сенс.
 */
const LOOK_HALF_ANGLE = Math.PI / 9
const LOOK_MIN_TILT = 1
const LOOK_MAX_TILT = 1.3

/** За скільки до краю камера починає сповільнюватися. */
const SOFT_EDGE = 0.15
const EDGE_SPEED = 0.2

/** На вузькому екрані розширює кут огляду, щоб кімната вміщалася завширшки. */
function fovFor(aspect: number): number {
  if (aspect >= 1) return FOV
  const half = Math.tan((FOV * Math.PI) / 360)
  return (Math.atan(half / aspect) * 360) / Math.PI
}

function positionFor(angle: number): Vec3 {
  const flat = DISTANCE * Math.sin(START_TILT)
  return [
    flat * Math.sin(angle),
    TARGET[1] + DISTANCE * Math.cos(START_TILT),
    flat * Math.cos(angle),
  ]
}

/** Кут у межах від -PI до PI. */
function normalize(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle))
}

function Camera({ side, onlyOwnSide }: { side: Side; onlyOwnSide: boolean }) {
  const aspect = useThree(({ size }) => size.width / size.height)
  const center = SIDE_ANGLE[side]
  const start = useMemo(
    () => positionFor(onlyOwnSide ? center : center + FREE_SHIFT),
    [center, onlyOwnSide],
  )

  // М'який край: що ближче до межі свого боку, то повільніше крутиться камера.
  const slowDownAtEdge = (event: ControlsEvent) => {
    if (!event) return
    const shift = Math.abs(normalize(event.target.getAzimuthalAngle() - center))
    const left = (LOOK_HALF_ANGLE - shift) / SOFT_EDGE
    event.target.rotateSpeed = Math.min(1, Math.max(EDGE_SPEED, left))
  }

  const limits = onlyOwnSide
    ? {
        minAzimuthAngle: normalize(center - LOOK_HALF_ANGLE),
        maxAzimuthAngle: normalize(center + LOOK_HALF_ANGLE),
        minPolarAngle: LOOK_MIN_TILT,
        maxPolarAngle: LOOK_MAX_TILT,
        onChange: slowDownAtEdge,
      }
    : { minPolarAngle: 0.2, maxPolarAngle: 1.45 }

  return (
    <>
      <PerspectiveCamera makeDefault position={start} fov={fovFor(aspect)} />
      <OrbitControls
        target={TARGET}
        enablePan={false}
        minDistance={6}
        maxDistance={14}
        {...limits}
      />
    </>
  )
}

type Props = {
  side: Side
  /** Камера не виходить за межі свого боку. */
  onlyOwnSide?: boolean
  children: ReactNode
}

/** Порожня кімната з камерою і світлом. Що в ній стоїть, вирішує фаза гри. */
export function RoomCanvas({ side, onlyOwnSide = false, children }: Props) {
  return (
    <Canvas shadows="percentage" frameloop="demand">
      <Camera side={side} onlyOwnSide={onlyOwnSide} />
      <ambientLight intensity={1.4} />
      <directionalLight
        position={[3, 8, 4]}
        intensity={2}
        castShadow
        shadow-mapSize={SHADOW_MAP}
        shadow-normalBias={0.03}
      />
      <Walls />
      {children}
    </Canvas>
  )
}
