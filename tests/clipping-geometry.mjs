import { Box3, Triangle, Vector3, WebGPUCoordinateSystem } from 'three'

const wet = .08
const clearance = .08 // metres of projected travel before clearing stone
const sources = ['curtain', 'left', 'right', 'inner', 'spring']
const round = n => Math.round(n * 1000) / 1000

// Cast from wet samples, not the camera. Bucket the samples rather than
// the million triangles in a landscape. Only the first crossing matters. If
// it faces into the ray the water is outside, even below a high overhang.
// Distant cliffs and the open back of the set must not change that answer.
const cell = n => Math.floor(n * 16)
const key = (i, j) => i + 4096 * j
class Rays {
  bins = new Map()
  constructor(samples, tilt) {
    this.samples = samples
    this.tilt = tilt
    const n = samples.length / 4
    this.inside = new Int8Array(n)
    this.out = new Float32Array(n).fill(Infinity)
    this.close = new Uint8Array(n)
    this.kind = new Array(n)
    this.left = this.bottom = Infinity
    this.right = this.top = -Infinity
    for (let k = 0; k < samples.length; k += 4) {
      if (samples[k+3] < wet) continue
      const x = cell(samples[k]), y = cell(samples[k+1] - tilt * samples[k+2])
      this.left = Math.min(this.left, x)
      this.right = Math.max(this.right, x)
      this.bottom = Math.min(this.bottom, y)
      this.top = Math.max(this.top, y)
      const id = key(x, y)
      const list = this.bins.get(id)
      if (list) list.push(k)
      else this.bins.set(id, [k])
    }
  }
  add(ax, ay, az, bx, by, bz, cx, cy, cz, kind) {
    const { tilt, samples } = this
    ay -= tilt * az
    by -= tilt * bz
    cy -= tilt * cz
    const ux = bx - ax, uy = by - ay, vx = cx - ax, vy = cy - ay
    const det = ux * vy - uy * vx
    if (Math.abs(det) < 1e-10) return
    const hi = Math.min(this.right, cell(Math.max(ax, bx, cx))), top = Math.min(this.top, cell(Math.max(ay, by, cy)))
    for (let j = Math.max(this.bottom, cell(Math.min(ay, by, cy))); j <= top; j++) {
      for (let i = Math.max(this.left, cell(Math.min(ax, bx, cx))); i <= hi; i++) {
        const list = this.bins.get(key(i, j))
        if (!list) continue
        for (const k of list) {
          const dx = samples[k] - ax, dy = samples[k+1] - tilt * samples[k+2] - ay
          const u = (dx * vy - dy * vx) / det
          if (u < 0 || u > 1) continue
          const v = (dy * ux - dx * uy) / det
          if (v < 0 || u + v > 1) continue
          const d = az + u * (bz - az) + v * (cz - az) - samples[k+2]
          const t = k / 4
          if (Math.abs(d) <= clearance) this.close[t] = 1
          if (d <= 0) continue
          if (d < this.out[t]) {
            this.inside[t] = Math.sign(det)
            this.out[t] = d
            this.kind[t] = kind
          }
        }
      }
    }
  }
}

// Require agreement from the front and from 45 degrees above. The measured
// distance is projected (z), not a shortest distance to the boundary.
export class Stone {
  constructor(data) {
    this.front = new Rays(data, 0)
    this.slope = new Rays(data, 1)
  }
  add(ax, ay, az, bx, by, bz, cx, cy, cz, kind) {
    this.front.add(ax, ay, az, bx, by, bz, cx, cy, cz, kind)
    this.slope.add(ax, ay, az, bx, by, bz, cx, cy, cz, kind)
  }
  touching(k) {
    return this.front.close[k / 4] || this.slope.close[k / 4]
  }
  depth(k) {
    const i = k / 4, { front, slope } = this
    return front.inside[i] > 0 && slope.inside[i] > 0 ? Math.min(front.out[i], slope.out[i]) : 0
  }
}

// Check the actual near rectangle, including the corners of a wide lens.
// A target hidden by a distant foreground rock need not clip the lens.
export function lens(camera) {
  const { near, projectionMatrixInverse, matrixWorldInverse, position } = camera
  const screen = new Box3()
  const z = camera.coordinateSystem === WebGPUCoordinateSystem ? 0 : -1
  for (const sign of [-1, 1])
    screen.expandByPoint(new Vector3(sign, sign, z).applyMatrix4(projectionMatrixInverse))
  screen.min.z = -near - .00001
  screen.max.z = -near + .00001
  const range = Math.max(screen.min.length(), screen.max.length())
  const local = new Triangle()
  const findings = new Set()
  return {
    position, range, findings,
    check(v, a, b, c, kind) {
      local.a.fromArray(v, a).applyMatrix4(matrixWorldInverse)
      local.b.fromArray(v, b).applyMatrix4(matrixWorldInverse)
      local.c.fromArray(v, c).applyMatrix4(matrixWorldInverse)
      if (screen.intersectsTriangle(local)) findings.add(kind)
    },
  }
}

