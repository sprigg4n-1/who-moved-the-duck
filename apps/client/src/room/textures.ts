import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'

/**
 * Візерунки малюємо на канві один раз: білий фон і темніші лінії. Колір дає
 * матеріал, тож той самий візерунок годиться для будь-якого місця.
 */
function paint(size: number, draw: (context: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')!
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, size, size)
  draw(context)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.anisotropy = 4
  return texture
}

const cache = new Map<string, CanvasTexture>()
const once = (key: string, make: () => CanvasTexture) => {
  if (!cache.has(key)) cache.set(key, make())
  return cache.get(key)!
}

/** Шпалери: широкі й вузькі вертикальні смужки. Один повтор - пів метра. */
export const getWallpaper = () =>
  once('wallpaper', () =>
    paint(128, (c) => {
      c.fillStyle = '#e6e6e6'
      c.fillRect(0, 0, 18, 128)
      c.fillStyle = '#efefef'
      c.fillRect(64, 0, 6, 128)
    }),
  )

/** Візерунок однієї клітинки підлоги. Шов по краю лишає клітинки видно: за ними ставлять предмети. */
export type FloorPattern = 'planks' | 'tiles' | 'stone'

export const getFloorPattern = (pattern: FloorPattern) =>
  once(pattern, () =>
    paint(128, (c) => {
      c.strokeStyle = 'rgba(80, 50, 20, 0.35)'
      if (pattern === 'planks') {
        c.lineWidth = 2
        for (const y of [32, 64, 96]) {
          c.beginPath()
          c.moveTo(0, y)
          c.lineTo(128, y)
          c.stroke()
        }
        // Стики дощок: у кожному ряду в іншому місці.
        for (const [x, y] of [[40, 0], [90, 32], [24, 64], [76, 96]]) {
          c.beginPath()
          c.moveTo(x, y)
          c.lineTo(x, y + 32)
          c.stroke()
        }
        c.fillStyle = 'rgba(120, 80, 40, 0.08)'
        c.fillRect(0, 32, 128, 32)
      }
      if (pattern === 'stone') {
        c.fillStyle = 'rgba(90, 80, 110, 0.07)'
        c.beginPath()
        c.ellipse(40, 70, 50, 14, -0.5, 0, Math.PI * 2)
        c.fill()
      }
      c.strokeStyle = 'rgba(60, 40, 20, 0.45)'
      c.lineWidth = pattern === 'tiles' ? 6 : 3
      c.strokeRect(0, 0, 128, 128)
    }),
  )
