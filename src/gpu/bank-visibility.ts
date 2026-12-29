import { Box3, Frustum, type Matrix4, Vector3, WebGPUCoordinateSystem } from 'three'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { overhangs } from '@waterfallsim/studio/graphics/lake-cliff'
import { linearProjection, mirrorExtent } from '@waterfallsim/studio/graphics/scan-visibility'

// Consecutive triangles in a rock are usually close. Keep their original
// order, normals and vertex IDs, even with a wireframe or a depth fill.
const verticesPerBox = 128 * 3
const stride = 6
const margin = 0.025
// A list also serves the next views, until a plane came this much nearer to a block, in metres.
const slack = 0.1
// Skip longer runs on screen, where splitting can cost three draws.
// The light sees each split only once per shadow refresh.
const cameraRun = 20 * verticesPerBox
const shadowRun = 10 * verticesPerBox
const depthRun = 12 * verticesPerBox

// A priming draw trades geometry for far fewer wet rock fragments. At
// small pixel counts, prime only the foreground or omit it altogether.
// The shaded draw always gets every visible triangle in its original order.
export function bankFill(q: number, pixels: number, solids: number, fov: number) {
  if (q) return 'full'
  if (pixels < 65536 || solids > 18 * pixels) return 'skip'
  // Through a narrow lens the distant bank can occupy the whole frame.
  return solids > 6 * pixels && fov >= 35 ? 'foreground' : 'full'
}

// Bound only the fixed stone before the architectural range. Negative
// shades follow riverBank(), even when the material itself is ordinary.
// A zero-width record or a final partial block is always drawn.
export function bankBounds(vertices: Float32Array, end: number) {
  const n = Math.floor(end / verticesPerBox)
  const boxes = new Float32Array(n * stride)
  for (let i = 0; i < n; i++) {
    const start = i * verticesPerBox * 8
    let x0 = Infinity,
      y0 = Infinity,
      z0 = Infinity
    let x1 = -Infinity,
      y1 = -Infinity,
      z1 = -Infinity
    for (let j = start; j < start + verticesPerBox * 8; j += 8) {
      if ((vertices[j + 6] !== 0 && !overhangs(vertices[j + 6]!)) || vertices[j + 7]! < 0) {
        x0 = Infinity
        break
      }
      const x = vertices[j]!,
        y = vertices[j + 1]!,
        z = vertices[j + 2]!
      x0 = Math.min(x0, x)
      y0 = Math.min(y0, y)
      z0 = Math.min(z0, z)
      x1 = Math.max(x1, x)
      y1 = Math.max(y1, y)
      z1 = Math.max(z1, z)
    }
    if (x0 > x1) continue
    const k = i * stride
    boxes[k] = x0 - margin
    boxes[k + 1] = y0 - margin
    boxes[k + 2] = z0 - margin
    boxes[k + 3] = x1 + margin
    boxes[k + 4] = y1 + margin
    boxes[k + 5] = z1 + margin
  }
  return boxes
}

// One list per camera. Small gaps stay in the draw to limit the CPU
// cost of skipping vertices. The light always receives the whole mesh.
export class BankView {
  private readonly kept = new Frustum()
  private readonly reach = new Vector3()
  private readonly box = new Box3()
  private readonly frustum = new Frustum()
  private readonly hidden: number[] = []
  private readonly near: number[] = []
  depthGaps: number[] | undefined
  private shift = 0
  private source?: Float32Array
  constructor(private readonly mirror: boolean) {}

  /** Whatever the kept list hides is still outside the view. */
  private serves() {
    const {
      reach: { x, y, z },
      shift,
    } = this
    return this.frustum.planes.every(({ normal: n, constant }, i) => {
      const { normal: m, constant: before } = this.kept.planes[i]!
      return (
        Math.abs(n.x - m.x) * x +
          Math.abs(n.y - m.y) * (y + shift) +
          Math.abs(n.z - m.z) * z +
          Math.abs(constant - before) <
        slack
      )
    })
  }

  project(bounds: Float32Array, s: Settings, vp: Matrix4, foreground = false) {
    if (!bounds.length || !linearProjection(s)) {
      this.depthGaps = undefined
      return
    }
    const { box, frustum, hidden, mirror, near } = this
    const depth = foreground ? near : hidden
    const shift = mirror ? mirrorExtent(s) : 0
    frustum.setFromProjectionMatrix(vp, WebGPUCoordinateSystem)
    if (this.shift === shift && this.source === bounds && this.depthGaps === depth && this.serves())
      return hidden
    if (this.source !== bounds) {
      const reach = this.reach.set(0, 0, 0)
      for (let k = 0; k < bounds.length; k += 3) {
        reach.x = Math.max(reach.x, Math.abs(bounds[k]!))
        reach.y = Math.max(reach.y, Math.abs(bounds[k + 1]!))
        reach.z = Math.max(reach.z, Math.abs(bounds[k + 2]!))
      }
    }
    this.shift = shift
    this.depthGaps = depth
    this.source = bounds
    this.kept.copy(frustum)
    for (const plane of frustum.planes) plane.constant += slack
    hidden.length = near.length = 0
    const e = vp.elements
    let start = 0,
      first = 0
    // The final iteration flushes an entirely invisible tail.
    for (let k = 0, end = 0; k <= bounds.length; k += stride, end += verticesPerBox) {
      let distant = false
      if (k < bounds.length && bounds[k]! < bounds[k + 3]!) {
        box.min.fromArray(bounds, k)
        box.max.fromArray(bounds, k + 3)
        if (mirror) {
          if (box.max.y < -0.5 * shift) continue // submerged for the entire cycle
          box.min.y = -bounds[k + 4]! - shift
          box.max.y = -bounds[k + 1]! + shift
        }
        if (!frustum.intersectsBox(box)) continue
        // Clip W grows into the scene. Prime blocks whose centers are on
        // the camera side of the pool center, with half a metre of overlap.
        // Distant blocks still participate in the ordinary material pass.
        if (foreground)
          distant =
            e[3] * (box.min.x + box.max.x) +
              e[7] * (box.min.y + box.max.y) +
              e[11] * (box.min.z + box.max.z) >
            1
      }
      if (foreground && !distant) {
        if (end - first >= depthRun) near.push(first, end)
        first = end + verticesPerBox
      }
      if (end - start >= cameraRun) hidden.push(start, end)
      start = end + verticesPerBox
    }
    return hidden
  }
}

// Fixed stone does not move with the river or with vegetation. Keep
// short groups in the moving pass rather than split it for a few faces.
export function fixedBanks(bounds: Float32Array) {
  const spans: number[] = []
  let start = 0
  for (let k = 0, end = 0; k <= bounds.length; k += stride, end += verticesPerBox) {
    if (k < bounds.length && bounds[k]! < bounds[k + 3]!) continue
    if (end - start >= shadowRun) spans.push(start, end)
    start = end + verticesPerBox
  }
  return spans
}
