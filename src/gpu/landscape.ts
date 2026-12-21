import { hasVines, creepers } from './creepers'
import { hasBranches, type BranchSite } from '../sim/branches'
import { branchField } from './branch-field'
import { branchMesh } from './branch-mesh'
import { bankPosition, bankScale, patchDensity, plantSite, riverGround } from './planting'
import { bankBlades } from './blades'
import { hempPlant } from './hemp'
import { placeTerrain } from './place-terrain'
import { outcrops } from './outcrops'
import { cavern } from './cavern'
import type { Terrain } from '../sim/terrain'
import { IcosahedronGeometry } from 'three'
import { station } from './station'
import { insetRelief } from './reliefs'
import { terraceArchitecture } from './terraces'
import { forgePit } from '../sim/forge'
import { foundryArchitecture } from './foundry'
import { machineExcavated } from '../sim/machines'
import { poolAxis } from '../sim/resort'
import { buriedBank, fitBank, poolSite } from './pool-site'
import { poolHall } from './liminal'
import { machineSculpture } from './machines'
import type { Finish } from './architecture'
import { gargoyle } from './mask'
import { waterfront } from './waterfront'
import { PIT } from '../sim/hearth'
import { regions, type Settings } from '../sim/settings'
import { LIP } from '../sim/dynamics'

interface Root {
  start: number
  end: number
  x: number
  y: number
  z: number
}

// Scour only the crowns of the two projecting buttresses. Follow the
// still-air axes and widths of freeOutlet(1/2) through the drop, with
// one grass footprint of clearance. Leave the shoulders and pool planted.
function outletCrown(x: number, y: number, z: number) {
  if (x < 0) {
    // The upper left jet meets the lower spring at the 2.64 m shelf.
    return y > 2.2 && z > -2.7 && z < -1 && Math.abs(x + 3.86 - 0.19 * (1 - y / 6.39)) < 0.78 / 2 + 0.08
  }
  return y > 0.78 && y < 1.79 && z > -2.6 && z < -0.5 && Math.abs(x - 1.63 - 0.19 * (1 - y / 6.32)) < 0.69 / 2 + 0.08
}

export function groundPlants(data: Float32Array, roots: Root[], terrain: Terrain, s?: Settings) {
  const stalks: Root[] = []
  const siteBounds = s && poolSite(s)
  const free = s && !s.riverEnabled && s.region !== 'Power station'
  let removed = 0,
    kept = 0,
    cursor = 0
  for (const root of roots) {
    const kind = Math.floor(data[root.start + 6]!)
    const species = kind === 10 ? 'hemp' : kind === 11 ? 'bamboo' : 'grass'
    const site = species === 'grass'
      ? plantSite(terrain, root.x, root.z, species, s, 1, undefined, siteBounds)
      : plantSite(terrain, root.x, root.z, species, s, 25, stalks, siteBounds)
    // Compact rejected blades out of the upload, including the shadow
    // pass. Preserve geometry between clumps and leave solid offsets intact.
    if (removed) data.copyWithin(cursor - removed, cursor, site ? root.end : root.start)
    cursor = root.end
    if (!site) {
      removed += root.end - root.start
      continue
    }
    root.start -= removed
    root.end -= removed
    roots[kept++] = root
    const dx = site.x - root.x
    const dz = site.z - root.z
    const base = site.y - 0.074
    const dy = base - root.y
    root.x += dx
    root.z += dz
    const scoured = free && kind === 8 && outletCrown(root.x, site.y, root.z)
    if (species !== 'grass') stalks.push(root)
    for (let i = root.start; i < root.end; i += 8) {
      const h = data[i + 1]! - root.y
      // Neighboring rushes can share a rooted tuft. Ease the correction
      // out along the blade so their tips keep the original irregular fan.
      const shift = kind === 8 ? Math.max(0, 1 - h * 2.4) : 1
      if (kind === 8 && h < 0.00001) {
        // The anchor is buried 74 mm. End the visible sheath 10 mm
        // inside the sampled face so it cannot hang under a thin ledge.
        data[i] = root.x + (data[i]! + dx - root.x) * 0.32
        data[i + 1] = site.y - 0.01
        data[i + 2] = root.z + (data[i + 2]! + dz - root.z) * 0.32
      } else {
        data[i] = data[i]! + dx * shift
        data[i + 1] = data[i + 1]! + dy
        data[i + 2] = data[i + 2]! + dz * shift
      }
      if (kind === 10 || kind === 11) {
        data[i + 3] = root.x
        data[i + 4] = base
        data[i + 5] = root.z
      } else {
        // Bit 23 is free above the blade station. Mark the entire group,
        // including seed heads, so the outlet switch never rebuilds land.
        if (scoured) data[i + 7] = data[i + 7]! + 8388608
        // Carry the bend weight in the length of each blade normal.
        // Its direction is restored in the vertex shader. This keeps the
        // position / normal / material stride shared with the rock mesh.
        const weight = 1 + Math.min(1, Math.max(0, (h - 0.06) * 0.96))
        for (let j = 3; j <= 5; j++) data[i + j] = data[i + j]! * weight
      }
    }
    root.y = base
  }
  if (removed) data.copyWithin(cursor - removed, cursor)
  roots.length = kept
  return data.subarray(0, data.length - removed)
}

type Vertex = [number, number, number]
const TAU = 2 * Math.PI
const up: Vertex = [0, 1, 0]
const power = (n: number, k: number) => Math.sign(n) * Math.abs(n) ** k

// IcosahedronGeometry repeats each point for every incident face. Distort a
// point once per rock, then emit the original corners for flat face normals.
function rockTemplate(detail: number) {
  const positions = new IcosahedronGeometry(1, detail).getAttribute('position')
  const points: Vertex[] = []
  const indices = new Uint16Array(positions.count)
  const seen = new Map<string, number>()
  for (let i = 0; i < positions.count; i++) {
    const point: Vertex = [positions.getX(i), positions.getY(i), positions.getZ(i)]
    const key = point.join(',')
    let index = seen.get(key)
    if (index === undefined) {
      index = points.push(point) - 1
      seen.set(key, index)
    }
    indices[i] = index
  }
  // The same three waves fracture every stone with a different phase s.
  // Expand sin(a+s) cos(b+s) into (sin(a-b) + sin(a+b+2s)) / 2.
  // Cache the coefficients of 1, cos(s), sin(s), cos(2s), sin(2s) so
  // only the phase terms need evaluating for a new stone.
  const waves = points.map(([x, y, z]) => {
    const a = 5 * x + 3 * y, b = 4 * z
    const c = 9 * y + 8 * z + 5 * x, d = 20 * x - 12 * y
    return [
      0.04 * Math.sin(a - b),
      0.05 * Math.sin(c) + 0.025 * Math.cos(d),
      0.05 * Math.cos(c) - 0.025 * Math.sin(d),
      0.04 * Math.sin(a + b),
      0.04 * Math.cos(a + b),
    ] as const
  })
  // Exponents are fixed by the small set of rock styles below. Keep the
  // unscaled coordinates in double precision until the final vertex write.
  return { points, indices, waves, shapes: new Map<number, Vertex[]>() }
}
// A continuous projection normal stops triplanar color and moss from
// changing at every triangle. Keep the face normal for cut stone, vines
// and the illustrated modes. Two 6-bit octahedral coordinates and 12 bits
// of shade share one exact float32 integer in the existing vertex format.
function rockFinish(x: number, y: number, z: number, tone: number) {
  const scale = 1 / (Math.abs(x) + Math.abs(y) + Math.abs(z))
  const u = z >= 0 ? x * scale : (1 - Math.abs(y) * scale) * (x < 0 ? -1 : 1)
  const v = z >= 0 ? y * scale : (1 - Math.abs(x) * scale) * (y < 0 ? -1 : 1)
  return (Math.round((1 + v) * 31.5) << 18) | (Math.round((1 + u) * 31.5) << 12) | tone
}
const templates = new Map<number, ReturnType<typeof rockTemplate>>()

