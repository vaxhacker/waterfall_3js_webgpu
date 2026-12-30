import { Euler, Matrix4, Vector3 } from 'three'
import geometry from '../materials/field.bin'
import { hasBranches } from '@waterfallsim/studio/scene/branches'
import { forgePit } from '@waterfallsim/studio/scene/forge'
import { foundryTerrain } from '@waterfallsim/studio/scene/foundry'
import { PIT } from '@waterfallsim/studio/scene/hearth'
import { frontLand } from '@waterfallsim/studio/scene/ice-front'
import { hasLakeCliff, lakeCliffTerrain, lakeLand } from '@waterfallsim/studio/scene/lake-cliff'
import { hallTerrain } from '@waterfallsim/studio/scene/liminal'
import { machineTerrain } from '@waterfallsim/studio/scene/machines'
import { maskTerrain } from '@waterfallsim/studio/scene/mask'
import { slabShape } from '@waterfallsim/studio/scene/monolith'
import { palaceTerrain } from '@waterfallsim/studio/scene/palace'
import { relicTerrain } from '@waterfallsim/studio/scene/relics'
import { resortTerrain } from '@waterfallsim/studio/scene/resort'
import { slideSettles, slideShape, slides } from '@waterfallsim/studio/scene/rock-slide'
import { sceneBase } from '@waterfallsim/studio/scene/scene-base'
import { bridgeKeys, ledgeKeys } from '@waterfallsim/studio/scene/gorge-settings'
import { gorgeLand, hasGorge } from '@waterfallsim/studio/scene/basalt-gorge'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { terraceTerrain } from '@waterfallsim/studio/scene/terraces'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { waterfrontTerrain } from '@waterfallsim/studio/scene/waterfront'
import { hasVines } from '@waterfallsim/studio/graphics/creepers'
import { cliffKey } from '@waterfallsim/studio/graphics/lake-cliff'
import type { Support } from '@waterfallsim/studio/graphics/mesh-survey'
import { formation } from '@waterfallsim/studio/graphics/outcrops'
import { bankPlan } from '@waterfallsim/studio/graphics/bank-plan'
import { bankPosition, overlaps } from '@waterfallsim/studio/graphics/bank-space'
import { patchDensity, plantSite } from '@waterfallsim/studio/graphics/planting'
import { reflectionRocks } from '@waterfallsim/studio/graphics/reflection-rocks'
import { allocateTogether, type ResourceGroup } from '@waterfallsim/studio/graphics/resources'
import { refineSurface } from '@waterfallsim/studio/graphics/scan-detail'
import {
  linearProjection,
  placedBoxes,
  type ScanBatch,
  ScanView,
  scanBoxes,
} from '@waterfallsim/studio/graphics/scan-visibility'

