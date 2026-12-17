import { COLS, ROWS } from '@duck/shared'
import { LOOKS } from './looks'
import { usePlace } from './place'

const HEIGHT = 2.4

// Площина видима лише з лицьового боку, а він дивиться всередину кімнати.
// Тому стіна між камерою і кімнатою зникає сама.
const WALLS = [
  { side: 'north', width: COLS, x: 0, z: -ROWS / 2, turn: 0 },
  { side: 'east', width: ROWS, x: COLS / 2, z: 0, turn: -Math.PI / 2 },
  { side: 'south', width: COLS, x: 0, z: ROWS / 2, turn: Math.PI },
  { side: 'west', width: ROWS, x: -COLS / 2, z: 0, turn: Math.PI / 2 },
]

export function Walls() {
  const [long, short] = LOOKS[usePlace().id].walls
  return WALLS.map(({ side, width, x, z, turn }) => (
    <mesh key={side} position={[x, HEIGHT / 2, z]} rotation-y={turn} receiveShadow>
      <planeGeometry args={[width, HEIGHT]} />
      <meshStandardMaterial color={width === COLS ? long : short} />
    </mesh>
  ))
}
