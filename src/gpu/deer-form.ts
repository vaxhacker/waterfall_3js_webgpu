import { deerStride } from '@waterfallsim/studio/graphics/deer-layouts'
import { jointIndex, joints, type Joint, type Point3 } from '@waterfallsim/studio/graphics/deer-rig'

/** What a patch of skin is. The shader paints by it. */
export const skins = { fur: 0, horn: 1, antler: 2, gland: 3 } as const
export type Skin = keyof typeof skins

/** x, y, z, half width, and the reach above and below the axis. "Above" is
 * forward on a leg, the back on the trunk and the nape on the neck. */
export type Station = readonly [x: number, y: number, z: number, wide: number, above: number, below: number]

/** A muscle, bone or whole trunk: an oval that changes along a curve. */
export interface Tube {
  /** One joint, or one for each station. */
  joint: Joint | readonly Joint[]
  stations: readonly Station[]
  /** Metres over which it melts into what is already there. */
  blend?: number
  /** Cut it out instead. */
  carve?: boolean
  /** Which way "wide" points, X unless the tube runs along X. */
  side?: Point3
  /** The left one of a pair. The right one is made from it. */
  pair?: boolean
  /** Hair lies along the stations (1) or against them (-1), this long in metres. */
  lay?: 1 | -1
  /** Or in a direction of its own. */
  flow?: Point3
  fur?: number
  skin?: Skin
  /** It only shapes the skin: joints and hair come from what lies around it. */
  relief?: boolean
  /** Metres over which its joints let go of the skin around it. */
  soft?: number
  /** How far the skin rises with a breath, 0 to 1. */
  breath?: number
  /** For a thick tube that bends and tapers: the ovals are swept along it, each
   * point belongs to one piece. Otherwise the round end of each piece stands out
   * over the thinner next one, and the pieces overlap on the inside of a bend. */
  swept?: boolean
}

const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))
const spline = (a: number, b: number, c: number, d: number, t: number) =>
  b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))

const stride = 31
interface Limb {
  tube: Tube
  first: number
  last: number
  joints: readonly number[]
  blend: number
  soft: number
}