export const fieldKey = (s: Settings) => {
  const base = sceneBase(s)
  const route = [s.riverEnabled ? s.waterwaySource : 'off', s.waterwayEntry].join('/')
  const hall = !s.hallBypass && s.hallBays ? hallTerrain.map(key => s[key]).join(',') : ''
  const pool = s.resortEnabled ? resortTerrain.map(key => s[key]).join(',') : ''
  if (base !== 'landscape')
    return [base, route, hall, pool, s.basin, s.depth, +(s.space === 'Gorge')].join('/')
  return [
    route,
    s.region,
    s.foliage ? +hasVines(s) + 2 * +hasBranches(s) : -1,
    Math.round(s.terrainSeed),
    s.plantLayout,
    s.foliage ? s.hempForm : '',
    formation(s),
    ['Multnomah', 'Latourell'].includes(s.waterfallShape) ? s.waterfallShape : '',
    s.altar && s.altarForm === 'Monolith'
      ? 'Monolith:' + slabShape.map(k => s[k]).join(',')
      : s.altar
        ? s.altarForm
        : '',
    ...foundryTerrain.map(key => s[key]),
    hall,
    pool,
    ...machineTerrain.map(key => s[key]),
    ...maskTerrain.map(key => s[key]),
    s.palaceHeight ? palaceTerrain.map(key => s[key]).join(',') : '',
    ...terraceTerrain.map(key => s[key]),
    ...relicTerrain.map(key => s[key]),
    ...waterfrontTerrain.map(key => s[key]),
    s.stackHeight,
    s.monumentHeight,
    s.monumentSpacing,
    s.tiers,
    s.caveHeight,
    s.rockHeight,
    s.rockTilt,
    s.rockWidth,
    ...(slides(s) ? ['slide'] : []),
    +(s.region === 'Mud flats' && s.flow === 0),
    +(s.space === 'Gorge'),
    +s.fire,
    +s.riverEnabled,
    s.shelter,
    s.basin,
    s.depth,
    s.opening,
    s.bankStart,
    ...(gorgeLand(s)
      ? [
          s.bridgeModel,
          ...(s.bridgeModel === 'None' ? [] : bridgeKeys.map(key => s[key])),
          ...(s.foliage ? ledgeKeys.map(key => s[key]) : []),
        ]
      : []),
    ...(hasLakeCliff(s)
      ? [...cliffKey(s), s.foliage ? s.cliffTrees : 0, ...lakeCliffTerrain.map(key => s[key]), slideShape(s)]
      : []),
    ...(s.beachWidth && lakeLand(s) ? ['beach', s.beachWidth] : []),
    ...(frontLand(s) ? ['ice front'] : []),
  ].join('/')
}
/** The land without its slide, and a mud flat whether it is dry or not. It
 * stays the same scene when one of them comes or goes. */
export const plainKey = (s: Settings) =>
  fieldKey(
    Object.create(s, {
      slideRun: { value: 0 },
      flow: { value: s.region === 'Mud flats' ? 1 : s.flow },
    }) as Settings,
  )
/** The ground alone. The same bed carries any planting, so water keeps moving over it. */
export const bedKey = (s: Settings) =>
  fieldKey(Object.create(s, { foliage: { value: false }, plantLayout: { value: 'Wild bank' } }) as Settings)
/** The place and the size of the pool. The waves lie on a grid across it, so
 * they cannot go on in another one. */
export const poolPlace = (s: Settings) =>
  sceneBase(s) !== 'landscape'
    ? [sceneBase(s), s.resortEnabled, s.basin, s.space === 'Gorge'].join('/')
    : [s.region, s.basin, s.riverEnabled, s.space === 'Gorge'].join('/')

function decode(geometry: Uint8Array) {
  const stream = new DataView(geometry.buffer, geometry.byteOffset, geometry.byteLength)
  const meshes = []
  let offset = 0,
    vertexCount = 0,
    indexCount = 0
  // Size the two GPU uploads from the small mesh headers. Fill typed storage
  // directly instead of growing and copying two large JavaScript arrays.
  while (offset < geometry.byteLength) {
    const count = stream.getUint32(offset, true),
      length = stream.getUint32(offset + 4, true)
    meshes.push({ base: vertexCount, count, start: indexCount, length })
    vertexCount += count
    indexCount += length
    offset += 8 + count * 16 + length * 2
    offset += offset % 4
  }
  const vertices = new Float32Array(vertexCount * 8)
  const indices = new Uint32Array(indexCount)
  offset = 0
  for (const { base, count, start, length } of meshes) {
    offset += 8
    for (let v = 0; v < count; v++) {
      for (let k = 0; k < 8; k++) {
        vertices[(base + v) * 8 + k] = stream.getInt16(offset, true) / (k < 3 ? 8192 : k < 6 ? 32767 : 16384)
        offset += 2
      }
    }
    for (let i = 0; i < length; i++, offset += 2) indices[start + i] = base + stream.getUint16(offset, true)
    offset += offset % 4
  }
  breakFace(vertices, meshes[2]!)
  return { meshes, vertices, indices }
}

/** Scan 2 was cut off flat. Edge-on, that side stands in the pool as a dead
 * straight upright line. Lean it and break it into ledges. */
