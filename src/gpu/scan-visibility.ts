import { Box3, Frustum, Matrix4, Vector3, WebGPUCoordinateSystem } from 'three'
import type { Settings } from '../sim/settings'
import type { populate, Scans } from './field'

type Placements = ReturnType<typeof populate>

// Shared local bounds for the ten indexed meshes, keyed by first index.
export function scanBoxes(scans: Scans) {
  const boxes = new Map<number, Box3>()
  const p = new Vector3()
  for (const { start, base, count } of scans.meshes) {
    const box = new Box3()
    for (let i = base; i < base + count; i++) box.expandByPoint(p.fromArray(scans.vertices, i * 8))
    boxes.set(start, box)
  }
  return boxes
}

// Use the actual float32 placements consumed by scanPoint. A sprout moves
// between its root and at most 1 + 0.51 * 0.5 times its full size.
export function placedBoxes(boxes: Map<number, Box3>, { draws, values }: Placements) {
  const bounds: Box3[] = []
  const root = new Vector3()
  const transform = new Matrix4()
  for (const { first, instances, start, plant } of draws) {
    const local = boxes.get(start)!
    for (let i = first; i < first + instances; i++) {
      // The buffer holds three affine rows and a material row.
      // Supply the homogeneous row before converting to column-major.
      transform.fromArray(values, i * 16)
      const m = transform.elements
      m[12] = m[13] = m[14] = 0
      m[15] = 1
      transform.transpose()
      const box = local.clone()
      if (plant) {
        box.min.multiplyScalar(1.26)
        box.max.multiplyScalar(1.26)
        box.expandByPoint(root)
      }
      // Give the shader margin at the frustum and mirror planes.
      bounds.push(box.applyMatrix4(transform).expandByScalar(0.02))
    }
  }
  return bounds
}

// Upper bound in each axis of windBend, including flutter, the last
// z oscillation, the local fan at peak speed and the fern multiplier.
function plantMargin(s: Settings) {
  const speed = Math.abs(s.wind)
  const scale = s.sway * (0.032 + speed * 0.033)
  const motion = 1.31 * (1 + s.gust) + 0.32 * s.flutter + 0.48 * speed + 0.18
  return (scale * motion + 0.025 * s.fanPower) * Math.max(1, s.fernFlex)
}

// warp() leaves the first two spaces alone. Other spaces, patterns
// and snapped vertices can move geometry across a clip plane.
export function linearProjection(s: Settings) {
  return (s.space === 'Gorge' || s.space === 'Orbit') && s.pattern === 'None' &&
    s.look !== 'PlayStation' && s.look !== 'SGI VRML' && s.look !== '80s CGI'
}

// Compact whole transforms in their original order. scanVS takes no
// instance_index and the blended fern edges reuse exactly the same list.
export class ScanView {
  readonly draws: Placements['draws']
  private readonly selected: Uint16Array
  private readonly packed: Float32Array
  private readonly frustum = new Frustum()
  private readonly test = new Box3()
  private readonly projection = new Matrix4()
  private previous?: { cull: boolean; mirror: boolean; margin: number; shrubs: number; foreground: number }

  constructor(
    private readonly source: Placements,
    private readonly bounds: Box3[],
  ) {
    this.draws = source.draws.map((d) => ({ ...d }))
    this.packed = new Float32Array(source.values.length)
    this.selected = new Uint16Array(source.values.length / 16)
  }

  update(s: Settings, vp: Matrix4, mirror: boolean) {
    const cull = linearProjection(s)
    const { draws, values } = this.source
    const { frustum, test, selected, packed } = this
    const margin = s.foliage && cull ? plantMargin(s) : 0
    const shrubs = s.foliage ? Math.fround(s.shrubs / 100) : -1
    const foreground = s.foliage ? Math.fround(s.foreground) : -1
    // The envelope includes every growth and wind phase, so a fixed
    // camera can reuse its list while the individual plants keep moving.
    const last = this.previous
    if (last && last.cull === cull && last.mirror === mirror &&
      last.margin === margin && last.shrubs === shrubs && last.foreground === foreground &&
      (!cull || this.projection.equals(vp))) return
    this.previous = { cull, mirror, margin, shrubs, foreground }
    if (cull) frustum.setFromProjectionMatrix(this.projection.copy(vp), WebGPUCoordinateSystem)
    let count = 0
    let changed = false
    for (let d = 0; d < draws.length; d++) {
      const { first, instances, plant } = draws[d]!
      const batch = this.draws[d]!
      batch.first = count
      for (let i = first; i < first + instances; i++) {
        const k = i * 16
        if (plant) {
          const density = values[k + 13]!
          if (!s.foliage || Math.abs(density) > (density < 0 ? foreground : shrubs)) continue
        }
        if (cull) {
          test.copy(this.bounds[i]!)
          if (plant) test.expandByScalar(margin)
          if (mirror) {
            // scanFS also discards everything strictly below water.
            if (test.max.y < 0) continue
            const y = test.max.y
            test.max.y = -test.min.y
            test.min.y = -y
          }
          if (!frustum.intersectsBox(test)) continue
        }
        if (selected[count] !== i + 1) {
          selected[count] = i + 1
          packed.set(values.subarray(k, k + 16), count * 16)
          changed = true
        }
        count++
      }
      batch.instances = count - batch.first
    }
    // Shortening a prefix changes draw counts alone. Keep the old tail
    // valid for when the camera returns to its previous position.
    if (changed) return packed.subarray(0, count * 16)
  }
}
