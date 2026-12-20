import { COLS, ROWS } from '@duck/shared'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { type Group, Vector3 } from 'three'
import { LOOKS } from './looks'
import { usePlace } from './place'
import { getWallpaper } from './textures'

const HEIGHT = 2.4
/** Товщина зрізу стіни, як у ляльковому будиночку. */
const THICK = 0.14
const BASEBOARD = 0.12

// Стіна між камерою і кімнатою має зникати. Тому кожна стіна разом зі зрізом,
// плінтусом і вікном видима лише тоді, коли камера дивиться на неї зсередини.
const WALLS = [
  { side: 'north', width: COLS, x: 0, z: -ROWS / 2, turn: 0 },
  { side: 'east', width: ROWS, x: COLS / 2, z: 0, turn: -Math.PI / 2 },
  { side: 'south', width: COLS, x: 0, z: ROWS / 2, turn: Math.PI },
  { side: 'west', width: ROWS, x: -COLS / 2, z: 0, turn: Math.PI / 2 },
] as const

type WallProps = (typeof WALLS)[number] & { color: string; trim: string }

const toCamera = new Vector3()

function Wall({ side, width, x, z, turn, color, trim }: WallProps) {
  const group = useRef<Group>(null)
  const inward = useMemo(() => new Vector3(Math.sin(turn), 0, Math.cos(turn)), [turn])
  const wallpaper = useMemo(() => {
    const texture = getWallpaper().clone()
    texture.repeat.set(width * 2, 1)
    texture.needsUpdate = true
    return texture
  }, [width])

  useFrame(({ camera }) => {
    if (!group.current) return
    toCamera.set(camera.position.x - x, 0, camera.position.z - z)
    group.current.visible = toCamera.dot(inward) > 0
  })

  return (
    <group ref={group} position={[x, 0, z]} rotation-y={turn}>
      <mesh position={[0, HEIGHT / 2, 0]} receiveShadow>
        <planeGeometry args={[width, HEIGHT]} />
        <meshStandardMaterial color={color} map={wallpaper} />
      </mesh>
      {/* Зріз: світлий кант згори і товщина стіни на кутах. */}
      <mesh position={[0, HEIGHT + 0.03, -THICK / 2]}>
        <boxGeometry args={[width + THICK * 2, 0.06, THICK]} />
        <meshStandardMaterial color={trim} />
      </mesh>
      <mesh position={[0, HEIGHT / 2, -THICK / 2 - 0.005]}>
        <boxGeometry args={[width + THICK * 2, HEIGHT, THICK]} />
        <meshStandardMaterial color={trim} />
      </mesh>
      <mesh position={[0, BASEBOARD / 2, 0.02]} receiveShadow>
        <boxGeometry args={[width, BASEBOARD, 0.04]} />
        <meshStandardMaterial color={trim} />
      </mesh>
      {side === 'east' && <Window trim={trim} />}
    </group>
  )
}

/** Вікно з денним світлом. Високо, щоб не заважати меблям. */
function Window({ trim }: { trim: string }) {
  return (
    <group position={[0, 1.6, 0.02]}>
      <mesh>
        <boxGeometry args={[1.5, 0.95, 0.03]} />
        <meshStandardMaterial color={trim} />
      </mesh>
      <mesh position={[0, 0, 0.02]}>
        <planeGeometry args={[1.3, 0.78]} />
        <meshBasicMaterial color="#fff4c4" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.03]}>
        <boxGeometry args={[0.06, 0.78, 0.02]} />
        <meshStandardMaterial color={trim} />
      </mesh>
      <mesh position={[0, -0.5, 0.06]}>
        <boxGeometry args={[1.6, 0.06, 0.14]} />
        <meshStandardMaterial color={trim} />
      </mesh>
    </group>
  )
}

export function Walls() {
  const look = LOOKS[usePlace().id]
  const [long, short] = look.walls
  return WALLS.map((wall) => (
    <Wall key={wall.side} {...wall} color={wall.width === COLS ? long : short} trim={look.trim} />
  ))
}