function breakFace(vertices: Float32Array, { base, count }: { base: number; count: number }) {
  const push = (x: number, y: number, z: number) => {
    const t = Math.min(1, Math.max(0, (-0.62 - x) / 0.36))
    return (
      t *
      t *
      (3 - 2 * t) *
      (0.3 * (y - 0.05) +
        0.085 * Math.sin(5.2 * y + 2.1 * z + 0.6) +
        0.075 * Math.sin(3.1 * z - 1.7 * y + 2) +
        0.04 * Math.sin(11 * y - 6 * z) +
        0.03 * Math.sin(13 * z + 4 * y))
    )
  }
  for (let i = base * 8; i < (base + count) * 8; i += 8) {
    const [x, y, z, nx, ny, nz] = vertices.subarray(i, i + 6) as unknown as [
      number,
      number,
      number,
      number,
      number,
      number,
    ]
    if (x >= -0.62) continue
    const f = push(x, y, z),
      e = 0.001
    // A shift along x turns the normal by the slope of the shift.
    const slope = [push(x + e, y, z), push(x, y + e, z), push(x, y, z + e)].map(g => (g - f) / e)
    const k = nx / (1 + slope[0]!),
      n = [nx - k * slope[0]!, ny - k * slope[1]!, nz - k * slope[2]!]
    const size = Math.hypot(...n)
    vertices[i] = x + f
    for (let j = 0; j < 3; j++) vertices[i + 3 + j] = n[j]! / size
  }
}

// The hosted build preloads the packed scans as a cacheable binary asset.
// Offline and test bundles embed the bytes. The worker reuses the decoded scans.
export type Scans = ReturnType<typeof decode>
let scans: Scans | undefined = geometry instanceof Uint8Array ? decode(geometry) : undefined

export function useScans(data: Scans) {
  scans = data
}
export function fieldScans() {
  if (!scans) throw Error('Landscape scans have not loaded.')
  return scans
}
export const hasScans = () => !!scans
// Undo build/pack-scans.mjs before using the regular mesh reader. Check
// headers before indexing or allocating from the downloaded mesh counts.
export function unpackScans(planes: Uint8Array, size: number) {
  if (!size || planes.length !== size) throw Error('Incomplete landscape scans.')
  const bytes = planes.slice()
  const data = new DataView(bytes.buffer, bytes.byteOffset, size)
  let at = 0
  function block(count: number, stride: number) {
    if (at + count * stride * 2 > size) throw Error('Invalid landscape mesh.')
    for (let field = 0; field < stride; field++) {
      let value = 0
      const start = at + field * count * 2
      for (let i = 0; i < count; i++) {
        value = (value + planes[start + i]! + (planes[start + count + i]! << 8)) & 65535
        data.setUint16(at + 2 * (i * stride + field), value, true)
      }
    }
    at += count * stride * 2
  }
  while (at < size) {
    const vertices = data.getUint32(at, true)
    const indices = data.getUint32(at + 4, true)
    at += 8
    block(vertices, 8)
    block(indices, 1)
    at += at % 4
  }
  if (at !== size) throw Error('Invalid landscape alignment.')
  return bytes
}
async function download() {
  if (typeof geometry !== 'string') throw Error('Missing landscape scans.')
  const link =
    typeof document !== 'undefined' && (document.getElementById('field-scans') as HTMLLinkElement | null)
  const packed =
    link && link.dataset.packed && link.getAttribute('href') === link.dataset.packed ? link : undefined
  const response = await fetch(packed?.href ?? geometry)
  if (!response.ok) throw Error('Unable to load landscape scans.')
  if (packed) {
    if (!response.body) throw Error('Missing landscape scans.')
    const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
    const planes = new Uint8Array(await new Response(stream).arrayBuffer())
    scans = decode(unpackScans(planes, Number(packed.dataset.size)))
  } else scans = decode(new Uint8Array(await response.arrayBuffer()))
}
let loading: Promise<void> | undefined
/** Everyone who asks shares one download. After a failure the next one tries again. */
export function loadScans(): Promise<void> {
  if (scans) return Promise.resolve()
  loading ??= download().finally(() => {
    loading = undefined
  })
  return loading
}

