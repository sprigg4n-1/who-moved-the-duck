import {
  type Cell,
  type Check,
  type CheckRequest,
  DEFAULT_RULES,
  type Desk,
  DETECTIVE_FROM,
  type Footprint,
  getCorrectItems,
  getVotesNeeded,
  getWinner,
  isCaught,
  isFree,
  isFull,
  MAX_PLACED,
  type ItemId,
  type ItemPlayers,
  type PastRound,
  type Place,
  type Placement,
  PLACES,
  type Print,
  type Profile,
  type Role,
  type RoundPlayer,
  ROUNDS,
  type RoundState,
  SIDES,
  spotAt,
  type ThiefTurn,
  type Trick,
  type TrickRequest,
  type Votes,
  SET_CHECK_SIZE,
  type Winner,
} from '@duck/shared'
import type { Scene } from '../scenes/arrange.ts'
import { type GameRecord, getTrickKind } from './report.ts'
import { canLeavePrint, findPrintCell, getPrints } from '../scenes/footprints.ts'
import { applyTrick, getTouchedCells, resolveTrick } from '../scenes/tricks.ts'
import { getVisibleItems, isCellVisible } from '../scenes/visibility.ts'

/** again - другий погляд, він буває лише тоді, коли злодій щось зробив. */
type Phase = 'role' | 'look' | 'dark' | 'again' | 'rebuild' | 'vote' | 'break' | 'reveal'
type Shuffle = <T>(list: T[]) => T[]

const NEXT: Record<Phase, Phase> = {
  role: 'look',
  look: 'dark',
  dark: 'again',
  again: 'rebuild',
  rebuild: 'vote',
  // Після останнього раунду або викриття замість перерви йде розв'язка.
  vote: 'break',
  break: 'look',
  reveal: 'reveal',
}

export type Participant = Profile & { id: string }

/** Правила гри: до трьох раундів з одним злодієм. Про час і мережу не знає: ними керує GameRunner. */
export class Game {
  #phase: Phase = 'role'
  #number = 1
  #place!: Place
  #items!: ItemId[]
  #actual!: Placement
  readonly #arrange: () => Scene
  readonly #correctToWin: number
  readonly #players: RoundPlayer[]
  readonly #thief: RoundPlayer
  /** Від DETECTIVE_FROM гравців, інакше null. */
  readonly #detective: RoundPlayer | null
  readonly #checks: Check[] = []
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
  readonly #past: PastRound[] = []
  #isCaught = false
  /** null і після кінця гри, якщо злодій вийшов. */
  #winner: Winner | null = null
  #isSkipped = false

