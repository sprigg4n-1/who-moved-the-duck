import { WARDROBE_FRONT } from '@duck/shared'
import type { ThreeEvent } from '@react-three/fiber'

/** Шафу відчиняють лише спереду: із задньої стінки її не дістати. */
export function isWardrobeHit(event: ThreeEvent<MouseEvent>): boolean {
  const { x, y, z } = event.point
  const isOnIt = Math.abs(x) <= 1 && y > 0.01 && z < WARDROBE_FRONT + 0.1
  return isOnIt && event.ray.origin.z > WARDROBE_FRONT
}
