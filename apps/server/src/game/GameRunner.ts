import { randomInt } from 'node:crypto'
import type { Cell, CheckRequest, ItemId, PlaceChoice, Role, RoundState, Rules, TrickRequest } from '@duck/shared'
import { arrange } from '../scenes/arrange.ts'
import { createRoute } from '../scenes/route.ts'
import { Game, type Participant } from './Game.ts'
import type { GameReport } from './report.ts'

export type GameTiming = {
  roleMs: number
  /** Скільки триває секунда з правил кімнати. У тестах вона коротша. */
  secondMs: number
  /** Запобіжник: злодій відволікся, і гра йде далі без нього. */
  darkMs: number
  /** Скільки триває другий погляд, якщо злодій щось змінив. */
  againMs: number
  voteMs: number
  /** Скільки ще можна передумати, коли проголосували всі. */
  lastVoteMs: number
  /** Перерва між раундами. */
  breakMs: number
  /** Через скільки бездіяльності предмет звільняється. */
  holdMs: number
}

function shuffle<T>(list: T[]): T[] {
  const result = [...list]
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/** Веде гру за годинником: перемикає фази й відпускає забуті предмети. */
export class GameRunner {
  readonly #game: Game
  readonly #timing: GameTiming
  readonly #rules: Rules
  readonly #onChange: () => void
  readonly #onEnd: (report: GameReport) => void
  readonly #choice: PlaceChoice
  readonly #version: string
  #isReported = false
  #endsAt = 0
  #phaseTimer: NodeJS.Timeout | undefined
  readonly #holdTimers = new Map<string, NodeJS.Timeout>()

  constructor(
    players: Participant[],
    place: PlaceChoice,
    rules: Rules,
    timing: GameTiming,
    onChange: () => void,
    /** Раз за гру: коли вона закінчилась або її покинули. */
    onEnd: (report: GameReport) => void = () => {},
    version = 'local',
  ) {
    const nextPlace = createRoute(place, shuffle)
    this.#game = new Game(
      players,
      () => arrange(nextPlace(), rules.extraItems),
      shuffle,
      rules.correctToWin,
    )
    this.#rules = rules
    this.#timing = timing
    this.#onChange = onChange
    this.#onEnd = onEnd
    this.#choice = place
    this.#version = version
    this.#schedule()
  }

  get playerCount(): number {
    return this.#game.playerCount
  }

  /** Перший або другий погляд: чат у цей час закритий, як і в isChatClosed для клієнта. */
  get isLooking(): boolean {
    return this.#game.phase === 'look' || this.#game.phase === 'again'
  }

  get isOver(): boolean {
    return this.#game.phase === 'reveal'
  }

  viewFor(playerId: string): RoundState {
    return this.#game.viewFor(playerId, this.#getLeft())
  }

  /** Повертає true, якщо гравець тепер бачить більше. Решті про це не кажемо. */
  openWardrobe(playerId: string): boolean {
    return this.#game.openWardrobe(playerId)
  }

  planTrick(playerId: string, request: TrickRequest): void {
    if (this.#game.planTrick(playerId, request)) this.#onChange()
  }

  cancelTrick(playerId: string): void {
    if (this.#game.cancelTrick(playerId)) this.#onChange()
  }

  finishTrick(playerId: string): void {
    if (this.#game.isThiefTurn(playerId)) this.#nextPhase()
  }

  hold(playerId: string, item: ItemId | null): void {
    const before = this.#game.getHeldItem(playerId)
    if (item === null) this.#release(playerId)
    else if (this.#game.hold(playerId, item)) this.#restartHoldTimer(playerId)
    if (this.#game.getHeldItem(playerId) !== before) this.#onChange()
  }

  place(playerId: string, cell: Cell): void {
    if (this.#game.place(playerId, cell)) this.#finishHold(playerId)
  }

  remove(playerId: string): void {
    if (this.#game.remove(playerId)) this.#finishHold(playerId)
  }

  setDone(playerId: string, isDone: boolean, onlineIds: string[]): void {
    this.#game.setDone(playerId, isDone)
    this.update(onlineIds)
  }

  vote(playerId: string, suspectId: string, onlineIds: string[]): void {
    if (this.#game.vote(playerId, suspectId)) this.update(onlineIds)
  }

  /** Відповідь бачить лише детектив. */
  check(playerId: string, request: CheckRequest): void {
    if (this.#game.check(playerId, request)) this.#onChange()
  }

  skipReveal(): void {
    this.#game.skipReveal()
    this.#onChange()
  }

  /** Гравець вийшов назовсім. */
  removePlayer(playerId: string, onlineIds: string[]): void {
    this.#release(playerId)
    this.#game.removePlayer(playerId)
    if (this.isOver) {
      this.stop()
      this.#report()
    }
    this.update(onlineIds)
  }

  /** Перевіряє, чи не час закінчити фазу раніше: хтось закінчив або зник. */
  update(onlineIds: string[]): void {
    const isFinished = this.#game.isEveryoneFinished(onlineIds)
    if (isFinished && this.#game.phase === 'rebuild') return this.#nextPhase()

    const { lastVoteMs } = this.#timing
    if (isFinished && this.#getLeft() > lastVoteMs) this.#endIn(lastVoteMs)
    this.#onChange()
  }

  roleOf(playerId: string): Role {
    return this.#game.roleOf(playerId)
  }

  /** Гру зупинили до розв'язки: усі пішли або гравців замало. */
  abandon(): void {
    this.stop()
    this.#report()
  }

  stop(): void {
    clearTimeout(this.#phaseTimer)
    for (const timer of this.#holdTimers.values()) clearTimeout(timer)
    this.#holdTimers.clear()
  }

  #getLeft(): number {
    return Math.max(0, this.#endsAt - Date.now())
  }

  #endIn(duration: number): void {
    clearTimeout(this.#phaseTimer)
    this.#endsAt = Date.now() + duration
    this.#phaseTimer = setTimeout(() => this.#nextPhase(), duration)
  }

  #schedule(): void {
    const { roleMs, secondMs, darkMs, againMs, voteMs, breakMs } = this.#timing
    const { lookSeconds, rebuildMinutes } = this.#rules
    const { phase } = this.#game
    if (phase === 'reveal') return
    const durations = {
      role: roleMs,
      look: lookSeconds * secondMs,
      dark: darkMs,
      again: againMs,
      rebuild: rebuildMinutes * 60 * secondMs,
      vote: voteMs,
      break: breakMs,
    }
    this.#endIn(durations[phase])
  }

  #nextPhase(): void {
    this.stop()
    this.#game.nextPhase()
    if (this.isOver) this.#report()
    this.#schedule()
    this.#onChange()
  }

  #report(): void {
    if (this.#isReported) return
    this.#isReported = true
    this.#onEnd({
      at: new Date().toISOString(),
      version: this.#version,
      choice: this.#choice,
      rules: this.#rules,
      ...this.#game.getRecord(),
    })
  }

  #restartHoldTimer(playerId: string): void {
    clearTimeout(this.#holdTimers.get(playerId))
    const release = () => {
      this.#release(playerId)
      this.#onChange()
    }
    this.#holdTimers.set(playerId, setTimeout(release, this.#timing.holdMs))
  }

  #release(playerId: string): void {
    clearTimeout(this.#holdTimers.get(playerId))
    this.#holdTimers.delete(playerId)
    this.#game.release(playerId)
  }

  #finishHold(playerId: string): void {
    this.#release(playerId)
    this.#onChange()
  }
}
