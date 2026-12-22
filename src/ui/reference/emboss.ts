/** Colors met by a surface facing away from the light, square on, and into
 * the light, with the floor and sky it mirrors in between. */
export interface Metal {
  stops: readonly (readonly [at: number, r: number, g: number, b: number])[]
  shine: number
}
export const gold: Metal = {
  shine: 0.95,
  stops: [[0, 58, 26, 4], [0.24, 142, 82, 14], [0.42, 222, 162, 48], [0.5, 120, 66, 10], [0.62, 214, 152, 44], [0.8, 255, 226, 132], [1, 255, 252, 226]],
}
export const steel: Metal = {
  shine: 0.8,
  stops: [[0, 22, 32, 37], [0.3, 84, 103, 110], [0.46, 176, 194, 199], [0.52, 88, 106, 112], [0.7, 178, 197, 201], [1, 252, 255, 255]],
}

function soften(source: Float32Array, width: number, height: number, radius: number) {
  const across = new Float32Array(source.length)
  const down = new Float32Array(source.length)
  const span = 2 * radius + 1
  for (let y = 0; y < height; y++) {
    let sum = 0
    for (let x = -radius; x < width; x++) {
      sum += source[y * width + Math.min(width - 1, x + radius)]! - (x - radius - 1 >= 0 ? source[y * width + x - radius - 1]! : 0)
      if (x >= 0) across[y * width + x] = sum / span
    }
  }
  for (let x = 0; x < width; x++) {
    let sum = 0
    for (let y = -radius; y < height; y++) {
      sum += across[Math.min(height - 1, y + radius) * width + x]! - (y - radius - 1 >= 0 ? across[(y - radius - 1) * width + x]! : 0)
      if (y >= 0) down[y * width + x] = sum / span
    }
  }
  return down
}

/** Raise a flat drawing into cast metal. Its edge is rounded off, then lit
 * from the upper left with a mirrored horizon, one pixel at a time. */
export function emboss(
  draw: (ink: CanvasRenderingContext2D) => void,
  width: number,
  height: number,
  density: number,
  round: number,
  metal: Metal,
) {
  const w = Math.round(width * density)
  const h = Math.round(height * density)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ink = canvas.getContext('2d', { willReadFrequently: true })
  if (!ink || !w || !h) return canvas
  ink.scale(density, density)
  ink.fillStyle = ink.strokeStyle = '#fff'
  draw(ink)
  const image = ink.getImageData(0, 0, w, h)
  const cover = new Float32Array(w * h)
  for (let i = 0; i < cover.length; i++) cover[i] = image.data[i * 4 + 3]! / 255
  const fine = Math.max(1, Math.round(round * density * 0.45))
  const wide = Math.max(1, Math.round(round * density))
  const near = soften(soften(cover, w, h, fine), w, h, fine)
  const far = soften(soften(cover, w, h, wide), w, h, wide)
  const top = new Float32Array(cover.length)
  for (let i = 0; i < top.length; i++) top[i] = near[i]! * 0.5 + far[i]! * 0.9
  const steep = round * density * 1.7
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i++) {
      if (!cover[i]) continue
      const dx = (top[y * w + Math.min(w - 1, x + 1)]! - top[y * w + Math.max(0, x - 1)]!) * steep
      const dy = (top[Math.min(h - 1, y + 1) * w + x]! - top[Math.max(0, y - 1) * w + x]!) * steep
      const length = Math.hypot(dx, dy, 1)
      const face = (dx * 0.52 + dy * 0.7 + 0.5) / length
      // A flat top mirrors a band of sky that brightens toward its upper edge.
      const mirror = 0.5 + 0.5 * face + (0.5 - y / h) * 0.26
      const at = Math.min(1, Math.max(0, mirror))
      let k = 0
      while (k < metal.stops.length - 2 && at > metal.stops[k + 1]![0]) k++
      const a = metal.stops[k]!
      const b = metal.stops[k + 1]!
      const t = (at - a[0]) / (b[0] - a[0])
      const flash = 255 * metal.shine * Math.max(0, face) ** 18
      for (let c = 1; c < 4; c++) image.data[i * 4 + c - 1] = a[c]! + (b[c]! - a[c]!) * t + flash
    }
  }
  ink.putImageData(image, 0, 0)
  return canvas
}
