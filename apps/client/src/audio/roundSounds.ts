import { isSameCell, type Placement, type RoundState } from '@duck/shared'
import { useRound } from '../stores/round'
import { play } from './player'

const TICKS = [5, 4, 3, 2, 1]
/** Тік, до якого лишилося менше, пропускаємо: він злився б зі звуком світла. */
const MIN_DELAY = 100

let tickTimers: number[] = []

function scheduleTicks(round: RoundState | null, endsAt: number) {
  tickTimers.forEach(clearTimeout)
  tickTimers = []
  if (round?.phase !== 'look') return
  tickTimers = TICKS.map((seconds) => endsAt - seconds * 1000 - Date.now())
    .filter((delay) => delay > MIN_DELAY)
    .map((delay) => window.setTimeout(() => play('tick'), delay))
}

const isSomethingPlaced = (before: Placement, after: Placement) =>
  Object.entries(after).some(([item, cell]) => {
    const last = before[item as keyof Placement]
    return !last || !isSameCell(last, cell)
  })

/**
 * Звуки подій, які прислав сервер. Їх чують усі однаково. Про вибір злодія
 * в темряві звуку немає: він би його видав.
 */
function playChange(before: RoundState, after: RoundState) {
  if (after.phase === 'dark' && before.phase !== 'dark') play('lightOff')
  if (after.phase === 'look' && before.phase !== 'look') {
    play(after.isAgain ? 'lightOn' : 'camera')
  }
  if (after.phase === 'rebuild') {
    if (before.phase === 'look') play('camera')
    else if (before.phase === 'dark') play('lightOn')
    else if (before.phase === 'rebuild' && isSomethingPlaced(before.placed, after.placed)) {
      play('place')
    }
  }
}

export function startRoundSounds() {
  useRound.subscribe(({ round, endsAt }, previous) => {
    if (round === previous.round) return
    scheduleTicks(round, endsAt)
    if (round && previous.round) playChange(previous.round, round)
  })
}
