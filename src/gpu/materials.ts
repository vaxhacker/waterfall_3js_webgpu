import sky0 from '../materials/sky0.webp'
import sky1 from '../materials/sky1.webp'
import sky2 from '../materials/sky2.webp'
import sky3 from '../materials/sky3.webp'
import sky4 from '../materials/sky4.webp'
import sky5 from '../materials/sky5.webp'
import jupiterWest from '../materials/jovian-0.webp'
import jupiterEast from '../materials/jovian-1.webp'
import marsWest from '../materials/mars-map-0.webp'
import marsEast from '../materials/mars-map-1.webp'
import earth from '../materials/earth.webp'
import cliff from '../materials/rock_face_02.webp'
import cliffNormal from '../materials/rock_face_02-n.webp'
import stone from '../materials/rock_moss_set_01.webp'
import stoneNormal from '../materials/rock_moss_set_01-n.webp'
import fern from '../materials/fern_02.webp'
import willow from '../materials/shrub_02.webp'
import sorrel from '../materials/shrub_03.webp'
import west from '../materials/canopy-0.webp'
import east from '../materials/canopy-1.webp'
import color from '../materials/diff.webp'
import normal from '../materials/nor_gl.webp'
import arm from '../materials/arm.webp'

const layers = [
  color,
  normal,
  arm,
  cliff,
  cliffNormal,
  stone,
  stoneNormal,
  fern,
  willow,
  sorrel,
  west,
  east,
  earth,
  sky0,
  sky1,
  sky2,
  sky3,
  sky4,
  sky5,
  jupiterWest,
  jupiterEast,
  marsWest,
  marsEast,
]

export function atlas(device: GPUDevice) {
  return device.createTexture({
    label: 'Landscape materials and forest panorama',
    size: [2048, 2048, layers.length],
    mipLevelCount: 12,
    format: 'rgba8unorm',
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
  })
}

export async function loadRock(device: GPUDevice) {
  const maps = atlas(device)
  await Promise.all(
    layers.map(async (src, z) => {
      const image = new Image()
      image.src = src
      await image.decode()
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!
      for (let level = 0; level < maps.mipLevelCount; level++) {
        const n = 2048 >> level
        canvas.width = canvas.height = n
        ctx.drawImage(image, 0, 0, n, n)
        const pixels = ctx.getImageData(0, 0, n, n)
        device.queue.writeTexture(
          { texture: maps, origin: [0, 0, z], mipLevel: level },
          pixels.data,
          { bytesPerRow: 4 * n },
          [n, n],
        )
      }
    }),
  )
  return maps
}
