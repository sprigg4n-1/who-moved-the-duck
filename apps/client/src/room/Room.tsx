import { type Cell, isSameCell } from '@duck/shared'
import { OrbitControls, PerspectiveCamera } from '@react-three/drei'
import { Canvas, type ThreeEvent, useThree } from '@react-three/fiber'
import { useState } from 'react'
import { canPlace, usePlacement } from '../stores/placement'
import { resetCursor, showPointer } from './cursor'
import { Floor } from './Floor'
import { FreeCells } from './FreeCells'
import { Furniture } from './Furniture'
import { PlacedItems } from './PlacedItems'
import { cellAt } from './surfaces'
import { isTap } from './tap'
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
  const place = usePlacement((state) => state.place)
  const [hovered, setHovered] = useState<Cell | null>(null)

  // Меблі теж ловлять натиск, щоб він не проходив крізь них на підлогу позаду.
  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    const cell = cellAt(event.point)
    if (cell && isTap(event)) place(cell)
  }

  const clearHover = () => {
    resetCursor()
    setHovered(null)
  }

  const handleMove = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    const { placed, selected } = usePlacement.getState()
    const cell = cellAt(event.point)
    const isRotating = event.buttons !== 0
    if (!cell || !selected || isRotating || !canPlace(placed, cell)) {
      clearHover()
      return
    }
    showPointer()
    setHovered((last) => (last && isSameCell(last, cell) ? last : cell))
  }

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
      <Walls />
      <group onClick={handleClick} onPointerMove={handleMove} onPointerOut={clearHover}>
        <Floor />
        <Furniture />
      </group>
      <FreeCells hovered={hovered} />
      <PlacedItems />
    </Canvas>
  )
}
