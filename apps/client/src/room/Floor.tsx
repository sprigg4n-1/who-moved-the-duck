import { CELLS, COLS, ROWS, cellToWorld } from '@duck/shared'
import { LOOKS } from './looks'
import { usePlace } from './place'

const THICKNESS = 0.2

export function Floor() {
  const [light, dark] = LOOKS[usePlace().id].floor
  return (
    <group>
      <mesh position={[0, -THICKNESS / 2 - 0.01, 0]}>
        <boxGeometry args={[COLS, THICKNESS, ROWS]} />
        <meshStandardMaterial color="#8a5a3c" />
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
            <meshStandardMaterial color={isLight ? light : dark} />
          </mesh>
        )
      })}
    </group>
  )
}