// The static scene is batched by visibility so the same vertices feed the
// sunlight, reflected-camera and main-camera passes.
export function landscape(s: Settings, preview = false, scratch?: Float32Array) {
  const ordinary = s.space === 'Gorge'
  const area = regions.indexOf(s.region)
  const roots: Root[] = []
  const dryFlat = area === 10 && s.flow === 0
  const open = area >= 6 || area === 1 || area === 3 || area === 4
  // Keep the original stream for seed zero. An independent seed in populate()
  // places the scanned rocks and plants, even when preview tessellation changes.
  const variant = Math.round(s.terrainSeed)
  let seed = 736 + area * 16493 + Math.imul(variant, 0x9e3779b1)
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  // Preview buffers are reused after synchronous GPU upload. Grow on demand
  // for densely planted or highly tessellated scenes.
  // Keep two typical full meshes in the 160 MiB cache even on a browser
  // without workers. Packed worker replies only retain the used vertices.
  const channel = s.cityBasin > 0 || s.citySluice > 0
  const capacity = channel && !s.foliage ? 1 : preview ? (s.foliage ? 6 : 4) : s.foliage ? 19 : 14
  let data = scratch ?? new Float32Array(capacity * 1024 * 1024)
  let cursor = 0
  let onRiver = false
  const site = poolSite(s)
  const resort = site?.pool
  const cutBank = channel || machineExcavated(s)
  const scaleAt = (z: number) => bankScale(s.opening, s.bankStart, z)
  const forgeSize = s.oreForge
  const details = preview ? [0, 1, 2, 3] : [1, 2, 4, 7]
  const deformed: Vertex[] = []
  const finish: number[] = []
  let hempAnchor: Vertex = [0, 0, 0]
  function reserve(size: number) {
    if (cursor + size <= data.length) return
    const larger = new Float32Array(Math.max(cursor + size, data.length * 2))
    larger.set(data)
    data = larger
  }
  function emit(v: Vertex, nx: number, ny: number, nz: number, mat: number, tone: number) {
    data[cursor++] = v[0]
    data[cursor++] = v[1]
    data[cursor++] = v[2]
    data[cursor++] = nx
    data[cursor++] = ny
    data[cursor++] = nz
    data[cursor++] = mat
    data[cursor++] = tone
  }
  // Calculate a face normal once, and keep each corner's own finish.
  function flat(v: Vertex, w: Vertex, u: Vertex, mat: number, a: number, b: number, c: number) {
    const x = w[0] - v[0], y = w[1] - v[1], z = w[2] - v[2]
    const dx = u[0] - v[0], dy = u[1] - v[1], dz = u[2] - v[2]
    const nx = y * dz - z * dy, ny = z * dx - x * dz, nz = x * dy - y * dx
    const scale = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1)
    emit(v, nx * scale, ny * scale, nz * scale, mat, a)
    emit(w, nx * scale, ny * scale, nz * scale, mat, b)
    emit(u, nx * scale, ny * scale, nz * scale, mat, c)
  }
  function tri(
    v: Vertex,
    w: Vertex,
    u: Vertex,
    mat: number,
    shade: Finish,
    normal?: Vertex,
    nw?: Vertex,
    nu?: Vertex,
  ) {
    reserve(24)
    // The moving channel sits on a fixed rock foundation. Keep its
    // reference mesh out of the pool raster, and mark it for riverBank().
    if (onRiver && mat === 0) mat = 0.01
    const direction = onRiver ? -1 : 1
    const a = direction * (typeof shade === 'number' ? shade : shade[0])
    const b = direction * (typeof shade === 'number' ? shade : shade[1])
    const c = direction * (typeof shade === 'number' ? shade : shade[2])
    if (mat >= 10 && mat < 11) normal = hempAnchor
    if (!normal) return flat(v, w, u, mat, a, b, c)
    // Optional smooth normals allow curved ornaments to share the static
    // batch without changing the original flat shading of cut stone.
    nw ??= normal
    nu ??= nw
    emit(v, normal[0], normal[1], normal[2], mat, a)
    emit(w, nw[0], nw[1], nw[2], mat, b)
    emit(u, nu[0], nu[1], nu[2], mat, c)
  }
  function rock(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    k = 0.55,
    mat = 0,
    tilt = (rand() - 0.5) * 0.6,
    support?: 'foundation' | 'sill' | 'abutment',
  ) {
    if (dryFlat && y > 1.4 && z < 0) return
    if (mat === 4) return
    if (mat === 5 && ordinary) return
    if (!support && mat === 0 && Math.abs(x) > 3.1 && z > -2 && z < 10.5 && y > 0.8 && y < 4 && rx < 2.1)
      return
    if (mat === 0 && z > 2 && Math.abs(x) < 4.15 && y < 0.32 && y >= -0.12) return
    const s = rand() * 9
    // As on the upstream strip, a negative shade registers these rocks
    // with riverBank() for a curved crest. Their bases still block the pool.
    const shade = (0.56 + 0.72 * rand()) * (support === 'sill' || support === 'abutment' ? -1 : 1)
    // Still consume the random stream for any upstream rocks that follow.
    if (cutBank && !onRiver) return
    const local = site && !onRiver
    if (local && buriedBank(site, x, z, rx, ry, rz, tilt, scaleAt)) return
    // The forge is cut into the banks. Keep the river shelf and lip
    // supports but clear loose stone from the wheel pit and furnace.
    if (forgeSize && !onRiver && forgePit(forgeSize, x, z)) return
    const avg = Math.cbrt(rx * ry * rz)
    const detail = details[avg < 0.19 ? 0 : avg < 0.6 ? 1 : avg < 1.4 ? 2 : 3]!
    let template = templates.get(detail)
    if (!template) {
      template = rockTemplate(detail)
      templates.set(detail, template)
    }
    const { points, indices, shapes, waves } = template
    let shape = shapes.get(k)
    if (!shape) {
      shape = points.map(([x, y, z]) => [power(x, k), power(y, k), power(z, k)])
      shapes.set(k, shape)
    }
    const ca = Math.cos(tilt),
      sa = Math.sin(tilt)
    const smooth = mat === 0 && !onRiver && !support && detail >= 2
    const tone = Math.round(shade * 2048)
    const cs = Math.cos(s), ss = Math.sin(s), cs2 = Math.cos(2 * s), ss2 = Math.sin(2 * s)
    for (let i = 0; i < points.length; i++) {
      const [dx, dy, dz] = points[i]!
      const w = waves[i]!
      const noise = w[0] + w[1] * cs + w[2] * ss + w[3] * cs2 + w[4] * ss2
      const l = 1 + noise
      const X = rx * shape[i]![0] * l,
        Y = ry * shape[i]![1] * l,
        Z = rz * shape[i]![2] * l
      deformed[i] ??= [0, 0, 0]
      const p = deformed[i]!
      p[0] = x + ca * X + sa * Y
      p[1] = y + ca * Y - sa * X
      p[2] = z + Z + X * 0.09
      if (smooth) {
        // Gradient of the unbroken superellipsoid, inverse-transposed
        // through the same shear and tilt as its weathered surface.
        const nz = Z ? (dz * dz) / Z : 0
        const nx = (X ? (dx * dx) / X : 0) - 0.09 * nz
        const ny = Y ? (dy * dy) / Y : 0
        finish[i] = rockFinish(ca * nx + sa * ny, ca * ny - sa * nx, nz, tone)
      }
      if (support === 'sill') {
        // Wear a continuous channel into the overlapping cap stones.
        // Leave the underside fractured and the leading edge irregular.
        // The water at 6.48 m overlaps the rock by a few centimetres.
        const f = Math.max(0, Math.min(1, (dy + 0.14) / 0.55))
        const t = f * f * (3 - 2 * f)
        const wear = 0.017 * Math.sin(8 * x + 6 * p[2]) + 0.011 * Math.sin(5 * p[0] - 2.1 * p[2])
        const flank = Math.max(0, Math.min(1, Math.abs(p[0] + 0.72) - 2.18))
        const shoulder = flank * Math.max(0, 0.063 + 0.087 * Math.sin(2.2 * p[0] + s) + noise)
        const edge = z + 1.82 * shape[i]![2] + 0.03 * X + 0.046 * Math.sin(5 * p[0] + s) + 0.67 * shoulder
        // The short feed in falls.wgsl starts inside this low ridge.
        // Round the approach and stagger the spring line across the bed.
        const retreat =
          -edge - 3.91 + 0.287 * Math.sin(2.86 * p[0]) +
          0.172 * Math.cos(4.8 * p[0] + s) + 0.173 * Math.min(1, Math.abs(p[0] + 0.72))
        const bank = Math.max(0, Math.min(1, retreat / 0.97))
        const rise = 0.283 + 0.09 * Math.sin(3 * x + p[2]) + 0.164 * Math.cos(1.97 * p[0] + s) + 0.63 * noise
        const ridge = bank * bank * (3 - 2 * bank) * Math.max(0.103, rise)
        const top = LIP + wear + 0.025 * (dy - 1) + shoulder + ridge
        p[1] += (top - p[1]) * t
        p[2] += (edge - p[2]) * t
      }
    }
    if (local && !fitBank(site, deformed, points.length, scaleAt)) return
    reserve(indices.length * 8)
    const material = onRiver && mat === 0 ? 0.01 : mat
    const tint = onRiver ? -shade : shade
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i]!, b = indices[i + 1]!, c = indices[i + 2]!
      flat(deformed[a]!, deformed[b]!, deformed[c]!, material,
        smooth ? finish[a]! : tint, smooth ? finish[b]! : tint, smooth ? finish[c]! : tint)
    }
  }
  tri([-40, -s.depth, -40], [-40, -s.depth, 54], [40, -s.depth, 54], 0, 1, up)
  tri([-40, -s.depth, -40], [40, -s.depth, 54], [40, -s.depth, -40], 0, 1, up)
  // Close the simulation perimeter with sloping ground and a distant ridge.
  const phase = variant * Math.PI * (3 - Math.sqrt(5))
  function ridge(angle: number, j: number): Vertex {
    const rx = s.basin * 0.5 * (0.73 + j * 0.064) + Math.max(0, j - 6) ** 1.34
    const x = Math.sin(angle) * rx,
      z = Math.cos(angle) * rx + (s.basin - 24) * 0.5
    if (site && Math.abs(x - poolAxis) < site.width + 1.2 &&
        z > site.start - 1.2 && z < site.end + 1.2)
      return [x, -s.depth - 0.02, z]
    const fold =
      Math.sin(0.43 * x + 0.19 * z + phase) +
      Math.cos(0.52 * z - 0.17 * x) +
      Math.sin(0.25 * x + Math.cos(0.78 * z))
    const scree = 0.24 * Math.sin(2.56 * x + 0.92 * z) * Math.cos(z * 2.45)
    const ridges =
      0.62 * Math.sin(0.16 * x + Math.cos(0.11 * z) + phase) + 0.36 * Math.cos(0.26 * z + 0.2 * x - phase)
    const rise = Math.max(0, j - 5) * (s.cityTowers > 0 ? Math.max(0, 1 - s.cityLift / 9) : 1)
    // Keep the original submerged shelf. Above the strand, broad strata
    // split into gullies, with softer dune crests in the pyramid valley.
    const shelf = Math.min(1.2, (j - 2.35) * 0.88) + fold * 0.31 + scree
    const spur = Math.abs(Math.sin(x * 0.54 + z * 0.18 + 0.69 * fold))
    const cliff = rise * (0.54 + ridges * 0.35 + 0.073 * spur)
    const terrace = Math.sin(4.3 * cliff + 0.49 * fold) * 0.14
    const dune = rise * (0.29 + ridges * 0.19) + 0.38 * Math.sin(0.59 * x + 0.26 * z + ridges)
    const escarpment = rise * (0.58 + 0.21 * ridges) + 0.43 * fold
    const benches = 2.6 * Math.floor(escarpment / 2.6) + 0.24 * (escarpment % 2.6)
    const relief =
      area === 13 ? benches + spur * 0.22 : area === 11 ? dune : cliff + terrace + (spur - 0.5) * 0.83
    const y = j === 0 ? -s.depth - 0.02 : shelf + relief * Math.min(1, rise * 0.33)
    return [x, y, z]
  }
  const sectors = preview ? 156 : 336
  const ridgeColumn = (i: number) => Array.from({ length: 27 }, (_, j) => ridge((TAU * i) / sectors, j))
  // Both city basins supply their own perimeter beyond the channel.
  if (!channel) {
    let left = ridgeColumn(0)
    for (let i = 1; i <= sectors; i++) {
      const right = ridgeColumn(i)
      for (let j = 1; j < right.length; j++) {
        tri(left[j - 1]!, left[j]!, right[j]!, 0, 0.8)
        tri(right[j]!, right[j - 1]!, left[j - 1]!, 0, 0.8)
      }
      left = right
    }
  }
  // The station feeds the new pool too. Keep it upstream of the cut,
  // and outside the opening transform, as for all rigid machinery.
  if (resort && !resort.indoor && !channel && s.region === 'Power station') station(s, tri)
  const bankStart = s.cityBasin > 0 ? 0 : cursor
  // Fractured ledges and the river shelf.
  for (let i = 0; i < 10; i++) {
    const x = -6.4 + i * 1.17
    const bed = s.riverEnabled ? 0.96 : 0
    // Recess the natural lip behind the concrete gate faces.
    const recess = s.region === 'Power station' ? 2 : 0
    const support = !s.riverEnabled && !recess
    rock(
      x,
      2.45 - bed,
      -5.7 - recess,
      1.35,
      3.26 + rand() * 0.38,
      2.25,
      0.31,
      0,
      0.04,
      support ? 'abutment' : undefined,
    )
    rock(
      x,
      LIP - 0.75 - bed - rand() * 0.23,
      -4.86 - recess,
      1.05,
      0.75,
      1.62,
      0.44,
      0,
      0.07,
      support ? 'sill' : undefined,
    )
  }
  for (let i = 0; i < 28; i++) {
    const x = rand() * 12 - 6.8
    const z = -2.95 - rand() * 0.65
    rock(x, rand() * 1.1 - 0.3, z, 0.55 + rand(), 0.55 + rand() * 1.25, 0.35 + rand() * 0.65)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 54; i++) {
      const z = rand() * 25 - 12
      const x = side * (6.4 + rand() * 4.5 + Math.sin(z * 0.56) * 1.1) - 0.6
      const h = (z < 0 ? 6.2 : 2.2) + rand() * 5 + Math.max(0, -z * 0.37)
      const slope = open ? Math.max(0.12, 0.45 - 0.04 * z) : area === 5 ? 0.6 : 1
      const peak = s.rockHeight * (area >= 6 ? 1.4 + 2.1 * rand() : area === 4 ? 2 + rand() * 12 : slope * h)
      const radius = s.rockWidth * (area === 4 ? 0.56 : 1 + rand() * 1.8)
      const lane = x * (open ? 1.2 : 1) + (s.riverEnabled && z < -2 ? 3.2 * side : 0)
      rock(
        lane,
        peak / 2 - 1,
        z,
        radius,
        peak / 2 + 1,
        area === 4 ? 0.72 : 1.2 + rand(),
        area === 4 ? 0.28 : 0.42,
        0,
        (rand() - 0.5) * 0.28 + s.rockTilt * side * 0.45,
      )
    }
    for (let i = 0; i < 78; i++) {
      const z = rand() * 15 - 4
      const x = side * (4.8 + rand() * 2.4 + Math.sin(z * 0.67) * 0.8) - 0.55
      const r = rand() * 1.6 + 0.22
      const h = rand() * r * 1.35
      rock(x, h * 0.34 - 0.13, z, r, h, r * 0.86)
    }
    for (let i = 0; i < 95; i++) {
      const z = rand() * 12 - 2
      const x = side * (3 + rand() * 2 + Math.sin(z * 0.7)) - 0.6
      const r = rand() ** 3 * 0.56 + 0.06
      rock(x, -0.08, z, r, r * 0.72, r * 0.87, 0.69)
    }
  }
  for (let i = 0; i < 280; i++) {
    const r = 0.1 + rand() ** 2 * 0.58
    rock(rand() * 13 - 7, -s.depth + 0.24 + rand() * 0.44, rand() * 15 - 3, r, r * 0.85, r, 0.78)
  }
  // A lower buttress splits the curtain on the left.
  rock(-4.05, 1.05, -2.37, 1.38, 1.86, 1.1, 0.53)
  rock(2.15, 0.32, -1.72, 0.96, 1.07, 1.12, 0.62)
  rock(-3.8, 0.05, 6.7, 1.44, 0.76, 1.32)
  rock(3.35, 0.02, 5.95, 1.64, 0.91, 1.42)
  rock(-2.72, -0.1, 6.32, 0.65, 0.47, 0.65)
  rock(s.region === 'Cavern' ? 3.62 : 1.6, s.region === 'Cavern' ? -0.48 : -0.09, 4.23, 0.73, 0.45, 0.54)

  for (let i = 0; i < 50; i++) {
    const t = (TAU * i) / 50,
      d = 32 + rand() * 24
    const h = 8 + rand() * 12 + Math.sin(t * 6) * 6
    rock(Math.cos(t) * d, h * 0.23, Math.sin(t) * d, 9, h * 0.8, 10, 0.83, 4)
  }
  for (let i = 0; i < 25; i++) {
    const r = rand() * 1.3 + 0.2
    rock(rand() * 25 - 12, 7 + rand() * 6, rand() * 18 - 12, r, r * 0.83, r, 0.6, 5)
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 60; j++) {
      const z = rand() * 9.2 - 7.5
      const x = side * (4.83 + rand() * 1.86) - 0.77
      const r = 0.35 + rand() * 1.14
      const y = rand() * (open ? 2.4 : 6.95)
      rock(x, y, z, r, 0.48 + rand(), r * 1.17, 0.5, 0, side * (rand() - 0.22))
    }
  }
  // Seat the fixed cap stones below the moving river bed on seeded banks.
  // The engineered sill replaces their exposed faces at the station.
  const bedOffset = variant && s.riverEnabled ? 0.95 : 0
  const inset = s.region === 'Power station' ? 1.24 : 0
  // Bury the two projecting teeth in the shelf. Give the smaller stone a
  // continuous root below the sheet so its dry peak cannot look suspended
  // through clear water. Match the high ribs of sillGroove in channel.wgsl.
  const tooth = !s.riverEnabled && !inset ? 'abutment' : undefined
  rock(1.08, 4.86 - bedOffset - inset, -3.34 - inset, 0.65, 1.55, 0.54, 0.47, 0, undefined, tooth)
  rock(-1.64, 5.99 - bedOffset - inset, -3.46 - inset, 0.42, 0.53, 0.49, 0.58, 0, undefined, tooth)
  // Tie the left buttress into the bank and the bed. An isolated cap here
  // appears suspended when the thaw opens the neighboring ribbon.
  rock(-3.84, 0.96, -3.03, 0.74, 1.93, 0.81, 0.48)
  if (s.region === 'Redwall canyon') {
    // Nested sandstone abutments with stepped caps. The lowest course
    // penetrates the bed. Subsequent courses overlap along the entire wall.
    for (const sign of [-1, 1]) {
      for (let column = 0; column < 12; column++) {
        const z = -13 + column * 2.57
        const x = sign * (7.12 + 1.26 * Math.sin(column * 1.75 + sign) + Math.max(z, 0) * 0.49)
        const top = Math.max(
          2,
          Math.round(s.rockHeight * (7 + Math.sin(3.5 + sign * column * 1.09) * 2 - Math.max(z, 0) * 0.36)),
        )
        for (let layer = 0; layer < top; layer++) {
          const width = (2.26 - (1.12 * layer) / top) * s.rockWidth
          rock(
            x + sign * (0.18 * layer + s.rockTilt),
            layer * 1.28 - 0.34,
            z,
            width,
            1.11,
            2.27,
            0.42,
            0,
            0.037 * sign,
            'foundation',
          )
        }
      }
    }
  }
  // The fixed cavern, bridge and cliff assemblies occupy the intake.
  if (!site && !cutBank) {
    placeTerrain(s, tri, preview)
    outcrops(s, tri, preview)
    cavern(s, tri, preview)
  }
  if (area === 3) {
    for (let i = 0; i < 95; i++) {
      const u = (i / 94) * Math.PI
      const h = 8
      const z = rand() * 2 - 2
      rock(
        -0.78 + Math.cos(u) * 6.8,
        Math.sin(u) * h + 1.35,
        z,
        0.8 + rand() * 1.8,
        0.68 + rand() * 1.35,
        1 + rand(),
        0.48,
        6,
      )
    }
  }
  // Outside the original channel extend the banks and close the far end.
  for (let z = 10.7; z < s.basin - 10; z += 1.36) {
    for (const side of [-1, 1]) {
      const width = 4.7 + 0.75 * Math.sin(z * 0.78)
      rock(side * width, -0.27, z, 1.45, 0.66 + rand() * 0.8, 1.62, 0.58)
      rock(side * (width + 2.2), 0.01, z, 2.6, 1.44 + rand() * 1.3, 2.55, 0.59)
    }
  }
  for (let i = -5; i <= 5; i++)
    rock(i * 1.25, -0.35, s.basin - 12.5 + rand(), 1.7, 1.16 + rand() * 0.82, 1.5, 0.59)
  // Only natural banks stretch across the opening. A radius test around
  // the campfire used to leave one corner of a column fixed while the
  // other three moved several metres. Keep complete structures together.
  const rigidStart = cursor
  if (s.altar) {
    // The cut stone sits on a fractured outcrop. Bedrock continues below
    // the pool floor and the ledges above it split the current to both sides.
    const savedSeed = seed
    const cx = -0.52,
      cz = 3.14
    rock(cx, -0.42, cz, 1.59, 0.67, 1.25, 0.36, 0, -0.024)
    for (let i = 0; i < 17; i++) {
      const angle = (TAU * (i + rand() * 0.5)) / 17
      const r = 0.23 + rand() * 0.37
      const x = cx + Math.cos(angle) * 1.46
      const z = cz + Math.sin(angle) * 1.21
      rock(x, -0.23, z, r, 0.31 + rand() * 0.23, r * 0.86, 0.42)
      rock(x + 0.24 * Math.cos(angle), -0.17, z + 0.24 * Math.sin(angle), 0.19, 0.22, 0.26)
    }
    seed = savedSeed
    // Clipped corners, a bevel around the coping, and inset courses.
    const slab = (x: number, z: number, w: number, d: number, y: number, top: number) => {
      const cut = Math.min(0.12, w * 0.32)
      const bevel = Math.min(cut * 0.32, (top - y) * 0.2)
      function rim(height: number, inset: number): Vertex[] {
        const u = w - inset,
          v = d - inset
        return [
          [x - u + cut, height, z + v],
          [x + u - cut, height, z + v],
          [x + u, height, z + v - cut],
          [x + u, height, z - v + cut],
          [x + u - cut, height, z - v],
          [x - u + cut, height, z - v],
          [x - u, height, z - v + cut],
          [x - u, height, z + v - cut],
        ]
      }
      const base = rim(y, 0),
        edge = rim(top - bevel, 0),
        cap = rim(top, bevel)
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8
        tri(base[i]!, base[j]!, edge[j]!, 4, 0.67)
        tri(base[i]!, edge[j]!, edge[i]!, 4, 0.67)
        tri(edge[i]!, edge[j]!, cap[j]!, 4, 0.88)
        tri(edge[i]!, cap[j]!, cap[i]!, 4, 0.88)
        tri([x, top, z], cap[i]!, cap[j]!, 4, 0.92)
        tri([x, y, z], base[j]!, base[i]!, 4, 0.56)
      }
    }
    slab(cx, cz, 1.34, 0.94, -s.depth - 0.2, 0.28)
    slab(cx, cz, 1.21, 0.81, 0.28, 0.41)
    slab(cx, cz, 1.03, 0.6, 0.41, 1.33)
    slab(cx, cz, 1.11, 0.66, 1.33, 1.4)
    slab(cx, cz, 1.22, 0.74, 1.4, 1.56)
    for (const side of [-1, 1]) {
      const x = cx + side * 1.18
      slab(x, 2.56, 0.13, 0.14, 0.26, 1.96)
      slab(x, 2.56, 0.16, 0.17, 1.96, 2.05)
    }
  }
  const groveSeed = seed
  if (s.fire) {
    rock(PIT.x, -0.24, PIT.z, 1.12, 0.69, 1, 0.38, 0, 0)
    for (let i = 0; i < 13; i++) {
      const a = (TAU * i) / 13
      rock(PIT.x + Math.cos(a) * 0.65, 0.49, PIT.z + Math.sin(a) * 0.65, 0.23, 0.17, 0.2, 0.68)
    }
  }
  seed = groveSeed
  if (!resort && s.region === 'Power station') {
    station(s, tri)
    // The retaining walls terminate in the exposed shoulders of the valley.
    for (const side of [-1, 1]) {
      rock(-0.72 + side * 12.3, -0.42, -8.5, 3.24, 5.6, 4.23, 0.43, 0, side * 0.15)
      rock(-0.72 + side * 10.97, -0.21, -5.37, 2.38, 3.63, 2.66, 0.49, 0, side * 0.11)
    }
    seed = groveSeed
  }
  // Fractional material codes distinguish dressed stone, casing and metal
  // inlays without another vertex buffer or an extra draw call.
  const casing = 6.125,
    gilding = 6.25,
    carving = 6.375,
    ashlar = 6.4375
  function face(a: Vertex, b: Vertex, c: Vertex, d: Vertex, kind: number, tone: number) {
    tri(a, b, c, kind, tone)
    tri(a, c, d, kind, tone)
  }
  function course(
    x: number,
    z: number,
    w: number,
    d: number,
    bottom: number,
    top: number,
    taper = 1,
    kind = 6,
  ) {
    const ring = (y: number, r: number): Vertex[] => [
      [x - w * r, y, z + d * r],
      [x + w * r, y, z + d * r],
      [x + w * r, y, z - d * r],
      [x - w * r, y, z - d * r],
    ]
    const a = ring(bottom, 1),
      b = ring(top, taper)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face(a[i]!, a[j]!, b[j]!, b[i]!, kind, 0.93)
    }
    face(b[0]!, b[1]!, b[2]!, b[3]!, bottom < 0 ? 4 : kind, 0.97)
    if (bottom > 0) face(a[3]!, a[2]!, a[1]!, a[0]!, kind, 0.71)
  }
  if (s.region === 'Pyramids') {
    const savedSeed = seed
    // A continuous core supports the toothed casing, even where individual
    // blocks have spalled. The final course closes to a true apex.
    for (const [cx, z, size] of [
      [-8.8, -17.8, 14.1],
      [9.4, -14, 11.25],
      [1.1, -32, 19.1],
    ] as const) {
      const height = size * s.monumentHeight
      const x = cx * s.monumentSpacing
      const step = height / s.tiers
      const retreat = (0.78 * size) / s.tiers
      const cap = Math.max(1, Math.round(s.tiers * 0.069))
      for (let k = 0; k < 4; k++) {
        const angle = 0.54 + k * Math.PI * 0.5
        const nx = Math.sin(angle),
          nz = Math.cos(angle)
        const at = (u: number, y: number, r: number): Vertex => [x + nx * r + nz * u, y, z + nz * r - nx * u]
        const base = retreat * s.tiers
        tri([x, 0.05, z], at(-base, 0.05, base), at(base, 0.05, base), 4, 0.8)
        for (let i = 0; i < s.tiers; i++) {
          const r = (s.tiers - i) * retreat
          const y = step * i,
            t = y + step
          if (s.tiers - i <= cap) {
            tri(at(-r, y, r), at(r, y, r), [x, height, z], gilding, 1)
            break
          }
          const bottom = i === 0 ? -s.depth - 0.2 : y
          face(at(-r, bottom, r), at(r, bottom, r), at(r, t, r), at(-r, t, r), casing, 0.72)
          const inner = r - retreat
          if (inner === 0) tri(at(-r, t, r), at(r, t, r), [x, t, z], gilding, 0.96)
          else face(at(-r, t, r), at(r, t, r), at(inner, t, inner), at(-inner, t, inner), casing, 0.96)
          // Stagger adjacent joints. Short return faces catch raking light.
          const count = Math.ceil((2 * r) / (preview ? 2.25 : 1.03))
          const offset = (i % 2) * 0.45
          let left = -r
          for (let j = 1; j <= count; j++) {
            const right = j === count ? r : -r + (2 * r * (j - offset)) / count
            const depth = Math.min(0.135, retreat * 0.56) * (0.44 + 0.56 * rand())
            const upper = t - step * (0.02 + 0.09 * rand())
            const tone = 0.77 + 0.38 * rand()
            const l = left + 0.007,
              h = right - 0.007
            const a = at(l, y, r + depth),
              b = at(h, y, r + depth)
            const c = at(h, upper, r + depth * 0.89),
              d = at(l, upper, r + depth * 0.89)
            face(a, b, c, d, ashlar, tone)
            face(d, c, at(h, t, r), at(l, t, r), ashlar, tone)
            face(at(l, y, r), a, d, at(l, t, r), ashlar, tone)
            face(b, at(h, y, r), at(h, t, r), c, ashlar, tone)
            left = right
          }
        }
      }
    }
    // Quarry-cut banks with tall tapering markers at the head of the pool.
    for (const side of [-1, 1]) {
      const x = -0.72 + side * 6.04
      course(x, -4.15, 1.06, 1.12, -s.depth - 0.1, 4.63, 0.88)
      if (side === 1) {
        // Follow the marker's sloping face as the depth of the pool changes.
        insetRelief(tri, 'ship', (u, v, d) => {
          const y = 4.04 + v
          const taper = 1 - 0.12 * ((y + s.depth + 0.1) / (4.73 + s.depth))
          return [x + u, y, -4.15 + 1.12 * taper + d]
        })
      }
      course(x, -4.15, 0.96, 1.03, 4.63, 4.94, 1.07, carving)
      course(x, -4.15, 0.67, 0.67, 4.94, 5.21, 0.92)
      course(x, -4.15, 0.42, 0.42, 5.21, 8.06, 0.67, carving)
      course(x, -4.15, 0.282, 0.282, 8.06, 8.64, 0.01, gilding)
      for (let j = 0; j < 5; j++) {
        const u = x + side * (1.68 + j * 1.43)
        const top = 4.18 - j * 0.58 + rand() * 0.22
        course(u, -4.4, 0.72, 1.21, -s.depth - 0.1, top, 0.97)
        course(u, -4.4, 0.75, 1.25, top, top + 0.18, 0.97, carving)
      }
    }
    seed = savedSeed
  }
  // Move each complete bay from its centre. The innermost columns
  // carry the same stone beam and the arch, so they share one span.
  if (s.region === 'Ancient ruins') {
    const setback = (side: number, z: number) => {
      const expansion = 2.48 * (bankScale(s.opening, Math.max(0.6, s.bankStart), z) - 1)
      const hearth = side < 0 && s.fire ? 1.23 * Math.min(1, Math.max(0, (z - 1.6) / 1.43)) : 0
      return side * Math.min(2.85, Math.max(hearth, expansion))
    }
    function drum(x: number, y: number, z: number, rad: number, h: number, sides = 40, offset = 0) {
      function edge(k: number, top: number): Vertex {
        const t = (TAU * k) / sides + offset
        const r = rad * (1 - 0.045 * top) * (sides > 8 && k % 2 ? 0.971 : 1)
        return [x + r * Math.sin(t), y + top * h, z + r * Math.cos(t)]
      }
      for (let i = 0; i < sides; i++) {
        const l = edge(i, 0),
          r = edge(i + 1, 0),
          c = edge(i, 1),
          d = edge(i + 1, 1)
        const tone = 0.81 + rand() * 0.19
        tri(l, r, c, 6, tone)
        tri(c, r, d, 6, tone)
        // The submerged plinth blocks water, while lintels leave the channel clear.
        tri([x, y + h, z], c, d, y < 0 ? 4 : 6, tone, up)
        tri([x, y, z], r, l, 6, tone, [0, -1, 0])
      }
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const z = 5.2 - j * 2.3
        const x = side * 3.84 - 0.68 + setback(side, z)
        const levels = j === 0 ? (side > 0 ? 2 : 4) : j === 1 ? 6 : 8
        drum(x, -s.depth - 0.1, z, 1.43, s.depth + 0.89, 4, Math.PI * 0.25)
        drum(x, 0.79, z, 0.92, 0.16, 4, Math.PI * 0.25)
        drum(x, 0.95, z, 0.64, 0.09)
        drum(x, 1.04, z, 0.56, 0.05)
        drum(x, 1.09, z, 0.61, 0.07)
        for (let k = 0; k < levels; k++) drum(x + rand() * 0.058, 1.16 + k * 0.77, z, 0.51 - k * 0.016, 0.77)
        const y = 1.16 + 0.77 * levels
        // Broken front drums finish in stone rather than unsupported
        // slivers of the roof. Preserve the random stream across the cut.
        if (j < 2) {
          for (let k = 0; k < 80; k++) rand()
          const radius = 0.51 - (levels - 1) * 0.016
          const top = (i: number, broken: boolean): Vertex => {
            const a = ((i % 20) * TAU) / 20
            const tilt = Math.cos(a * 2.0 + z) * 0.08 + Math.sin(a * 5.0 + x) * 0.04
            const r = broken ? radius * (0.84 + tilt) : radius * 0.94
            return [x + r * Math.sin(a), broken ? y + 0.24 + tilt + side * 0.09 * Math.sin(a) : y - 0.03, z + r * Math.cos(a)]
          }
          for (let k = 0; k < 20; k++) {
            face(top(k, false), top(k + 1, false), top(k + 1, true), top(k, true), 6, 0.77 + 0.06 * Math.sin(k))
            tri(top(k, true), top(k + 1, true), [x, y + 0.18, z], 6, 0.79)
          }
          continue
        }
        // Turned neck, fillet, sloped echinus and a square abacus.
        drum(x, y, z, 0.46, 0.08)
        drum(x, y + 0.08, z, 0.55, 0.06)
        course(x, z, 0.48, 0.48, y + 0.14, y + 0.31, 1.29, carving)
        course(x, z, 0.65, 0.65, y + 0.31, y + 0.385, 1, gilding)
        course(x, z, 0.69, 0.69, y + 0.385, y + 0.47)
        // The architrave spans between bearings. End the beam above
        // its capital and turn the carved cornice around the exposed end.
        const mid = z + (j === 2 ? -0.27 : j === 4 ? 0.27 : 0)
        const half = j === 3 ? 1.149 : 0.879
        course(x, mid, 0.54, half, y + 0.47, y + 0.82)
        course(x, mid, 0.59, half, y + 0.82, y + 0.97, 1, carving)
        course(x, mid, 0.625, half, y + 0.97, y + 1.045)
        for (const edge of [-1, 1]) {
          for (let i = -2; i <= 2; i++)
            course(x + edge * 0.557, mid + i * 0.36, 0.067, 0.078, y + 0.675, y + 0.819)
        }
        if (j === 2) course(x, mid + half, 0.25, 0.027, y + 0.55, y + 0.765, 1, carving)
        if (j === 2 && side === 1)
          insetRelief(tri, 'cornice', (u, v, d) => [x + u, y + 0.66 + v, mid + half + d])
      }
      // Individual sunken treads rise out of the water to each colonnade.
      for (let j = 0; j < 5; j++) {
        const x = side * (2.36 + j * 0.39) - 0.64
        for (let t = 0; t < 7; t++) {
          const z = 5.48 - t * 1.24
          const top = j * 0.18 + 0.108 + rand() * 0.036
          course(x + setback(side, z), z, 0.214, 0.614, -s.depth - 0.08, top, 0.97)
        }
      }
    }
    // Fitted radial voussoirs bridge the two rearmost capitals. The
    // projecting keystone locks the arch over the waterfall.
    const archPoint = (angle: number, r: number, z: number): Vertex => [
      -0.68 + (3.42 + r) * Math.cos(angle),
      8.275 + (0.81 + r) * Math.sin(angle),
      z,
    ]
    for (let j = 0; j < 23; j++) {
      const a = (j * Math.PI) / 23,
        b = ((j + 1) * Math.PI) / 23
      const key = j === 11
      const reach = key ? 0.94 : 0.77 + rand() * 0.075
      const near = key ? -3.22 : -3.39 + rand() * 0.055
      const corner = (i: number, z: number) => archPoint(i < 2 ? a : b, i === 1 || i === 2 ? reach : 0, z)
      for (let i = 0; i < 4; i++) {
        const k = (i + 1) % 4
        face(corner(i, near), corner(i, -4.56), corner(k, -4.56), corner(k, near), 6, 0.79)
      }
      face(
        corner(0, near),
        corner(1, near),
        corner(2, near),
        corner(3, near),
        key ? gilding : 6,
        0.79 + rand() * 0.34,
      )
      face(corner(3, -4.56), corner(2, -4.56), corner(1, -4.56), corner(0, -4.56), 6, 0.9)
      const rim = reach - 0.125
      const edge = (i: number, z: number) => archPoint(i < 2 ? a : b, i === 1 || i === 2 ? reach : rim, z)
      const lip = near + 0.036
      for (let i = 0; i < 4; i++) {
        const k = (i + 1) % 4
        face(edge(i, lip), edge(i, near), edge(k, near), edge(k, lip), 6, 0.82)
      }
      face(edge(0, lip), edge(1, lip), edge(2, lip), edge(3, lip), carving, 0.97)
    }
  }
  // Monuments and sheltered altars are rigid assemblies inside the cut.
  if (site) cursor = rigidStart
  const rigidEnd = cursor
  // The suspended hull closes its own floor. Leave sky beneath the rim.
  if (cutBank) cursor = s.cityBasin > 0 ? 0 : bankStart
  // Build one continuous valley with a closed cliff face and sloping
  // foothills. riverBank() fits its cross sections to the live channel.
  const brink = LIP + 0.08
  const riverX = -0.72
  const riverZ = -3.26
  if (s.riverEnabled && !s.cityBasin) {
    onRiver = true
    const steps = preview ? 66 : 126
    const half = preview ? 36 : 72
    const row = (j: number) => {
      const d = (26 * j) / steps
      const strip: Vertex[] = []
      for (let i = -half; i <= half; i++) {
        const u = Math.abs(i) / half
        const r = u < 0.5 ? u * 10 : 5 + (u - 0.5) * 32
        const x = riverX + Math.sign(i) * r
        const z = riverZ - d
        const y = riverGround(x, z)
        strip.push([x, y, z])
      }
      return strip
    }
    let prev = row(0)
    // Return the exposed face all the way down into the ledge below.
    const bottom = ([x, , z]: Vertex): Vertex => [x, -s.depth - 4, z - 0.56]
    for (let i = 1; i < prev.length; i++) {
      const a = prev[i - 1]!,
        b = prev[i]!
      tri(a, bottom(a), b, 0, 0.68)
      tri(b, bottom(a), bottom(b), 0, 0.68)
    }
    for (let j = 1; j <= steps; j++) {
      const next = row(j)
      for (let i = 1; i < next.length; i++) {
        const a = prev[i - 1]!,
          b = prev[i]!,
          c = next[i - 1]!,
          d = next[i]!
        tri(a, b, c, 0, 0.84)
        tri(c, b, d, 0, 0.84)
      }
      prev = next
    }
    for (const side of [-1, 1]) {
      // Split up the near face into irregular, interlocking shoulders.
      for (let i = 0; i < 11; i++) {
        const x = riverX + side * (3.83 + 0.81 * i)
        const h = 2.1 + 1.34 * rand()
        rock(x, brink - h - rand() * 1.5, riverZ, 0.72 + rand(), h, 0.69 + rand(), 0.42)
      }
      for (let i = 0; i < (preview ? 54 : 146); i++) {
        const r = 0.09 + rand() ** 2 * 0.72
        const x = riverX + side * (2.86 + rand() ** 2 * 2.36)
        rock(x, brink - r * 0.39, riverZ - rand() * 23, r, r * 0.85, r * 1.22, 0.57)
      }
      for (let i = 0; i < 16; i++) {
        const r = 0.65 + rand() * 1.1
        const x = riverX + side * (4.4 + rand() * 3.14)
        rock(x, brink - r * 0.92, riverZ - rand() * 24, r, r * 1.43, r * 1.24, 0.46)
      }
    }
    onRiver = false
  }
  const machineryStart = cursor
  foundryArchitecture(s, tri, preview)
  poolHall(s, tri, preview)
  machineSculpture(s, tri, preview)
  gargoyle(s, tri, preview)
  waterfront(s, tri, preview)
  const terraceStart = cursor
  terraceArchitecture(s, tri, preview)
  const solidCount = cursor / 8
  function widenBanks() {
    // Widen the foreground gradually, keeping the fire pit fixed in world space.
    const { opening, bankStart: widening } = s
    for (let i = bankStart; opening !== 1 && i < cursor; i += 8) {
      // Rigid machinery and its footings must retain the same bearing and
      // circular cross-section when the river mouth widens.
      if (!cutBank && i === rigidStart) i = rigidEnd
      if (i === machineryStart) i = solidCount * 8
      if (i >= cursor) break
      const x = data[i]!,
        z = data[i + 2]!
      if (Math.abs(x) > 35) continue
      const spread = bankScale(opening, widening, z)
      data[i] = x * spread
      if (Math.floor(data[i + 6]!) === 10) data[i + 3] = data[i + 3]! * spread
    }
  }
  let branches: BranchSite[] | undefined
  const result = () => ({
    vertices: data.subarray(0, cursor),
    solidCount,
    roots,
    branches,
    architecture: { start: machineryStart / 8, end: terraceStart / 8 },
  })
  // Every remaining vertex is gated by Foliage in all three passes. Keep
  // the same widened banks, architecture and solver bed when it is off.
  if (!s.foliage) {
    widenBanks()
    return result()
  }
  // Fractional material IDs set the density threshold for a whole plant.
  // Fans and bamboo store their root in the normal slot for live growth.
  const { blade, stem } = bankBlades(tri, preview)
  if (s.riverEnabled && !s.cityBasin) {
    onRiver = true
    for (const side of [-1, 1]) {
      for (let i = 0; i < (preview ? 58 : 142); i++) {
        const x = riverX + side * (3.08 + rand() * 1.4)
        const z = riverZ - rand() * 23
        const mat = 8 + rand() * 0.98
        for (let k = 0; k < 13; k++) {
          const rx = x + rand() * 0.22
          const rz = z + rand() * 0.22
          const root: Vertex = [rx, riverGround(rx, rz) - 0.114, rz]
          const start = cursor
          blade(root, rand() * TAU, 0.12 + rand() * 0.24, 0.16 + rand() * 0.64, 0.021, mat, 0.81)
          for (let n = start; n < cursor; n += 8) {
            const h = data[n + 1]! - root[1]
            const scale = 1 + Math.max(0, h - 0.085)
            for (let j = 3; j <= 5; j++) data[n + j] = data[n + j]! * scale
          }
        }
      }
    }
    onRiver = false
  }
  // Independent streams keep the same colonies across preview and full
  // geometry even when the upper river has fewer triangles.
  seed = 318271 + area * 8071 + Math.imul(variant, 0x9e3779b1)
  for (let i = 0; i < 145; i++) {
    const side = i % 2 === 0 ? -1 : 1
    const z = rand() * 11.6 - 3.3,
      x = side * (3.76 + rand() * 1.35 + Math.sin(z * 0.65) * 0.53) - 0.57
    if (s.fire && Math.hypot(PIT.x - x, PIT.z - z) < 1.65) continue
    const y = rand() * 0.62 - 0.06
    const shade = 0.45 + rand(),
      chance = patchDensity(rand() * 0.95, x, z, s.plantLayout)
    for (let j = 0; j < 23; j++) {
      const h = 0.38 + rand() * 0.87,
        u = rand() * TAU
      const start = cursor
      const root: Vertex = [x + rand() * 0.4, y, z + rand() * 0.4]
      const length = 0.095 + rand() * 0.23, width = 0.009 + rand() * 0.011
      const at = bankPosition(s, root[0], root[2])
      if (site && Math.abs(at - poolAxis) < site.width && root[2] > site.start && root[2] < site.end) {
        // The head draws seven groups of three random values. Advance
        // them without tessellating a tuft which cannot take root.
        if (j % 8 === 0) for (let k = 0; k < 21; k++) rand()
        continue
      }
      blade(root, u, length, h, width, 8 + chance, shade, 0.42)
      if (j % 8 === 0) {
        const r: Vertex = [root[0] + 0.17 * Math.cos(u), y + h, root[2] + 0.17 * Math.sin(u)]
        blade(root, u, 0.17, h, 0.009, 8 + chance, shade)
        for (let n = 0; n < 7; n++) {
          const off = u + rand() * 2
          const len = 0.12 + rand() * 0.15
          const rise = 0.14 + rand() * 0.27
          {
            // Fine paired awns follow a bowed central stalk.
            const t = n / 7
            const anchor: Vertex = [
              r[0] + 0.1 * t * Math.cos(u),
              r[1] + t * 0.245,
              r[2] + 0.1 * t * Math.sin(u),
            ]
            blade(anchor, u, 0.1 / 7, 0.245 / 7, 0.0046, 9 + chance, shade, 0, 2)
            for (const side of [-1, 1])
              blade(
                anchor,
                off + side * 1.6,
                len * 0.29 * (1 - t * 0.52),
                rise * 0.32,
                0.0047,
                9 + chance,
                shade * (1 - 0.29 * t),
                0.042,
                2,
              )
          }
        }
      }
      roots.push({ x: at, y, z: root[2], start, end: cursor })
    }
  }
  if (area === 5) {
    // Bamboo uses segmented stems.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 20; i++) {
        const z = rand() * 7 - 4.2,
          x = side * (3.71 + rand() * 1.58) - 0.73,
          h = rand() * 4.65 + 6.13
        const start = cursor
        stem([x, 0, z], h, 0.067, 11.01, 13, 0)
        for (let j = 1; j <= 13; j++) {
          const r: Vertex = [x, (j / 13) * h, z]
          // Alternating sprays along the culm. Keep the random stream
          // independent of the number of leaves on any one joint.
          const turn = j * 3.46 + i * 2.4
          for (let l = 0; l < 8; l++) {
            const angle = turn + (rand() - 0.5) * 2.4 + (l > 5 ? Math.PI : 0)
            const reach = 0.18 + rand() * 0.53
            const lift = rand() * 0.52 - reach * 0.35
            if (l < 4 + ((i * 7 + j * 3) % 5))
              blade(r, angle, reach, lift, 0.023 + reach * 0.027, 11.01, 0.72 + reach * 0.4, 0.51, 4)
          }
        }
        roots.push({ start, end: cursor, x: bankPosition(s, x, z), y: 0, z })
      }
    }
  }
  widenBanks()
  // The viewer can inspect the long, serrated fan leaves at the pool edge.
  {
    for (let i = 0; i < (preview ? 11 : 38); i++) {
      seed = 1288 + area * 1237 + Math.imul(variant, 0x9e3779b1) + Math.imul(i + 1, 0x85ebca6b)
      const sign = i % 2 === 0 ? -1 : 1
      const rows = s.plantLayout === 'Cultivated'
      const z = rows
        ? 7.83 - Math.floor(i / 2) * 0.55 + 0.062 * rand()
        : i < 4
          ? 6.32 + i * 0.27
          : rand() * 9 - 2
      const raw = rows
        ? sign * (3.73 + 0.08 * rand()) - 0.52
        : i < 4
          ? (sign < 0 ? -3.92 : 2.85) + 0.25 * rand()
          : sign * (3.27 + rand() * 0.92) - 0.51
      const x = bankPosition(s, raw, z)
      if (s.fire && Math.hypot(x - PIT.x, z - PIT.z) < 2) continue
      // A stalk may move up to three rings to find a supporting face.
      // Each colony has its own seed, so buried stalks can stop here.
      const reach = Math.max(0.16, s.basin / 256) * 4.23
      if (site && Math.abs(x - poolAxis) < site.width - reach &&
          z > site.start + reach && z < site.end - reach) continue
      const y = i < 4 ? 0.43 : 0.04 + rand() * 0.51
      const mat = 10 + (i < 4 ? i * 0.11 + 0.02 : patchDensity(rand(), x, z, s.plantLayout))
      const h = i < 4 ? 1.55 + rand() * 0.35 : 0.92 + rand() * 0.89
      const start = cursor
      hempAnchor = [x, y, z]
      if (s.hempForm !== 'Classic fans') {
        hempPlant(s.hempForm, hempAnchor, mat, h, rand, tri, blade, preview)
        roots.push({ x, y, z, start, end: cursor })
        continue
      }
      const tiers = preview ? 16 : 28
      stem(hempAnchor, h, 0.013, mat, tiers, 0.19)
      const offset = rand() * TAU
      for (let j = 0; j < tiers; j++) {
        const t = j / tiers,
          u = offset + j * 2.4
        const r: Vertex = [x, y + h * (0.19 + t * 0.81), z]
        const reach = 0.13 + (1 - t) * 0.31
        const lift = 0.05 + rand() * 0.14
        blade(r, u, reach, lift, 0.005, mat, 0.6, 0.06)
        const base: Vertex = [x + reach * Math.cos(u), r[1] + lift, z + reach * Math.sin(u)]
        const len = (0.25 + rand() * 0.22) * (1.3 - 0.48 * t)
        for (let k = -3; k <= 3; k++) {
          const scale = 1 - Math.abs(k) * 0.192
          blade(
            base,
            u + k * 0.41,
            len * scale,
            len * scale * (t * 0.54 - 0.47),
            0.029 * scale,
            mat,
            0.54 + rand() * 0.53,
            0.25 + 0.2 * scale * len,
            preview ? 4 : 8,
          )
        }
      }
      roots.push({ x, y, z, start, end: cursor })
    }
  }
  // Use final bank coordinates and keep moving brass instruments clear.
  if (hasVines(s)) {
    creepers(data.subarray(0, machineryStart), s, preview, tri)
    if (terraceStart < solidCount * 8) creepers(data.subarray(terraceStart, solidCount * 8), s, preview, tri)
  }
  if (hasBranches(s)) {
    const colonies = branchField(data.subarray(0, solidCount * 8), s, preview)
    branches = branchMesh(colonies, preview, tri)
  }
  return result()
}
