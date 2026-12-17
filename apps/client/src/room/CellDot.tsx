import type { Vec3 } from '@duck/shared'

/** Мітка вільної клітинки, куди можна поставити предмет. */
export function CellDot({ spot: [x, y, z], scale = 1 }: { spot: Vec3; scale?: number }) {
  return (
    <mesh position={[x, y + 0.015, z]} rotation-x={-Math.PI / 2} scale={scale}>
      <circleGeometry args={[0.3, 32]} />
      <meshBasicMaterial color="#ffb703" transparent opacity={0.75} />
    </mesh>
  )
}
