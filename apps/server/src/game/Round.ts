import {
  type Cell,
  getCorrectItems,
  getTopSuspect,
  getWinner,
  isFree,
  isFull,
  isSameCell,
  type ItemId,
  type ItemPlayers,
  type Placement,
  type Profile,
  type RoundPlayer,
  type RoundState,
  SIDES,
  spotAt,
  type Trick,
  type Votes,
} from '@duck/shared'
import { applyTrick, getTricks } from '../scenes/tricks.ts'
import { getVisibleItems } from '../scenes/visibility.ts'

/** again - другий погляд, він буває лише тоді, коли злодій щось змінив. */
type Phase = 'role' | 'look' | 'dark' | 'again' | 'rebuild' | 'vote' | 'reveal'
type Shuffle = <T>(list: T[]) => T[]

const NEXT: Record<Phase, Phase> = {
  role: 'look',
  look: 'dark',
  dark: 'again',
  again: 'rebuild',
  rebuild: 'vote',
  vote: 'reveal',
  reveal: 'reveal',
}

export type Participant = Profile & { id: string }

/** Правила одного раунду. Про час і мережу не знає: ними керує RoundRunner. */
export class Round {
  #phase: Phase = 'role'
  readonly #actual: Placement
  readonly #players: RoundPlayer[]
  readonly #thiefId: string
  readonly #shuffle: Shuffle
  #trick: Trick | null = null
  #placed: Placement = {}
  #heldBy: ItemPlayers = {}
  #movedBy: ItemPlayers = {}
  #votes: Votes = {}
  readonly #done = new Set<string>()
  #isAborted = false
  #isSkipped = false