// Transform indexed solids once per vertex. In the native pass their
// zero material and shade select just warp() in the landscape shader.
function indexedSolids(m, field, renderer) {
  const parts = []
  function instance(mesh, base, count, start, length, values, offset, kind) {
    const coords = new Float32Array(count * 8)
    const { vertices, indices } = mesh
    for (let i = 0; i < count; i++) {
      const k = (base + i) * 8
      for (let j = 0; j < 3; j++) {
        const t = offset + 4 * j
        coords[8 * i + j] = values[t] * vertices[k] + values[t+1] * vertices[k+1] + values[t+2] * vertices[k+2] + values[t+3]
      }
    }
    parts.push({ coords, indices, base, start, length, kind })
  }
  for (const draw of field.draws) if (!draw.plant) {
    const { base, count, start, length, first, instances } = draw
    for (let i = first; i < first + instances; i++)
      instance(m.fieldScans(), base, count, start, length, field.values, i * 16, 'scan')
  }
  const { stones, slideKey, slide } = renderer
  stones?.shapes.forEach((shape, i) => {
    const rock = m.rockMesh(m.rockShapes[shape])
    instance(rock, 0, rock.vertices.length / 8, 0, rock.indices.length, stones.places, i * 16, 'boulder')
  })
  if (slideKey) {
    const { vertices, indices } = slide.mesh
    const coords = new Float32Array(vertices.length)
    for (let k = 0; k < vertices.length; k += 8) {
      coords[k] = vertices[k]
      coords[k+1] = vertices[k+1]
      coords[k+2] = vertices[k+2]
    }
    parts.push({ coords, indices, base: 0, start: 0, length: indices.length, kind: 'slide' })
  }
  return parts
}

// Keep a single packed upload for the landscape, scans, boulders and
// slide. Never write the result back to a cached mesh.
export async function placeSolids(m, land, renderer, place) {
  const parts = indexedSolids(m, land.field, renderer)
  const size = land.solidCount * 8
  const packed = new Float32Array(size + parts.reduce((n, part) => n + part.coords.length, 0))
  packed.set(land.vertices.subarray(0, size))
  let at = size
  for (const part of parts) {
    packed.set(part.coords, at)
    at += part.coords.length
  }
  const placed = await place(packed)
  if (placed.length !== packed.length) throw Error('Unexpected number of placed vertices')
  at = size
  for (const part of parts) {
    part.coords = placed.subarray(at, at + part.coords.length)
    at += part.coords.length
  }
  return { vertices: placed.subarray(0, size), parts }
}

// Visit the same meshes that are drawn, including indexed scans in their
// instance transforms. The collision height field omits airborne boulders.
export function geometry(m, land, renderer, camera, waterSamples, placed) {
  const eye = lens(camera)
  const { position: p, range: r } = eye
  const stone = waterSamples && new Stone(waterSamples.data)
  function add(v, a, b, c, kind) {
    const ax = v[a], bx = v[b], cx = v[c]
    const left = Math.min(ax, bx, cx), right = Math.max(ax, bx, cx)
    const water = stone && cell(right) >= stone.front.left && cell(left) <= stone.front.right
    const near = right >= p.x - r && left <= p.x + r
    if (!near && !water) return
    const az = v[a + 2], bz = v[b + 2], cz = v[c + 2]
    const back = Math.min(az, bz, cz), front = Math.max(az, bz, cz)
    const ay = v[a + 1], by = v[b + 1], cy = v[c + 1]
    const top = Math.max(ay, by, cy), bottom = Math.min(ay, by, cy)
    if (near && back <= p.z + r && front >= p.z - r && top >= p.y - r && bottom <= p.y + r)
      eye.check(v, a, b, c, kind)
    if (water && front >= -7 && top >= -2.5)
      stone.add(ax, ay, az, bx, by, bz, cx, cy, cz, kind)
  }
  const vertices = placed?.vertices ?? land.vertices
  for (let i = 0; i < land.solidCount * 8; i += 24) {
    const material = vertices[i + 6]
    add(vertices, i, i + 8, i + 16, material === 0 || material === 4 ? 'bank' : 'structure')
  }
  for (const { coords, indices, base, start, length, kind } of placed?.parts ?? indexedSolids(m, land.field, renderer)) {
    for (let k = start; k < start + length; k += 3)
      add(coords, (indices[k] - base) * 8, (indices[k+1] - base) * 8, (indices[k+2] - base) * 8, kind)
  }
  if (waterSamples) {
    // Approximate the surface between wet cell centres only. Do not
    // bridge a split in a fall or connect the last row to the next jet.
    const { data, cols, rows, streams, stride } = waterSamples
    for (let j = 0; j < rows * streams; j++) {
      if (j % rows === rows - 1) continue
      for (let x = 0; x < cols - 1; x++) {
        const a = 4 * (j * stride + x), b = a + 4 * stride
        if (data[a+7] < wet || data[b+3] < wet) continue
        const kind = renderer.slideKey ? 'slide water' : sources[Math.floor(j / rows)]
        if (data[a+3] >= wet) eye.check(data, a, a+4, b, kind)
        if (data[b+7] >= wet) eye.check(data, a+4, b+4, b, kind)
      }
    }
  }
  return { stone, near: [...eye.findings] }
}

