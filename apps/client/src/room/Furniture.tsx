import { type Cell, cellToWorld, SOFA, TABLE, type Vec3 } from '@duck/shared'
import { Box } from './Box'

/** Середина меблів, що займають дві сусідні клітинки. */
function between([a, b]: [Cell, Cell]): Vec3 {
  const from = cellToWorld(a)
  const to = cellToWorld(b)
  return [(from.x + to.x) / 2, 0, (from.z + to.z) / 2]
}

const TABLE_LEGS: [x: number, z: number][] = [
  [-0.35, -0.85],
  [0.35, -0.85],
  [-0.35, 0.85],
  [0.35, 0.85],
]

function Table() {
  return (
    <group position={between(TABLE)}>
      <Box size={[0.9, 0.1, 1.9]} position={[0, 0.7, 0]} color="#f2a65a" />
      {TABLE_LEGS.map(([x, z]) => (
        <Box key={`${x},${z}`} size={[0.1, 0.65, 0.1]} position={[x, 0.325, z]} color="#c97f3d" />
      ))}
    </group>
  )
}

function Sofa() {
  return (
    <group position={between(SOFA)}>
      <Box size={[1.9, 0.4, 0.85]} position={[0, 0.2, 0]} color="#6c63c7" />
      <Box size={[1.9, 0.5, 0.2]} position={[0, 0.65, 0.325]} color="#5a52b0" />
      <Box size={[0.18, 0.25, 0.65]} position={[-0.86, 0.525, -0.1]} color="#5a52b0" />
      <Box size={[0.18, 0.25, 0.65]} position={[0.86, 0.525, -0.1]} color="#5a52b0" />
    </group>
  )
}

/** Стіл і диван. Шафа окремо: вона відчиняється. */
export function Furniture() {
  return (
    <>
      <Table />
      <Sofa />
    </>
  )
}
