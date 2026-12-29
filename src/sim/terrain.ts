import { Vector3 } from 'three'
import type { Vines } from '@waterfallsim/studio/graphics/vine-parts'
import type { BranchSite } from '@waterfallsim/studio/scene/branches'
import type { Buildings } from '@waterfallsim/studio/scene/built-space'
import type { PlacedRock } from '@waterfallsim/studio/scene/placed-rocks'
import type { Trunks } from '@waterfallsim/studio/scene/trunks'

/** The original width of the pool in metres. Its back edge stays at -POOL / 2 when it grows. */
export const POOL = 24

export function outsidePool(p: Vector3, span: number) {
  return Math.max(Math.abs(p.x), Math.abs(p.z - (span - POOL) * 0.5)) > span / 2
}

// The height field already contains ground and contact caps. Waterway
// corners use channel coordinates until scene.wgsl places them upstream.
// Keep those templates out of world-space maps, as in light-grid.wgsl.
export const fixedObstacle = (material: number) =>
  material !== 0 && material !== 4 && material !== 5.15625 && material !== 5.1875

const N = 256
// Local projection towards the viewer and up the cliff at 45 degrees.
// Both a crown and a vertical wall are single-valued in (x, z-y). Keep
// its pitch independent of the basin size, even on the widest terrain.
export const FACE = 160
export const pitch = .05
const left = -5
const back = -7
// Ten metres around the bank include the shoulders beyond both ends.
const foot = 80, footPitch = .125, footLeft = -6, footBack = -4

export function faceHeight(face: Float32Array, x: number, d: number) {
  const u = (x - left) / pitch, v = (d - back) / pitch
  if (u < 0 || v < 0 || u >= FACE - 1 || v >= FACE - 1) return -1
  const i = Math.floor(u), j = Math.floor(v), k = i + FACE * j, a = u - i, b = v - j
  return (1 - b) * (face[k]! * (1 - a) + face[k + 1]! * a)
    + b * (face[k + FACE]! * (1 - a) + face[k + FACE + 1]! * a)
}

/** Orthographic raster of the riverbed, shared by object collisions and the GPU shoreline. */
/** One plant of the banks. */
export interface PlantSpot {
  x: number; z: number
  /** The height it comes up to, and how far it reaches to the sides, in meters. */
  top: number; wide: number
  /** The setting that thins it out, and the share of that from which it is there. */
  kind: 'shrubs' | 'grass' | 'hemp' | 'foreground'; from: number
}