/** The distance to a body made of tubes, and what the skin there belongs to. */
export class Form {
  private readonly data: Float32Array
  private readonly limbs: Limb[] = []
  private readonly owner: Int32Array
  private readonly reach: Float32Array
  constructor(tubes: readonly Tube[], smooth = 3) {
    const rows: number[] = [],
      owner: number[] = []
    const all = tubes.flatMap(tube => (tube.pair ? [tube, mirrored(tube)] : [tube]))
    for (const tube of [...all.filter(t => !t.carve), ...all.filter(t => t.carve)]) {
      const s = tube.stations,
        n = s.length - 1,
        first = owner.length
      const names = typeof tube.joint === 'string' ? [tube.joint] : tube.joint
      const at = (u: number) => {
        const i = Math.min(n - 1, Math.floor(u)),
          t = u - i
        const row = (k: number) => s[clamp(i + k, 0, n)]!
        return row(0).map((_, k) => {
          const v = spline(row(-1)[k]!, row(0)[k]!, row(1)[k]!, row(2)[k]!, t)
          return k < 3 ? v : Math.max(0.0005, v)
        })
      }
      const steps = n * (n > 1 ? smooth * (tube.swept ? 2 : 1) : 1)
      // The plane that two pieces share stands across the tube where they meet.
      const across = (i: number) => {
        const a = at((Math.max(0, i - 1) * n) / steps),
          b = at((Math.min(steps, i + 1) * n) / steps),
          d = [0, 1, 2].map(k => b[k]! - a[k]!),
          l = Math.hypot(...d) || 1e-6
        return d.map(v => v / l)
      }
      for (let i = 0; i < steps; i++) {
        const a = at((i * n) / steps),
          b = at(((i + 1) * n) / steps)
        const d = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!],
          length = Math.hypot(...d) || 1e-6
        const t = d.map(v => v / length) as unknown as Point3
        const wide = tube.side ?? [1, 0, 0],
          along = wide[0] * t[0] + wide[1] * t[1] + wide[2] * t[2]
        const x = wide.map((v, k) => v - along * t[k]!),
          l = Math.hypot(...x)
        const side = x.map(v => v / l) as unknown as Point3
        const up = [
          t[1] * side[2] - t[2] * side[1],
          t[2] * side[0] - t[0] * side[2],
          t[0] * side[1] - t[1] * side[0],
        ]
        rows.push(
          a[0]!,
          a[1]!,
          a[2]!,
          d[0]!,
          d[1]!,
          d[2]!,
          ...side,
          ...up,
          ...t,
          a[3]!,
          a[4]!,
          a[5]!,
          b[3]!,
          b[4]!,
          b[5]!,
          (i * n) / steps,
          ((i + 1) * n) / steps,
          1 / (length * length),
          tube.swept ? 1 + (i === 0 ? 1 : 0) + (i === steps - 1 ? 2 : 0) : 0,
          ...across(i),
          ...across(i + 1),
        )
        owner.push(this.limbs.length)
      }
      this.limbs.push({
        tube,
        first,
        last: owner.length,
        blend: tube.blend ?? 0.02,
        soft: tube.soft ?? 0.015,
        joints: s.map((_, i) => jointIndex[names[Math.min(i, names.length - 1)]!]),
      })
    }
    this.data = new Float32Array(rows)
    this.owner = new Int32Array(owner)
    this.reach = new Float32Array(owner.length)
    for (let i = 0; i < owner.length; i++) {
      const k = i * stride,
        d = this.data
      this.reach[i] =
        0.5 / Math.sqrt(d[k + 23]!) +
        Math.max(d[k + 15]!, d[k + 16]!, d[k + 17]!, d[k + 18]!, d[k + 19]!, d[k + 20]!)
    }
  }
  /** The pieces that matter within `radius` of a point. */
  near(x: number, y: number, z: number, radius: number) {
    const { data: d, reach, limbs } = this,
      list: number[] = []
    for (const limb of limbs)
      for (let i = limb.first; i < limb.last; i++) {
        const k = i * stride
        const px = x - d[k]! - 0.5 * d[k + 3]!,
          py = y - d[k + 1]! - 0.5 * d[k + 4]!,
          pz = z - d[k + 2]! - 0.5 * d[k + 5]!
        const far = radius + limb.blend + reach[i]!
        if (px * px + py * py + pz * pz < far * far) list.push(i)
      }
    return list
  }
  private along = 0
  private elsewhere = false
  private piece(i: number, x: number, y: number, z: number, settled = false) {
    const d = this.data,
      k = i * stride
    const px = x - d[k]!,
      py = y - d[k + 1]!,
      pz = z - d[k + 2]!
    let t = (px * d[k + 3]! + py * d[k + 4]! + pz * d[k + 5]!) * d[k + 23]!,
      between = false
    this.elsewhere = false
    const swept = d[k + 24]!
    if (swept) {
      const past = px * d[k + 25]! + py * d[k + 26]! + pz * d[k + 27]!
      const left =
        (d[k + 3]! - px) * d[k + 28]! + (d[k + 4]! - py) * d[k + 29]! + (d[k + 5]! - pz) * d[k + 30]!
      between = past >= 0 && left >= 0
      if (between) t = past / (past + left || 1)
      else this.elsewhere = past < 0 ? !((swept - 1) & 1) : !((swept - 1) & 2)
      if (settled && this.elsewhere) return 9
    }
    t = clamp(t)
    const qx = px - t * d[k + 3]!,
      qy = py - t * d[k + 4]!,
      qz = pz - t * d[k + 5]!
    const a = qx * d[k + 6]! + qy * d[k + 7]! + qz * d[k + 8]!
    const b = qx * d[k + 9]! + qy * d[k + 10]! + qz * d[k + 11]!
    const c = between ? 0 : qx * d[k + 12]! + qy * d[k + 13]! + qz * d[k + 14]!
    const wide = d[k + 15]! + t * (d[k + 18]! - d[k + 15]!)
    const o = b > 0 ? 16 : 17,
      high = d[k + o]! + t * (d[k + o + 3]! - d[k + o]!)
    const cap = Math.min(
      wide,
      0.5 * (d[k + 16]! + d[k + 17]! + t * (d[k + 19]! + d[k + 20]! - d[k + 16]! - d[k + 17]!)),
    )
    this.along = d[k + 21]! + t * (d[k + 22]! - d[k + 21]!)
    const u = a / wide,
      v = b / high,
      w = c / cap
    const k0 = Math.sqrt(u * u + v * v + w * w)
    if (k0 < 1e-4) return -Math.min(wide, high)
    const e = u / wide,
      f = v / high,
      h = w / cap
    return (k0 * (k0 - 1)) / Math.sqrt(e * e + f * f + h * h)
  }
  /** The tube that the piece at `j` belongs to: the distance to its skin, the
   * piece that is nearest and how far along, and where the next tube begins. */
  private readonly tube = { d: 9, u: 0, piece: 0, next: 0 }
  private nearest(list: readonly number[], j: number, x: number, y: number, z: number) {
    const { owner, tube } = this,
      id = owner[list[j]!]!
    let settled = false
    tube.d = 9
    tube.u = 0
    tube.piece = list[j]!
    for (; j < list.length && owner[list[j]!] === id; j++) {
      const d = this.piece(list[j]!, x, y, z, settled),
        own = !this.elsewhere
      // A piece that the point belongs to goes before all others, however near they are.
      if (own === settled ? d >= tube.d : settled) continue
      settled = own
      tube.d = d
      tube.u = this.along
      tube.piece = list[j]!
    }
    tube.next = j
    return tube
  }
  /** Distance to the skin, negative inside. */
  distance(x: number, y: number, z: number, list: readonly number[]) {
    let whole = 9
    for (let j = 0; j < list.length; ) {
      const limb = this.limbs[this.owner[list[j]!]!]!,
        { d, next } = this.nearest(list, j, x, y, z)
      j = next
      const k = limb.blend,
        gap = limb.tube.carve ? whole + d : whole - d
      const h = Math.max(0, k - Math.abs(gap)) / k,
        melt = h * h * k * 0.25
      whole = limb.tube.carve ? Math.max(whole, -d) + melt : Math.min(whole, d) - melt
    }
    return whole
  }
  /** Who carries the skin at a point: four joints with their shares, the lie
   * of the hair and the marks of the nearest tube. */
  owners(x: number, y: number, z: number, list: readonly number[], bind?: Zone['bind']) {
    const { data } = this,
      found: { d: number; u: number; limb: Limb; piece: number }[] = []
    for (let j = 0; j < list.length; ) {
      const limb = this.limbs[this.owner[list[j]!]!]!,
        { d, u, piece, next } = this.nearest(list, j, x, y, z)
      j = next
      if (!limb.tube.carve && !limb.tube.relief) found.push({ d, u, limb, piece })
    }
    const nearest = Math.min(...found.map(({ d }) => d))
    const share = new Float32Array(joints.length),
      lay = [0, 0, 0]
    let fur = 0,
      breath = 0,
      total = 0,
      top = found[0]!
    for (const one of found) {
      const { limb, d, u, piece } = one,
        { tube } = limb
      if (d === nearest) top = one
      // The hair turns more slowly from one muscle to the next than the joints do.
      const comb = Math.exp((nearest - d) / 0.06)
      if (comb > 0.004)
        for (let k = 0; k < 3; k++)
          lay[k]! += comb * (tube.flow?.[k] ?? (tube.lay ?? 1) * data[piece * stride + 12 + k]!)
      const w = Math.exp((nearest - d) / limb.soft)
      if (w < 0.004) continue
      const i = Math.min(limb.joints.length - 2, Math.floor(u)),
        t = u - i,
        s = t * t * (3 - 2 * t)
      share[limb.joints[i]!]! += w * (1 - s)
      share[limb.joints[i + 1]!]! += w * s
      fur += w * (tube.fur ?? 0.012)
      breath += w * (tube.breath ?? 0)
      total += w
    }
    bind?.(x, y, z, share, total)
    const order = [...share.keys()].sort((a, b) => share[b]! - share[a]!).slice(0, 4)
    const sum = order.reduce((n, i) => n + share[i]!, 0)
    return {
      joints: order,
      weights: order.map(i => share[i]! / sum),
      lay,
      fur: fur / total,
      breath: breath / total,
      skin: skins[top.limb.tube.skin ?? 'fur'],
    }
  }
}