type Point = [number, number, number]
const unit = (n: number): Point => [n, n, n]

const bounds = new WeakMap<Scans, ReturnType<typeof scanBoxes>>()
export function localBoxes(scans: Scans) {
  let boxes = bounds.get(scans)
  if (!boxes) {
    boxes = scanBoxes(scans)
    bounds.set(scans, boxes)
  }
  return boxes
}

export function populate(s: Settings, terrain: Terrain, plan = bankPlan(s)) {
  if (sceneBase(s) !== 'landscape') return { draws: [], values: new Float32Array() }
  const scans = fieldScans()
  const { meshes, vertices, indices } = scans
  const { site, cutBank } = plan
  const rockBounds = plan.natural.length > 0 && localBoxes(scans)
  const groups = meshes.map(() => [] as number[])
  // The lake cliff and the gorge have stone and trees of their own.
  if ((hasLakeCliff(s) || hasGorge(s)) && !cutBank) return { draws: [], values: new Float32Array() }
  const cave = s.region === 'Cavern'
  const meadow = [
    'Open highlands',
    'Lunar surface',
    'Frozen moon',
    'Ancient ruins',
    'Outer space',
    'Mud flats',
  ].includes(s.region)
  const variant = Math.round(s.terrainSeed)
  let seed = 68072 + Math.imul(variant, 0x85ebca6b)
  const random = () => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 4294967296
  }
  const matrix = new Matrix4(),
    v = new Vector3()
  const coords = new Float32Array(Math.max(...meshes.map(mesh => mesh.count)) * 3)
  let shapeRocks = true
  let cuts = plan.natural
  const slid = slides(s)
  function place(
    id: number,
    pos: Point | [number, { embed: number }, number],
    scale: Point,
    yaw: number,
    pitch = 0,
    roll = 0,
    solid = true,
    density = 0,
  ) {
    if (cutBank && id < 5) return
    if (site && !s.foliage && id >= 5) {
      // Preserve the seed for interleaved rocks without uploading leaves
      // that the active site cannot draw.
      random()
      random()
      return
    }
    if (s.oreForge && id < 5 && forgePit(s.oreForge, pos[0], pos[2])) return
    if (shapeRocks && id < 5 && pos[2] > -3.8 && s.region !== 'Cavern') {
      scale = [scale[0] * s.rockWidth, scale[1] * s.rockHeight, scale[2] * s.rockWidth]
      roll += Math.sign(pos[0]) * s.rockTilt * 0.5
    }
    const settles =
      slid &&
      solid &&
      id > 0 &&
      id < 5 &&
      typeof pos[1] === 'number' &&
      slideSettles(pos[0], pos[1], pos[2], ...scale)
    if (settles) {
      pitch *= 0.2
      roll *= 0.2
    }
    const mesh = meshes[id]!
    matrix
      .makeRotationFromEuler(new Euler(pitch, yaw, roll, 'YXZ'))
      .scale(v.fromArray(scale))
      .setPosition(pos[0], typeof pos[1] === 'number' ? pos[1] : 0, pos[2])
    if (settles || typeof pos[1] !== 'number') {
      // Scan origins vary. Project the actual vertices after tilt and nonuniform
      // scaling so even a very small stone intersects the bed at any depth.
      const a = matrix.elements
      let low = Infinity
      let high = -Infinity
      for (let i = 0; i < mesh.count; i++) {
        const k = (mesh.base + i) * 8
        const y = a[1] * vertices[k]! + a[5] * vertices[k + 1]! + a[9] * vertices[k + 2]!
        low = Math.min(low, y)
        high = Math.max(high, y)
      }
      // A third of a stone at a slide's foot stands in the water, so no edge
      // hangs clear of it.
      a[13] =
        typeof pos[1] === 'number'
          ? Math.min(pos[1], -low - 0.34 * (high - low))
          : -s.depth - high + Math.min(s.depth * 0.74, (high - low) * (1 - pos[1].embed))
    }
    // A scan is a single indexed instance. Only remove those whose
    // transformed bounds meet the cut. Consume both random values even
    // when omitted so later placements remain on the original bank.
    const shade = 0.74 + random() * 0.45
    const phase = random() * 6.28
    if (id < 5 && rockBounds) {
      const box = rockBounds.get(mesh.start)!.clone().applyMatrix4(matrix)
      // A rejected scan contributes neither triangles nor contact heights.
      for (const cut of cuts) if (overlaps(cut, box.min.x, box.max.x, box.min.z, box.max.z)) return
    }
    const m = matrix.elements
    const layer = id === 0 ? 3 : id < 5 ? 5 : id < 7 ? 7 : id < 9 ? 8 : 9
    groups[id]!.push(
      m[0],
      m[4],
      m[8],
      m[12],
      m[1],
      m[5],
      m[9],
      m[13],
      m[2],
      m[6],
      m[10],
      m[14],
      layer,
      density,
      shade,
      phase,
    )
    if (layer > 5 || !solid) return
    for (let i = 0; i < mesh.count; i++)
      v.fromArray(vertices, (mesh.base + i) * 8)
        .applyMatrix4(matrix)
        .toArray(coords, i * 3)
    terrain.addIndexed(coords, indices, mesh.base, mesh.start, mesh.length)
  }

  const spread = (x: number, z: number) => bankPosition(s, x, z)
  {
    // Exposed layers of the spillway and projecting shoulders of the gorge.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const z = i === 0 && s.region === 'Power station' ? -6.6 : -4.65 + i * 3.64
        const h = meadow ? 1.4 : 3.3 + random() * 1.85
        place(
          0,
          [spread(side * (5.95 + random() * 0.56) - 0.64, z), h * 0.57 - 0.65, z],
          [2.25, h * 0.76, 1.68],
          -side * 1.56 + random() * 0.3,
          0,
          side * 0.14,
        )
      }
      for (let i = 0; i < 22; i++) {
        const z = i * 0.56 - 3.6
        const x = spread(side * (4.02 + random() * 0.94 + Math.sin(z) * 0.4) - 0.56, z)
        if (s.fire && Math.hypot(PIT.x - x, PIT.z - z) < 2.6) continue
        const r = 0.52 + random() ** 2 * 1.16
        place(1 + (i % 4), [x, r * 0.24 - 0.13, z], [r, r * 0.74, r], random() * 6.28, random() * 0.45)
      }
    }
    if (s.region !== 'Mud flats' || s.flow > 0) {
      const z = s.region === 'Power station' ? -6.62 : -4.62
      for (let i = 0; i < 4; i++) place(0, [-4.9 + i * 2.84, 2.55, z], [1.43, 2.74, 1.27], 0.04 * i)
    }
    if (s.region !== 'Mud flats' || s.flow > 0) place(3, [-3.96, 1.92, -2.41], [1.38, 1.12, 1.07], 2.1)
    if (variant) {
      // Cluster exposed stones along one or both banks, leaving a different
      // stretch of open water in front of the plunge on each terrain.
      for (const side of [-1, 1]) {
        const center = 2.6 + random() * 4.6
        const width = 2.8 + random() * 1.1
        for (let i = 0; i < 4; i++) {
          const z = center + (random() - 0.5) * 3.6
          const x = spread(-0.6 + side * (width + random() - 0.5), z)
          const r = (i === 0 ? 1.25 : 0.3 + random() * 0.55) * (0.6 + random() * 0.6)
          place(i + 1, [x, -r * random() * 0.8, z], [r, r * 0.72, r * 1.16], random() * 6.28)
        }
      }
    } else {
      place(2, [spread(-3.66, 6.39), 0.09, 6.39], [1.18, 0.83, 1.14], 1.25)
      place(4, [spread(2.94, 6.88), -0.15, 6.88], [1.48, 0.75, 1.12], 2.72)
      place(1, [cave ? 3.64 : 1.88, cave ? -0.65 : -0.16, 3.33], [0.68, 0.55, 0.61], 1.9)
      place(2, [-2.54, -0.07, 1.7], [0.46, 0.34, 0.45], 1.23)
      place(3, [spread(-2.76, 7.12), 0.06, 7.12], [0.42, 0.38, 0.35], 0.55)
      for (const side of [-1, 1])
        place(2, [side < 0 ? -3.81 : 2.95, -0.31, 6.71], [1.35, 1.14, 1.1], side * 2.43)
    }
    for (let i = 0; i < 45; i++) {
      const x = random() * 7 - 4,
        z = 1 + random() * 10,
        r = 0.12 + random() * 0.31
      place(2, [x, { embed: 0.27 + random() * 0.29 }, z], unit(r), i * 3.8)
    }
  }
  shapeRocks = false
  // A sheltered stone alcove on the left bank. Its ceiling casts shadows
  // but stays out of the single-height pool collision field below it.
  const deep = s.shelter === 'Deep cave' || (s.shelter === 'Landscape' && cave)
  if (s.fire || deep || s.shelter === 'Rock shelter') {
    cuts = plan.fixed
    const { x, y, z } = PIT
    place(3, [x - 0.75, y - 1.14, z - 0.04], [2.22, 0.99, 1.96], 1.67)
    if (deep || s.shelter === 'Rock shelter') {
      place(0, [x - 1.15, y + 1.06, z - 2.4], [1.62, 1.64, 0.88], 0.42)
      place(0, [x - 2.6, y + 1.08, z - 0.1], [2.11, 1.8, 0.86], 1.55)
      // Keep the stone ledge below the sightline to the fire.
      if (deep) place(2, [x - 2.61, y - 0.26, z + 0.45], [1.28, 0.57, 0.91], 1.8)
    }
    cuts = plan.natural
  }

  {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const z = 7.85 + i * 0.43
        const bank = side * (2.98 + i * 0.23) - 0.6
        const x = spread(bank, z)
        place(2, [x, -0.24, z], unit(0.94), i * 2.21)
        const site = plantSite(terrain, x, z, 'fern', s, 17, undefined, plan)
        if (site)
          place(
            5,
            [site.x, site.y - 0.11, site.z],
            unit(1.47 + i * 0.25),
            i * 1.61,
            0.26,
            side * 0.28,
            false,
            -0.14 - 0.23 * i,
          )
      }
    }
    // Sample the collision field so stems start in cracks and ledges.
    for (let i = 0; i < 235; i++) {
      const sign = i % 2 === 0 ? -1 : 1,
        z = random() * 13 - 3.86
      const inner = s.plantLayout === 'Waterside' ? 2.44 : 2.91
      const width = s.plantLayout === 'Waterside' ? 1.6 : 2.11
      const x = spread(-0.61 + sign * (inner + random() * width), z)
      const bush = i % 5 === 0
      const site = plantSite(terrain, x, z, bush ? 'shrub' : 'fern', s, 5, undefined, plan)
      if (!site) continue
      const id = bush ? 7 + (i % 2) : i % 4 === 0 ? 9 : 5 + Math.floor(random() * 2)
      const r =
        (bush ? 0.62 + random() * 0.76 : 0.63 + random() * 1.15) * (0.84 + 0.16 * Math.exp(-0.71 * site.y))
      const density = patchDensity(random() * 0.97, site.x, site.z, s.plantLayout)
      place(
        id,
        [site.x, site.y - 0.094 * r, site.z],
        unit(r),
        i * 2.4,
        -0.16 * site.dz,
        0.12 * sign + 0.18 * site.dx,
        false,
        density,
      )
    }
    for (const side of [-1, 1])
      for (let i = 0; i < 15; i++) {
        const z = random() * 9 - 5.3
        const x = spread(side * (4.62 + random() * 1.32) - 0.75, z)
        const site = plantSite(terrain, x, z, 'shrub', s, 9, undefined, plan)
        if (!site) continue
        place(
          7 + (i % 2),
          [site.x, site.y - 0.17, site.z],
          unit(0.9 + random() * 1.04),
          random() * 6.28,
          0.06,
          side * 0.3,
          false,
          random() * 0.85,
        )
      }
  }

  const draws = []
  const values: number[] = []
  for (const [id, group] of groups.entries()) {
    if (!group.length) continue
    draws.push({ ...meshes[id]!, first: values.length / 16, instances: group.length / 16, plant: id >= 5 })
    values.push(...group)
  }
  return { draws, values: new Float32Array(values) }
}

