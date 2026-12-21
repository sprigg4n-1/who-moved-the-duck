import {
  BackSide,
  BoxGeometry,
  DoubleSide,
  type BufferGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
} from 'three'
import type { ItemId } from '@duck/shared'
import { type Part, SHAPES } from './shapes'

function createGeometry(part: Part): BufferGeometry {
  switch (part.kind) {
    case 'box':
      return new BoxGeometry(...part.size)
    case 'ball':
      return new SphereGeometry(part.size[0], 24, 16)
    case 'tube':
      return new CylinderGeometry(...part.size, 24, 1, part.open)
    case 'ring': {
      const [radius, thickness, arc] = part.size
      return new TorusGeometry(radius, thickness, 10, 32, arc)
    }
  }
}

const GHOST_OPACITY = 0.55
const ghosts = new Map<ItemId, Group>()

export function createItemModel(id: ItemId): Group {
  const model = new Group()
  for (const part of SHAPES[id]) {
    const side = part.kind === 'tube' && part.open ? DoubleSide : undefined
    const mesh = new Mesh(createGeometry(part), new MeshStandardMaterial({ color: part.color, side }))
    mesh.position.set(...part.at)
    if (part.turn) mesh.rotation.set(...part.turn)
    if (part.stretch) mesh.scale.set(...part.stretch)
    mesh.castShadow = true
    mesh.receiveShadow = true
    model.add(mesh)
  }
  return model
}

/** Напівпрозора копія: показує, де опиниться предмет. Одночасно на екрані лише одна. */
export function getGhostModel(id: ItemId): Group {
  const ready = ghosts.get(id)
  if (ready) return ready

  const ghost = createItemModel(id)
  ghost.traverse((part) => {
    if (!(part instanceof Mesh)) return
    part.castShadow = false
    part.receiveShadow = false
    part.material.transparent = true
    part.material.opacity = GHOST_OPACITY
  })
  ghosts.set(id, ghost)
  return ghost
}

const OUTLINE_WIDTH = 0.05

/** Обводка: та сама модель, трохи роздута й вивернута, тож видно лише край. */
export function createOutline(id: ItemId, color: string): Group {
  const outline = createItemModel(id)
  const material = new MeshBasicMaterial({ color, side: BackSide })
  outline.traverse((part) => {
    if (!(part instanceof Mesh)) return
    const { position, normal } = part.geometry.attributes
    for (let i = 0; i < position.count; i++) {
      position.setXYZ(
        i,
        position.getX(i) + normal.getX(i) * OUTLINE_WIDTH,
        position.getY(i) + normal.getY(i) * OUTLINE_WIDTH,
        position.getZ(i) + normal.getZ(i) * OUTLINE_WIDTH,
      )
    }
    part.material = material
    part.castShadow = false
    part.receiveShadow = false
  })
  return outline
}
