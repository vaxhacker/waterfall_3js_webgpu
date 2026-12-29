import type { SwimmerMesh } from '../sim/swimmer-mesh'
import type { Vector3 } from 'three'

export type View = ReturnType<typeof viewAt>
export function viewAt(
  x: number,
  y: number,
  scale: number,
  cx: number,
  cy: number,
  angle: number,
  elevation = 0,
) {
  const a = (angle * Math.PI) / 180,
    b = (elevation * Math.PI) / 180
  const s = Math.sin(a),
    c = Math.cos(a),
    h = Math.sin(b),
    v = Math.cos(b)
  function project(px: number, py: number, pz: number) {
    const across = (px - x) * c - pz * s,
      depth = (px - x) * s + pz * c
    return [cx + scale * across, cy - scale * ((py - y) * v - depth * h), depth * v + (py - y) * h] as const
  }
  return { scale, project, mark: (p: Vector3) => project(p.x, p.y, p.z) }
}

/** Orthographic software view for the editor and offline measurements.
 * No second GPU context. Interpolate light across the rings, testing depth per sample. */
export class DiverView {
  readonly pixels: Uint8ClampedArray<ArrayBuffer>
  private depth: Float32Array
  private vertices = new Float32Array(12)
  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.pixels = new Uint8ClampedArray(width * height * 4)
    this.depth = new Float32Array(width * height)
  }

  draw(mesh: SwimmerMesh, view: View, water = Infinity, clear = true) {
    const { width, height, depth, pixels, vertices: q } = this
    if (clear) {
      depth.fill(-Infinity)
      pixels.fill(0)
    }
    const data = mesh.data
    for (let k = 0; k < mesh.count * 8; k += 24) {
      const color = data[k + 7]!
      for (let i = 0; i < 3; i++) {
        const j = k + 8 * i,
          n = i * 4
        const p = view.project(data[j]!, data[j + 1]!, data[j + 2]!)
        q[n] = p[0]
        q[n + 1] = p[1]
        q[n + 2] = p[2]
        const light = -0.39 * data[j + 3]! + 0.79 * data[j + 4]! + 0.48 * data[j + 5]!
        q[n + 3] = 0.73 + 0.22 * light + 0.19 * Math.max(light, 0) + 0.11 * Math.max(0, light) ** 8
      }
      const ax = q[0]!,
        ay = q[1]!,
        bx = q[4]!,
        by = q[5]!,
        cx = q[8]!,
        cy = q[9]!
      const left = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
        right = Math.min(width - 1, Math.floor(Math.max(ax, bx, cx)))
      const top = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
        bottom = Math.min(height - 1, Math.floor(Math.max(ay, by, cy)))
      const denom = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
      if (Math.abs(denom) < 0.00001) continue
      for (let j = top; j <= bottom; j++)
        for (let i = left; i <= right; i++) {
          const u = ((by - cy) * (i - cx) + (cx - bx) * (j - cy)) / denom
          const v = ((cy - ay) * (i - cx) + (ax - cx) * (j - cy)) / denom
          const w = 1 - u - v
          if (u < 0 || v < 0 || w < 0) continue
          const idx = i + j * width
          const d = q[2]! * u + q[6]! * v + q[10]! * w
          if (depth[idx]! >= d) continue
          depth[idx] = d
          const l = q[3]! * u + q[7]! * v + q[11]! * w
          const wet = j > water,
            p = 4 * idx
          pixels[p] = (color >> 16) * l * (wet ? 0.46 : 1)
          pixels[p + 1] = ((color >> 8) & 255) * l * (wet ? 0.74 : 1) + (wet ? 30 : 0)
          pixels[p + 2] = (color & 255) * l + (wet ? 43 : 0)
          pixels[p + 3] = wet ? 215 : 255
        }
    }
    return pixels
  }
}
