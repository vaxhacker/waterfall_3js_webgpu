import { reliefMaterial, reliefSetting } from '@waterfallsim/studio/graphics/reliefs'
import { Vector3 } from 'three'
import { branchLimit, lowBranchLimit, waterAffinity } from '@waterfallsim/studio/scene/branches'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export interface Contact {
  p: Vector3
  n: Vector3
  face: number
  lift: number
  prop: boolean
}

export interface Joint extends Contact {
  parent: number
  depth: number
  gate: number
  children: number[]
  mass: number
  hold?: Contact
  /** Four points of the support around the joint, where its leaves darken the stone. */
  lee?: Vector3[]
}

export interface Colony {
  joints: Joint[]
  /** The old stem that reaches the first joint, from that joint outward. */
  stem: Contact[]
  prop: boolean
  root: boolean
  priority: number
  phase: number
}

const up = new Vector3(0, 1, 0)
const empty = -1
const blocked = -2
const halfWidth = 10
const height = 12
const far = 12
const bankEdge = 1.35
const frontEdge = 2.2
export const square = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const

// Three orthographic surveys from the water. Store the foremost support
// triangle, including a negative mask for glass and fittings. The survey
// narrows the search. Contacts use barycentric coordinates on the actual
// triangles, never an interpolated depth across a gap or a ledge.
class Wall {
  private readonly width: number
  private readonly depth: Float32Array
  private readonly near: number
  readonly faces: Int32Array

  constructor(
    private readonly vertices: Float32Array,
    readonly side: number,
    readonly scale: number,
  ) {
    this.width = 2 * halfWidth * scale
    this.near = side ? -bankEdge : frontEdge
    this.depth = new Float32Array(this.width * height * scale).fill(-far)
    this.faces = new Int32Array(this.depth.length).fill(empty)
  }

