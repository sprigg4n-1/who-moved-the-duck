import {
  type Cell,
  ITEM_IDS,
  type ItemId,
  type ItemPlayers,
  type Placement,
  spotAt,
} from '@duck/shared'
import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import type { Group } from 'three'
import { createItemModel } from '../items/model'
import { Floor } from './Floor'
import { Furniture } from './Furniture'
import { Marks } from './Marks'
import { prefersLessMotion } from './motion'

export type Verdict = 'correct' | 'wrong'

const VERDICT_TIME = 0.9
const FALL_TIME = 0.55
const MAX_STEP = 1 / 30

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

type ItemProps = { id: ItemId; cell: Cell; verdict?: Verdict }

function StillItem({ id, cell, verdict }: ItemProps) {
  const model = useMemo(() => createItemModel(id), [id])
  const invalidate = useThree((state) => state.invalidate)
  const body = useRef<Group>(null)
  const time = useRef(VERDICT_TIME)

  // Падає до середини кімнати, щоб не провалитися крізь стіну.
  const spot = spotAt(cell)
  const direction = spot && spot[0] > 0 ? -1 : 1

  useLayoutEffect(() => {
    if (!verdict) return
    time.current = prefersLessMotion() ? VERDICT_TIME - MAX_STEP : 0
    invalidate()
  }, [verdict, invalidate])

  useFrame((_, delta) => {
    if (!body.current || !verdict || time.current >= VERDICT_TIME) return
    time.current = Math.min(VERDICT_TIME, time.current + Math.min(delta, MAX_STEP))
    if (verdict === 'correct') body.current.position.y = hopHeight(time.current)
    else body.current.rotation.z = -direction * fallAngle(time.current)
    invalidate()
  })

  if (!spot) return null
  const [x, y, z] = spot
  const edge = direction * BASE_EDGE
  return (
    <group position={[x + edge, y, z]}>
      <group ref={body}>
        <primitive object={model} position-x={-edge} />
      </group>
    </group>
  )
}

type Props = {
  placement: Placement
  verdicts?: Partial<Record<ItemId, Verdict>>
  movedBy?: ItemPlayers
}

/** Кімната, яку можна лише роздивлятися. */
export function StillScene({ placement, verdicts = {}, movedBy = {} }: Props) {
  return (
    <>
      <Floor />
      <Furniture />
      <Marks placement={placement} movedBy={movedBy} />
      {ITEM_IDS.map((id) => {
        const cell = placement[id]
        return cell && <StillItem key={id} id={id} cell={cell} verdict={verdicts[id]} />
      })}
    </>
  )
}
