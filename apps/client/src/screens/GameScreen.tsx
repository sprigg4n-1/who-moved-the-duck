import { useEffect } from 'react'
import { usePlacement } from '../stores/placement'
import { useRound } from '../stores/round'
import { LookScreen } from './LookScreen'
import { RebuildScreen } from './RebuildScreen'
import { RevealScreen } from './RevealScreen'

/** ТИМЧАСОВО: поки раунд не на сервері, кожен гравець грає свій окремий. */
export function GameScreen() {
  const { phase, side, actual, endsAt, startRound, stop } = useRound()
  const placed = usePlacement((state) => state.placed)

  useEffect(() => {
    startRound()
    return stop
  }, [startRound, stop])

  if (phase === 'look' && actual && endsAt) {
    return <LookScreen actual={actual} side={side} endsAt={endsAt} />
  }
  if (phase === 'rebuild' && endsAt) return <RebuildScreen side={side} endsAt={endsAt} />
  if (phase === 'reveal' && actual) {
    return <RevealScreen placed={placed} actual={actual} side={side} />
  }
  return null
}