  add(i: number, mask: boolean) {
    const data = this.vertices
    const stride = this.side ? 2 : 0
    const a = (data[i + stride]! + halfWidth) * this.scale
    const b = (data[i + stride + 8]! + halfWidth) * this.scale
    const c = (data[i + stride + 16]! + halfWidth) * this.scale
    const x0 = Math.max(0, Math.ceil(Math.min(a, b, c)))
    const x1 = Math.min(this.width - 1, Math.max(a, b, c))
    if (x0 > x1) return
    const ay = data[i + 1]! * this.scale
    const by = data[i + 9]! * this.scale
    const cy = data[i + 17]! * this.scale
    const y0 = Math.max(1, Math.ceil(Math.min(ay, by, cy)))
    const y1 = Math.min(height * this.scale - 1, Math.max(ay, by, cy))
    if (y0 > y1) return
    const sign = this.side ? -this.side : 1
    const da = data[i + 2 - stride]! * sign
    const db = data[i + 10 - stride]! * sign
    const dc = data[i + 18 - stride]! * sign
    const det = (b - a) * (cy - ay) - (c - a) * (by - ay)
    if (Math.abs(det) < 1e-7) return
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const u = ((x - a) * (cy - ay) - (c - a) * (y - ay)) / det
        const v = ((b - a) * (y - ay) - (x - a) * (by - ay)) / det
        if (u < 0 || v < 0 || u + v > 1) continue
        const d = da + u * (db - da) + v * (dc - da)
        const cell = y * this.width + x
        if (d > this.near || d <= this.depth[cell]!) continue
        this.depth[cell] = d
        this.faces[cell] = mask ? blocked : i
      }
    }
  }

  point(cell: number, out: Vector3) {
    const h = (cell % this.width) / this.scale - halfWidth
    const y = Math.floor(cell / this.width) / this.scale
    return this.side ? out.set(-this.side * this.depth[cell]!, y, h) : out.set(h, y, this.depth[cell]!)
  }

  sample(h: number, y: number): Contact | undefined {
    const x = Math.floor((h + halfWidth) * this.scale)
    const row = Math.floor(y * this.scale)
    if (x < 0 || row < 1 || x + 1 >= this.width || row + 1 >= height * this.scale) return
    const data = this.vertices
    const stride = this.side ? 2 : 0
    let best = -far
    let face = empty
    for (let k = 0; k < 4; k++) {
      const i = this.faces[(row + (k >> 1)) * this.width + x + (k & 1)]!
      if (i === blocked) return
      if (i === empty || i === face) continue
      const a = data[i + stride]!
      const ay = data[i + 1]!
      const bx = data[i + stride + 8]! - a
      const by = data[i + 9]! - ay
      const cx = data[i + stride + 16]! - a
      const cy = data[i + 17]! - ay
      const det = bx * cy - cx * by
      const u = ((h - a) * cy - cx * (y - ay)) / det
      const v = (bx * (y - ay) - (h - a) * by) / det
      if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue
      const da = data[i + 2 - stride]!
      const depth = da + u * (data[i + 10 - stride]! - da) + v * (data[i + 18 - stride]! - da)
      const d = this.side ? -this.side * depth : depth
      if (d > best && d <= this.near) {
        best = d
        face = i
      }
    }
    if (face < 0) return
    const p = this.side ? new Vector3(-this.side * best, y, h) : new Vector3(h, y, best)
    const a = new Vector3().fromArray(data, face)
    const n = new Vector3()
      .fromArray(data, face + 8)
      .sub(a)
      .cross(new Vector3().fromArray(data, face + 16).sub(a))
      .normalize()
    const facing = this.side ? -this.side * n.x : n.z
    if (Math.abs(facing) < 0.26) return
    if (facing < 0) n.negate()
    return { p, n, face, lift: 0, prop: data[face + 6] !== 0 }
  }

  horizontal(p: Vector3) {
    return this.side ? p.z : p.x
  }

  /** The support at four corners around a contact, or nothing beside an edge. */
  around({ p, n, prop }: Contact, radius: number) {
    const corners = []
    for (const [x, y] of square) {
      const at = this.sample(this.horizontal(p) + x * radius, p.y + y * radius)
      if (!at || at.prop !== prop || Math.abs(at.p.clone().sub(p).dot(n)) > 0.45 * radius) return
      corners.push(at.p.addScaledVector(at.n, 0.004))
    }
    return corners
  }

  // Reject jumps over cracks and paths that would tunnel through a corner.
  step(from: Contact, direction: Vector3, distance: number) {
    const h = this.horizontal(from.p)
    const dx = distance * this.horizontal(direction)
    const dy = distance * direction.y
    const to = this.sample(h + dx, from.p.y + dy)
    if (!to || to.prop !== from.prop || to.n.dot(from.n) < 0.36) return
    const span2 = from.p.distanceToSquared(to.p)
    if (span2 < 0.45 * distance ** 2 || span2 > 2.25 * distance ** 2) return
    const mid = this.sample(h + 0.5 * dx, from.p.y + 0.5 * dy)
    if (!mid || mid.prop !== from.prop) return
    const rise = mid.p.sub(from.p.clone().lerp(to.p, 0.5))
    if (rise.lengthSq() > 0.026 ** 2) return
    // Give a round column or a convex bevel just enough clearance for the
    // internode. Keep all surveyed contact points on their source triangles.
    to.lift = 1.1 * Math.max(0, rise.dot(mid.n))
    return to
  }
}