// All stages use the same scans. Only instance placements change per scene.
export function uploadScans(device: GPUDevice) {
  const upload = (group: ResourceGroup, data: Float32Array | Uint16Array | Uint32Array, usage: number) => {
    const buffer = group.add(
      device.createBuffer({ size: data.byteLength, usage: usage | GPUBufferUsage.COPY_DST }),
    )
    device.queue.writeBuffer(buffer, 0, data)
    return buffer
  }
  const scans = fieldScans()
  // Keep the original CPU collision indices. The packed GPU list can
  // use 16 bits if every vertex fits and the write is four-byte aligned.
  const narrow = scans.vertices.length / 8 <= 65536 && scans.indices.length % 2 === 0
  const indexFormat: GPUIndexFormat = narrow ? 'uint16' : 'uint32'
  const boxes = localBoxes(scans)
  const refined = new Map<number, { vertices: GPUBuffer; indices: GPUBuffer; length: number }>()
  const createReflection = () => {
    const { data, ranges } = reflectionRocks(scans, boxes)
    return allocateTogether(group => ({ indices: upload(group, data, GPUBufferUsage.INDEX), ranges }))
  }
  // Shared by both stages of a transition, lazily on the first Low mirror.
  let reflection: ReturnType<typeof createReflection> | undefined
  const shared = allocateTogether(group => ({
    vertices: upload(group, scans.vertices, GPUBufferUsage.VERTEX | GPUBufferUsage.STORAGE),
    indices: upload(
      group,
      narrow ? new Uint16Array(scans.indices) : scans.indices,
      GPUBufferUsage.INDEX | GPUBufferUsage.STORAGE,
    ),
  }))
  return {
    ...shared,
    indexFormat,
    boxes,
    fine(mesh: ScanBatch) {
      const macro = mesh.level === 'macro'
      const key = macro ? -1 - mesh.start : mesh.start
      let buffers = refined.get(key)
      if (!buffers) {
        const { vertices, indices } = refineSurface(scans, mesh, boxes.get(mesh.start)!, macro)
        buffers = allocateTogether(group => ({
          vertices: upload(group, vertices, GPUBufferUsage.VERTEX),
          indices: upload(group, indices, GPUBufferUsage.INDEX),
          length: indices.length,
        }))
        refined.set(key, buffers)
      }
      return buffers
    },
    releaseFine() {
      for (const { vertices, indices } of refined.values()) {
        vertices.destroy()
        indices.destroy()
      }
      refined.clear()
    },
    get reflection() {
      if (narrow) reflection ??= createReflection()
      return reflection
    },
    releaseReflection() {
      reflection?.indices.destroy()
      reflection = undefined
    },
  }
}

