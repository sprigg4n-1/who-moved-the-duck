import { OrbitControls, PerspectiveCamera } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import { Floor } from './Floor'
import { Furniture } from './Furniture'
import { Walls } from './Walls'

type Vec3 = [x: number, y: number, z: number]

const START: Vec3 = [6, 6.5, 8]
const TARGET: Vec3 = [0, 0.6, 0]
const SHADOW_MAP: [number, number] = [1024, 1024]
const FOV = 42

/** На вузькому екрані розширює кут огляду, щоб кімната вміщалася завширшки. */
function fovFor(aspect: number): number {
  if (aspect >= 1) return FOV
  const half = Math.tan((FOV * Math.PI) / 360)
  return (Math.atan(half / aspect) * 360) / Math.PI
}

function Camera() {
  const aspect = useThree(({ size }) => size.width / size.height)
  return (
    <>
      <PerspectiveCamera makeDefault position={START} fov={fovFor(aspect)} />
      <OrbitControls
        target={TARGET}
        enablePan={false}
        minDistance={6}
        maxDistance={14}
        minPolarAngle={0.2}
        maxPolarAngle={1.45}
      />
    </>
  )
}

export function Room() {
  return (
    <Canvas shadows="percentage" frameloop="demand">
      <Camera />
      <ambientLight intensity={1.4} />
      <directionalLight
        position={[3, 8, 4]}
        intensity={2}
        castShadow
        shadow-mapSize={SHADOW_MAP}
        shadow-normalBias={0.03}
      />
      <Floor />
      <Walls />
      <Furniture />
    </Canvas>
  )
}