// Each target keeps its nearest node, so only the latest ring of new
// joints needs a distance test in the next round.
function colonize(wall: Wall, start: Contact, root: boolean, preview: boolean, rand: () => number) {
  const direction = root ? -1 : 1
  const step = 0.118 + 0.053 * rand()
  const reach = (preview ? 10 : 16) * step
  const lean = 0.7 * (rand() - 0.5)
  const spread = 0.26 + 0.23 * rand()
  const goals = []
  for (let i = 0; i < (preview ? 30 : 64); i++) {
    const climb = i === 0 ? 2 * step : rand() * reach
    const across = lean * climb + (0.24 + spread * climb) * (rand() * 2 - 1)
    const hit = wall.sample(wall.horizontal(start.p) + across, start.p.y + direction * climb)
    if (!hit || hit.prop !== start.prop) continue
    const { p } = hit
    const weight = 0.35 + 1.4 * waterAffinity(p.x, p.y, p.z)
    goals.push({ p, weight, nearest: -1, d2: (step * 5.6) ** 2 })
  }
  const joints: Joint[] = [{ ...start, parent: -1, depth: 0, gate: 0, children: [], mass: 1 }]
  const votes: Vector3[] = []
  const delta = new Vector3()
  const max = preview ? 16 : 32
  let first = 0
  for (let round = 0; round < (preview ? 11 : 19) && joints.length < max; round++) {
    const stop = joints.length
    for (const target of goals) {
      if (!target.d2) continue
      for (let i = first; i < stop; i++) {
        const d2 = target.p.distanceToSquared(joints[i]!.p)
        if (d2 < target.d2) {
          target.nearest = i
          target.d2 = d2
        }
      }
      if (target.d2 <= (1.29 * step) ** 2) {
        target.d2 = 0
        continue
      }
      const id = target.nearest
      if (id < 0 || joints[id]!.children.length === 2) continue
      votes[id] ??= new Vector3()
      votes[id]!.addScaledVector(
        delta.subVectors(target.p, joints[id]!.p),
        target.weight / Math.sqrt(target.d2),
      )
    }
    for (let i = 0; i < stop && joints.length < max; i++) {
      const vote = votes[i]
      if (!vote || vote.lengthSq() < 1e-10) continue
      const from = joints[i]!
      // Preserve the heading of a leading stem. Younger laterals can
      // turn aside for water more freely. Roots carry a downhill bias.
      const lateral = from.children.length > 0
      vote.normalize()
      if (!lateral && from.parent >= 0)
        vote.addScaledVector(delta.subVectors(from.p, joints[from.parent]!.p).normalize(), 0.44)
      vote.y += root ? -0.29 : 0.16
      vote.projectOnPlane(from.n).normalize()
      const next = wall.step(from, vote, step)
      vote.set(0, 0, 0)
      if (!next || joints.some(j => next.p.distanceToSquared(j.p) < (0.71 * step) ** 2)) continue
      const { x, y, z } = next.p
      const gate = lateral ? 1 + Math.floor(61 * rand() ** (0.81 + 0.47 * waterAffinity(x, y, z))) : 0
      from.lift = Math.max(from.lift, next.lift)
      from.children.push(joints.length)
      joints.push({ ...next, parent: i, depth: from.depth + 1, children: [], gate, mass: 1 })
    }
    if (joints.length === stop) break
    first = stop
  }
  if (joints.length < (preview ? 4 : 6)) return
  const span = new Uint8Array(joints.length)
  for (let i = joints.length - 1; i > 0; i--) {
    const child = joints[i]!
    joints[child.parent]!.mass += child.mass
    span[child.parent] = Math.max(span[child.parent]!, 1 + span[i]!)
  }
  // Leave one unit of moisture for every downstream segment and a final
  // two units for unfolding its leaf. A dry lateral never carries a live tip.
  for (let i = 1; i < joints.length; i++) {
    const joint = joints[i]!
    const parent = joints[joint.parent]!
    joint.gate = Math.max(Math.min(joint.gate, 62 - span[i]!), parent.gate ? parent.gate + 1 : 0)
    // Fine gripping roots bind the older wood to a second point of the
    // support. Keep the same gap and slope tests as the parent branch.
    if (!root || preview || joint.mass < 3 || (i % 2 && joint.depth > 2 && joint.children.length === 1))
      continue
    const along = delta.subVectors(joint.p, parent.p).normalize()
    const side = new Vector3().crossVectors(joint.n, along).multiplyScalar(i & 2 ? 1 : -1)
    side.addScaledVector(along, 0.84 + 0.57 * Math.cos(i * 13.41)).normalize()
    const hold = wall.step(joint, side, Math.min(0.2, step * (1.19 + 0.32 * Math.sin(i * 5.13))))
    if (hold && !joints.some(j => j.p.distanceToSquared(hold.p) < (0.42 * step) ** 2)) joint.hold = hold
  }
  return joints
}

const cellOf = ({ x, y, z }: Vector3) =>
  Math.round(8 * x) + 1000 * Math.round(8 * y) + 1e6 * Math.round(8 * z)

/** Follow the support away from a finished plant: down from a climber to where
 * it comes from, up from roots to the plant they feed. It stops at an edge or
 * where it meets another plant. No sound or growth depends on it. */