const mirrorName = (name: Joint) => name.replace(/[LR]$/, s => (s === 'L' ? 'R' : 'L')) as Joint
const mirrored = (tube: Tube): Tube => ({
  ...tube,
  joint: typeof tube.joint === 'string' ? mirrorName(tube.joint) : tube.joint.map(mirrorName),
  stations: tube.stations.map(([x, ...rest]): Station => [-x, ...rest]),
  ...(tube.side ? { side: [tube.side[0], -tube.side[1], -tube.side[2]] as const } : {}),
  ...(tube.flow ? { flow: [-tube.flow[0], tube.flow[1], tube.flow[2]] as const } : {}),
})
/** The other side of each joint. */
export const mirrorJoint = joints.map(name => jointIndex[mirrorName(name)])

/** One stretch of skin. Rows of `numbers` are laid out as deerLayout says. */
export interface Mesh {
  vertices: ArrayBuffer
  indices: Uint32Array
}
/** The longest hair that a vertex can name, in metres. */
export const longestFur = 0.16

export interface Vertex {
  p: Point3
  n: Point3
  lay?: Point3
  fur?: number
  breath?: number
  joints: readonly number[]
  weights: readonly number[]
  skin: number
  shade?: number
  thin?: number
  spare?: number
  /** One number for a part's own use. */
  own?: number
}

