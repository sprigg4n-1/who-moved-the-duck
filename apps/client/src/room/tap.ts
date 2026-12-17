import type { ThreeEvent } from '@react-three/fiber'

const MAX_SHIFT = 8

/** Відрізняє натиск від обертання камери: палець або мишка майже не зсунулися. */
export function isTap(event: ThreeEvent<MouseEvent>): boolean {
  return event.delta <= MAX_SHIFT
}