// A curtain can fold out over a shelf without entering the rock. Measure
// horizontal travel over a small vertical span near the pool. Both pairs
// of rows have to move across it, so one displaced sample cannot qualify.
function horizontalRun(data, first, end, step) {
  let bottom = data[end+1], top = bottom, longest = 0
  for (let start = end - step; start >= first; start -= step) {
    bottom = Math.min(bottom, data[start+1])
    top = Math.max(top, data[start+1])
    if (top - bottom > .22) break
    if (end - start < 3 * step) continue
    const a = Math.hypot(data[end-step] - data[start], data[end-step+2] - data[start+2])
    const b = Math.hypot(data[end] - data[start+step], data[end+2] - data[start+step+2])
    longest = Math.max(longest, Math.min(a, b))
  }
  return longest
}

// A source can lie in stone. Look for two wet rows of air first, then
// two deep rows, then two more rows of air before calling it a return.
// A stream that just lands on a shelf need never come out again.
export function traceWater(stone, { data, levels, cols, rows, streams, stride }, level, slide) {
  const results = []
  for (let source = 0; source < streams; source++) {
    let samples = 0, contacts = 0, buried = 0, lanes = 0, reappear = 0, max = 0, rise = 0, where, kind, climb
    let sideways = 0, bentLanes = 0
    for (let x = 0; x < cols; x++) {
      let landingStart, travel = 0
      let free = false, cut = false, buriedHere = false, emerged = false, run = 0, air = 0, low = Infinity
      for (let y = 0; y < rows; y++) {
        const i = 4 * ((source * rows + y) * stride + x)
        const px = data[i], py = data[i+1], pz = data[i+2]
        if (data[i+3] < wet || py < (levels?.[i / 4] ?? level) + .22) {
          run = air = 0
          free = buriedHere = false
          low = Infinity
          landingStart = undefined
          continue
        }
        samples++
        if (stone.touching(i)) contacts++
        const d = stone.depth(i)
        air = d ? 0 : air + 1
        if (air >= 2) {
          free = true
          if (buriedHere) emerged = true
        }
        if (!free) continue
        if (!slide && source === 0 && py <= level + 3.4) {
          landingStart ??= i
          travel = Math.max(travel, horizontalRun(data, landingStart, i, 4 * stride))
        } else landingStart = undefined
        if (py - low > rise) {
          rise = py - low
          climb = [px, py, pz].map(round)
        }
        low = Math.min(low, py)
        if (d < clearance) {
          run = 0
          continue
        }
        run++
        if (run < 2) continue
        if (!cut) lanes++
        cut = buriedHere = true
        buried += run === 2 ? 2 : 1
        // Include the first row of a sustained crossing in the maximum.
        const prev = i - 4 * stride
        const deep = run === 2 && stone.depth(prev) > d ? prev : i
        if (stone.depth(deep) > max) {
          max = stone.depth(deep)
          where = [data[deep], data[deep+1], data[deep+2]].map(round)
          kind = stone.slope.kind[deep / 4]
        }
      }
      sideways = Math.max(sideways, travel)
      if (travel > .6) bentLanes++
      if (emerged) reappear++
    }
    if (samples) results.push({ source: slide ? 'slide' : sources[source], cols, samples, contacts, buried, lanes, reappear,
      sideways: round(sideways), bentLanes, depth: round(max), rise: round(rise), where, kind, climb: rise > .2 ? climb : undefined })
  }
  return results
}

// Triage thresholds, not a verdict on how a shot looks. Keep every raw
// measurement so a much finer review needs no second render.
export function concerns(w) {
  const findings = []
  // A narrow strand can run deep through the bank while accounting for
  // very little of the sheet, particularly on a coarse grid.
  if (w.lanes >= 3 && (w.buried > .02 * w.samples || w.depth > .3)) {
    if (w.reappear >= 3) findings.push('reappears')
    else if (w.kind !== 'boulder') findings.push('buried')
  }
  if (w.rise > .25) findings.push('climbs')
  if (w.bentLanes >= 3 || (w.bentLanes >= 2 && w.bentLanes >= .04 * w.cols)) findings.push('runs sideways')
  return findings
}
