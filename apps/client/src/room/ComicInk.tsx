import { useFrame } from '@react-three/fiber'
import { BackSide, Box3, Material, Mesh, MeshBasicMaterial, Vector3 } from 'three'

/** Товщина контуру в одиницях кімнати. */
const INK_WIDTH = 0.022
/** Тонші за це деталі (площини, мітки) не обводимо: контур на них лише зашумить. */
const MIN_EXTENT = 0.02

const ink = new MeshBasicMaterial({ color: '#121212', side: BackSide })
const box = new Box3()
const size = new Vector3()
const center = new Vector3()
const worldScale = new Vector3()
const ignoreTaps = () => {}

function isSolid(material: Material | Material[]): boolean {
  const all = Array.isArray(material) ? material : [material]
  return all.every((one) => !one.transparent && one.side !== BackSide)
}

/** Чорна оболонка навколо деталі: та сама форма, трохи більша й вивернута, тож видно лише край. */
function addInk(mesh: Mesh) {
  mesh.userData.isInked = true
  if (!isSolid(mesh.material)) return
  const { geometry } = mesh
  if (!geometry.boundingBox) geometry.computeBoundingBox()
  box.copy(geometry.boundingBox!)
  box.getSize(size)
  mesh.getWorldScale(worldScale)
  size.multiply(worldScale)
  if (Math.min(size.x, size.y, size.z) < MIN_EXTENT) return

  const hull = new Mesh(geometry, ink)
  hull.userData.isInked = true
  hull.raycast = ignoreTaps
  hull.scale.set(
    1 + (2 * INK_WIDTH) / size.x,
    1 + (2 * INK_WIDTH) / size.y,
    1 + (2 * INK_WIDTH) / size.z,
  )
  // Збільшуємо навколо середини деталі, а не навколо її початку координат.
  box.getCenter(center)
  hull.position.copy(center).multiply(new Vector3(1, 1, 1).sub(hull.scale))
  mesh.add(hull)
}

/**
 * Кімната як у коміксі: кожна непрозора деталь обведена тушшю.
 * Перевіряє сцену щокадру, тож обводить і предмети, які щойно поставили.
 */
export function ComicInk() {
  useFrame(({ scene }) => {
    scene.traverse((object) => {
      if (object instanceof Mesh && !object.userData.isInked) addInk(object)
    })
  })
  return null
}
