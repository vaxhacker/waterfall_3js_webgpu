import { Box3, Frustum, Matrix4, Vector3, WebGPUCoordinateSystem } from 'three'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { floodLimit } from '@waterfallsim/studio/scene/flood-memory'
import type { populate, Scans } from '@waterfallsim/studio/graphics/field'

export type Placements = ReturnType<typeof populate>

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
  const bounds = []
  const root = new Vector3()
  const half = new Vector3()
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
      // Keep the three half-axes. An axis-aligned world box can nearly
      // double the apparent size of a tilted slab along a clip plane.
      const center = box.getCenter(new Vector3()).applyMatrix4(transform)
      box.getSize(half).multiplyScalar(0.5)
      const x = new Vector3().setFromMatrixColumn(transform, 0).multiplyScalar(half.x)
      const y = new Vector3().setFromMatrixColumn(transform, 1).multiplyScalar(half.y)
      const z = new Vector3().setFromMatrixColumn(transform, 2).multiplyScalar(half.z)
      const height = Math.abs(x.y) + Math.abs(y.y) + Math.abs(z.y)
      bounds.push({ center, x, y, z, bottom: center.y - height, top: center.y + height })
    }
  }
  return bounds
}

type Bounds = ReturnType<typeof placedBoxes>[number]
const padding = 0.02
// A list also serves the next views, until a plane came this much nearer to a box, in metres.
const slack = 0.1

// Project the half-axes and the independent world-space wind allowance
// onto the plane normal. Only a whole box on the far side can be rejected.
function reaches(box: Bounds, n: Vector3, constant: number, margin: number) {
  const d = n.dot(box.center) + constant
  if (d >= 0) return true
  const radius = Math.abs(n.dot(box.x)) + Math.abs(n.dot(box.y)) + Math.abs(n.dot(box.z))
  return d + radius + margin * (Math.abs(n.x) + Math.abs(n.y) + Math.abs(n.z)) >= 0
}

// Upper bound in each axis of windBend, including flutter, the last
// z oscillation, the local fan at peak speed and the fern multiplier.
function plantMargin(s: Settings, previous?: number) {
  const speed = Math.abs(s.wind)
  const scale = s.sway * (0.032 + speed * 0.033)
  const motion = 1.31 * (1 + s.gust) + 0.32 * s.flutter + 0.48 * speed + 0.18
  const reach = (scale * motion + 0.025 * s.fanPower) * Math.max(1, s.fernFlex)
  // Keep the exact envelope for stills and steady wind. If a gust changes
  // it, round outward to the next 2.5 cm so nearby bends share one list.
  // The shader still gets the exact wind on every frame.
  if (previous === undefined || previous === reach) return reach
  return Math.ceil(reach * 40) / 40
}

// warp() leaves the first two spaces alone. Other spaces, patterns
// and snapped vertices can move geometry across a clip plane.
export function linearProjection(s: Settings) {
  return (
    (s.space === 'Gorge' || s.space === 'Orbit') &&
    s.pattern === 'None' &&
    s.look !== 'PlayStation' &&
    s.look !== 'SGI VRML' &&
    s.look !== '80s CGI'
  )
}

// A vertical move of the pool plane translates reflected points twice as far.
// Use a bound for the entire orbit and flood cycle to keep the view cacheable.
export function mirrorExtent(s: Settings) {
  return s.hardFloor ? 0 : 2 * (floodLimit(s) + (s.orreryEnabled ? s.orreryTide : 0))
}

type Batch = Placements['draws'][number]
export type ScanBatch = Batch & { level?: 'fine' | 'macro' | 'coarse' | undefined }

// Compact whole transforms in their original order. scanVS takes no
// instance_index and the blended fern edges reuse exactly the same list.
export class ScanView {
  readonly draws: Placements['draws']
  private readonly selected: Uint16Array
  private readonly packed: Float32Array
  private readonly frustum = new Frustum()
  private readonly horizontal = new Vector3()
  private readonly kept = new Frustum()
  private readonly reach = new Vector3()
  private previous?: {
    cull: boolean
    mirror: boolean
    margin: number
    shift: number
    shrubs: number
    foreground: number
  }

  constructor(
    private readonly source: Placements,
    private readonly bounds: Bounds[],
  ) {
    this.draws = source.draws.map(d => ({ ...d }))
    this.packed = new Float32Array(source.values.length)
    this.selected = new Uint16Array(source.values.length / 16)
    for (const { center, x, y, z } of bounds)
      for (const k of ['x', 'y', 'z'] as const)
        this.reach[k] = Math.max(
          this.reach[k],
          Math.abs(center[k]) + Math.abs(x[k]) + Math.abs(y[k]) + Math.abs(z[k]),
        )
  }

  fork() {
    return new ScanView(this.source, this.bounds)
  }

  /** Whatever the kept list hides is still outside the view. */
  private serves(vp: Matrix4, mirror: boolean, more: number) {
    const { frustum, kept, reach } = this
    frustum.setFromProjectionMatrix(vp, WebGPUCoordinateSystem)
    // clip() reflects world Y. Reflect each plane once instead of each box.
    if (mirror) for (const plane of frustum.planes) plane.normal.y *= -1
    return frustum.planes.every(({ normal: n, constant }, i) => {
      const { normal: m, constant: before } = kept.planes[i]!
      return (
        Math.abs(n.x - m.x) * (reach.x + more) +
          Math.abs(n.y - m.y) * (reach.y + more) +
          Math.abs(n.z - m.z) * (reach.z + more) +
          Math.abs(constant - before) <
        slack
      )
    })
  }

