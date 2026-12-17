import {
  type Cell,
  CELLS,
  isFree,
  isInReach,
  ITEM_IDS,
  type ItemId,
  type Placement,
  type Side,
  spotAt,
  type Trick,
} from '@duck/shared'
import { getVisibleItems } from './visibility.ts'

export type TricksByKind = { take: Trick[]; move: Trick[]; add: Trick[] }

/**
 * Усе, що злодій може зробити в темряві. Він дістає лише до своєї половини
 * кімнати й чіпає лише те, що бачить.
 */
export function getTricks(placement: Placement, side: Side): TricksByKind {
  const visible = Object.entries(getVisibleItems(placement, side)) as [ItemId, Cell][]
  const near = visible.filter(([, cell]) => isInReach(side, cell))
  const spots = CELLS.filter(
    (cell) => isInReach(side, cell) && spotAt(cell) && isFree(placement, cell),
  )
  const extra = ITEM_IDS.filter((item) => !placement[item])
  return {
    take: near.map(([item, from]) => ({ item, from, to: null })),
    move: near.flatMap(([item, from]) => spots.map((to) => ({ item, from, to }))),
    add: extra.flatMap((item) => spots.map((to) => ({ item, from: null, to }))),
  }
}

export function applyTrick(placement: Placement, { item, to }: Trick): Placement {
  const { [item]: _, ...rest } = placement
  return to ? { ...rest, [item]: to } : rest
}
