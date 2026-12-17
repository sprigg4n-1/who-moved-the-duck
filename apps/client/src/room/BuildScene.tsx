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
import { usePlace } from './place'
import { PlacedItems } from './PlacedItems'
import { isTap } from './tap'
import { Wardrobe } from './Wardrobe'
import { isWardrobeHit } from './wardrobeHit'

/** Кімната, у якій можна ставити, пересувати й прибирати предмети. */
export function BuildScene() {
  const room = usePlace()
  const place = useRound((state) => state.place)
  const placed = usePlaced()
  const movedBy = useMovedBy()
  const myItem = useMyItem()
  const [hovered, setHovered] = useState<Cell | null>(null)
  const [isWardrobeOpen, setIsWardrobeOpen] = useState(!room.cabinet.hasDoors)

  useEffect(() => resetCursor, [])

  // Меблі теж ловлять натиск, щоб він не проходив крізь них на підлогу позаду.
  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    if (!isTap(event)) return
    const cell = cellAt(room, event.point)
    if (cell && myItem) place(cell)
    else if (isWardrobeHit(room, event)) setIsWardrobeOpen(!isWardrobeOpen)
  }

  const clearHover = () => {
    resetCursor()
    setHovered(null)
  }

  const handleMove = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    const cell = cellAt(room, event.point)
    const isRotating = event.buttons !== 0
    if (!cell || !myItem || isRotating || !isFree(placed, cell)) {
      clearHover()
      if (!isRotating && !(cell && myItem) && isWardrobeHit(room, event)) showPointer()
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
        <Wardrobe isOpen={isWardrobeOpen} />
      </group>
      <FreeCells hovered={hovered} isWardrobeOpen={isWardrobeOpen} />
      <Marks placement={placed} movedBy={movedBy} />
      <PlacedItems />
    </>
  )
}
