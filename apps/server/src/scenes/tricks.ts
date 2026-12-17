import {
  type Cell,
  isFree,
  isInReach,
  type ItemId,
  type Place,
  type Placement,
  type Side,
  spotAt,
  type Trick,
  type TrickRequest,
} from '@duck/shared'

type ItemRequest = Extract<TrickRequest, { kind: 'change' | 'swap' }>
type ItemTrick = Extract<Trick, { kind: 'change' | 'swap' }>

/**
 * Перетворює бажання злодія на зміну або повертає null, якщо так не можна.
 * Бачить злодій усю кімнату, а дістає лише до своєї половини.
 */
export function resolveTrick(
  place: Place,
  items: ItemId[],
  placement: Placement,
  side: Side,
  request: ItemRequest,
  shuffle: <T>(list: T[]) => T[],
): ItemTrick | null {
  const isNear = (item: ItemId) => {
    const cell = placement[item]
    return cell !== undefined && isInReach(side, cell)
  }
  if (request.kind === 'swap') {
    const [a, b] = request.items
    return a !== b && isNear(a) && isNear(b) ? { kind: 'swap', items: [a, b] } : null
  }

  const { item, cell: to } = request
  if (to && !(isInReach(side, to) && spotAt(place, to) && isFree(placement, to))) return null
  if (item) return isNear(item) ? { kind: 'change', item, from: placement[item]!, to } : null
  if (!to) return null
  const extra = shuffle(items.filter((id) => !placement[id]))[0]
  return { kind: 'change', item: extra, from: null, to }
}

/** Клітинки, у яких щось стало інакше. */
export function getTouchedCells(placement: Placement, trick: ItemTrick): Cell[] {
  const cells =
    trick.kind === 'swap' ? trick.items.map((item) => placement[item]) : [trick.from, trick.to]
  return cells.filter((cell): cell is Cell => Boolean(cell))
}

/** Кімната після зміни. Чужий слід і обманка предметів не чіпають. */
export function applyTrick(placement: Placement, trick: Trick): Placement {
  switch (trick.kind) {
    case 'change': {
      const { [trick.item]: _, ...rest } = placement
      return trick.to ? { ...rest, [trick.item]: trick.to } : rest
    }
    case 'swap': {
      const [a, b] = trick.items
      return { ...placement, [a]: placement[b], [b]: placement[a] }
    }
    default:
      return placement
  }
}
