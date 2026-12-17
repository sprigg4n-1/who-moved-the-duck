import { type Cell, isSameCell } from '@duck/shared'
import type { ThreeEvent } from '@react-three/fiber'
import { useEffect, useState } from 'react'
import { canPlace, usePlacement } from '../stores/placement'
import { resetCursor, showPointer } from './cursor'
import { Floor } from './Floor'
import { FreeCells } from './FreeCells'
import { Furniture } from './Furniture'
import { PlacedItems } from './PlacedItems'
import { cellAt } from './surfaces'
import { isTap } from './tap'

/** Кімната, у якій можна ставити, пересувати й прибирати предмети. */
export function BuildScene() {
  const place = usePlacement((state) => state.place)
  const [hovered, setHovered] = useState<Cell | null>(null)

  useEffect(() => resetCursor, [])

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
    <>
      <group onClick={handleClick} onPointerMove={handleMove} onPointerOut={clearHover}>
        <Floor />
        <Furniture />
      </group>
      <FreeCells hovered={hovered} />
      <PlacedItems />
    </>
  )
}
