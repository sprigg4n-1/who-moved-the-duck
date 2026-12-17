import { type Cell, cellToWorld } from './grid'

type Vec3 = [x: number, y: number, z: number]

function Box({ size, position, color }: { size: Vec3; position: Vec3; color: string }) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} />
    </mesh>
  )
}

/** Середина меблів, що займають дві сусідні клітинки. */
function between(a: Cell, b: Cell): Vec3 {
  const from = cellToWorld(a)
  const to = cellToWorld(b)
  return [(from.x + to.x) / 2, 0, (from.z + to.z) / 2]
}

function Wardrobe() {
  return (
    <group position={between({ col: 2, row: 0 }, { col: 3, row: 0 })}>
      <Box size={[1.9, 2, 0.8]} position={[0, 1, 0]} color="#a8623a" />
      <Box size={[0.9, 1.8, 0.04]} position={[-0.47, 1, 0.41]} color="#c47a4a" />
      <Box size={[0.9, 1.8, 0.04]} position={[0.47, 1, 0.41]} color="#c47a4a" />
      <Box size={[0.05, 0.3, 0.06]} position={[-0.1, 1, 0.45]} color="#ffd166" />
      <Box size={[0.05, 0.3, 0.06]} position={[0.1, 1, 0.45]} color="#ffd166" />
    </group>
  )
}

const TABLE_LEGS: [x: number, z: number][] = [
  [-0.35, -0.85],
  [0.35, -0.85],
  [-0.35, 0.85],
  [0.35, 0.85],
]

function Table() {
  return (
    <group position={between({ col: 0, row: 1 }, { col: 0, row: 2 })}>
      <Box size={[0.9, 0.1, 1.9]} position={[0, 0.7, 0]} color="#f2a65a" />
      {TABLE_LEGS.map(([x, z]) => (
        <Box key={`${x},${z}`} size={[0.1, 0.65, 0.1]} position={[x, 0.325, z]} color="#c97f3d" />
      ))}
    </group>
  )
}

function Sofa() {
  return (
    <group position={between({ col: 3, row: 2 }, { col: 4, row: 2 })}>
      <Box size={[1.9, 0.4, 0.85]} position={[0, 0.2, 0]} color="#6c63c7" />
      <Box size={[1.9, 0.5, 0.2]} position={[0, 0.65, 0.325]} color="#5a52b0" />
      <Box size={[0.18, 0.25, 0.65]} position={[-0.86, 0.525, -0.1]} color="#5a52b0" />
      <Box size={[0.18, 0.25, 0.65]} position={[0.86, 0.525, -0.1]} color="#5a52b0" />
    </group>
  )
}

export function Furniture() {
  return (
    <>
      <Wardrobe />
      <Table />
      <Sofa />
    </>
  )
}
