import { type Cell, isFree, isSameCell } from '@duck/shared'
import type { ThreeEvent } from '@react-three/fiber'
import { useEffect, useState } from 'react'
import { useMovedBy, useMyItem, usePlaced, useRound } from '../stores/round'
import { cellAt } from './cellAt'
import { resetCursor, showPointer } from './cursor'
import { Floor } from './Floor'
import { FreeCells } from './FreeCells'
import { Furniture } from './Furniture'
import { Marks } from './Marks'
import { PlacedItems } from './PlacedItems'
import { isTap } from './tap'

/** Кімната, у якій можна ставити, пересувати й прибирати предмети. */
export function BuildScene() {
  const place = useRound((state) => state.place)
  const placed = usePlaced()
  const movedBy = useMovedBy()
  const myItem = useMyItem()
  const [hovered, setHovered] = useState<Cell | null>(null)

  useEffect(() => resetCursor, [])

  // Меблі теж ловлять натиск, щоб він не проходив крізь них на підлогу позаду.
  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    const cell = cellAt(event.point)
    if (cell && myItem && isTap(event)) place(cell)
  }

  const clearHover = () => {
    resetCursor()
    setHovered(null)
  }

  const handleMove = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    const cell = cellAt(event.point)
    const isRotating = event.buttons !== 0
    if (!cell || !myItem || isRotating || !isFree(placed, cell)) {
      clearHover()
      return
    }
    showPointer()
    setHovered((last) => (last && isSameCell(last, cell) ? last : cell))
  }

  return (
    <>
      <group onClick={handleClick} onPointerMove={handleMove} onPointerOut={clearHover}>
        <Floor />
        <Furniture />
      </group>
      <FreeCells hovered={hovered} />
      <Marks placement={placed} movedBy={movedBy} />
      <PlacedItems />
    </>
  )
}
