import { type ItemId, type ItemPlayers, type Placement, scaleAt, spotAt } from '@duck/shared'
import { usePlayerColors } from '../stores/round'
import { usePlace } from './place'

/** Кольорова мітка під предметом: хто рухав його останнім. Це доказ для голосування. */
export function Marks({ placement, movedBy }: { placement: Placement; movedBy: ItemPlayers }) {
  const place = usePlace()
  const colors = usePlayerColors()
  return Object.entries(movedBy).map(([item, playerId]) => {
    const cell = placement[item as ItemId]
    const spot = cell && spotAt(place, cell)
    const color = colors[playerId]
    if (!spot || !color) return null
    const [x, y, z] = spot
    return (
      <mesh key={item} position={[x, y + 0.01, z]} rotation-x={-Math.PI / 2} scale={scaleAt(cell)}>
        <circleGeometry args={[0.46, 40]} />
        <meshBasicMaterial color={color} />
      </mesh>
    )
  })
}