// Queue writes precede submission of the entire command buffer. Keep the
// shadow list and both camera lists in nonoverlapping buffer ranges.
const slotBytes = 64 * 512

export class Field {
  private views: ScanView[] = []
  private local?: GPUBuffer
  private sun?: ScanView
  private readonly instances: GPUBuffer
  private draws: ReturnType<typeof populate>['draws'] = []
  private planted: Pick<ReturnType<typeof populate>, 'draws' | 'values'> = {
    draws: [],
    values: new Float32Array(),
  }
  constructor(
    private readonly device: GPUDevice,
    private readonly meshes: ReturnType<typeof uploadScans>,
  ) {
    this.instances = device.createBuffer({
      size: 3 * slotBytes,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
    })
  }
  /** Every rock of the field as it stands, for what grows on it. */
  get supports(): Support[] {
    const { vertices, indices, indexFormat: format } = this.meshes,
      { values, draws } = this.planted
    return draws
      .filter(d => !d.plant)
      .flatMap(d =>
        Array.from({ length: d.instances }, (_, i) => ({
          vertices,
          triangles: d.length / 3,
          indices: { buffer: indices, format, start: d.start },
          place: values.subarray(16 * (d.first + i), 16 * (d.first + i) + 12),
        })),
      )
  }
  update(s: Settings, terrain: Terrain, field = populate(s, terrain)) {
    this.planted = field
    const { draws, values } = field
    this.draws = draws
    delete this.sun
    if (!draws.length) this.releaseLocal()
    const bounds = placedBoxes(this.meshes.boxes, field)
    this.views = [new ScanView(field, bounds), new ScanView(field, bounds)]
    if (values.length) this.device.queue.writeBuffer(this.instances, 0, values)
  }
  // scanSun collapses a density-hidden plant to one point. Keep every
  // off-camera caster, but skip these entirely degenerate instances.
  shadows(s: Settings) {
    const source = this.views[0]
    if (!source || !this.draws.length || !s.foliage) return
    this.sun ??= source.fork()
    const packed = this.sun.update(s, undefined, false)
    if (packed) this.device.queue.writeBuffer(this.instances, 0, packed)
    this.draws = this.sun.draws
  }
  releaseLocal() {
    if (!this.local) return
    this.local.destroy()
    delete this.local
    this.views.length = 2
  }
  project(
    s: Settings,
    vp: Matrix4,
    mirror: boolean,
    face?: number,
    pixels = 0,
    vegetation = 0,
    rocks = false,
  ) {
    if (!this.draws.length) return
    let view = this.views[+mirror]!
    let buffer = this.instances
    let offset = (1 + Number(mirror)) * slotBytes
    if (face !== undefined) {
      // A new probe records all six views in one command buffer. Later
      // refreshes roll through one face at a time, reusing the same lists.
      this.local ??= this.device.createBuffer({
        label: 'Local reflection placements',
        size: 6 * slotBytes,
        usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
      })
      buffer = this.local
      offset = face * slotBytes
      const slot = 2 + face
      this.views[slot] ??= view.fork()
      view = this.views[slot]
    }
    const packed = view.update(s, vp, mirror)
    if (packed) this.device.queue.writeBuffer(buffer, offset, packed)
    const draws: ScanBatch[] =
      pixels && !mirror && face === undefined && linearProjection(s)
        ? view.detail(pixels, vegetation, rocks)
        : view.draws
    return { draws, buffer, offset }
  }
  draw(
    pass: GPURenderPassEncoder,
    pipeline: GPURenderPipeline,
    foliage: boolean,
    projected?: ReturnType<Field['project']>,
    mode: 'all' | 'leaves' | 'reflection' = 'all',
  ) {
    if (!this.draws.length) return
    pass.setPipeline(pipeline)
    pass.setVertexBuffer(0, this.meshes.vertices)
    pass.setVertexBuffer(1, projected?.buffer ?? this.instances, projected?.offset ?? 0, slotBytes)
    let bound: GPUBuffer | undefined
    const draws: ScanBatch[] = projected?.draws ?? this.draws
    for (const d of draws) {
      if (!d.instances || (d.plant ? !foliage : mode === 'leaves')) continue
      if (d.level === 'fine' || d.level === 'macro') {
        const fine = this.meshes.fine(d)
        if (bound !== fine.indices) {
          pass.setVertexBuffer(0, fine.vertices)
          pass.setIndexBuffer(fine.indices, 'uint32')
          bound = fine.indices
        }
        pass.drawIndexed(fine.length, d.instances, 0, 0, d.first)
        continue
      }
      const compact =
        (mode === 'reflection' || d.level === 'coarse') && !d.plant ? this.meshes.reflection : undefined
      const range = compact ? compact.ranges.get(d.start)! : d
      const indices = compact?.indices ?? this.meshes.indices
      if (bound !== indices) {
        if (bound) pass.setVertexBuffer(0, this.meshes.vertices)
        pass.setIndexBuffer(indices, this.meshes.indexFormat)
        bound = indices
      }
      pass.drawIndexed(range.length, d.instances, range.start, 0, d.first)
    }
  }
  destroy() {
    this.instances.destroy()
    this.local?.destroy()
  }
}
