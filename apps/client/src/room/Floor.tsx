import { CELLS, COLS, ROWS, cellToWorld } from '@duck/shared'
import { LOOKS } from './looks'
import { usePlace } from './place'
import { getFloorPattern } from './textures'

const THICKNESS = 0.3
/** Кругле сукно трохи ширше за кімнату по діагоналі. */
const FELT_RADIUS = Math.hypot(COLS, ROWS) / 2 + 0.35

export function Floor() {
  const look = LOOKS[usePlace().id]
  const [light, dark] = look.floor
  const pattern = getFloorPattern(look.pattern)
  return (
    <group>
      {/* Плита, на якій стоїть кімната, і сукно столу детектива під нею. */}
      <mesh position={[0, -THICKNESS / 2 - 0.01, 0]} receiveShadow>
        <boxGeometry args={[COLS + 0.28, THICKNESS, ROWS + 0.28]} />
        <meshStandardMaterial color={look.base} />
      </mesh>
      <mesh position={[0, -THICKNESS - 0.02, 0]} rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[FELT_RADIUS, 48]} />
        <meshStandardMaterial color="#2f5d50" />
      </mesh>
      {CELLS.map((cell) => {
        const { x, z } = cellToWorld(cell)
        const isLight = (cell.col + cell.row) % 2 === 0
        return (
          <mesh
            key={`${cell.col}-${cell.row}`}
            position={[x, 0, z]}
            rotation-x={-Math.PI / 2}
            receiveShadow
          >
            <planeGeometry args={[1, 1]} />
            <meshStandardMaterial color={isLight ? light : dark} map={pattern} />
          </mesh>
        )
      })}
    </group>
  )
}
