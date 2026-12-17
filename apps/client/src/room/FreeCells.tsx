import { type Cell, CELLS, isFree, isSameCell, spotAt } from '@duck/shared'
import { getGhostModel } from '../items/model'
import { useMyItem, usePlaced } from '../stores/round'

/** Підсвічує вільні клітинки, а під мишкою показує, як стоятиме обраний предмет. */
export function FreeCells({ hovered }: { hovered: Cell | null }) {
  const placed = usePlaced()
  const myItem = useMyItem()
  if (!myItem) return null

  return CELLS.map((cell) => {
    const spot = spotAt(cell)
    if (!spot || !isFree(placed, cell)) return null
    const key = `${cell.col}-${cell.row}`

    if (hovered && isSameCell(hovered, cell)) {
      return <primitive key={key} object={getGhostModel(myItem)} position={spot} />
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
