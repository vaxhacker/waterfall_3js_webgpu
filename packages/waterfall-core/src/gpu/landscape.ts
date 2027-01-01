import { nativeBanks, waterway } from '@waterfallsim/studio/graphics/waterway'
import { sceneBase } from '@waterfallsim/studio/scene/scene-base'
import { sceneFrame } from '@waterfallsim/studio/scene/scene-frame'
import { altarMesh } from '@waterfallsim/studio/graphics/altar'
import { hasVines, creepers } from '@waterfallsim/studio/graphics/creepers'
import { hasBranches, type BranchSite } from '@waterfallsim/studio/scene/branches'
import { branchField } from '@waterfallsim/studio/graphics/branch-field'
import { branchMesh } from '@waterfallsim/studio/graphics/branch-mesh'
import { VineParts, type Strand, type Vines } from '@waterfallsim/studio/graphics/vine-parts'
import { bankPlan } from '@waterfallsim/studio/graphics/bank-plan'
import { bankPosition, bankScale, buriedBank, fitBank } from '@waterfallsim/studio/graphics/bank-space'
import { patchDensity, plantSite, riverGround, stalkSite } from '@waterfallsim/studio/graphics/planting'
import { bankBlades } from '@waterfallsim/studio/graphics/blades'
import { bamboo } from '@waterfallsim/studio/graphics/bamboo'
import { bensonBridge } from '@waterfallsim/studio/graphics/benson-bridge'
import { hempPlant } from '@waterfallsim/studio/graphics/hemp'
import { placeTerrain } from '@waterfallsim/studio/graphics/place-terrain'
import { basaltGorgeMesh } from '@waterfallsim/studio/graphics/basalt-gorge'
import { gorgeTrees } from '@waterfallsim/studio/graphics/gorge-trees'
import { foothills, hillRows } from '@waterfallsim/studio/graphics/foothills'
import { outcrops } from '@waterfallsim/studio/graphics/outcrops'
import { needle } from '@waterfallsim/studio/graphics/needles'
import { cavern } from '@waterfallsim/studio/graphics/cavern'
import { seaArch, type Boulder } from '@waterfallsim/studio/graphics/sea-arch'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { IcosahedronGeometry } from 'three'
import { station } from '@waterfallsim/studio/graphics/station'
import { ruins } from '@waterfallsim/studio/graphics/ruins'
import { terraceArchitecture } from '@waterfallsim/studio/graphics/terraces'
import { floodedCity } from '@waterfallsim/studio/graphics/relics'
import { pyramids } from '@waterfallsim/studio/graphics/pyramids'
import { forgePit } from '@waterfallsim/studio/scene/forge'
import { foundryArchitecture } from '@waterfallsim/studio/graphics/foundry'
import { poolAxis } from '@waterfallsim/studio/scene/resort'
import { poolGround } from '@waterfallsim/studio/graphics/pool-site'
import { poolHall } from '@waterfallsim/studio/graphics/liminal'
import { machineSculpture } from '@waterfallsim/studio/graphics/machines'
import type { Finish } from '@waterfallsim/studio/graphics/architecture'
import type { BuildingParts } from '@waterfallsim/studio/scene/built-space'
import { gargoyle } from '@waterfallsim/studio/graphics/mask'
import { waterfront } from '@waterfallsim/studio/graphics/waterfront'
import { gorgeLand } from '@waterfallsim/studio/scene/basalt-gorge'
import { hasLakeCliff } from '@waterfallsim/studio/scene/lake-cliff'
import { lakeCliffMesh, lakeCliffTrees } from '@waterfallsim/studio/graphics/lake-cliff'
import { stoneObservatory } from '@waterfallsim/studio/graphics/palace'
import { PIT } from '@waterfallsim/studio/scene/hearth'
import { regions } from '@waterfallsim/studio/scene/setting-options'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { LIP } from '@waterfallsim/studio/scene/nappe'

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
  return (
    y > 0.78 &&
    y < 1.79 &&
    z > -2.6 &&
    z < -0.5 &&
    Math.abs(x - 1.63 - 0.19 * (1 - y / 6.32)) < 0.69 / 2 + 0.08
  )
}

