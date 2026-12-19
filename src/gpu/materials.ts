import color from '../materials/diff.webp'
import normal from '../materials/nor_gl.webp'
import arm from '../materials/arm.webp'

export function atlas(device: GPUDevice) {
  return device.createTexture({
    label: 'Mossy Rock • color, tangent normal, AO / roughness / metalness',
    size: [2048, 2048, 3],
    mipLevelCount: 12,
    format: 'rgba8unorm',
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
  })
}

export async function loadRock(device: GPUDevice) {
  const maps = atlas(device)
  await Promise.all(
    [color, normal, arm].map(async (src, z) => {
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
