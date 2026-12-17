import {
  type Cell,
  type Footprint,
  getCorrectItems,
  getTopSuspect,
  getWinner,
  isFree,
  isFull,
  type ItemId,
  type ItemPlayers,
  type Placement,
  type Print,
  type Profile,
  type RoundPlayer,
  type RoundState,
  SIDES,
  spotAt,
  type ThiefTurn,
  type Trick,
  type TrickRequest,
  type Votes,
} from '@duck/shared'
import { canLeavePrint, findPrintCell, getPrints } from '../scenes/footprints.ts'
import { applyTrick, getTouchedCells, resolveTrick } from '../scenes/tricks.ts'
import { getVisibleItems, isCellVisible } from '../scenes/visibility.ts'

/** again - другий погляд, він буває лише тоді, коли злодій щось зробив. */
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
  readonly #thief: RoundPlayer
  readonly #shuffle: Shuffle
  #trick: Trick | null = null
  #footprint: Footprint | null = null
  #placed: Placement = {}
  #heldBy: ItemPlayers = {}
  #movedBy: ItemPlayers = {}
  #votes: Votes = {}
  readonly #done = new Set<string>()
  /** Хто відчинив шафу під час цього погляду. */
  readonly #openedWardrobe = new Set<string>()
  #isAborted = false
  #isSkipped = false

  constructor(participants: Participant[], actual: Placement, shuffle: Shuffle) {
    this.#actual = actual
    this.#shuffle = shuffle
    // Боки діляться порівну: п'ятий і шостий гравці стоять поруч із кимось.
    const sides = shuffle([...SIDES])
    const order = shuffle([...participants])
    const prints = getPrints(participants.map(({ avatar }) => avatar))
    this.#players = participants.map(({ id, name, avatar }, index) => {
      const side = sides[order.findIndex((player) => player.id === id) % sides.length]
      return { id, name, avatar, side, print: prints[index], hasLeft: false }
    })
    this.#thief = shuffle([...this.#players])[0]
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
    this.#openedWardrobe.clear()
  }

  /** Кожен відчиняє шафу сам для себе. */
  openWardrobe(playerId: string): boolean {
    if (!this.#canAct(playerId, 'look') && !this.#canAct(playerId, 'again')) return false
    this.#openedWardrobe.add(playerId)
    return true
  }

  /** Злодій робить одну зміну. Щоб зробити іншу, цю треба скасувати. */
  planTrick(playerId: string, request: TrickRequest): boolean {
    if (!this.isThiefTurn(playerId) || this.#trick) return false
    const { side, print } = this.#thief
    if (request.kind === 'bluff') {
      this.#trick = { kind: 'bluff' }
      return true
    }
    if (request.kind === 'print') {
      const isPossible =
        this.#getFakePrints().includes(request.print) &&
        canLeavePrint(this.#actual, side, request.cell)
      if (!isPossible) return false
      this.#trick = { kind: 'print' }
      this.#footprint = { print: request.print, cell: request.cell }
      return true
    }

    const trick = resolveTrick(this.#actual, side, request, this.#shuffle)
    if (!trick) return false
    this.#trick = trick
    const touched = getTouchedCells(this.#actual, trick)
    const cell = findPrintCell(this.#getChangedRoom(), side, touched, this.#shuffle)
    this.#footprint = cell && { print, cell }
    return true
  }

  cancelTrick(playerId: string): boolean {
    if (!this.isThiefTurn(playerId) || !this.#trick) return false
    this.#trick = null
    this.#footprint = null
    return true
  }

  /** Чи цей гравець - злодій, який зараз сам у кімнаті. */
  isThiefTurn(playerId: string): boolean {
    return playerId === this.#thief.id && this.#canAct(playerId, 'dark')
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
    if (playerId === this.#thief.id) {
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
        return { phase: 'role', endsIn, role: playerId === this.#thief.id ? 'thief' : 'witness' }
      case 'look':
      case 'again': {
        const isAgain = this.#phase === 'again'
        const room = isAgain ? this.#getChangedRoom() : this.#actual
        const print = isAgain ? this.#footprint : null
        return {
          phase: 'look',
          endsIn,
          side,
          visible: getVisibleItems(room, side, this.#openedWardrobe.has(playerId)),
          isAgain,
          footprint: print && isCellVisible(print.cell, side) ? print : null,
        }
      }
      case 'dark':
        return {
          phase: 'dark',
          side,
          thiefTurn: this.isThiefTurn(playerId) ? this.#getThiefTurn() : null,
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
          thiefId: this.#thief.id,
          winner: this.#getWinner(),
          isSkipped: this.#isSkipped,
        }
    }
  }

  /** Кімната разом зі зміною злодія, якщо вона є. */
  #getChangedRoom(): Placement {
    return this.#trick ? applyTrick(this.#actual, this.#trick) : this.#actual
  }

  #getThiefTurn(): ThiefTurn {
    return {
      room: this.#getChangedRoom(),
      footprint: this.#footprint,
      trick: this.#trick,
      fakePrints: this.#getFakePrints(),
    }
  }

  /** Лише сліди, які справді лишає хтось із гравців: інший одразу видав би обман. */
  #getFakePrints(): Print[] {
    const prints = new Set(this.#players.map(({ print }) => print))
    prints.delete(this.#thief.print)
    return [...prints]
  }

  #getWinner() {
    if (this.#isAborted) return null
    return getWinner({
      correctCount: getCorrectItems(this.#placed, this.#actual).length,
      thiefCaught: getTopSuspect(this.#votes) === this.#thief.id,
    })
  }

  #isActive(playerId: string): boolean {
    return this.#players.some(({ id, hasLeft }) => id === playerId && !hasLeft)
  }

  #canAct(playerId: string, phase: Phase): boolean {
    return this.#phase === phase && this.#isActive(playerId)
  }
}
