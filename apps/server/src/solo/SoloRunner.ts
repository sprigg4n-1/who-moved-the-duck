import { randomInt } from 'node:crypto'
import { type Cell, type ItemId, PLACE_IDS, PLACES, type SoloState } from '@duck/shared'
import { arrangeSolo } from '../scenes/arrange.ts'
import { planBotTrick } from './bot.ts'
import { getSoloLevel } from './levels.ts'
import { SoloGame, type SoloRoundRecord } from './SoloGame.ts'

export type SoloTiming = {
  /** Скільки триває секунда погляду. У тестах вона коротша. */
  secondMs: number
  /** Темрява: злодій «думає», гравець позначає, що запам'ятав. */
  darkMs: number
  againMs: number
  rebuildMs: number
}

/** over - серця скінчилися, abandoned - гравець пішов раніше. */
export type SoloReport = {
  at: string
  version: string
  ending: 'over' | 'abandoned'
  score: number
  rounds: SoloRoundRecord[]
}

export const SOLO_REPORT_MARK = 'solo:end'

export const formatSoloReport = (report: SoloReport) => `${SOLO_REPORT_MARK} ${JSON.stringify(report)}`

/** Місце щораунду випадкове, але не те саме, що щойно. */
function createPlaces(): () => (typeof PLACE_IDS)[number] {
  let last: (typeof PLACE_IDS)[number] | null = null
  return () => {
    const options = PLACE_IDS.filter((id) => id !== last)
    last = options[randomInt(options.length)]
    return last
  }
}

const random = () => randomInt(1_000_000) / 1_000_000

/** Веде соло за годинником. Підсумок раунду чекає, поки гравець натисне «Далі». */
export class SoloRunner {
  readonly #game: SoloGame
  readonly #timing: SoloTiming
  readonly #onChange: () => void
  readonly #onEnd: (report: SoloReport) => void
  readonly #version: string
  #endsAt = 0
  /** Скільки лишалося, коли гравець поставив паузу. null - гра йде. */
  #pausedLeft: number | null = null
  #timer: NodeJS.Timeout | undefined
  #isReported = false

  constructor(
    timing: SoloTiming,
    onChange: () => void,
    onEnd: (report: SoloReport) => void = () => {},
    version = 'local',
    game?: SoloGame,
  ) {
    const nextPlace = createPlaces()
    this.#game =
      game ??
      new SoloGame({
        arrange: (level) => arrangeSolo(nextPlace(), getSoloLevel(level)),
        playThief: ({ placeId, items, placement }, level) =>
          planBotTrick(PLACES[placeId], items, placement, getSoloLevel(level).cunning, random),
      })
    this.#timing = timing
    this.#onChange = onChange
    this.#onEnd = onEnd
    this.#version = version
    this.#schedule()
  }

  view(): SoloState {
    const left = this.#pausedLeft ?? Math.max(0, this.#endsAt - Date.now())
    return { ...this.#game.view(left), isPaused: this.isPaused }
  }

  get isPaused(): boolean {
    return this.#pausedLeft !== null
  }

  /** Меню відкрито: годинник фази стоїть. Після раунду годинника немає, тож і зупиняти нічого. */
  pause(): void {
    if (this.isPaused || this.#game.phase === 'result') return
    this.stop()
    this.#pausedLeft = Math.max(0, this.#endsAt - Date.now())
    this.#onChange()
  }

  resume(): void {
    if (this.#pausedLeft === null) return
    const left = this.#pausedLeft
    this.#pausedLeft = null
    this.#endsAt = Date.now() + left
    this.#timer = setTimeout(() => this.#nextPhase(), left)
    this.#onChange()
  }

  // Поки пауза, у кімнаті нічого не змінюється.
  openWardrobe(): void {
    if (!this.isPaused && this.#game.openWardrobe()) this.#onChange()
  }

  hold(item: ItemId | null): void {
    if (!this.isPaused && this.#game.hold(item)) this.#onChange()
  }

  place(cell: Cell): void {
    if (!this.isPaused && this.#game.place(cell)) this.#onChange()
  }

  remove(): void {
    if (!this.isPaused && this.#game.remove()) this.#onChange()
  }

  /** «Готово» під час відновлення. Передумати в соло нема на кого чекати, тож раунд одразу закінчується. */
  finish(): void {
    if (!this.isPaused && this.#game.phase === 'rebuild') this.#nextPhase()
  }

  /** «Далі» після підсумку. */
  next(): void {
    if (this.#game.phase === 'result' && !this.#game.isOver) this.#nextPhase()
  }

  /** Гравець пішов або зник. */
  abandon(): void {
    this.stop()
    this.#report('abandoned')
  }

  stop(): void {
    clearTimeout(this.#timer)
  }

  #schedule(): void {
    const { secondMs, darkMs, againMs, rebuildMs } = this.#timing
    const durations = {
      look: getSoloLevel(this.#game.level).lookSeconds * secondMs,
      dark: darkMs,
      again: againMs,
      rebuild: rebuildMs,
    }
    const { phase } = this.#game
    if (phase === 'result') {
      this.#endsAt = 0
      return
    }
    this.#endsAt = Date.now() + durations[phase]
    this.#timer = setTimeout(() => this.#nextPhase(), durations[phase])
  }

  #nextPhase(): void {
    this.stop()
    this.#game.nextPhase()
    if (this.#game.isOver) this.#report('over')
    this.#schedule()
    this.#onChange()
  }

  #report(ending: SoloReport['ending']): void {
    if (this.#isReported) return
    this.#isReported = true
    this.#onEnd({
      at: new Date().toISOString(),
      version: this.#version,
      ending,
      score: this.#game.score,
      rounds: this.#game.rounds,
    })
  }
}