/** Collects vertices and faces of any part. */
export class DeerMesh {
  private room = 4096
  private view = new DataView(new ArrayBuffer(this.room * deerStride))
  readonly indices: number[] = []
  count = 0
  add(v: Vertex) {
    if (this.count === this.room) {
      const old = new Uint8Array(this.view.buffer)
      this.room *= 2
      const next = new Uint8Array(this.room * deerStride)
      next.set(old)
      this.view = new DataView(next.buffer)
    }
    const { view } = this,
      o = this.count * deerStride
    const snorm = (at: number, x: number) => view.setInt16(at, Math.round(32767 * clamp(x, -1)), true)
    const small = (at: number, x: number) => view.setInt8(at, Math.round(127 * clamp(x, -1)))
    const byte = (at: number, x: number) => view.setUint8(at, Math.round(255 * clamp(x)))
    for (const [i, x] of v.p.entries()) view.setFloat32(o + 4 * i, x, true)
    for (const [i, x] of v.n.entries()) snorm(o + 12 + 2 * i, x)
    snorm(o + 18, v.breath ?? 0)
    for (const [i, x] of (v.lay ?? [0, -1, 0]).entries()) small(o + 20 + i, x)
    small(o + 23, (v.fur ?? 0) / longestFur)
    let left = 255
    for (let i = 0; i < 4; i++) {
      view.setUint8(o + 24 + i, v.joints[i] ?? 0)
      // The shares add up to exactly one, or the skin creeps toward the origin.
      const share = i === 0 ? 0 : Math.round(255 * (v.weights[i] ?? 0))
      left -= share
      if (i) view.setUint8(o + 28 + i, share)
    }
    view.setUint8(o + 28, left)
    view.setUint8(o + 32, v.skin)
    byte(o + 33, v.shade ?? 1)
    byte(o + 34, v.thin ?? 0)
    byte(o + 35, v.spare ?? 0)
    view.setFloat32(o + 36, v.own ?? 0, true)
    return this.count++
  }
  face(...corners: number[]) {
    this.indices.push(...corners)
  }
  done(): Mesh {
    return {
      vertices: this.view.buffer.slice(0, this.count * deerStride) as ArrayBuffer,
      indices: new Uint32Array(this.indices),
    }
  }
}

/** A box of the body and how finely to skin it. */
export interface Zone {
  min: Point3
  max: Point3
  cell: Point3
  /** Redistribute the influence of joints before keeping the four strongest. */
  bind?: (x: number, y: number, z: number, share: Float32Array, total: number) => void
  /** Above zero where this zone draws the skin. Neighbours overlap a little. */
  keep?: (x: number, y: number, z: number) => number
}

/** Draws one skin over a form, the left half and its mirror image. `mark`
 * says what its coat shows there, by the lie of the land around a point. */