  private readonly projection = new Matrix4()
  private levels?: Uint8Array
  private runs: ScanBatch[] | undefined
  private lastScale = 0
  private lastPlants = 0
  private lastRocks = false

  /** Preserve instance order for blended edges. Only split runs at a
   * change of mesh. Clip W gives depth along the view, even with zoom. */
  detail(pixels: number, vegetation = 0, rocks = false) {
    if (this.runs && vegetation === this.lastPlants && rocks === this.lastRocks && pixels === this.lastScale)
      return this.runs
    this.lastScale = pixels
    this.lastPlants = vegetation
    this.lastRocks = rocks
    this.levels ??= new Uint8Array(this.selected.length)
    const levels = this.levels
    const e = this.projection.elements
    const candidates: { id: number; score: number; cost: number; plant: boolean }[] = []
    for (const d of this.draws) {
      for (let i = d.first; i < d.first + d.instances; i++) {
        const id = this.selected[i]! - 1
        const { center, x, y, z } = this.bounds[id]!
        const depth = e[3] * center.x + e[7] * center.y + e[11] * center.z + e[15]
        const radius = Math.sqrt(x.lengthSq() + y.lengthSq() + z.lengthSq())
        const size = (radius * pixels) / Math.max(0.01, depth)
        if (d.plant || rocks) {
          // Prefer the plants already refined near a threshold.
          const score = size * (levels[id]! >= 2 ? 1.15 : 1)
          if (score > (d.plant ? 175 : 360)) candidates.push({ id, score, cost: d.length, plant: d.plant })
          levels[id] = +(!d.plant && size < (levels[id] === 1 ? 68 : 56))
        } else levels[id] = +(size < (levels[id] === 1 ? 68 : 56))
      }
    }
    // Four children replace each triangle. Three extra triangles cost
    // exactly the original number of indices. Bound even a macro lens.
    let plants = 180000 + 360000 * vegetation,
      stone = 320000
    for (const { id, score, cost, plant } of candidates.sort((a, b) => b.score - a.score)) {
      if (plant) {
        if (cost > plants) continue
        // Two splits add fifteen triangles per original face.
        const macro = vegetation > 0 && score * vegetation > 480 && cost * 5 <= plants
        levels[id] = macro ? 3 : 2
        plants -= cost * (macro ? 5 : 1)
      } else if (cost <= stone) {
        levels[id] = 2
        stone -= cost
      }
    }
    const runs: ScanBatch[] = []
    for (const d of this.draws) {
      let run: ScanBatch | undefined
      for (let i = d.first; i < d.first + d.instances; i++) {
        const value = levels[this.selected[i]! - 1]
        const level = value === 3 ? 'macro' : value === 2 ? 'fine' : value === 1 ? 'coarse' : undefined
        if (run && run.level === level) run.instances++
        else {
          run = { ...d, first: i, instances: 1, level }
          runs.push(run)
        }
      }
    }
    this.runs = runs
    return runs
  }

  private visible(box: Bounds, mirror: boolean, margin: number) {
    if (mirror && box.top < -margin) return false
    for (const { normal, constant } of this.frustum.planes) {
      if (!reaches(box, normal, constant, margin)) return false
      // scanFS discards submerged fragments. If a bank crosses the
      // waterline, a hidden bottom corner alone cannot keep it visible.
      if (
        mirror &&
        box.bottom < margin &&
        normal.y < 0 &&
        !reaches(box, this.horizontal.copy(normal).setY(0), constant - normal.y * padding, margin)
      )
        return false
    }
    return true
  }

  update(s: Settings, vp: Matrix4 | undefined, mirror: boolean) {
    const cull = !!vp && linearProjection(s)
    const { draws, values } = this.source
    const { frustum, selected, packed } = this
    const margin = s.foliage && cull ? plantMargin(s, this.previous?.margin) : 0
    // Enclose the translated mirror frustum for the whole cycle. A static
    // camera keeps its cached list while the water rises or falls.
    const shift = cull && mirror ? mirrorExtent(s) : 0
    const shrubs = s.foliage ? Math.fround(s.shrubs / 100) : -1
    const foreground = s.foliage ? Math.fround(s.foreground) : -1
    // The envelope includes every growth and wind phase, so a fixed
    // camera can reuse its list while the individual plants keep moving.
    const last = this.previous
    const near = cull && this.serves(vp, mirror, padding + shift + margin)
    if (
      last &&
      last.cull === cull &&
      last.mirror === mirror &&
      last.margin === margin &&
      last.shift === shift &&
      last.shrubs === shrubs &&
      last.foreground === foreground &&
      (!cull || near)
    )
      return
    this.runs = undefined
    if (cull) this.projection.copy(vp)
    this.previous = { cull, mirror, margin, shift, shrubs, foreground }
    if (cull) {
      this.kept.copy(frustum)
      for (const plane of frustum.planes) plane.constant += slack
    }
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
        if (cull && !this.visible(this.bounds[i]!, mirror, padding + shift + (plant ? margin : 0))) continue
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
