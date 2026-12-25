import { cameraPosition, LOOK, type PlaceId, PLACES, SIDE_ANGLE, type Side } from '@duck/shared'
import { OrbitControls, PerspectiveCamera } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { type ComponentProps, type ReactNode, useEffect, useMemo, useRef } from 'react'
import { CAMERA_SPEED, useSettings } from '../stores/settings'
import { ComicInk } from './ComicInk'
import { prefersLessMotion } from './motion'
import { PlaceContext } from './place'
import { Walls } from './Walls'

type ControlsEvent = Parameters<NonNullable<ComponentProps<typeof OrbitControls>['onChange']>>[0]

const SHADOW_MAP: [number, number] = [1024, 1024]
const FOV = 42
const DISTANCE = 11.6
const START_TILT = 1.04

/** Під час вільного огляду починаємо трохи збоку: так кімната виглядає об'ємнішою. */
const FREE_SHIFT = 0.6

/** За скільки до краю камера починає сповільнюватися. */
const SOFT_EDGE = 0.15
const EDGE_SPEED = 0.2

/** На вузькому екрані розширює кут огляду, щоб кімната вміщалася завширшки. */
function fovFor(aspect: number): number {
  if (aspect >= 1) return FOV
  const half = Math.tan((FOV * Math.PI) / 360)
  return (Math.atan(half / aspect) * 360) / Math.PI
}

/** Кут у межах від -PI до PI. */
function normalize(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle))
}

type CameraProps = { side: Side; onlyOwnSide: boolean; isFacingSide: boolean; isClose: boolean }

function Camera({ side, onlyOwnSide, isFacingSide, isClose }: CameraProps) {
  const aspect = useThree(({ size }) => size.width / size.height)
  const center = SIDE_ANGLE[side]
  const speed = CAMERA_SPEED[useSettings((state) => state.cameraSpeed)]
  const start = useMemo(
    () =>
      cameraPosition(
        isFacingSide ? center : center + FREE_SHIFT,
        START_TILT,
        isClose ? LOOK.minDistance : DISTANCE,
      ),
    [center, isFacingSide, isClose],
  )

  // М'який край: що ближче до межі свого боку, то повільніше крутиться камера.
  const slowDownAtEdge = (event: ControlsEvent) => {
    if (!event) return
    const shift = Math.abs(normalize(event.target.getAzimuthalAngle() - center))
    const left = (LOOK.halfAngle - shift) / SOFT_EDGE
    event.target.rotateSpeed = speed * Math.min(1, Math.max(EDGE_SPEED, left))
  }

  const limits = onlyOwnSide
    ? {
        minAzimuthAngle: normalize(center - LOOK.halfAngle),
        maxAzimuthAngle: normalize(center + LOOK.halfAngle),
        minPolarAngle: LOOK.minTilt,
        maxPolarAngle: LOOK.maxTilt,
        onChange: slowDownAtEdge,
      }
    : { minPolarAngle: 0.2, maxPolarAngle: 1.45 }

  return (
    <>
      <PerspectiveCamera makeDefault position={start} fov={fovFor(aspect)} />
      <OrbitControls
        target={LOOK.target}
        enablePan={false}
        rotateSpeed={speed}
        minDistance={LOOK.minDistance}
        maxDistance={LOOK.maxDistance}
        {...limits}
      />
    </>
  )
}

/** Повний оберт за 50 секунд. */
const SPIN_SPEED = (2 * Math.PI) / 50
const SPIN_TILT = 1.1
const MAX_STEP = 1 / 20

/** Камера, яка сама повільно обходить кімнату. */
function SpinningCamera() {
  const aspect = useThree(({ size }) => size.width / size.height)
  const angle = useRef(FREE_SHIFT)
  const invalidate = useThree((state) => state.invalidate)
  const motion = useSettings((state) => state.motion)

  // Кадри малюються лише на вимогу. Коли рух знову дозволили, крутіння треба розбудити.
  useEffect(() => invalidate(), [motion, invalidate])

  useFrame(({ camera, invalidate }, delta) => {
    camera.position.set(...cameraPosition(angle.current, SPIN_TILT, DISTANCE))
    camera.lookAt(...LOOK.target)
    if (prefersLessMotion()) return
    angle.current += SPIN_SPEED * Math.min(delta, MAX_STEP)
    invalidate()
  })

  return <PerspectiveCamera makeDefault fov={fovFor(aspect)} />
}

type Props = { placeId: PlaceId; children: ReactNode } & (
  | {
      side: Side
      /** Камера не виходить за межі свого боку. */
      onlyOwnSide?: boolean
      /** Спершу дивитися просто зі свого боку, а не трохи збоку. */
      isFacingSide?: boolean
      /** Ближче до кімнати: для маленьких фото. */
      isClose?: boolean
    }
  | { isSpinning: true }
)

/** Порожня кімната з камерою і світлом. Що в ній стоїть, вирішує фаза гри. */
export function RoomCanvas({ placeId, children, ...view }: Props) {
  const isHigh = useSettings((state) => state.quality === 'high')
  const isComic = useSettings((state) => state.look === 'noir')
  return (
    // Тіні вмикаються лише під час створення сцени, тому інша якість - нова сцена.
    // Контури з деталей не знімаються, тому інший стиль - теж нова сцена.
    <Canvas key={`${isHigh}-${isComic}`} shadows={isHigh && 'percentage'} dpr={isHigh ? [1, 2] : 1} frameloop="demand">
      {'isSpinning' in view ? (
        <SpinningCamera />
      ) : (
        <Camera
          side={view.side}
          onlyOwnSide={view.onlyOwnSide ?? false}
          isFacingSide={view.isFacingSide ?? false}
          isClose={view.isClose ?? false}
        />
      )}
      {/* Тепле світло, як від лампи над столом. */}
      <ambientLight color="#fff1dc" intensity={1.3} />
      <directionalLight
        color="#ffe6c4"
        position={[3, 8, 4]}
        intensity={2.1}
        castShadow={isHigh}
        shadow-mapSize={SHADOW_MAP}
        shadow-normalBias={0.03}
      />
      {isComic && <ComicInk />}
      <PlaceContext value={PLACES[placeId]}>
        <Walls />
        {children}
      </PlaceContext>
    </Canvas>
  )
}