export function drawSkin(
  form: Form,
  zone: Zone,
  mesh: DeerMesh,
  mark?: (p: Point3, n: Point3, fur: number) => Pick<Vertex, 'thin' | 'spare' | 'own' | 'fur'>,
) {
  const [hx, hy, hz] = zone.cell,
    middle = zone.min[0] <= 0
  // The first column straddles the middle, so both halves share its points.
  const x0 = middle ? -0.5 * hx : zone.min[0],
    [, y0, z0] = zone.min
  const nx = Math.ceil((zone.max[0] - x0) / hx) + 1,
    ny = Math.ceil((zone.max[1] - y0) / hy) + 1,
    nz = Math.ceil((zone.max[2] - z0) / hz) + 1
  // Cut a little outside, where even the thinnest tendon is wider than a cell. The points then sink onto the skin.
  const outside = 0.4 * Math.min(hx, hz)
  const values = new Float32Array(nx * ny * nz).fill(1),
    at = (i: number, j: number, k: number) => i + nx * (j + ny * k)
  const B = 6,
    bx = Math.ceil((nx - 1) / B),
    by = Math.ceil((ny - 1) / B),
    bz = Math.ceil((nz - 1) / B)
  const lists: (number[] | undefined)[] = []
  const radius = 0.5 * B * Math.hypot(hx, hy, hz)
  for (let c = 0; c < bz; c++)
    for (let b = 0; b < by; b++)
      for (let a = 0; a < bx; a++) {
        const x = x0 + (a + 0.5) * B * hx,
          y = y0 + (b + 0.5) * B * hy,
          z = z0 + (c + 0.5) * B * hz
        const list = form.near(x, y, z, radius + 0.03)
        const d = list.length ? form.distance(x, y, z, list) : 9,
          far = Math.abs(d) > 2.2 * radius + 0.01
        lists.push(far ? undefined : list)
        if (far && d > 0) continue
        for (let k = c * B; k <= Math.min(nz - 1, (c + 1) * B); k++)
          for (let j = b * B; j <= Math.min(ny - 1, (b + 1) * B); j++)
            for (let i = a * B; i <= Math.min(nx - 1, (a + 1) * B); i++) {
              const id = at(i, j, k)
              if (far) values[id] = -1
              else if (values[id] === 1)
                values[id] = form.distance(x0 + i * hx, y0 + j * hy, z0 + k * hz, list) - outside
            }
      }
  /** The slope over a hand's breadth, without the muscles. */
  const broad = (x: number, y: number, z: number, list: readonly number[], n: Point3): Point3 => {
    const e = 0.03,
      at = (a: number, b: number, c: number) =>
        form.distance(a - 0.01 * n[0], b - 0.01 * n[1], c - 0.01 * n[2], list)
    const g = [
        at(x + e, y, z) - at(x - e, y, z),
        at(x, y + e, z) - at(x, y - e, z),
        at(x, y, z + e) - at(x, y, z - e),
      ],
      l = Math.hypot(...g) || 1
    return [g[0]! / l, g[1]! / l, g[2]! / l]
  }
  // One point in every cell that the skin passes through.
  const cells = new Map<number, { left: number; right: number; p: Point3 }>()
  const point = (i: number, j: number, k: number) => {
    const id = at(i, j, k),
      known = cells.get(id)
    if (known) return known
    const list = lists[Math.floor(i / B) + bx * (Math.floor(j / B) + by * Math.floor(k / B))] ?? []
    let x = 0,
      y = 0,
      z = 0,
      n = 0
    for (let e = 0; e < 12; e++) {
      const axis = e >> 2,
        u = e & 1,
        v = (e >> 1) & 1
      const p = axis === 0 ? [0, u, v] : axis === 1 ? [u, 0, v] : [u, v, 0]
      const a = values[at(i + p[0]!, j + p[1]!, k + p[2]!)]!
      const b = values[at(i + p[0]! + +(axis === 0), j + p[1]! + +(axis === 1), k + p[2]! + +(axis === 2))]!
      if (a < 0 === b < 0) continue
      const t = a / (a - b)
      x += p[0]! + (axis === 0 ? t : 0)
      y += p[1]! + (axis === 1 ? t : 0)
      z += p[2]! + (axis === 2 ? t : 0)
      n++
    }
    x = x0 + (i + x / n) * hx
    y = y0 + (j + y / n) * hy
    z = z0 + (k + z / n) * hz
    const central = middle && i === 0
    if (central) x = 0
    let g: Point3 = [0, 1, 0]
    for (let step = 0; step < 2; step++) {
      const e = 0.0008,
        f = form.distance(x, y, z, list)
      const dx = central ? 0 : form.distance(x + e, y, z, list) - form.distance(x - e, y, z, list)
      const dy = form.distance(x, y + e, z, list) - form.distance(x, y - e, z, list)
      const dz = form.distance(x, y, z + e, list) - form.distance(x, y, z - e, list)
      const l = Math.hypot(dx, dy, dz) || 1
      g = [dx / l, dy / l, dz / l]
      if (step) break
      const move = clamp((f * 2 * e) / l, -0.7 * hy, 0.7 * hy)
      if (!central) x -= move * g[0]
      y -= move * g[1]
      z -= move * g[2]
    }
    const own = form.owners(x, y, z, list, zone.bind)
    const open = (h: number) => clamp(form.distance(x + h * g[0], y + h * g[1], z + h * g[2], list) / h)
    const shade = clamp(0.35 * open(0.012) + 0.35 * open(0.03) + 0.3 * open(0.06))
    const along = own.lay[0]! * g[0] + own.lay[1]! * g[1] + own.lay[2]! * g[2]
    const flat = own.lay.map((v, a) => v - along * g[a]!),
      l = Math.hypot(...flat) || 1
    const lay = flat.map(v => v / l) as unknown as Point3
    const p: Point3 = [x, y, z]
    const { skin, fur, breath } = own,
      vertex = { shade, skin, fur, breath, ...mark?.(p, broad(x, y, z, list, g), fur) }
    const left = mesh.add({ ...vertex, p, n: g, lay, joints: own.joints, weights: own.weights })
    const right = central
      ? left
      : mesh.add({
          ...vertex,
          p: [-x, y, z],
          n: [-g[0], g[1], g[2]],
          lay: [-lay[0], lay[1], lay[2]],
          joints: own.joints.map(j => mirrorJoint[j]!),
          weights: own.weights,
        })
    const made = { left, right, p }
    cells.set(id, made)
    return made
  }
  const keep = (p: Point3) => zone.keep?.(...p) ?? 1
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const a = values[at(i, j, k)]! < 0
        for (let axis = 0; axis < 3; axis++) {
          const b = values[at(i + +(axis === 0), j + +(axis === 1), k + +(axis === 2))]! < 0
          if (a === b) continue
          // The four cells around this edge.
          const [u, v] =
            axis === 0
              ? [
                  [0, 1, 0],
                  [0, 0, 1],
                ]
              : axis === 1
                ? [
                    [0, 0, 1],
                    [1, 0, 0],
                  ]
                : [
                    [1, 0, 0],
                    [0, 1, 0],
                  ]
          if (i < u![0]! + v![0]! || j < u![1]! + v![1]! || k < u![2]! + v![2]!) continue
          const q = [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ].map(([s, t]) =>
            point(
              i - s! * u![0]! - t! * v![0]!,
              j - s! * u![1]! - t! * v![1]!,
              k - s! * u![2]! - t! * v![2]!,
            ),
          )
          if (q.every(({ p }) => keep(p) <= 0)) continue
          if (!a) q.reverse()
          const [c, d, e, f] = q as [(typeof q)[0], (typeof q)[0], (typeof q)[0], (typeof q)[0]]
          const span = (m: Point3, n: Point3) => (m[0] - n[0]) ** 2 + (m[1] - n[1]) ** 2 + (m[2] - n[2]) ** 2
          const tris = span(c!.p, e!.p) < span(d!.p, f!.p) ? [c, d, e, c, e, f] : [d, e, f, d, f, c]
          mesh.face(...tris.map(t => t!.left))
          mesh.face(...tris.reverse().map(t => t!.right))
        }
      }
}

