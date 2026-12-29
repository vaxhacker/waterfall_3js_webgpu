import { horseMesh } from '@waterfallsim/studio/graphics/horse-herd'
import type { Horse } from '@waterfallsim/studio/graphics/horse-sites'
import { range } from '@waterfallsim/studio/ui/ranch/range'

// See the actual field meshes together, even in a window without a GPU.
// Keep their spacing and orientation, level the ranch floor and frame the herd.
export function herdPicture(ctx: CanvasRenderingContext2D, herd: readonly Horse[]) {
  ctx.drawImage(range(false), 0, 0)
  if (!herd.length) return
  const { vertices, indices } = horseMesh(herd.map(h => ({ ...h, y: 0 })), { ground: () => 0 })
  const width = 1200, height = 800
  const xs = herd.map(h => h.x), zs = herd.map(h => h.z)
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2
  const spread = Math.max(...zs) - Math.min(...zs)
  const scale = Math.min(328, 1100 / (Math.max(...xs) - Math.min(...xs) + 2.75), 145 / (.19 * spread + .2))
  const left = (x: number) => 600 + scale * (x - cx)
  const down = (z: number) => 637 + scale * .19 * (z - cz)
  for (const h of herd) {
    ctx.save()
    ctx.translate(left(h.x), down(h.z))
    ctx.scale(scale, scale * .16)
    ctx.rotate((90 - h.heading) * Math.PI / 180)
    ctx.scale(1.24, .48)
    const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    shadow.addColorStop(0, '#311a30b8')
    shadow.addColorStop(1, '#311a3000')
    ctx.fillStyle = shadow
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
  // Orthographic projection with a low, warm key light from the left.
  for (let i = 0; i < vertices.length; i += 8) {
    const y = vertices[i + 1]!, z = vertices[i + 2]!
    const nx = vertices[i + 3]!, ny = vertices[i + 4]!, nz = vertices[i + 5]!
    const key = Math.max(0, -.63 * nx + .7 * ny + .33 * nz)
    const gloss = Math.max(0, -.39 * nx + .52 * ny + .76 * nz) ** 16 * 37
    const light = (.67 + .59 * key + .14 * ny) * Math.min(1, .7 + y)
    const rg = vertices[i + 6]!
    vertices[i] = left(vertices[i]!)
    vertices[i + 1] = down(z) - scale * .982 * y
    vertices[i + 2] = z * .982 + .19 * y
    vertices[i + 3] = (rg >> 8) * light + gloss + 9 * key
    vertices[i + 4] = (rg & 255) * light + gloss
    vertices[i + 5] = vertices[i + 7]! * light + gloss + 6
  }
  const print = ctx.getImageData(0, 0, width, height), rgb = print.data
  const depth = new Float32Array(width * height).fill(-Infinity)
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i]! * 8, b = indices[i+1]! * 8, c = indices[i+2]! * 8
    const ax = vertices[a]!, bx = vertices[b]!, cx = vertices[c]!
    const ay = vertices[a+1]!, by = vertices[b+1]!, cy = vertices[c+1]!
    const area = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if (Math.abs(area) < .001) continue
    const minX = Math.max(0, Math.ceil(Math.min(ax, bx, cx))), maxX = Math.min(width - 1, Math.max(ax, bx, cx))
    const minY = Math.max(0, Math.ceil(Math.min(ay, by, cy))), maxY = Math.min(height - 1, Math.max(ay, by, cy))
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
      const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / area
      const v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / area
      const w = 1 - u - v
      if (u < 0 || v < 0 || w < 0) continue
      const at = y * width + x
      const z = u * vertices[a+2]! + v * vertices[b+2]! + w * vertices[c+2]!
      if (z <= depth[at]!) continue
      depth[at] = z
      for (let j = 3; j < 6; j++) rgb[at * 4 + j - 3] = u * vertices[a+j]! + v * vertices[b+j]! + w * vertices[c+j]!
    }
  }
  ctx.putImageData(print, 0, 0)
}
