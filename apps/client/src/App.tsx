import { LookScreen } from './screens/LookScreen'
import { RebuildScreen } from './screens/RebuildScreen'
import { RevealScreen } from './screens/RevealScreen'
import { StartScreen } from './screens/StartScreen'
import { usePlacement } from './stores/placement'
import { useRound } from './stores/round'

export default function App() {
  const { phase, side, actual, endsAt } = useRound()
  const placed = usePlacement((state) => state.placed)

  if (phase === 'look' && actual && endsAt) {
    return <LookScreen actual={actual} side={side} endsAt={endsAt} />
  }
  if (phase === 'rebuild' && endsAt) return <RebuildScreen side={side} endsAt={endsAt} />
  if (phase === 'reveal' && actual) {
    return <RevealScreen placed={placed} actual={actual} side={side} />
  }
  return <StartScreen />
}
