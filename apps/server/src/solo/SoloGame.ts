import {
  type Cell,
  getCorrectItems,
  isFree,
  isFull,
  type ItemId,
  type Place,
  type Placement,
  PLACES,
  type RoundPlayer,
  type RoundState,
  SOLO_LIVES,
  SOLO_PLAYER_ID,
  type SoloResult,
  type SoloState,
  spotAt,
  type Trick,
} from '@duck/shared'
import { getTrickKind, type TrickKind } from '../game/report.ts'
import type { Scene } from '../scenes/arrange.ts'
import { applyTrick } from '../scenes/tricks.ts'

/** again - другий погляд, лише якщо злодій щось зробив. result - підсумок раунду. */
export type SoloPhase = 'look' | 'dark' | 'again' | 'rebuild' | 'result'

/** Раунд соло для балансу: лише числа, нічого про людину. */
export type SoloRoundRecord = {
  place: Place['id']
  level: number
  items: number
  correct: number
  trick: TrickKind
  isPassed: boolean
}

/** Камера на початку дивиться з півдня: звідти видно дверцята шафи. */
const SIDE = 'south'

const PLAYER: RoundPlayer = {
  id: SOLO_PLAYER_ID,
  name: '',
  avatar: 'owl',
  side: SIDE,
  print: 'smudged',
  hasLeft: false,
  isDetective: false,
}

type Options = {
  /** Нова кімната для рівня. */
  arrange: (level: number) => Scene
  /** Хід злодія-бота для рівня. */
  playThief: (scene: Scene, level: number) => Trick | null
}

/** Правила гри самому: рівні один за одним, поки є серця. Про час не знає: ним керує SoloRunner. */
export class SoloGame {
  readonly #options: Options
  #phase: SoloPhase = 'look'
  #level = 1
  #lives = SOLO_LIVES
  #score = 0
  #scene!: Scene
  #trick: Trick | null = null
  #placed: Placement = {}
  #held: ItemId | null = null
  #isWardrobeOpen = false
  #result: SoloResult | null = null
  readonly #rounds: SoloRoundRecord[] = []

  constructor(options: Options) {
    this.#options = options
    this.#startRound()
  }

  get phase(): SoloPhase {
    return this.#phase
  }

  get level(): number {
    return this.#level
  }

  get isOver(): boolean {
    return this.#lives === 0
  }

  get rounds(): SoloRoundRecord[] {
    return this.#rounds
  }

  get score(): number {
    return this.#score
  }

  /** Фаза скінчилася за годинником або гравець натиснув «Готово» чи «Далі». */
  nextPhase(): void {
    switch (this.#phase) {
      case 'look':
        this.#trick = this.#options.playThief(this.#scene, this.#level)
        this.#phase = 'dark'
        break
      case 'dark':
        this.#phase = this.#trick ? 'again' : 'rebuild'
        break
      case 'again':
        this.#phase = 'rebuild'
        break
      case 'rebuild':
        this.#finishRound()
        break
      case 'result':
        if (this.isOver) return
        this.#level += 1
        this.#startRound()
        break
    }
    this.#held = null
    this.#isWardrobeOpen = false
  }

  openWardrobe(): boolean {
    if (this.#phase !== 'look' && this.#phase !== 'again') return false
    this.#isWardrobeOpen = true
    return true
  }

  hold(item: ItemId | null): boolean {
    // Нагадування «ще тримаю» нічого не змінює, тож і розсилати нема чого.
    if (this.#phase !== 'rebuild' || item === this.#held) return false
    if (item === null) {
      this.#held = null
      return true
    }
    if (!this.#scene.items.includes(item)) return false
    if (!this.#placed[item] && isFull(this.#placed, this.#maxPlaced)) return false
    this.#held = item
    return true
  }

  place(cell: Cell): boolean {
    const item = this.#held
    if (this.#phase !== 'rebuild' || !item) return false
    if (!spotAt(this.#place, cell) || !isFree(this.#placed, cell)) return false
    this.#placed = { ...this.#placed, [item]: cell }
    this.#held = null
    return true
  }

  remove(): boolean {
    const item = this.#held
    if (this.#phase !== 'rebuild' || !item || !this.#placed[item]) return false
    const { [item]: _, ...rest } = this.#placed
    this.#placed = rest
    this.#held = null
    return true
  }

  /** Лише те, що гравцеві можна знати зараз. */
  /** Паузу знає лише годинник, тому її дописує SoloRunner. */
  view(endsIn: number): Omit<SoloState, 'isPaused'> {
    return {
      level: this.#level,
      lives: this.#lives,
      score: this.#score,
      round: this.#getRound(endsIn),
      result: this.#phase === 'result' ? this.#result : null,
      isOver: this.isOver,
    }
  }

  /** Скільки предметів стояло в кімнаті до темряви. */
  get #maxPlaced(): number {
    return Object.keys(this.#scene.placement).length
  }

  get #place(): Place {
    return PLACES[this.#scene.placeId]
  }

  #getRound(endsIn: number): RoundState | null {
    const { placeId, items, placement } = this.#scene
    switch (this.#phase) {
      case 'look':
      case 'again': {
        const isAgain = this.#phase === 'again'
        const room = isAgain && this.#trick ? applyTrick(placement, this.#trick) : placement
        return {
          phase: 'look',
          placeId,
          endsIn,
          side: SIDE,
          visible: this.#getVisible(room),
          isAgain,
          footprint: null,
          desk: null,
        }
      }
      case 'dark':
        return { phase: 'dark', placeId, side: SIDE, items, thiefTurn: null, desk: null }
      case 'rebuild':
        return {
          phase: 'rebuild',
          placeId,
          players: [PLAYER],
          side: SIDE,
          placed: this.#placed,
          movedBy: Object.fromEntries(Object.keys(this.#placed).map((item) => [item, SOLO_PLAYER_ID])),
          endsIn,
          items,
          heldBy: this.#held ? { [this.#held]: SOLO_PLAYER_ID } : {},
          done: [],
          wasChanged: this.#trick !== null,
          maxPlaced: this.#maxPlaced,
          desk: null,
        }
      case 'result':
        return null
    }
  }

  /** Гравець бачить усю кімнату, крім зачиненої шафи. */
  #getVisible(room: Placement): Placement {
    const isShut = this.#place.cabinet.hasDoors && !this.#isWardrobeOpen
    if (!isShut) return room
    return Object.fromEntries(Object.entries(room).filter(([, cell]) => cell.shelf === undefined))
  }

  #finishRound(): void {
    const actual = this.#scene.placement
    const correct = getCorrectItems(this.#placed, actual)
    const count = Object.keys(actual).length
    const isPassed = correct.length === count && Object.keys(this.#placed).length === count
    this.#score += correct.length
    if (!isPassed) this.#lives -= 1
    this.#result = {
      placeId: this.#scene.placeId,
      actual,
      placed: this.#placed,
      correct,
      trick: this.#trick,
      isPassed,
    }
    this.#rounds.push({
      place: this.#scene.placeId,
      level: this.#level,
      items: count,
      correct: correct.length,
      trick: getTrickKind(this.#trick),
      isPassed,
    })
    this.#phase = 'result'
  }

  #startRound(): void {
    this.#scene = this.#options.arrange(this.#level)
    this.#trick = null
    this.#placed = {}
    this.#result = null
    this.#phase = 'look'
  }
}
