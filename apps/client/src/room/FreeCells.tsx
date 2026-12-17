import { type Cell, isSameCell } from '@duck/shared'
import { getGhostModel } from '../items/model'
import { canPlace, usePlacement } from '../stores/placement'
import { CELLS } from './grid'
import { spotAt } from './surfaces'

/** Підсвічує вільні клітинки, а під мишкою показує, як стоятиме обраний предмет. */
export function FreeCells({ hovered }: { hovered: Cell | null }) {
  const placed = usePlacement((state) => state.placed)
  const selected = usePlacement((state) => state.selected)
  if (!selected) return null

  return CELLS.map((cell) => {
    const spot = spotAt(cell)
    if (!spot || !canPlace(placed, cell)) return null
    const key = `${cell.col}-${cell.row}`

    if (hovered && isSameCell(hovered, cell)) {
      return <primitive key={key} object={getGhostModel(selected)} position={spot} />
    }

    const [x, y, z] = spot
    return (
      <mesh key={key} position={[x, y + 0.015, z]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.3, 32]} />
        <meshBasicMaterial color="#ffb703" transparent opacity={0.75} />
      </mesh>
    )
  })
}
