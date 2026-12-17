import type { Vec3 } from '@duck/shared'

/** Мітка вільної клітинки, куди можна поставити предмет. */
export function CellDot({ spot: [x, y, z] }: { spot: Vec3 }) {
  return (
    <mesh position={[x, y + 0.015, z]} rotation-x={-Math.PI / 2}>
      <circleGeometry args={[0.3, 32]} />
      <meshBasicMaterial color="#ffb703" transparent opacity={0.75} />
    </mesh>
  )
}
