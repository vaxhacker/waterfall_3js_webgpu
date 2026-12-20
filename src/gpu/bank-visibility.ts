import { Box3, Frustum, Matrix4, WebGPUCoordinateSystem } from 'three'
import type { Settings } from '../sim/settings'
import { linearProjection } from './scan-visibility'

// Consecutive triangles in a rock are usually close. Keep their original
// order, normals and vertex IDs, even with a wireframe or a depth fill.
const verticesPerBox = 128 * 3
const stride = 6
const margin = 0.025
// Skip longer runs on screen, where splitting can cost three draws.
// The light sees each split only once per shadow refresh.
const cameraRun = 20 * verticesPerBox
const shadowRun = 10 * verticesPerBox

// Bound only the fixed stone before the architectural range. Negative
// shades follow riverBank(), even when the material itself is ordinary.
// A zero-width record or a final partial block is always drawn.
export function bankBounds(vertices: Float32Array, end: number) {
  const n = Math.floor(end / verticesPerBox)
  const boxes = new Float32Array(n * stride)
  for (let i = 0; i < n; i++) {
    const start = i * verticesPerBox * 8
    let x0 = Infinity, y0 = Infinity, z0 = Infinity
    let x1 = -Infinity, y1 = -Infinity, z1 = -Infinity
    for (let j = start; j < start + verticesPerBox * 8; j += 8) {
      if (vertices[j + 6] !== 0 || vertices[j + 7]! < 0) {
        x0 = Infinity
        break
      }
      const x = vertices[j]!, y = vertices[j + 1]!, z = vertices[j + 2]!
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
  private readonly vp = new Matrix4()
  private readonly box = new Box3()
  private readonly frustum = new Frustum()
  private readonly hidden: number[] = []
  private source?: Float32Array
  constructor(private readonly mirror: boolean) {}

  project(bounds: Float32Array, s: Settings, vp: Matrix4) {
    if (!bounds.length || !linearProjection(s)) return
    const { box, frustum, hidden, mirror } = this
    if (this.source === bounds && this.vp.equals(vp)) return hidden
    this.source = bounds
    frustum.setFromProjectionMatrix(this.vp.copy(vp), WebGPUCoordinateSystem)
    hidden.length = 0
    let start = 0
    // The final iteration flushes an entirely invisible tail.
    for (let k = 0, end = 0; k <= bounds.length; k += stride, end += verticesPerBox) {
      if (k < bounds.length && bounds[k]! < bounds[k + 3]!) {
        box.min.fromArray(bounds, k)
        box.max.fromArray(bounds, k + 3)
        if (mirror) {
          if (box.max.y < 0) continue // rockFS discards submerged fragments
          box.min.y = -bounds[k + 4]!
          box.max.y = -bounds[k + 1]!
        }
        if (!frustum.intersectsBox(box)) continue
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
