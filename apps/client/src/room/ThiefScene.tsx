import {
  type Cell,
  CELLS,
  isFree,
  isInReach,
  type ItemId,
  type Placement,
  type Side,
  spotAt,
} from '@duck/shared'
import type { ThreeEvent } from '@react-three/fiber'
import { CellDot } from './CellDot'
import { cellAt } from './cellAt'
import { StillScene } from './StillScene'
import { isTap } from './tap'

type Props = {
  placement: Placement
  side: Side
  /** Предмет, який обрав злодій. */
  outlined: ItemId[]
  /** Показати клітинки, до яких злодій дістає. */
  showCells: boolean
  onItemTap: (item: ItemId) => void
  onCellTap: (cell: Cell) => void
}

/** Кімната, коли в ній сам злодій. */
export function ThiefScene({ placement, side, outlined, showCells, onItemTap, onCellTap }: Props) {
  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    const cell = cellAt(event.point)
    if (cell && isTap(event)) onCellTap(cell)
  }

  return (
    <>
      <group onClick={handleClick}>
        <StillScene placement={placement} outlined={outlined} onItemTap={onItemTap} />
      </group>
      {showCells &&
        CELLS.map((cell) => {
          const spot = spotAt(cell)
          if (!spot || !isInReach(side, cell) || !isFree(placement, cell)) return null
          return <CellDot key={`${cell.col}-${cell.row}`} spot={spot} />
        })}
    </>
  )
}
