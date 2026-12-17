import { randomInt } from 'node:crypto'
import type { Cell, ItemId, RoundState } from '@duck/shared'
import { arrange } from '../scenes/arrange.ts'
import { Round } from './Round.ts'

export type RoundTiming = {
  lookMs: number
  rebuildMs: number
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
  readonly #holdTimers = new Map<string, NodeJS.Timeout>()

  constructor(playerIds: string[], timing: RoundTiming, onChange: () => void) {
    this.#round = new Round(playerIds, arrange(), shuffle)
    this.#timing = timing
    this.#onChange = onChange
    this.#schedule(timing.lookMs)
  }

  get playerCount(): number {
    return this.#round.playerCount
  }

  get isOver(): boolean {
    return this.#round.phase === 'reveal'
  }

  viewFor(playerId: string): RoundState {
    return this.#round.viewFor(playerId, Math.max(0, this.#endsAt - Date.now()))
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
    if (!this.#finishIfEveryoneDone(onlineIds)) this.#onChange()
  }

  /** Гравець вийшов назовсім. */
  removePlayer(playerId: string, onlineIds: string[]): void {
    this.#release(playerId)
    this.#round.removePlayer(playerId)
    if (!this.#finishIfEveryoneDone(onlineIds)) this.#onChange()
  }

  stop(): void {
    clearTimeout(this.#phaseTimer)
    for (const timer of this.#holdTimers.values()) clearTimeout(timer)
    this.#holdTimers.clear()
  }

  #finishIfEveryoneDone(onlineIds: string[]): boolean {
    if (this.#round.phase !== 'rebuild' || !this.#round.isEveryoneDone(onlineIds)) return false
    this.#nextPhase()
    return true
  }

  #schedule(duration: number): void {
    this.#endsAt = Date.now() + duration
    this.#phaseTimer = setTimeout(() => this.#nextPhase(), duration)
  }

  #nextPhase(): void {
    this.stop()
    this.#round.nextPhase()
    if (this.#round.phase === 'rebuild') this.#schedule(this.#timing.rebuildMs)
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
