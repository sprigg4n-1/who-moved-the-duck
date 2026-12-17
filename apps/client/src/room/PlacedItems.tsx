import { type Cell, ITEM_IDS, type ItemId, scaleAt, spotAt } from '@duck/shared'
import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import type { Group } from 'three'
import { createItemModel, createOutline } from '../items/model'
import { useHeldBy, useMyItem, usePlaced, usePlayerColors, useRound } from '../stores/round'
import { resetCursor, showPointer } from './cursor'
import { prefersLessMotion } from './motion'
import { usePlace } from './place'
import { isTap } from './tap'

const DROP_HEIGHT = 1.2
const LIFT_HEIGHT = 0.25
/** У шафі над предметом мало місця: і падає, і піднімається він нижче. */
const SHELF_DROP = 0.15
const SHELF_LIFT = 0.12
const GRAVITY = 18
const BOUNCE = 0.35
const MIN_SPEED = 0.6
const MAX_STEP = 1 / 30

type Props = {
  id: ItemId
  cell: Cell
  /** Колір гравця, який зараз тримає предмет. */
  holderColor?: string
  /** Торкатися не можна: предмет тримає інший. */
  isTaken: boolean
  onSelect: () => void
}

function PlacedItem({ id, cell, holderColor, isTaken, onSelect }: Props) {
  const place = usePlace()
  const isHeld = holderColor !== undefined
  const isOnShelf = cell.shelf !== undefined
  const invalidate = useThree((state) => state.invalidate)
  const model = useMemo(() => createItemModel(id), [id])
  const outline = useMemo(
    () => (holderColor ? createOutline(id, holderColor) : null),
    [id, holderColor],
  )
  const body = useRef<Group>(null)
  const speed = useRef(0)

  useLayoutEffect(() => {
    if (!body.current) return
    body.current.position.y = prefersLessMotion() ? 0 : isOnShelf ? SHELF_DROP : DROP_HEIGHT
    speed.current = 0
    invalidate()
  }, [cell.col, cell.row, cell.shelf, isOnShelf, invalidate])

  // Сцена малюється лише на вимогу, тому просимо наступний кадр, поки предмет рухається.
  useFrame((_, delta) => {
    if (!body.current) return
    const { position } = body.current
    const step = Math.min(delta, MAX_STEP)

    if (isHeld) {
      speed.current = 0
      const gap = (isOnShelf ? SHELF_LIFT : LIFT_HEIGHT) - position.y
      if (Math.abs(gap) < 0.002) return
      position.y += gap * Math.min(1, step * 14)
    } else {
      if (position.y === 0 && speed.current === 0) return
      speed.current -= GRAVITY * step
      position.y += speed.current * step
      if (position.y <= 0) {
        position.y = 0
        const rebound = -speed.current * BOUNCE
        speed.current = rebound > MIN_SPEED ? rebound : 0
      }
    }
    invalidate()
  })

  const spot = spotAt(place, cell)
  if (!spot) return null

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    if (isTap(event) && !isTaken) onSelect()
  }

  const handleMove = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    if (event.buttons === 0 && !isTaken) showPointer()
    else resetCursor()
  }

  return (
    <group
      position={spot}
      scale={scaleAt(cell)}
      onClick={handleClick}
      onPointerMove={handleMove}
      onPointerOut={resetCursor}
    >
      <group ref={body}>
        <primitive object={model} />
        {outline && <primitive object={outline} />}
      </group>
    </group>
  )
}

export function PlacedItems() {
  const placed = usePlaced()
  const heldBy = useHeldBy()
  const myItem = useMyItem()
  const hold = useRound((state) => state.hold)
  const colors = usePlayerColors()

  return ITEM_IDS.map((id) => {
    const cell = placed[id]
    const holder = heldBy[id]
    return (
      cell && (
        <PlacedItem
          key={id}
          id={id}
          cell={cell}
          holderColor={holder && colors[holder]}
          isTaken={holder !== undefined && myItem !== id}
          onSelect={() => hold(myItem === id ? null : id)}
        />
      )
    )
  })
}