  constructor(
    participants: Participant[],
    arrange: () => Scene,
    shuffle: Shuffle,
    correctToWin: number = DEFAULT_RULES.correctToWin,
  ) {
    this.#arrange = arrange
    this.#correctToWin = correctToWin
    this.#setScene()
    this.#shuffle = shuffle
    this.#players = participants.map(({ id, name, avatar }) => ({
      id,
      name,
      avatar,
      side: SIDES[0],
      print: 'smudged',
      hasLeft: false,
      isDetective: false,
    }))
    this.#thief = shuffle([...this.#players])[0]
    const others = this.#players.filter((player) => player !== this.#thief)
    this.#detective = this.#players.length >= DETECTIVE_FROM ? (shuffle(others).at(-1) ?? null) : null
    if (this.#detective) this.#detective.isDetective = true
    // Детектив поза підозрою, тож сліди діляться без нього: інакше спільний з ним слід видав би злодія.
    const suspects = this.#players.filter((player) => !player.isDetective)
    const prints = getPrints(suspects.map(({ avatar }) => avatar))
    suspects.forEach((player, index) => {
      player.print = prints[index]
    })
    this.#dealSides()
  }

  get phase(): Phase {
    return this.#phase
  }

  /** Скільки учасників ще в грі. */
  get playerCount(): number {
    return this.#players.filter((player) => !player.hasLeft).length
  }

  nextPhase(): void {
    if (this.#phase === 'break') this.#startRound()
    this.#phase = NEXT[this.#phase]
    if (this.#phase === 'again' && !this.#trick) this.#phase = 'rebuild'
    // Сам себе гравець підозрювати не може, тож голосувати нема за кого.
    if (this.#phase === 'vote' && this.playerCount < 2) this.#phase = 'break'
    if (this.#phase === 'break') this.#finishRound()
    this.#heldBy = {}
    this.#openedWardrobe.clear()
  }

  /** Кожен відчиняє шафу сам для себе. */
  openWardrobe(playerId: string): boolean {
    if (this.#isDetective(playerId)) return false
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
        canLeavePrint(this.#place, this.#actual, side, request.cell)
      if (!isPossible) return false
      this.#trick = { kind: 'print' }
      this.#footprint = { print: request.print, cell: request.cell }
      return true
    }

    const trick = resolveTrick(
      this.#place,
      this.#items,
      this.#actual,
      side,
      request,
      this.#shuffle,
    )
    if (!trick) return false
    this.#trick = trick
    const touched = getTouchedCells(this.#actual, trick)
    const room = this.#getChangedRoom()
    const cell = findPrintCell(this.#place, room, side, touched, this.#shuffle)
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
    // Детектив лише радить: ставлять предмети інші.
    if (!this.#canAct(playerId, 'rebuild') || this.#isDetective(playerId)) return false
    if (!this.#items.includes(item)) return false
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
    if (!spotAt(this.#place, cell) || !isFree(this.#placed, cell)) return false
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

  /** Детектив відкриває картку: кожну один раз за гру, під час відновлення або голосування. */
  check(playerId: string, request: CheckRequest): boolean {
    if (!this.#isDetective(playerId)) return false
    if (!this.#canAct(playerId, 'rebuild') && !this.#canAct(playerId, 'vote')) return false
    if (this.#checks.some(({ kind }) => kind === request.kind)) return false
    const round = this.#number
    if (request.kind === 'item') {
      if (!this.#items.includes(request.item)) return false
      this.#checks.push({ kind: 'item', round, item: request.item, wasTouched: this.#wasTouched(request.item) })
      return true
    }
    const items = [...new Set(request.items)]
    if (items.length !== SET_CHECK_SIZE || !items.every((item) => this.#items.includes(item))) return false
    this.#checks.push({
      kind: 'set',
      round,
      items: items.map((item) => ({ item, wasInRoom: this.#actual[item] !== undefined })),
    })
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
      // Під час перерви раунд уже записано.
      if (this.#phase !== 'break') this.#recordRound()
      this.#phase = 'reveal'
    }
  }

  /** Підсумок для балансу. До розв'язки гра вважається покинутою. */
  getRecord(): GameRecord {
    const ending = this.#phase !== 'reveal' ? 'abandoned' : (this.#winner ?? 'thiefLeft')
    const thiefId = this.#thief.id
    return {
      players: this.#players.length,
      left: this.#players.filter((player) => player.hasLeft).length,
      ending,
      caughtRound: this.#isCaught ? this.#past.length : null,
      hasDetective: this.#detective !== null,
      checks: this.#checks.map(({ kind, round }) => ({ kind, round })),
      rounds: this.#past.map(({ placeId, correct, actual, trick, votes }) => ({
        place: placeId,
        correct: correct.length,
        possible: Object.keys(actual).length,
        trick: getTrickKind(trick),
        thiefVotes: Object.values(votes).filter((suspect) => suspect === thiefId).length,
        voters: Object.keys(votes).length,
      })),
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
    const placeId = this.#place.id
    const desk: Desk | null = me.isDetective ? { players: this.#players, checks: this.#checks } : null
    const shared = {
      placeId,
      players: this.#players,
      side,
      placed: this.#placed,
      movedBy: this.#movedBy,
    }
    switch (this.#phase) {
      case 'role':
        return { phase: 'role', endsIn, role: this.#getRole(playerId) }
      case 'look':
      case 'again': {
        const isAgain = this.#phase === 'again'
        // Детектив кімнати не бачить: йому не надсилаємо з неї нічого.
        if (desk) return { phase: 'look', placeId, endsIn, side, visible: {}, isAgain, footprint: null, desk }
        const room = isAgain ? this.#getChangedRoom() : this.#actual
        const print = isAgain ? this.#footprint : null
        return {
          phase: 'look',
          placeId,
          endsIn,
          side,
          visible: getVisibleItems(this.#place, room, side, this.#openedWardrobe.has(playerId)),
          isAgain,
          footprint: print && isCellVisible(this.#place, print.cell, side) ? print : null,
          desk: null,
        }
      }
      case 'dark':
        return {
          phase: 'dark',
          placeId,
          side,
          items: this.#items,
          thiefTurn: this.isThiefTurn(playerId) ? this.#getThiefTurn() : null,
          desk,
        }
      case 'rebuild':
        return {
          ...shared,
          phase: 'rebuild',
          endsIn,
          items: this.#items,
          heldBy: this.#heldBy,
          done: [...this.#done],
          wasChanged: this.#trick !== null,
          maxPlaced: MAX_PLACED,
          desk,
        }
      case 'vote':
        return {
          ...shared,
          phase: 'vote',
          endsIn,
          voted: Object.keys(this.#votes),
          myVote: this.#votes[playerId] ?? null,
          round: this.#number,
          votesNeeded: getVotesNeeded(this.playerCount),
          items: this.#items,
          desk,
        }
      case 'break':
        return { phase: 'break', endsIn, nextRound: this.#number + 1 }
      case 'reveal':
        return {
          phase: 'reveal',
          players: this.#players,
          side,
          rounds: this.#past,
          total: this.#getTotal(),
          thiefId: this.#thief.id,
          isCaught: this.#isCaught,
          winner: this.#winner,
          isSkipped: this.#isSkipped,
          checks: this.#checks,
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
    const prints = new Set(this.#players.filter((player) => !player.isDetective).map(({ print }) => print))
    prints.delete(this.#thief.print)
    return [...prints]
  }

  #getTotal() {
    const count = (list: object[]) => list.reduce((sum, one) => sum + Object.keys(one).length, 0)
    return {
      correct: count(this.#past.map(({ correct }) => correct)),
      possible: count(this.#past.map(({ actual }) => actual)),
      needed: this.#correctToWin,
    }
  }

  #setScene(): void {
    const { placeId, placement, items } = this.#arrange()
    this.#place = PLACES[placeId]
    this.#actual = placement
    this.#items = items
  }

  /** Боки діляться порівну: п'ятий і шостий гравці стоять поруч із кимось. */
  #dealSides(): void {
    const sides = this.#shuffle([...SIDES])
    // Детектив не дивиться, тож бока не забирає.
    const order = this.#shuffle(this.#players.filter((player) => !player.hasLeft && !player.isDetective))
    for (const [index, player] of order.entries()) player.side = sides[index % sides.length]
  }

  #recordRound(): void {
    this.#past.push({
      placeId: this.#place.id,
      placed: this.#placed,
      movedBy: this.#movedBy,
      actual: this.#actual,
      correct: getCorrectItems(this.#placed, this.#actual),
      trick: this.#trick,
      votes: { ...this.#votes },
    })
  }

  #finishRound(): void {
    this.#recordRound()
    this.#isCaught = isCaught(this.#votes, this.#thief.id, this.playerCount)
    if (this.#number < ROUNDS && !this.#isCaught) return
    // Переможця визначаємо один раз: хто вийде під час розв'язки, того вже не змінить.
    this.#winner = getWinner({
      correctCount: this.#getTotal().correct,
      correctToWin: this.#correctToWin,
      thiefCaught: this.#isCaught,
    })
    this.#phase = 'reveal'
  }

  /** Нова кімната й нові боки, а злодій і сліди ті самі. */
  #startRound(): void {
    this.#number += 1
    this.#setScene()
    this.#trick = null
    this.#footprint = null
    this.#placed = {}
    this.#movedBy = {}
    this.#votes = {}
    this.#done.clear()
    this.#dealSides()
  }

  /** Роль гравця: для історії в акаунті після кінця гри. */
  roleOf(playerId: string): Role {
    return this.#getRole(playerId)
  }

  #getRole(playerId: string): Role {
    if (playerId === this.#thief.id) return 'thief'
    return playerId === this.#detective?.id ? 'detective' : 'witness'
  }

  #isDetective(playerId: string): boolean {
    return playerId === this.#detective?.id
  }

  /** Чи стосувалася предмета зміна злодія в цьому раунді. Чужий слід і обманка предметів не чіпають. */
  #wasTouched(item: ItemId): boolean {
    const trick = this.#trick
    if (trick?.kind === 'change') return trick.item === item
    if (trick?.kind === 'swap') return trick.items.includes(item)
    return false
  }

  #isActive(playerId: string): boolean {
    return this.#players.some(({ id, hasLeft }) => id === playerId && !hasLeft)
  }

  #canAct(playerId: string, phase: Phase): boolean {
    return this.#phase === phase && this.#isActive(playerId)
  }
}
