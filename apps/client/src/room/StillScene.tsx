import {
  type Cell,
  ITEM_IDS,
  type ItemId,
  type ItemPlayers,
  type Placement,
  scaleAt,
  spotAt,
} from '@duck/shared'
import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Group } from 'three'
import { createItemModel, createOutline } from '../items/model'
import { resetCursor, showPointer } from './cursor'
import { Floor } from './Floor'
import { Furniture } from './Furniture'
import { Marks } from './Marks'
import { prefersLessMotion } from './motion'
import { usePlace } from './place'
import { isTap } from './tap'
import { Wardrobe } from './Wardrobe'

export type Verdict = 'correct' | 'wrong'

const VERDICT_TIME = 0.9
const FALL_TIME = 0.55
/** На полиці високо не підстрибнеш. */
const SHELF_HOP = 0.25
const MAX_STEP = 1 / 30
const OUTLINE_COLOR = '#e5383b'

/** Предмет падає через край своєї основи, а не крутиться навколо середини. */
const BASE_EDGE = 0.22

/** Висота двох стрибків: високого й маленького. */
function hopHeight(time: number): number {
  if (time < 0.5) return 0.55 * Math.sin((Math.PI * time) / 0.5)
  if (time < 0.8) return 0.18 * Math.sin((Math.PI * (time - 0.5)) / 0.3)
  return 0
}

function fallAngle(time: number): number {
  const progress = Math.min(1, time / FALL_TIME)
  return (Math.PI / 2) * progress * progress
}

type ItemProps = {
  id: ItemId
  cell: Cell
  verdict?: Verdict
  isOutlined: boolean
  onTap?: (item: ItemId) => void
}

function StillItem({ id, cell, verdict, isOutlined, onTap }: ItemProps) {
  const place = usePlace()
  const model = useMemo(() => createItemModel(id), [id])
  const outline = useMemo(
    () => (isOutlined ? createOutline(id, OUTLINE_COLOR) : null),
    [id, isOutlined],
  )
  const invalidate = useThree((state) => state.invalidate)
  const body = useRef<Group>(null)
  const time = useRef(VERDICT_TIME)

  // Падає до середини кімнати, щоб не провалитися крізь стіну.
  const spot = spotAt(place, cell)
  const direction = spot && spot[0] > 0 ? -1 : 1
  const hop = cell.shelf === undefined ? 1 : SHELF_HOP

  useLayoutEffect(() => {
    if (!verdict) return
    time.current = prefersLessMotion() ? VERDICT_TIME - MAX_STEP : 0
    invalidate()
  }, [verdict, invalidate])

  useFrame((_, delta) => {
    if (!body.current || !verdict || time.current >= VERDICT_TIME) return
    time.current = Math.min(VERDICT_TIME, time.current + Math.min(delta, MAX_STEP))
    if (verdict === 'correct') body.current.position.y = hop * hopHeight(time.current)
    else body.current.rotation.z = -direction * fallAngle(time.current)
    invalidate()
  })

  useEffect(() => resetCursor, [])

  const handlers = onTap && {
    onClick: (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation()
      if (isTap(event)) onTap(id)
    },
    onPointerOver: showPointer,
    onPointerOut: resetCursor,
  }

  if (!spot) return null
  const [x, y, z] = spot
  const scale = scaleAt(cell)
  const edge = direction * BASE_EDGE
  return (
    <group position={[x + edge * scale, y, z]} scale={scale} {...handlers}>
      <group ref={body}>
        <primitive object={model} position-x={-edge} />
        {outline && <primitive object={outline} position-x={-edge} />}
      </group>
    </group>
  )
}

type Props = {
  placement: Placement
  verdicts?: Partial<Record<ItemId, Verdict>>
  movedBy?: ItemPlayers
  outlined?: ItemId[]
  /** Чи шафа відчинена від самого початку. Далі її відчиняють і зачиняють натиском. */
  startsOpen?: boolean
  onWardrobeOpen?: () => void
  /** Шафа не реагує на натиски: злодій натискає на полиці в ній. */
  isWardrobeFixed?: boolean
  onItemTap?: (item: ItemId) => void
}

/** Кімната, у якій нічого не можна рухати. */
export function StillScene({
  placement,
  verdicts = {},
  movedBy = {},
  outlined = [],
  startsOpen = false,
  onWardrobeOpen,
  isWardrobeFixed = false,
  onItemTap,
}: Props) {
  const [isOpen, setIsOpen] = useState(startsOpen)
  const tapWardrobe = () => {
    if (!isOpen) onWardrobeOpen?.()
    setIsOpen(!isOpen)
  }
  return (
    <>
      <Floor />
      <Furniture />
      <Wardrobe isOpen={isOpen} onTap={isWardrobeFixed ? undefined : tapWardrobe} />
      <Marks placement={placement} movedBy={movedBy} />
      {ITEM_IDS.map((id) => {
        const cell = placement[id]
        return (
          cell && (
            <StillItem
              key={id}
              id={id}
              cell={cell}
              verdict={verdicts[id]}
              isOutlined={outlined.includes(id)}
              onTap={onItemTap}
            />
          )
        )
      })}
    </>
  )
}
