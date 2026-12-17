import { randomInt } from 'node:crypto'
import type { Cell, ItemId, RoundState } from '@duck/shared'
import { arrange } from '../scenes/arrange.ts'
import { type Participant, Round } from './Round.ts'

export type RoundTiming = {
  roleMs: number
  lookMs: number
  /** Раніше світло не згасне, навіть якщо злодій уже все вирішив. */
  trickFromMs: number
  /** Якщо злодій досі не вирішив, темряви цього раунду не буде. */
  trickToMs: number
  darkMs: number
  /** Скільки триває погляд після темряви. */
  afterDarkMs: number
  rebuildMs: number
  voteMs: number
  /** Скільки ще можна передумати, коли проголосували всі. */
  lastVoteMs: number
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

/** Веде раунд за годинником: перемикає фази й відпускає забуті предмети. */
export class RoundRunner {
  readonly #round: Round
  readonly #timing: RoundTiming
  readonly #onChange: () => void
  #endsAt = 0
  #phaseTimer: NodeJS.Timeout | undefined
  #lightTimer: NodeJS.Timeout | undefined
  #isDark = false
  readonly #holdTimers = new Map<string, NodeJS.Timeout>()

  constructor(players: Participant[], timing: RoundTiming, onChange: () => void) {
    this.#round = new Round(players, arrange(), shuffle)
    this.#timing = timing
    this.#onChange = onChange
    this.#schedule()
  }

  get playerCount(): number {
    return this.#round.playerCount
  }

  get isOver(): boolean {
    return this.#round.phase === 'reveal'
  }

  viewFor(playerId: string): RoundState {
    return this.#round.viewFor(playerId, this.#isDark ? this.#timing.afterDarkMs : this.#getLeft())
  }

  planTrick(playerId: string, item: ItemId | null, cell: Cell | null): void {
    if (!this.#round.planTrick(playerId, item, cell)) return
    const { lookMs, trickFromMs } = this.#timing
    const elapsed = lookMs - this.#getLeft()
    const delay = Math.max(0, trickFromMs - elapsed)
    this.#setLightTimer(() => this.#turnLightOff(), delay)
    this.#onChange()
  }

  hold(playerId: string, item: ItemId | null): void {
    const before = this.#round.getHeldItem(playerId)
    if (item === null) this.#release(playerId)
    else if (this.#round.hold(playerId, item)) this.#restartHoldTimer(playerId)
    if (this.#round.getHeldItem(playerId) !== before) this.#onChange()
  }

  place(playerId: string, cell: Cell): void {
    if (this.#round.place(playerId, cell)) this.#finishHold(playerId)
  }

  remove(playerId: string): void {
    if (this.#round.remove(playerId)) this.#finishHold(playerId)
  }

  setDone(playerId: string, isDone: boolean, onlineIds: string[]): void {
    this.#round.setDone(playerId, isDone)
    this.update(onlineIds)
  }

  vote(playerId: string, suspectId: string, onlineIds: string[]): void {
    if (this.#round.vote(playerId, suspectId)) this.update(onlineIds)
  }

  skipReveal(): void {
    this.#round.skipReveal()
    this.#onChange()
  }

  /** Гравець вийшов назовсім. */
  removePlayer(playerId: string, onlineIds: string[]): void {
    this.#release(playerId)
    this.#round.removePlayer(playerId)
    if (this.isOver) this.stop()
    this.update(onlineIds)
  }

  /** Перевіряє, чи не час закінчити фазу раніше: хтось закінчив або зник. */
  update(onlineIds: string[]): void {
    const isFinished = this.#round.isEveryoneFinished(onlineIds)
    if (isFinished && this.#round.phase === 'rebuild') return this.#nextPhase()

    const { lastVoteMs } = this.#timing
    if (isFinished && this.#getLeft() > lastVoteMs) this.#endIn(lastVoteMs)
    this.#onChange()
  }

  stop(): void {
    clearTimeout(this.#phaseTimer)
    clearTimeout(this.#lightTimer)
    for (const timer of this.#holdTimers.values()) clearTimeout(timer)
    this.#holdTimers.clear()
  }

  #getLeft(): number {
    return Math.max(0, this.#endsAt - Date.now())
  }

  #setLightTimer(action: () => void, delay: number): void {
    clearTimeout(this.#lightTimer)
    this.#lightTimer = setTimeout(() => {
      action()
      this.#onChange()
    }, delay)
  }

  #turnLightOff(): void {
    const { darkMs, afterDarkMs } = this.#timing
    clearTimeout(this.#phaseTimer)
    this.#isDark = true
    this.#round.turnLightOff()
    this.#setLightTimer(() => {
      this.#isDark = false
      this.#round.turnLightOn()
      this.#endIn(afterDarkMs)
    }, darkMs)
  }

  #endIn(duration: number): void {
    clearTimeout(this.#phaseTimer)
    this.#endsAt = Date.now() + duration
    this.#phaseTimer = setTimeout(() => this.#nextPhase(), duration)
  }

  #schedule(): void {
    const { roleMs, lookMs, trickToMs, rebuildMs, voteMs } = this.#timing
    const { phase } = this.#round
    if (phase === 'reveal') return
    this.#endIn({ role: roleMs, look: lookMs, rebuild: rebuildMs, vote: voteMs }[phase])
    if (phase === 'look') this.#setLightTimer(() => this.#round.missTrick(), trickToMs)
  }

  #nextPhase(): void {
    this.stop()
    this.#round.nextPhase()
    this.#schedule()
    this.#onChange()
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
    this.#round.release(playerId)
  }

  #finishHold(playerId: string): void {
    this.#release(playerId)
    this.#onChange()
  }
}
