import { type Cell, getSpotCells, isFree, isSameCell, scaleAt, spotAt } from '@duck/shared'
import { getGhostModel } from '../items/model'
import { useMyItem, usePlaced } from '../stores/round'
import { CellDot } from './CellDot'
import { usePlace } from './place'

/** Підсвічує вільні клітинки, а під мишкою показує, як стоятиме обраний предмет. */
export function FreeCells({
  hovered,
  isWardrobeOpen,
}: {
  hovered: Cell | null
  isWardrobeOpen: boolean
}) {
  const place = usePlace()
  const placed = usePlaced()
  const myItem = useMyItem()
  if (!myItem) return null

  return getSpotCells(place).map((cell) => {
    if (cell.shelf !== undefined && !isWardrobeOpen) return null
    const spot = spotAt(place, cell)
    if (!spot || !isFree(placed, cell)) return null
    const key = `${cell.col}-${cell.row}-${cell.shelf}`

    if (hovered && isSameCell(hovered, cell)) {
      return <primitive key={key} object={getGhostModel(myItem)} position={spot} scale={scaleAt(cell)} />
    }

    return <CellDot key={key} spot={spot} scale={scaleAt(cell)} />
  })
}