function trace(
  wall: Wall,
  { joints, root, phase }: Colony,
  taken: ReadonlyMap<number, Joint[]>,
  preview: boolean,
) {
  const start = joints[0]!,
    stem: Contact[] = [],
    heading = new Vector3(),
    turned = new Vector3()
  const down = root ? 1 : -1,
    wander = 6.28 * phase,
    long = (preview ? 4 : root ? 5 : 7) + Math.floor(phase * (preview ? 3 : 10))
  heading.subVectors(start.p, joints[start.children[0]!]!.p).setY(0).multiplyScalar(0.6)
  let from: Contact = start
  for (let i = 0; i < long; i++) {
    heading
      .setY(0)
      .multiplyScalar(0.7)
      .addScaledVector(up, down * 0.17)
    const side = heading
      .clone()
      .cross(from.n)
      .normalize()
      .multiplyScalar(0.1 * Math.sin(0.95 * i + wander))
    heading.add(side).projectOnPlane(from.n).normalize()
    let next: Contact | undefined
    for (const turn of [0, 0.5, -0.5, 1, -1]) {
      next = wall.step(from, turned.copy(heading).applyAxisAngle(from.n, turn), 0.15)
      if (next) break
    }
    if (!next || next.p.y < 0.12) break
    const { p } = next
    if (joints.some(j => j !== start && j.p.distanceToSquared(p) < 0.08 ** 2)) break
    stem.push(next)
    heading.subVectors(p, from.p)
    from = next
    if ((taken.get(cellOf(p)) ?? joints) !== joints) break
  }
  return stem
}

// Match the finishes in builtFS. Fixed stone and timber, foundry concrete,
// tiles and concrete in the halls, machine plinths and the exposed carving.
const masonry = [10, 14, 17, 21, 32, 100, 101, 155, 220]

/** A support can host growth. A mask protects the wall behind it. Ignore
 * pieces authored in a moving coordinate system, including the river bank. */
export type BranchSupport = (
  material: number,
  shade: number,
  station: boolean,
) => 'support' | 'mask' | undefined

export const branchSupport: BranchSupport = (material, shade, station) => {
  if (shade < 0 || material === reliefMaterial || material === reliefSetting) return
  if (material === 0) return 'support'
  const finish = Math.round(shade)
  if (material === 5.125) {
    if ((finish >= 92 && finish <= 95) || (finish >= 164 && finish <= 170)) return
    return masonry.includes(finish) ? 'support' : 'mask'
  }
  if (material !== 4 && Math.floor(material) !== 6) return
  if (material >= 6 + 17 / 256 && material <= 6 + 19 / 256) return
  if (material === 6.4375 || (station && (finish === 4 || finish >= 6))) return 'mask'
  return 'support'
}

// In the small draw budget, keep half the seeds scattered and spend the
// other half on larger plants facing the pool. Keep the mix of walls and
// rocks, roots and vines. Every detail level shares one immutable order.
function prioritize(plants: Colony[]) {
  if (plants.length <= lowBranchLimit) return plants
  const spread = lowBranchLimit / 2
  const bins = Array.from({ length: 4 }, () => [] as { plant: Colony; score: number }[])
  const group = (plant: Colony) => bins[2 * Number(plant.prop) + Number(plant.root)]!
  for (const plant of plants.slice(spread)) {
    const { p, n } = plant.joints[0]!
    const distance =
      0.05 * (p.z + 1) ** 2 + 0.04 * (p.y - 3.72) ** 2 + 0.09 * (Math.abs(p.x + 0.72) - 3.6) ** 2
    const facing = 0.6 + 0.4 * Math.max(0, n.z)
    const score = ((0.36 + 0.014 * plant.joints.length) * facing) / (1 + distance)
    group(plant).push({ plant, score })
  }
  for (const values of bins) values.sort((a, b) => a.score - b.score)
  return plants.map((p, i) => (i < spread ? p : group(p).pop()!.plant))
}

/** Survey the final widened mesh once, independently of the terrain random
 * stream. Grouping by substrate gives even a small wall its own seed quota. */
