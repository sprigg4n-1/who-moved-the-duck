import { AmbientLight, DirectionalLight, PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { ITEM_IDS, type ItemId } from '@duck/shared'
import { createItemModel } from './model'

const SIZE = 144

let icons: Record<ItemId, string> | undefined

/** Картинки для набору, зняті з тих самих моделей, що й у кімнаті. */
export function getItemIcons(): Record<ItemId, string> {
  icons ??= renderIcons()
  return icons
}

function renderIcons(): Record<ItemId, string> {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true })
  renderer.setSize(SIZE, SIZE, false)

  const scene = new Scene()
  const sun = new DirectionalLight('#ffffff', 2)
  sun.position.set(3, 8, 6)
  scene.add(new AmbientLight('#ffffff', 1.6), sun)

  const camera = new PerspectiveCamera(29, 1, 0.1, 10)
  camera.position.set(1.1, 1.3, 2.1)
  camera.lookAt(0, 0.5, 0)

  const pictures = ITEM_IDS.map((id) => {
    const model = createItemModel(id)
    scene.add(model)
    renderer.render(scene, camera)
    scene.remove(model)
    return [id, renderer.domElement.toDataURL()] as const
  })

  renderer.dispose()
  renderer.forceContextLoss()
  return Object.fromEntries(pictures) as Record<ItemId, string>
}