export class Terrain {
  branches: readonly BranchSite[] | undefined
  vines: Vines | undefined
  face: Float32Array | undefined
  /** Plan view at the foot of the ledges. The oblique face misses the
   * bases of overhangs and ends before the longer streams reach the pool. */
  footing: Float32Array | undefined
  /** The cliff behind the rock of a slide. No falls strike it, but icicles hang from it. */
  behind: Float32Array | undefined
  /** This land without the rock of a slide. Trees keep the places they have there. */
  bare: Terrain | undefined
  /** The author's own rocks in the falls. These heights hold only the ones
   * that stand in the pool, and the ledges none of them. */
  rocks: readonly PlacedRock[] | undefined
  /** Giant trunks that the camera goes around. */
  trunks: Trunks | undefined
  readonly heights = new Float32Array(N * N)
  /** 1 where a column, a wall or a machine stands, see solid-cells.ts. The heights leave those out. */
  solid: Uint8Array<ArrayBuffer> | undefined
  /** Obstacles above a channel that supplies its own ground. Absent means
   * the ordinary mask applies. */
  channelSolid: Uint8Array<ArrayBuffer> | undefined
  /** Left, right, back, front and top of each stone before the channel turns. */
  channelRocks: Float32Array<ArrayBuffer> | undefined
  /** Where buildings stand and how high. */
  buildings: Buildings | undefined
  /** Another ground that takes in all that is added to this one. */
  twin: Terrain | undefined
  /** Whatever grows in front of a deer can hide it. */
  plants: readonly PlantSpot[] | undefined
  private readonly dx: number
  private readonly origin: number
  private ridges: Float32Array | undefined
  private bed: Float32Array | undefined
  get spacing() {
    return this.dx
  }
  constructor(vertices: Float32Array, vertexCount: number, span = POOL, depth = 2.4, ledges = false) {
    this.dx = span / N
    this.origin = POOL / 2 / this.dx
    this.heights.fill(-depth)
    if (ledges) {
      this.face = new Float32Array(FACE * FACE).fill(-1)
      this.footing = new Float32Array(foot * foot).fill(-1)
    }
    this.add(vertices, vertexCount)
  }
  /** The same land with heights of its own, to add a rock to. It has no ledges yet. */
  copy() {
    const next = new Terrain(new Float32Array(), 0, this.dx * N, 0)
    next.heights.set(this.heights)
    next.footing = this.footing?.slice()
    next.branches = this.branches
    next.vines = this.vines
    next.solid = this.solid
    next.channelSolid = this.channelSolid
    next.channelRocks = this.channelRocks
    next.buildings = this.buildings
    next.plants = this.plants
    next.trunks = this.trunks
    return next
  }
  add(vertices: Float32Array, vertexCount: number) {
    this.ridges = undefined
    this.bed = undefined
    for (let i = 0; i < vertexCount * 8; i += 24) {
      // Include basalt slabs and the stepped altar in the pool boundary.
      const material = vertices[i + 6]
      if (material !== 0 && material !== 4) continue
      this.triangle(vertices, i, i + 8, i + 16)
    }
  }
  // Scans supply packed xyz and the slide has an interleaved vertex buffer.
  // Read positions in place without copying or expanding the triangle list.
  addIndexed(
    coords: Float32Array, indices: Uint16Array | Uint32Array,
    base: number, start: number, length: number, stride = 3,
  ) {
    this.ridges = undefined
    this.bed = undefined
    for (let i = start; i < start + length; i += 3)
      this.triangle(
        coords,
        (indices[i]! - base) * stride,
        (indices[i + 1]! - base) * stride,
        (indices[i + 2]! - base) * stride,
      )
  }
  private triangle(vertices: Float32Array, a: number, b: number, c: number) {
    const ax = vertices[a]!, ay = vertices[a + 1]!, az = vertices[a + 2]!
    const bx = vertices[b]!, by = vertices[b + 1]!, bz = vertices[b + 2]!
    const cx = vertices[c]!, cy = vertices[c + 1]!, cz = vertices[c + 2]!
    // Exclude overhangs high above the jets and rocks out in the pool.
    // Both the bank triangles and transformed solid scans take this path.
    if (this.face && Math.min(ax, bx, cx) < 3 && Math.max(ax, bx, cx) > left &&
        Math.min(az, bz, cz) < 1 && Math.max(az, bz, cz) > -3.2 &&
        Math.max(ay, by, cy) < 4 && Math.max(ay, by, cy) > 0) {
      this.raster(this.face, FACE,
        (ax - left) / pitch, ay, (az - ay - back) / pitch,
        (bx - left) / pitch, by, (bz - by - back) / pitch,
        (cx - left) / pitch, cy, (cz - cy - back) / pitch)
    }
    if (this.footing && Math.max(ay, by, cy) > 0 &&
        Math.min(ax, bx, cx) < footLeft + foot * footPitch && Math.max(ax, bx, cx) > footLeft &&
        Math.min(az, bz, cz) < footBack + foot * footPitch && Math.max(az, bz, cz) > footBack) {
      this.raster(this.footing, foot,
        (ax - footLeft) / footPitch, ay, (az - footBack) / footPitch,
        (bx - footLeft) / footPitch, by, (bz - footBack) / footPitch,
        (cx - footLeft) / footPitch, cy, (cz - footBack) / footPitch)
    }
    this.raster(this.heights, N,
      ax / this.dx + N / 2, ay, az / this.dx + this.origin,
      bx / this.dx + N / 2, by, bz / this.dx + this.origin,
      cx / this.dx + N / 2, cy, cz / this.dx + this.origin, this.twin?.heights)
  }
  private raster(heights: Float32Array, n: number,
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
    also?: Float32Array,
  ) {
    const minX = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
      maxX = Math.min(n - 1, Math.max(ax, bx, cx))
    if (minX > maxX) return
    const minZ = Math.max(0, Math.ceil(Math.min(az, bz, cz))),
      maxZ = Math.min(n - 1, Math.max(az, bz, cz))
    if (minZ > maxZ) return
    const det = (bx - ax) * (cz - az) - (bz - az) * (cx - ax)
    if (Math.abs(det) < 1e-8) return
    for (let z = minZ; z <= maxZ; z++)
      for (let x = minX; x <= maxX; x++) {
        const u = ((x - ax) * (cz - az) - (z - az) * (cx - ax)) / det
        const v = ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / det
        if (u < 0 || v < 0 || u + v > 1) continue
        const index = z * n + x, y = ay + u * (by - ay) + v * (cy - ay)
        heights[index] = Math.max(heights[index]!, y)
        if (also) also[index] = Math.max(also[index]!, y)
      }
  }
  /** The number of the cell around a place, or -1 outside. */
  cell(x: number, z: number) {
    const i = Math.round(x / this.dx) + N / 2,
      j = Math.round(z / this.dx + this.origin)
    return i < 0 || j < 0 || i >= N || j >= N ? -1 : i + j * N
  }
  at(x: number, z: number) {
    const cell = this.cell(x, z)
    return cell < 0 ? -2.4 : this.heights[cell]!
  }
  /** Highest ground under a rectangular footprint. A solid cell marks a
   * structure whose top is absent from the height map. Over a shaped river
   * the channel supplies its own surface, but structures still matter. */
  footprint(x: number, z: number, wide: number, deep: number, channel = false) {
    const solid = channel ? this.channelSolid ?? this.solid : this.solid
    if (channel && !solid?.length) return -Infinity
    const left = Math.max(0, Math.round((x - wide) / this.dx) + N / 2)
    const right = Math.min(N - 1, Math.round((x + wide) / this.dx) + N / 2)
    const back = Math.max(0, Math.round((z - deep) / this.dx + this.origin))
    const front = Math.min(N - 1, Math.round((z + deep) / this.dx + this.origin))
    const { heights } = this
    let top = -Infinity
    for (let row = back; row <= front; row++) {
      for (let k = row * N + left, end = row * N + right; k <= end; k++) {
        if (solid?.[k]) return Infinity
        if (!channel && heights[k]! > top) top = heights[k]!
      }
    }
    return top
  }
  /** Leave room for the seven centimetres of skin in front of the
   * landing. Test both sides of the cell even on a coarse wave grid. */
  onBank(x: number, z: number) {
    if (!this.footing) return false
    const i = Math.floor((x - footLeft) / footPitch)
    const start = Math.floor((z - footBack) / footPitch)
    const end = Math.floor((z + .07 - footBack) / footPitch) + 1
    if (i < 0 || i + 1 >= foot || start < 0 || end >= foot) return true
    for (let j = start; j <= end; j++) {
      const k = i + j * foot
      if (this.footing[k]! > 0 || this.footing[k + 1]! > 0) return true
    }
    return false
  }
  // A height belongs to the exact point rasterized on a triangle. The
  // requested coordinates may already be in midair past a sharp edge.
  samplePosition(x: number, z: number) {
    return {
      x: Math.round(x / this.dx) * this.dx,
      z: (Math.round(z / this.dx + this.origin) - this.origin) * this.dx,
    }
  }
  /** A camera approaching a sheer face needs warning before it reaches
   * the first solid cell. Propagate a slope-limited envelope from the
   * highest rock in each column, leaving the collision map unchanged. */
  private buildRidges(submerged = false) {
    const ridges = this.heights.slice()
    // A high cliff must not push a submerged eye out of the pool.
    // Keep the submerged slope, stop propagating dry land at the surface.
    if (submerged) {
      // At each cell corner store its highest neighbour. Interpolation can
      // then soften the crossing without ever dipping into a solid cell.
      const h = this.heights
      for (let i = 0; i < h.length; i++) {
        const x = i % N < N - 1 ? i + 1 : i
        const z = i < h.length - N ? N : 0
        ridges[i] = Math.min(0, Math.max(h[i] ?? 0, h[x] ?? 0, h[i + z] ?? 0, h[x + z] ?? 0))
      }
    }
    const drop = this.dx * (submerged ? 1.8 : 2.4)
    for (let z = 0; z < N; z++) {
      const start = N * z
      for (let i = start + 1; i < start + N; i++) ridges[i] = Math.max(ridges[i]!, ridges[i - 1]! - drop)
      for (let i = start + N - 2; i >= start; i--) ridges[i] = Math.max(ridges[i]!, ridges[i + 1]! - drop)
    }
    for (let i = N; i < ridges.length; i++) ridges[i] = Math.max(ridges[i]!, ridges[i - N]! - drop)
    for (let i = ridges.length - N - 1; i >= 0; i--) ridges[i] = Math.max(ridges[i]!, ridges[i + N]! - drop)
    return ridges
  }
  // A new raster also invalidates the camera's cached channel boundaries.
  get cameraBed() {
    this.bed ??= this.buildRidges(true)
    return this.bed
  }
  bedHeight(x: number, z: number) {
    return this.envelope(this.cameraBed, x, z, .5)
  }
  sightHeight(x: number, z: number) {
    this.ridges ??= this.buildRidges()
    return this.envelope(this.ridges, x, z, 0)
  }
  private envelope(cells: Float32Array, x: number, z: number, offset: number) {
    const ix = x / this.dx + N / 2 - offset,
      iz = z / this.dx + this.origin - offset
    const column = Math.max(0, Math.min(N - 1, ix)),
      row = Math.max(0, Math.min(N - 1, iz))
    const i = Math.min(N - 2, Math.floor(column)),
      j = Math.min(N - 2, Math.floor(row))
    const u = column - i,
      v = row - j,
      base = i + j * N
    const low = cells[base]! * (1 - u) + cells[base + 1]! * u
    const high = cells[base + N]! * (1 - u) + cells[base + N + 1]! * u
    // Continue the ramp at the edge of a finite collision map.
    return low * (1 - v) + high * v - (Math.abs(ix - column) + Math.abs(iz - row)) * 2.4 * this.dx
  }

  normal(x: number, z: number) {
    return new Vector3(
      this.at(x - this.dx, z) - this.at(x + this.dx, z),
      2 * this.dx,
      this.at(x, z - this.dx) - this.at(x, z + this.dx),
    ).normalize()
  }
}
