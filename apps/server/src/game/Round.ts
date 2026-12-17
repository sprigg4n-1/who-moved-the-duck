import {
  type Cell,
  isFree,
  isFull,
  type ItemId,
  type ItemPlayers,
  type Placement,
  type RoundState,
  type Side,
  SIDES,
  spotAt,
} from '@duck/shared'
import { getVisibleItems } from '../scenes/visibility.ts'

type Phase = 'look' | 'rebuild' | 'reveal'

/** Розподіляє боки порівну: п'ятий і шостий гравці ділять бік з кимось. */
function dealSides(playerIds: string[], shuffle: <T>(list: T[]) => T[]): Map<string, Side> {
  const sides = shuffle([...SIDES])
  return new Map(shuffle([...playerIds]).map((id, i) => [id, sides[i % sides.length]]))
}

/** Правила одного раунду. Про час і мережу не знає: ними керує RoundRunner. */
export class Round {
  #phase: Phase = 'look'
  readonly #actual: Placement
  readonly #sides: Map<string, Side>
  #placed: Placement = {}
  #heldBy: ItemPlayers = {}
  #movedBy: ItemPlayers = {}
  readonly #done = new Set<string>()

  constructor(playerIds: string[], actual: Placement, shuffle: <T>(list: T[]) => T[]) {
    this.#actual = actual
    this.#sides = dealSides(playerIds, shuffle)
  }

  get phase(): Phase {
    return this.#phase
  }

  get playerCount(): number {
    return this.#sides.size
  }

  nextPhase(): void {
    this.#phase = this.#phase === 'look' ? 'rebuild' : 'reveal'
    this.#heldBy = {}
  }

  getHeldItem(playerId: string): ItemId | null {
    const entry = Object.entries(this.#heldBy).find(([, holder]) => holder === playerId)
    return (entry?.[0] as ItemId | undefined) ?? null
  }

  /** Гравець тримає щонайбільше один предмет, а чужий взяти не може. */
  hold(playerId: string, item: ItemId): boolean {
    if (!this.#canAct(playerId)) return false
    const holder = this.#heldBy[item]
    if (holder && holder !== playerId) return false
    if (!this.#placed[item] && isFull(this.#placed)) return false
    this.release(playerId)
    this.#heldBy[item] = playerId
    return true
  }

  release(playerId: string): void {
    const item = this.getHeldItem(playerId)
    if (item) delete this.#heldBy[item]
  }

  place(playerId: string, cell: Cell): boolean {
    const item = this.getHeldItem(playerId)
    if (!this.#canAct(playerId) || !item) return false
    if (!spotAt(cell) || !isFree(this.#placed, cell)) return false
    // Поки предмет тримали, інші могли зайняти останнє місце.
    if (!this.#placed[item] && isFull(this.#placed)) return false
    this.#placed[item] = cell
    this.#movedBy[item] = playerId
    this.release(playerId)
    return true
  }

  remove(playerId: string): boolean {
    const item = this.getHeldItem(playerId)
    if (!this.#canAct(playerId) || !item || !this.#placed[item]) return false
    delete this.#placed[item]
    delete this.#movedBy[item]
    this.release(playerId)
    return true
  }

  setDone(playerId: string, isDone: boolean): void {
    if (!this.#canAct(playerId)) return
    if (isDone) this.#done.add(playerId)
    else this.#done.delete(playerId)
  }

  /** Чи всі, хто зараз на зв'язку, натиснули «Готово». */
  isEveryoneDone(onlineIds: string[]): boolean {
    const players = onlineIds.filter((id) => this.#sides.has(id))
    return players.length > 0 && players.every((id) => this.#done.has(id))
  }

  removePlayer(playerId: string): void {
    this.release(playerId)
    this.#done.delete(playerId)
    this.#sides.delete(playerId)
  }

  /** Лише те, що цьому гравцеві можна знати зараз. */
  viewFor(playerId: string, endsIn: number): RoundState {
    const side = this.#sides.get(playerId)
    if (!side) return { phase: 'waiting' }
    const placed = this.#placed
    const movedBy = this.#movedBy
    switch (this.#phase) {
      case 'look':
        return { phase: 'look', endsIn, side, visible: getVisibleItems(this.#actual, side) }
      case 'rebuild':
        return {
          phase: 'rebuild',
          endsIn,
          side,
          placed,
          movedBy,
          heldBy: this.#heldBy,
          sides: Object.fromEntries(this.#sides),
          done: [...this.#done],
        }
      case 'reveal':
        return { phase: 'reveal', side, placed, movedBy, actual: this.#actual }
    }
  }

  #canAct(playerId: string): boolean {
    return this.#phase === 'rebuild' && this.#sides.has(playerId)
  }
}
