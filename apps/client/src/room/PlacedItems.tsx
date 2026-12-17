import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import type { Group } from 'three'
import { ITEM_IDS, type ItemId } from '../items/items'
import { createItemModel } from '../items/model'
import { usePlacement } from '../stores/placement'
import { resetCursor, showPointer } from './cursor'
import type { Cell } from './grid'
import { spotAt } from './surfaces'
import { isTap } from './tap'

const DROP_HEIGHT = 1.2
const LIFT_HEIGHT = 0.25
const GRAVITY = 18
const BOUNCE = 0.35
const MIN_SPEED = 0.6
const MAX_STEP = 1 / 30

const prefersLessMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

function PlacedItem({ id, cell }: { id: ItemId; cell: Cell }) {
  const isSelected = usePlacement((state) => state.selected === id)
  const select = usePlacement((state) => state.select)
  const invalidate = useThree((state) => state.invalidate)
  const model = useMemo(() => createItemModel(id), [id])
  const body = useRef<Group>(null)
  const speed = useRef(0)

  useLayoutEffect(() => {
    if (!body.current) return
    body.current.position.y = prefersLessMotion() ? 0 : DROP_HEIGHT
    speed.current = 0
    invalidate()
  }, [cell.col, cell.row, invalidate])

  // Сцена малюється лише на вимогу, тому просимо наступний кадр, поки предмет рухається.
  useFrame((_, delta) => {
    if (!body.current) return
    const { position } = body.current
    const step = Math.min(delta, MAX_STEP)

    if (isSelected) {
      speed.current = 0
      const gap = LIFT_HEIGHT - position.y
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

  const spot = spotAt(cell)
  if (!spot) return null

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    if (isTap(event)) select(id)
  }

  const handleMove = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    if (event.buttons === 0) showPointer()
  }

  return (
    <group
      position={spot}
      onClick={handleClick}
      onPointerMove={handleMove}
      onPointerOut={resetCursor}
    >
      <group ref={body}>
        <primitive object={model} />
      </group>
    </group>
  )
}

export function PlacedItems() {
  const placed = usePlacement((state) => state.placed)
  return ITEM_IDS.map((id) => {
    const cell = placed[id]
    return cell && <PlacedItem key={id} id={id} cell={cell} />
  })
}
