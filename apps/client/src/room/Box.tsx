import type { Vec3 } from '@duck/shared'

export function Box({ size, position, color }: { size: Vec3; position: Vec3; color: string }) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} />
    </mesh>
  )
}