/** Skin stretched over closed rings, each a row of points that runs
 * counterclockwise when you look back along the way the rows go. */
export function loft(
  mesh: DeerMesh,
  rows: readonly (readonly Point3[])[],
  vertex: (row: number, i: number) => Omit<Vertex, 'p' | 'n'>,
) {
  const count = rows[0]!.length,
    sub = (a: Point3, b: Point3): Point3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
  const unit = (n: Point3): Point3 | undefined => {
    const l = Math.hypot(...n)
    return l > 1e-12 ? [n[0] / l, n[1] / l, n[2] / l] : undefined
  }
  /** The way the last row faced as a whole. A row that has shrunk to a point, as in the middle of a sole, faces the same way. */
  let facing: Point3 = [0, -1, 0]
  const ids = rows.map((row, r) => {
    const normals = row.map((_, i) => {
      const u = sub(row[(i + 1) % count]!, row[(i + count - 1) % count]!)
      const w = sub(rows[Math.min(rows.length - 1, r + 1)]![i]!, rows[Math.max(0, r - 1)]![i]!)
      return unit([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]])
    })
    facing =
      unit(
        normals.reduce(
          (sum: Point3, n): Point3 => (n ? [sum[0] + n[0], sum[1] + n[1], sum[2] + n[2]] : sum),
          [0, 0, 0],
        ),
      ) ?? facing
    return row.map((p, i) => mesh.add({ ...vertex(r, i), p, n: normals[i] ?? facing }))
  })
  for (let r = 0; r + 1 < rows.length; r++)
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count,
        [a, b, c, d] = [ids[r]![i]!, ids[r]![j]!, ids[r + 1]![j]!, ids[r + 1]![i]!]
      mesh.face(a, b, c, a, c, d)
    }
}