export function branchField(vertices: Float32Array, s: Settings, preview: boolean, support = branchSupport) {
  const scale = preview ? 9 : 16
  const front = new Wall(vertices, 0, scale)
  const right = new Wall(vertices, 1, scale)
  const left = new Wall(vertices, -1, scale)
  const walls = [front, right, left]
  const station = s.region === 'Power station'
  for (let i = 0; i < vertices.length; i += 24) {
    const host = support(vertices[i + 6]!, vertices[i + 7]!, station)
    if (!host) continue
    // The survey is local to the banks. Cull the basin floor, distant
    // scenery and the opposite bank before rasterizing large landscapes.
    const ay = vertices[i + 1]!,
      by = vertices[i + 9]!,
      cy = vertices[i + 17]!
    if (Math.max(ay, by, cy) <= 0 || Math.min(ay, by, cy) >= height) continue
    const x0 = Math.min(vertices[i]!, vertices[i + 8]!, vertices[i + 16]!)
    const x1 = Math.max(vertices[i]!, vertices[i + 8]!, vertices[i + 16]!)
    if (x1 < -far || x0 > far) continue
    const z0 = Math.min(vertices[i + 2]!, vertices[i + 10]!, vertices[i + 18]!)
    const z1 = Math.max(vertices[i + 2]!, vertices[i + 10]!, vertices[i + 18]!)
    if (z1 < -far || z0 > halfWidth) continue
    const mask = host === 'mask'
    if (z0 <= frontEdge) front.add(i, mask)
    if (x1 >= bankEdge) right.add(i, mask)
    if (x0 <= -bankEdge) left.add(i, mask)
  }
  const rocks: number[] = []
  const props: number[] = []
  const bank: number[] = []
  const columns: number[] = []
  const p = new Vector3()
  // Favor spray-facing stone around the plunge pool. Keep a smaller share
  // of seeds for the rest of each wall, away from the waterline.
  for (const [index, wall] of walls.entries()) {
    for (let cell = 0; cell < wall.faces.length; cell += 7) {
      const face = wall.faces[cell]!
      if (face < 0) continue
      const pool = vertices[face + 6] ? props : rocks
      const id = cell * 3 + index
      pool.push(id)
      wall.point(cell, p)
      if (pool === props) {
        if (p.z > -6 && p.z < 6 && Math.abs(p.x) < 7.5) columns.push(id)
      } else if (p.z > -4 && p.z < 5 && Math.abs(p.x) < 6.25 && p.y < 7.8) bank.push(id)
    }
  }
  let state = 5683 + Math.imul(Math.round(s.terrainSeed), 0x9e3779b1)
  const rand = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  const result: Colony[] = [],
    grown: Wall[] = []
  const limit = preview ? 32 : branchLimit
  const counts = [0, 0]
  for (let attempt = 0; attempt < limit * 8 && result.length < limit; attempt++) {
    const wallSeed = props.length && (attempt % 2 || !rocks.length)
    const close = wallSeed ? columns : bank
    const pool = close.length && attempt % 5 ? close : wallSeed ? props : rocks
    if (!pool.length) break
    const choice = pool[Math.floor(rand() * pool.length)]!
    const wall = walls[choice % 3]!
    wall.point(Math.floor(choice / 3), p)
    const start = wall.sample(wall.horizontal(p), p.y)
    if (!start || result.some(({ joints }) => joints[0]!.p.distanceToSquared(start.p) < 0.42 ** 2)) continue
    // Leave the central rock directly under the falling sheet mostly bare.
    if (p.z < -2.1 && p.y < 6.55 && Math.abs(p.x + 0.72) < 2.14 && rand() < 0.8) continue
    if (!start.prop && rand() > 0.24 + 1.1 * waterAffinity(p.x, p.y, p.z)) continue
    const count = counts[+start.prop]!
    const root = count % 2 === 1
    const joints = colonize(wall, start, root, preview, rand)
    if (!joints) continue
    counts[+start.prop] = count + 1
    const priority = (0.002 + 0.61803398875 * Math.floor(count / 2)) % 1
    result.push({ joints, stem: [], prop: start.prop, root, priority, phase: rand() })
    grown.push(wall)
  }
  const taken = new Map(result.flatMap(({ joints }) => joints.map(({ p }) => [cellOf(p), joints] as const)))
  for (const [i, plant] of result.entries()) {
    const wall = grown[i]!
    plant.stem = trace(wall, plant, taken, preview)
    if (!preview)
      for (const joint of plant.joints) {
        const lee = wall.around(joint, plant.root ? 0.12 : 0.2)
        if (lee) joint.lee = lee
      }
  }
  return prioritize(result)
}