  constructor(participants: Participant[], actual: Placement, shuffle: Shuffle) {
    this.#actual = actual
    this.#shuffle = shuffle
    // Боки діляться порівну: п'ятий і шостий гравці стоять поруч із кимось.
    const sides = shuffle([...SIDES])
    const order = shuffle([...participants])
    this.#players = participants.map(({ id, name, avatar }) => {
      const side = sides[order.findIndex((player) => player.id === id) % sides.length]
      return { id, name, avatar, side, hasLeft: false }
    })
    this.#thiefId = shuffle([...participants])[0].id
  }

  get phase(): Phase {
    return this.#phase
  }

  /** Скільки учасників ще в грі. */
  get playerCount(): number {
    return this.#players.filter((player) => !player.hasLeft).length
  }

  nextPhase(): void {
    this.#phase = NEXT[this.#phase]
    if (this.#phase === 'again' && !this.#trick) this.#phase = 'rebuild'
    // Сам себе гравець підозрювати не може, тож голосувати нема за кого.
    if (this.#phase === 'vote' && this.playerCount < 2) this.#phase = 'reveal'
    this.#heldBy = {}
  }

  /** Злодій робить одну зміну. Щоб зробити іншу, цю треба скасувати. */
  planTrick(playerId: string, item: ItemId | null, cell: Cell | null): boolean {
    if (!this.isThiefTurn(playerId) || this.#trick) return false
    const thief = this.#players.find(({ id }) => id === playerId)!
    const { take, move, add } = getTricks(this.#actual, thief.side)
    const isHere = ({ to }: Trick) => cell !== null && to !== null && isSameCell(to, cell)
    const trick = item
      ? (cell ? move.filter(isHere) : take).find((option) => option.item === item)
      : this.#shuffle(add.filter(isHere))[0]
    if (!trick) return false
    this.#trick = trick
    return true
  }

  cancelTrick(playerId: string): boolean {
    if (!this.isThiefTurn(playerId) || !this.#trick) return false
    this.#trick = null
    return true
  }

  /** Чи цей гравець - злодій, який зараз сам у кімнаті. */
  isThiefTurn(playerId: string): boolean {
    return playerId === this.#thiefId && this.#canAct(playerId, 'dark')
  }

  getHeldItem(playerId: string): ItemId | null {
    const entry = Object.entries(this.#heldBy).find(([, holder]) => holder === playerId)
    return (entry?.[0] as ItemId | undefined) ?? null
  }

  /** Гравець тримає щонайбільше один предмет, а чужий взяти не може. */
  hold(playerId: string, item: ItemId): boolean {
    if (!this.#canAct(playerId, 'rebuild')) return false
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
    if (!this.#canAct(playerId, 'rebuild') || !item) return false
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
    if (!this.#canAct(playerId, 'rebuild') || !item || !this.#placed[item]) return false
    delete this.#placed[item]
    delete this.#movedBy[item]
    this.release(playerId)
    return true
  }

  setDone(playerId: string, isDone: boolean): void {
    if (!this.#canAct(playerId, 'rebuild')) return
    if (isDone) this.#done.add(playerId)
    else this.#done.delete(playerId)
  }

  /** Голос можна змінювати, поки триває фаза. За себе голосувати не можна. */
  vote(playerId: string, suspectId: string): boolean {
    if (!this.#canAct(playerId, 'vote') || !this.#isActive(suspectId)) return false
    if (playerId === suspectId) return false
    this.#votes[playerId] = suspectId
    return true
  }

  /** Чи зробили своє в цій фазі всі, хто зараз на зв'язку: «Готово» або голос. */
  isEveryoneFinished(onlineIds: string[]): boolean {
    const players = onlineIds.filter((id) => this.#isActive(id))
    if (players.length === 0) return false
    if (this.#phase === 'rebuild') return players.every((id) => this.#done.has(id))
    if (this.#phase === 'vote') return players.every((id) => this.#votes[id])
    return false
  }

  /** Гравець вийшов назовсім. Без злодія раунд одразу закінчується, і ніхто не виграє. */
  removePlayer(playerId: string): void {
    const player = this.#players.find(({ id }) => id === playerId)
    if (!player) return
    player.hasLeft = true
    if (this.#phase === 'reveal') return

    this.release(playerId)
    this.#done.delete(playerId)
    delete this.#votes[playerId]
    for (const [voter, suspect] of Object.entries(this.#votes)) {
      if (suspect === playerId) delete this.#votes[voter]
    }
    if (playerId === this.#thiefId) {
      this.#isAborted = true
      this.#phase = 'reveal'
    }
  }

  skipReveal(): void {
    if (this.#phase === 'reveal') this.#isSkipped = true
  }

  /** Лише те, що цьому гравцеві можна знати зараз. */
  viewFor(playerId: string, endsIn: number): RoundState {
    const me = this.#players.find(({ id }) => id === playerId)
    if (!me) return { phase: 'waiting' }
    const { side } = me
    const shared = {
      players: this.#players,
      side,
      placed: this.#placed,
      movedBy: this.#movedBy,
    }
    switch (this.#phase) {
      case 'role':
        return { phase: 'role', endsIn, role: playerId === this.#thiefId ? 'thief' : 'witness' }
      case 'look':
      case 'again': {
        const isAgain = this.#phase === 'again'
        const room = isAgain ? this.#getChangedRoom() : this.#actual
        return { phase: 'look', endsIn, side, visible: getVisibleItems(room, side), isAgain }
      }
      case 'dark':
        return {
          phase: 'dark',
          side,
          thiefTurn: this.isThiefTurn(playerId)
            ? { room: this.#getChangedRoom(), hasChanged: this.#trick !== null }
            : null,
        }
      case 'rebuild':
        return {
          ...shared,
          phase: 'rebuild',
          endsIn,
          heldBy: this.#heldBy,
          done: [...this.#done],
          wasChanged: this.#trick !== null,
        }
      case 'vote':
        return {
          ...shared,
          phase: 'vote',
          endsIn,
          voted: Object.keys(this.#votes),
          myVote: this.#votes[playerId] ?? null,
        }
      case 'reveal':
        return {
          ...shared,
          phase: 'reveal',
          actual: this.#actual,
          trick: this.#trick,
          votes: this.#votes,
          thiefId: this.#thiefId,
          winner: this.#getWinner(),
          isSkipped: this.#isSkipped,
        }
    }
  }

  /** Кімната разом зі зміною злодія, якщо вона є. */
  #getChangedRoom(): Placement {
    return this.#trick ? applyTrick(this.#actual, this.#trick) : this.#actual
  }

  #getWinner() {
    if (this.#isAborted) return null
    return getWinner({
      correctCount: getCorrectItems(this.#placed, this.#actual).length,
      thiefCaught: getTopSuspect(this.#votes) === this.#thiefId,
    })
  }

  #isActive(playerId: string): boolean {
    return this.#players.some(({ id, hasLeft }) => id === playerId && !hasLeft)
  }

  #canAct(playerId: string, phase: Phase): boolean {
    return this.#phase === phase && this.#isActive(playerId)
  }
}
