import {
  type Cell,
  type Footprint,
  getSpotCells,
  isFloor,
  isFree,
  isInReach,
  type ItemId,
  type Placement,
  scaleAt,
  type Side,
  spotAt,
} from '@duck/shared'
import type { ThreeEvent } from '@react-three/fiber'
import { FloorPrint } from '../footprints/FloorPrint'
import { CellDot } from './CellDot'
import { cellAt } from './cellAt'
import { usePlace } from './place'
import { StillScene } from './StillScene'
import { isTap } from './tap'

type Props = {
  placement: Placement
  side: Side
  /** Предмет, який обрав злодій. */
  outlined: ItemId[]
  footprint: Footprint | null
  /** Які клітинки підсвітити: усі, до яких злодій дістає, чи лише підлогу для сліду. */
  cells: 'none' | 'all' | 'floor'
  onItemTap: (item: ItemId) => void
  onCellTap: (cell: Cell) => void
}

/** Кімната, коли в ній сам злодій. */
export function ThiefScene(props: Props) {
  const { placement, side, outlined, footprint, cells, onItemTap, onCellTap } = props
  const place = usePlace()

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    const cell = cellAt(place, event.point)
    if (cell && isTap(event)) onCellTap(cell)
  }

  return (
    <>
      <group onClick={handleClick}>
        <StillScene
          placement={placement}
          outlined={outlined}
          startsOpen
          isWardrobeFixed
          onItemTap={onItemTap}
        />
      </group>
      {footprint && <FloorPrint footprint={footprint} />}
      {cells !== 'none' &&
        getSpotCells(place).map((cell) => {
          const spot = spotAt(place, cell)
          if (!spot || !isInReach(side, cell) || !isFree(placement, cell)) return null
          if (cells === 'floor' && !isFloor(place, cell)) return null
          const key = `${cell.col}-${cell.row}-${cell.shelf}`
          return <CellDot key={key} spot={spot} scale={scaleAt(cell)} />
        })}
    </>
  )
}
