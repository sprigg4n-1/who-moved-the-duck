import {
  type AvatarId,
  type Cell,
  CELLS,
  isFloor,
  isFree,
  isInReach,
  type Place,
  type Placement,
  type Print,
  type Side,
} from '@duck/shared'

const PRINTS: Record<AvatarId, Print> = {
  bear: 'big',
  elephant: 'big',
  lion: 'big',
  cat: 'small',
  mouse: 'small',
  rabbit: 'small',
  frog: 'odd',
  owl: 'odd',
}

/**
 * Який слід лишає кожен із гравців. Жоден вид не має вказувати на одного: якщо
 * такий самий слід не лишає ніхто інший, він змазаний. А якщо змазаний був би
 * лише в одного, змазуємо ще й найменшу з решти груп.
 */
export function getPrints(avatars: AvatarId[]): Print[] {
  const groups = new Map<Print, number>()
  for (const avatar of avatars) {
    groups.set(PRINTS[avatar], (groups.get(PRINTS[avatar]) ?? 0) + 1)
  }
  const bySize = [...groups].sort(([, a], [, b]) => a - b)
  const single = bySize.filter(([, count]) => count === 1).map(([print]) => print)
  const smudged = new Set(single.length === 1 ? bySize.slice(0, 2).map(([print]) => print) : single)
  return avatars.map((avatar) => (smudged.has(PRINTS[avatar]) ? 'smudged' : PRINTS[avatar]))
}

const distance = (a: Cell, b: Cell) => Math.max(Math.abs(a.col - b.col), Math.abs(a.row - b.row))

/** Чи може слід бути тут: на вільній підлозі в половині злодія. */
export function canLeavePrint(place: Place, room: Placement, side: Side, cell: Cell): boolean {
  return isFloor(place, cell) && isInReach(side, cell) && isFree(room, cell)
}

/** Клітинка для сліду поруч зі зміною, але не на ній самій: що саме змінилося, слід не каже. */
export function findPrintCell(
  place: Place,
  room: Placement,
  side: Side,
  touched: Cell[],
  shuffle: <T>(list: T[]) => T[],
): Cell | null {
  const [origin] = shuffle(touched)
  // До шафи підходять спереду, навіть якщо ця підлога не в половині злодія.
  const front =
    origin.shelf === undefined
      ? []
      : CELLS.filter(
          (cell) =>
            cell.row === origin.row + 1 &&
            distance(cell, origin) === 1 &&
            isFloor(place, cell) &&
            isFree(room, cell),
        )
  const near = CELLS.filter((cell) => canLeavePrint(place, room, side, cell))
  const cells = shuffle(front.length > 0 ? front : near)
    .filter((cell) => distance(cell, origin) > 0)
    .sort((a, b) => distance(a, origin) - distance(b, origin))
  return cells[0] ?? null
}
