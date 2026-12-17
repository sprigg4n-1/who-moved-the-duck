import { CABINET_FRONT, type Place } from '@duck/shared'
import type { ThreeEvent } from '@react-three/fiber'

/** Шафу відчиняють лише спереду: із задньої стінки її не дістати. Стелаж не відчиняється. */
export function isWardrobeHit({ cabinet }: Place, event: ThreeEvent<MouseEvent>): boolean {
  if (!cabinet.hasDoors) return false
  const { x, y, z } = event.point
  const isOnIt = Math.abs(x - cabinet.x) <= 1 && y > 0.01 && z < CABINET_FRONT + 0.1
  return isOnIt && event.ray.origin.z > CABINET_FRONT
}
