import { COLS, ROWS } from '@duck/shared'

const HEIGHT = 2.4

// Площина видима лише з лицьового боку, а він дивиться всередину кімнати.
// Тому стіна між камерою і кімнатою зникає сама.
const WALLS = [
  { side: 'north', width: COLS, x: 0, z: -ROWS / 2, turn: 0, color: '#8fc7c2' },
  { side: 'east', width: ROWS, x: COLS / 2, z: 0, turn: -Math.PI / 2, color: '#7db8b3' },
  { side: 'south', width: COLS, x: 0, z: ROWS / 2, turn: Math.PI, color: '#8fc7c2' },
  { side: 'west', width: ROWS, x: -COLS / 2, z: 0, turn: Math.PI / 2, color: '#7db8b3' },
]

export function Walls() {
  return WALLS.map(({ side, width, x, z, turn, color }) => (
    <mesh key={side} position={[x, HEIGHT / 2, z]} rotation-y={turn} receiveShadow>
      <planeGeometry args={[width, HEIGHT]} />
      <meshStandardMaterial color={color} />
    </mesh>
  ))
}