/** Roots every plant of a land in its ground. Hemp and bamboo choose their
 * spot on `places`, which on a light land has the stones of a computer. */
export function groundPlants(
  data: Float32Array,
  roots: Root[],
  terrain: Terrain,
  s?: Settings,
  places = terrain,
  plan = s && bankPlan(s),
) {
  const stalks: Root[] = []
  let removed = 0,
    kept = 0,
    cursor = 0
  for (const root of roots) {
    const kind = Math.floor(data[root.start + 6]!)
    const species = kind === 10 ? 'hemp' : kind === 11 ? 'bamboo' : 'grass'
    const site =
      species === 'grass'
        ? plantSite(terrain, root.x, root.z, species, s, 1, undefined, plan)
        : stalkSite(terrain, places, root.x, root.z, species, s, stalks, plan)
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
    const scoured = plan?.falls && kind === 8 && outletCrown(root.x, site.y, root.z)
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
const oneFace = new Uint16Array([0, 1, 2])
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
    const a = 5 * x + 3 * y,
      b = 4 * z
    const c = 9 * y + 8 * z + 5 * x,
      d = 20 * x - 12 * y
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
export function landscape(s: Settings, preview = false, scratch?: Float32Array, compact = false) {
  const replace = sceneBase(s) !== 'landscape'
  s = sceneFrame(s)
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
  const plan = bankPlan(s)
  const { channel, cutBank, site } = plan
  // Reduce ground tessellation independently of scene content. Main views
  // still build the full collision ledges, architecture, roots and vegetation.
  const lightGround = preview || compact
  const capacity =
    replace || (channel && !s.foliage) ? 1 : lightGround ? (s.foliage ? 6 : 4) : s.foliage ? 19 : 14
  let data = scratch ?? new Float32Array(capacity * 1024 * 1024)
  let cursor = 0
  let onRiver = false
  let channelSurface: { start: number; end: number; rocks: Float32Array<ArrayBuffer> } | undefined
  const bankRocks: number[] = []
  const resort = site?.pool
  let rigid = false
  // A cliff in open water takes the place of every bank stone and ridge.
  const lake = hasLakeCliff(s) && !cutBank
  // So does the gorge, which closes its own pool all around.
  const gorge = gorgeLand(s),
    ownGround = lake || gorge
  let banks = ownGround
  const scaleAt = (z: number) => bankScale(s.opening, s.bankStart, z)
  const forgeSize = s.oreForge
  /** How finely stones of four sizes are cut, on a computer and here. */
  const full = [1, 2, 4, 7]
  let details = preview ? [0, 1, 2, 3] : compact ? [0, 1, 2, 4] : full
  // Hemp and bamboo look for the best footing around them, and a few
  // centimetres decide between two spots. On stones with fewer corners they
  // would pick others, up to 1.4 m from where the scene was framed, or none.
  // So a light land remembers its stones, and shapes those around the stalks
  // once more as a computer cuts them, only to choose the places on them.
  // Hemp at 0 % counts too, since its slider never builds the land again. A
  // small picture has no sliders.
  const stones: { start: number; end: number; seed: number; args: Parameters<typeof rock> }[] | undefined =
    lightGround && s.foliage && (!preview || s.hemp > 0 || area === 5) ? [] : undefined
  /** While this is set, rock() only hands over the shape of a stone. */
  let shapeOnly: ((points: readonly Vertex[], count: number, indices: Uint16Array) => void) | undefined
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
    const x = w[0] - v[0],
      y = w[1] - v[1],
      z = w[2] - v[2]
    const dx = u[0] - v[0],
      dy = u[1] - v[1],
      dz = u[2] - v[2]
    const nx = y * dz - z * dy,
      ny = z * dx - x * dz,
      nz = x * dy - y * dx
    const scale = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1)
    emit(v, nx * scale, ny * scale, nz * scale, mat, a)
    emit(w, nx * scale, ny * scale, nz * scale, mat, b)
    emit(u, nx * scale, ny * scale, nz * scale, mat, c)
  }
  function tri(
    v: Vertex,
    w: Vertex,
    u: Vertex,
    material: Finish,
    shade: Finish,
    normal?: Vertex,
    nw?: Vertex,
    nu?: Vertex,
  ) {
    reserve(24)
    let mat = typeof material === 'number' ? material : material[0]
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
    emit(w, nw[0], nw[1], nw[2], typeof material === 'number' ? mat : material[1], b)
    emit(u, nu[0], nu[1], nu[2], typeof material === 'number' ? mat : material[2], c)
  }
  // One owner builds both the visible solids and the contact raster. Skip
  // every gorge generator, including the distant ridge and river shelf.
  if (replace) {
    poolGround(s, tri)
    poolHall(s, tri, preview)
    waterway(s, tri)
    const solidCount = cursor / 8
    return {
      vertices: data.subarray(0, cursor),
      solidCount,
      roots,
      channelSurface,
      plan,
      stones: undefined,
      branches: undefined,
      vines: undefined,
      architecture: { start: 0, end: solidCount },
      buildings: { parts: [[0, solidCount]], city: false, close: false } satisfies BuildingParts,
    }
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
    footing?: number,
  ): void {
    const start = cursor,
      drawn = seed
    /** The same call with the same random numbers makes this stone again. */
    const remember = () => {
      if (stones && !onRiver && mat === 0)
        stones.push({
          start,
          end: cursor,
          seed: drawn,
          args: [x, y, z, rx, ry, rz, k, mat, tilt, support, footing],
        })
    }
    if (dryFlat && y > 1.4 && z < 0) return
    if (banks && !onRiver) return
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
    const cuts = rigid || mat !== 0 ? plan.fixed : plan.natural
    const local = !onRiver && cuts.length > 0
    if (local && site && buriedBank(site, x, z, rx, ry, rz, tilt, scaleAt)) return
    // The forge is cut into the banks. Keep the river shelf and lip
    // supports but clear loose stone from the wheel pit and furnace.
    if (forgeSize && !onRiver && forgePit(forgeSize, x, z)) return
    // Of all rocks only the basalt needles are this square.
    if (area === 4 && k === 0.28) {
      const bundle = needle(x, y, z, rx, ry, rz, tilt, s, shade, scaleAt, lightGround && !shapeOnly)
      if (local && !fitBank(cuts, bundle.points, bundle.points.length, scaleAt)) return
      if (shapeOnly) {
        for (const [a, b, c] of bundle.faces) shapeOnly([a, b, c], 3, oneFace)
        return
      }
      for (const [a, b, c, tone] of bundle.faces) tri(a, b, c, 0, tone)
      remember()
      return
    }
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
    const smooth = mat === 0 && !onRiver && !support && detail >= 2 && !shapeOnly
    // Keep the whole rock intact where deer or trees can stand. A cut high
    // on a sloping wall can also move a triangle at the foot. Allow for the
    // three waves (at most .155), the shear and a step behind the bank map.
    const jointed =
      k === 0.42 && ry > 3 && Math.abs(x) > 4 && mat === 0 && !onRiver && z + 1.16 * (rz + 0.09 * rx) < -6
    const tone = Math.round(shade * 2048)
    const cs = Math.cos(s),
      ss = Math.sin(s),
      cs2 = Math.cos(2 * s),
      ss2 = Math.sin(2 * s)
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
      if (jointed && p[1] > 1) {
        const height = p[1] - 0.19 * p[0] + 0.12 * p[2]
        const bed = Math.sin(height * 2.13 + 0.48 * Math.sin(height * 0.83))
        const split = Math.max(0, 0.8 - Math.abs(bed + noise)) ** 2
        const wear = Math.min(1, p[1] - 1) * (0.22 * split + 0.09 * (1 + Math.sin(1.64 * height + s)))
        p[0] -= ca * X * wear
        p[2] -= Z * wear
      }
      if (footing !== undefined && p[1] < -0.1) {
        // A buttress reaches the bed. Flare its lower course slightly
        // so there are no daylight cracks between neighbouring feet.
        const t = Math.min(1, (-0.1 - p[1]) * 1.95)
        p[1] += t * Math.min(0, footing - p[1])
        p[0] += 0.27 * t * X
        p[2] += 0.15 * t * Z
      }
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
          -edge -
          3.91 +
          0.287 * Math.sin(2.86 * p[0]) +
          0.172 * Math.cos(4.8 * p[0] + s) +
          0.173 * Math.min(1, Math.abs(p[0] + 0.72))
        const bank = Math.max(0, Math.min(1, retreat / 0.97))
        const rise = 0.283 + 0.09 * Math.sin(3 * x + p[2]) + 0.164 * Math.cos(1.97 * p[0] + s) + 0.63 * noise
        const ridge = bank * bank * (3 - 2 * bank) * Math.max(0.103, rise)
        const top = LIP + wear + 0.025 * (dy - 1) + shoulder + ridge
        p[1] += (top - p[1]) * t
        p[2] += (edge - p[2]) * t
      }
    }
    if (onRiver && !channelSurface) {
      // Keep the actual bounds in the reference strip. These rocks move
      // with the banks and have finite tops, even beyond the pool grid.
      let left = Infinity,
        right = -Infinity,
        back = Infinity,
        front = -Infinity,
        top = -Infinity
      for (let i = 0; i < points.length; i++) {
        const [x, y, z] = deformed[i]!,
          across = x * scaleAt(z)
        left = Math.min(left, across)
        right = Math.max(right, across)
        back = Math.min(back, z)
        front = Math.max(front, z)
        top = Math.max(top, y)
      }
      bankRocks.push(left, right, back, front, top)
    }
    if (local && !fitBank(cuts, deformed, points.length, scaleAt)) return
    if (shapeOnly) {
      shapeOnly(deformed, points.length, indices)
      return
    }
    reserve(indices.length * 8)
    const material = onRiver && mat === 0 ? 0.01 : mat
    const tint = onRiver ? -shade : shade
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i]!,
        b = indices[i + 1]!,
        c = indices[i + 2]!
      flat(
        deformed[a]!,
        deformed[b]!,
        deformed[c]!,
        material,
        smooth ? finish[a]! : tint,
        smooth ? finish[b]! : tint,
        smooth ? finish[c]! : tint,
      )
    }
    remember()
  }
  tri([-40, -s.depth, -40], [-40, -s.depth, 54], [40, -s.depth, 54], 0, 1, up)
  tri([-40, -s.depth, -40], [40, -s.depth, 54], [40, -s.depth, -40], 0, 1, up)
  if (lake) lakeCliffMesh(s, tri, lightGround)
  if (gorge) {
    basaltGorgeMesh(s, tri, preview, lightGround)
    bensonBridge(s, tri, lightGround)
  }
  // Close the simulation perimeter with sloping ground and a distant ridge.
  const ridge = foothills(s, site)
  const sectors = lightGround ? 156 : 336
  const ridgeColumn = (i: number) => Array.from({ length: hillRows }, (_, j) => ridge((TAU * i) / sectors, j))
  // Both city basins supply their own perimeter beyond the channel.
  if (!channel && !ownGround) {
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
  const stationStart = cursor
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
      -s.depth - 0.18,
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
    // Use the same four random draws at both details. Each cobble has
    // a weathered base buried below the bed, even at its smallest size.
    const x = rand() * 13 - 7
    const y = -s.depth + r * (0.07 + rand() * 0.32)
    rock(x, y, rand() * 15 - 3, r, r * 0.85, r, 0.78)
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
    placeTerrain(s, tri, preview, plan.court?.piers)
    outcrops(s, tri, preview)
    cavern(s, tri, preview)
  }
  const spanStart = cursor
  let archStart = 0,
    archEnd = 0
  if (area === 3) {
    // The span takes its outline from these boulders. A pool or forge cut
    // clears them one at a time, so there they are still drawn themselves.
    const loose = site || forgeSize
    const span: Boulder[] = []
    for (let i = 0; i < 95; i++) {
      const u = (i / 94) * Math.PI
      const h = 8
      const z = rand() * 2 - 2
      const x = -0.78 + Math.cos(u) * 6.8,
        y = Math.sin(u) * h + 1.35
      const rx = 0.8 + rand() * 1.8,
        ry = 0.68 + rand() * 1.35,
        rz = 1 + rand()
      const tilt = (rand() - 0.5) * 0.6
      if (loose) rock(x, y, z, rx, ry, rz, 0.48, 6, tilt)
      else {
        span.push({ x, y, rx, ry, tilt })
        // The two draws rock() makes, for everything placed after this.
        rand()
        rand()
      }
    }
    archStart = cursor
    if (!loose && !cutBank) seaArch(s, span, tri, preview, compact, data.subarray(bankStart, cursor))
    archEnd = cursor
  }
  const spanEnd = cursor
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
  rigid = true
  banks = false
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
    altarMesh(s, tri)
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
  if (s.region === 'Pyramids') {
    pyramids(s, tri, preview)
  }
  if (s.region === 'Ancient ruins') {
    if (plan.court?.bays.length) ruins(s, tri, plan.court)
    // The first ruins drew this many numbers. Spend them, so that every
    // rock and plant placed after the ruins stays where it was.
    for (let i = 0; i < 4923; i++) rand()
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
  if (nativeBanks(s) && !s.cityBasin && !gorge) {
    onRiver = true
    const surfaceStart = cursor / 8
    const steps = lightGround ? 66 : 126
    const half = lightGround ? 36 : 72
    // The lake cliff brings its own ground beside the river bed.
    const edge = lake ? half / 2 : half
    const row = (j: number) => {
      const d = (26 * j) / steps
      // The ground of the lake cliff goes in under the banks. They reach far
      // enough over it to cover its edge wherever the river winds.
      const reach = lake ? 1 + 0.4 * Math.min(1, Math.max(0, (d - 1) / 4)) : 1
      const strip: Vertex[] = []
      for (let i = -edge; i <= edge; i++) {
        const u = Math.abs(i) / half
        const r = u < 0.5 ? u * 10 : 5 + (u - 0.5) * 32
        const x = riverX + Math.sign(i) * r * reach
        const z = riverZ - d
        const y = riverGround(x, z)
        strip.push([x, y, z])
      }
      return strip
    }
    // At a lake cliff the bed begins 10 cm behind the edge, inside the stone.
    let prev = row(lake ? (0.1 * steps) / 26 : 0)
    // Return the exposed face all the way down into the ledge below.
    const bottom = ([x, , z]: Vertex): Vertex => [x, -s.depth - 4, z - 0.56]
    for (let i = 1; i < prev.length && !lake; i++) {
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
    if (!lake)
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
    channelSurface = { start: surfaceStart, end: cursor / 8, rocks: new Float32Array(bankRocks) }
    onRiver = false
  }
  const machineryStart = cursor
  foundryArchitecture(s, tri, preview)
  const cityEnd = cursor
  poolHall(s, tri, preview)
  waterway(s, tri)
  machineSculpture(s, tri, preview)
  gargoyle(s, tri, preview)
  waterfront(s, tri, preview, lightGround, data.subarray(0, cursor), bankStart)
  stoneObservatory(s, tri, preview)
  const terraceStart = cursor
  terraceArchitecture(s, tri, preview)
  const bareVertices = floodedCity(s, tri, preview)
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
  /** The stones that a stalk may stand on: where their light copies lie, and
   * a way to put the full ones into another ground. */
  function stalkStones() {
    if (!stones) return
    const stalks = roots.filter(({ start }) => data[start + 6]! >= 10)
    // Three rings of steps around a stalk, its footprint and half a cell.
    const reach = Math.max(0.18, s.basin / 256) * 5.8
    // The same bounds as in buriedBank(). Whatever a pool or a hall cut away
    // lies past the rigid part, and is gone. No stalk stands under water.
    const near = stones.filter(({ start, args: [x, y, z, rx, ry, rz, , , tilt = 0] }) => {
      const wide = 1.12 * (rx + Math.abs(tilt) * ry) + 0.25,
        deep = 1.24 * (rz + 0.09 * rx) + 0.25
      const scales = start < rigidStart ? [scaleAt(z - deep), scaleAt(z + deep)] : [1]
      const left = Math.min(...scales.map(scale => scale * (x - wide))) - reach
      const right = Math.max(...scales.map(scale => scale * (x + wide))) + reach
      return (
        start < rigidEnd &&
        y + 1.12 * (ry + Math.abs(tilt) * rx) > 0 &&
        stalks.some(stalk => stalk.x > left && stalk.x < right && Math.abs(stalk.z - z) < deep + reach)
      )
    })
    return {
      light: near,
      addFull(places: Terrain) {
        let coords = new Float32Array(4096)
        details = full
        shapeOnly = (points, count, indices) => {
          if (coords.length < 3 * count) coords = new Float32Array(3 * count)
          for (let i = 0; i < count; i++) {
            coords.set(points[i]!, 3 * i)
            // The banks widen with the opening, as in widenBanks().
            if (!rigid) coords[3 * i] = bankPosition(s, coords[3 * i]!, coords[3 * i + 2]!)
          }
          places.addIndexed(coords, indices, 0, 0, indices.length)
        }
        for (const stone of near) {
          seed = stone.seed
          rigid = stone.start >= rigidStart
          rock(...stone.args)
        }
        shapeOnly = undefined
      },
    }
  }
  let branches: BranchSite[] | undefined, vines: Vines | undefined
  const result = () => ({
    vertices: data.subarray(0, cursor),
    solidCount,
    channelSurface,
    roots,
    plan,
    stones: stalkStones(),
    branches,
    vines,
    architecture: { start: machineryStart / 8, end: terraceStart / 8 },
    buildings: {
      // A cut bank has written over the arch of the sea and what stood on the rocks.
      parts: [
        [stationStart, bankStart],
        ...(cutBank
          ? []
          : [
              [spanStart, spanEnd],
              [rigidStart, rigidEnd],
            ]),
        [machineryStart, 8 * solidCount],
      ].map(([from = 0, to = 0]) => [from / 8, to / 8] as const),
      city: cityEnd > machineryStart,
      close: cityEnd > machineryStart || area === 3,
    } satisfies BuildingParts,
  })
  // Every remaining vertex is gated by Foliage in all three passes. Keep
  // the same widened banks, architecture and solver bed when it is off.
  if (lake) {
    if (s.foliage) lakeCliffTrees(s, tri, lightGround)
    return result()
  }
  if (gorge) {
    if (s.foliage) gorgeTrees(s, data.subarray(0, cursor), tri, preview, lightGround)
    return result()
  }
  if (!s.foliage) {
    widenBanks()
    return result()
  }
  // Fractional material IDs set the density threshold for a whole plant.
  // Fans and bamboo store their root in the normal slot for live growth.
  const { blade, stem } = bankBlades(tri, preview)
  // One blade stands and a longer one arches over beside it. Low bends them
  // in fewer places.
  const joints = lightGround ? 2 : 3
  const tuft = (
    root: Vertex,
    u: number,
    length: number,
    h: number,
    width: number,
    mat: number,
    shade: number,
  ) => {
    blade(root, u, length, h, width, mat, shade, 0.3 * h, joints)
    blade(root, u + 2.1, 0.12 + 0.32 * h + length, 0.48 * h, width, mat, shade * 0.92, 1.6 * h, joints + 1)
  }
  if (nativeBanks(s) && !s.cityBasin) {
    onRiver = true
    const plant = lightGround ? blade : tuft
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
          plant(root, rand() * TAU, 0.12 + rand() * 0.24, 0.16 + rand() * 0.64, 0.008, mat, 0.81)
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
      const length = 0.095 + rand() * 0.23,
        width = 0.0045 + rand() * 0.0045
      const at = bankPosition(s, root[0], root[2])
      if (site && Math.abs(at - poolAxis) < site.width && root[2] > site.start && root[2] < site.end) {
        // The head draws seven groups of three random values. Advance
        // them without tessellating a tuft which cannot take root.
        if (j % 8 === 0) for (let k = 0; k < 21; k++) rand()
        continue
      }
      tuft(root, u, length, h, width, 8 + chance, shade)
      if (j % 8 === 0) {
        // A plume of fine strands opens around the top of one bowed stalk.
        const reach = 0.27,
          top = h + 0.24,
          flowers = j % 16 === 0
        if (flowers) blade(root, u, reach, top, 0.0028, 8 + chance, shade, 0, 3)
        for (let n = 0; n < 7; n++) {
          const off = rand() - 0.5
          const len = 0.12 + rand() * 0.15
          const rise = 0.14 + rand() * 0.27
          const t = 1 - (0.3 * (1 - n / 7)) / top
          const run = reach * t * (0.39 + 0.61 * t)
          const anchor: Vertex = [root[0] + run * Math.cos(u), y + top * t, root[2] + run * Math.sin(u)]
          if (!flowers) continue
          for (const side of [0, 1])
            blade(
              anchor,
              u + n * 2.4 + side * 2.8 + off,
              len * 0.38,
              rise * 0.46,
              0.003,
              9 + chance,
              shade,
              0.06,
              joints,
            )
        }
      }
      roots.push({ x: at, y, z: root[2], start, end: cursor })
    }
  }
  widenBanks()
  if (area === 5) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 20; i++) {
        const z = rand() * 7 - 4.2,
          x = bankPosition(s, side * (3.71 + rand() * 1.58) - 0.73, z),
          h = rand() * 4.65 + 6.13
        const start = cursor
        // A culm grows thicker where the banks widen, but stays round.
        bamboo(tri, [x, 0, z], h, scaleAt(z), 40 * side + i, lightGround)
        roots.push({ start, end: cursor, x, y: 0, z })
        // The first bamboo drew its leaves from this stream. Skip them, so
        // that every culm stays where it was.
        for (let k = 0; k < 312; k++) rand()
      }
    }
  }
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
      if (
        site &&
        Math.abs(x - poolAxis) < site.width - reach &&
        z > site.start + reach &&
        z < site.end - reach
      )
        continue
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
  if (hasVines(s) || hasBranches(s)) {
    const parts = new VineParts(),
      strands: Strand[] = []
    if (hasBranches(s))
      branches = branchMesh(branchField(data.subarray(0, solidCount * 8), s, preview), preview, parts)
    if (hasVines(s)) {
      let ground = data.subarray(0, machineryStart)
      if (archStart < archEnd) {
        // No vine climbs the arch. Its own pass lets them hang.
        ground = new Float32Array(machineryStart - archEnd + archStart)
        ground.set(data.subarray(0, archStart))
        ground.set(data.subarray(archEnd, machineryStart), archStart)
      }
      strands.push(...creepers(ground, s, preview, parts))
      if (archStart < archEnd)
        strands.push(...creepers(data.subarray(archStart, archEnd), s, preview, parts, true))
      const terraceEnd = (solidCount - bareVertices) * 8
      if (terraceStart < terraceEnd)
        strands.push(...creepers(data.subarray(terraceStart, terraceEnd), s, preview, parts))
    }
    vines = parts.finish(strands)
  }
  return result()
}
