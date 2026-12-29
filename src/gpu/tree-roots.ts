import { Vector3 } from 'three'
import { PIT } from '@waterfallsim/studio/scene/hearth'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { hasMangroves, rootedPalms } from '@waterfallsim/studio/scene/tree-roots'
import { bankPlan } from '@waterfallsim/studio/graphics/bank-plan'
import { covers } from '@waterfallsim/studio/graphics/bank-space'
import { poolAxis } from '@waterfallsim/studio/scene/resort'

const TAU = 2 * Math.PI
/** Still water level, the zero of the terrain heights. */
const water = 0
/** Prop roots deeper than this would be bare poles. Land them nearer the trunk. */
const deepest = -1.75
export const maxMangroves = 8

export interface TreeMesh {
  vertices: Float32Array<ArrayBuffer>
  indices: Uint32Array<ArrayBuffer>
  /** The first and last ring centers of every root, for the tests. */
  roots: { tree: number; from: Vector3; to: Vector3; bed: number; palm: boolean }[]
}

function stream(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))

/** The collision raster, sampled between its cells. */
function bedAt(terrain: Terrain, x: number, z: number) {
  const d = terrain.spacing
  const i = Math.floor(x / d),
    j = Math.floor(z / d)
  const u = x / d - i,
    v = z / d - j
  const at = (a: number, b: number) => terrain.at((i + a) * d, (j + b) * d)
  return mix(mix(at(0, 0), at(1, 0), u), mix(at(0, 1), at(1, 1), u), v)
}

// Vertices share one 32-byte layout with the banks: position, the foot of
// the tree, a kind and a packed code. The code is an exact float32 integer
// with six bits each for the sway, an age or leaf profile, and the normal.
// Under the binary point the kind holds the bark coordinates of a tube:
// ten bits of length in 4 mm steps and six bits around.
class Mesh {
  private vertices = new Float32Array(1 << 17)
  private indices = new Uint32Array(1 << 17)
  private cursor = 0
  private count = 0
  pivot = new Vector3()
  tree = 0

  get next() {
    return this.cursor / 8
  }
  vertex(p: Vector3, n: Vector3, kind: number, flex: number, aux: number) {
    if (this.cursor + 8 > this.vertices.length) {
      const larger = new Float32Array(this.vertices.length * 2)
      larger.set(this.vertices)
      this.vertices = larger
    }
    const scale = 1 / (Math.abs(n.x) + Math.abs(n.y) + Math.abs(n.z) || 1)
    const u = n.z >= 0 ? n.x * scale : (1 - Math.abs(n.y) * scale) * (n.x < 0 ? -1 : 1)
    const v = n.z >= 0 ? n.y * scale : (1 - Math.abs(n.x) * scale) * (n.y < 0 ? -1 : 1)
    const code =
      Math.round(clamp(flex) * 63) |
      (aux << 6) |
      (Math.round((1 + u) * 31.5) << 12) |
      (Math.round((1 + v) * 31.5) << 18)
    const { vertices: d } = this
    let c = this.cursor
    d[c++] = p.x
    d[c++] = p.y
    d[c++] = p.z
    d[c++] = this.pivot.x
    d[c++] = this.pivot.y
    d[c++] = this.pivot.z
    d[c++] = kind * 64 + this.tree
    d[c++] = code
    this.cursor = c
    return c / 8 - 1
  }
  tri(a: number, b: number, c: number) {
    if (this.count + 3 > this.indices.length) {
      const larger = new Uint32Array(this.indices.length * 2)
      larger.set(this.indices)
      this.indices = larger
    }
    this.indices[this.count++] = a
    this.indices[this.count++] = b
    this.indices[this.count++] = c
  }
  finish() {
    return { vertices: this.vertices.slice(0, this.cursor), indices: this.indices.slice(0, this.count) }
  }
}

const Wood = 0,
  Leaf = 1,
  PalmRoot = 2,
  PalmTrunk = 3
interface Joint {
  p: Vector3
  r: number
  /** How far the wind moves this ring, 0 to 1. */
  flex: number
  /** 0 for old wood, 1 for a young tip. */
  age: number
}

/** The surface a branch or root grows from: its outward direction at a point
 * and the distance to it. */
type Host = (p: Vector3) => { out: Vector3; gap: number }

const alongAxis = (axis: (p: Vector3) => { p: Vector3; r: number }): Host => {
  const out = new Vector3()
  return p => {
    const at = axis(p)
    const d = out.subVectors(p, at.p).length()
    out.divideScalar(d || 1)
    return { out, gap: d - at.r }
  }
}
/** The nearest point on the center line of a tube. */
function hostTube(joints: Joint[]) {
  const best = { p: new Vector3(), r: 0 },
    leg = new Vector3(),
    q = new Vector3()
  return alongAxis(p => {
    let near = Infinity
    for (let i = 1; i < joints.length; i++) {
      const a = joints[i - 1]!,
        b = joints[i]!
      leg.subVectors(b.p, a.p)
      const t = clamp(q.subVectors(p, a.p).dot(leg) / (leg.lengthSq() || 1))
      q.copy(a.p).addScaledVector(leg, t)
      const d = q.distanceToSquared(p)
      if (d >= near) continue
      near = d
      best.p.copy(q)
      best.r = mix(a.r, b.r, t)
    }
    return best
  })
}

/** Sweep a round, slightly fluted section along the joints. Near its host the
 * bark turns to follow the host, so the light runs over the joint unbroken. */
function tube(mesh: Mesh, joints: Joint[], sides: number, kind = Wood, flute = 0.07, phase = 0, host?: Host) {
  const axis = new Vector3(),
    side = new Vector3(),
    across = new Vector3()
  const p = new Vector3(),
    n = new Vector3(),
    ring = new Vector3()
  let last = -1,
    length = 0
  for (let i = 0; i < joints.length; i++) {
    const joint = joints[i]!
    const before = joints[Math.max(0, i - 1)]!,
      after = joints[Math.min(i + 1, joints.length - 1)]!
    axis.subVectors(after.p, before.p)
    // A swelling tilts the bark back along the tube.
    const slope = clamp((after.r - before.r) / (axis.length() || 1), -0.8, 0.8)
    axis.normalize()
    // Carry the section along the curve so it never twists on itself.
    if (!i) side.set(Math.abs(axis.y) > 0.9 ? 1 : 0, Math.abs(axis.y) > 0.9 ? 0 : 1, 0)
    side.addScaledVector(axis, -side.dot(axis)).normalize()
    across.crossVectors(axis, side)
    length += joint.p.distanceTo(before.p)
    const first = mesh.next
    const reach = 0.9 * joint.r + 0.008
    for (let k = 0; k <= sides; k++) {
      const a = (TAU * (k % sides)) / sides
      ring.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(across, Math.sin(a))
      const r =
        joint.r * (1 + flute * Math.sin(3 * a + phase + 0.4 * i) + 0.5 * flute * Math.cos(5 * a - phase))
      p.copy(joint.p).addScaledVector(ring, r)
      n.copy(ring).addScaledVector(axis, -slope).normalize()
      if (host && length < 0.4) {
        const { out, gap } = host(p)
        if (gap < reach) {
          const t = clamp(gap / reach)
          n.multiplyScalar(t * t * (3 - 2 * t))
            .addScaledVector(out, 1 - t * t * (3 - 2 * t) + 1e-4)
            .normalize()
        }
      }
      const uv = (Math.min(1023, Math.round(length * 250)) * 64 + Math.round((63 * k) / sides)) / 65536
      mesh.vertex(p, n, kind + uv / 64, joint.flex, Math.round(clamp(joint.age) * 63))
    }
    if (last >= 0) {
      for (let k = 0; k < sides; k++) {
        mesh.tri(last + k, last + k + 1, first + k)
        mesh.tri(first + k, last + k + 1, first + k + 1)
      }
    }
    last = first
  }
}

/** A root starts as a rounded knuckle inside its host, swells where it breaks
 * through the bark and thins out again. */
function collar(joints: Joint[], swelling: number) {
  let d = 0
  const r0 = joints[0]!.r
  for (const [i, joint] of joints.entries()) {
    if (i) d += joint.p.distanceTo(joints[i - 1]!.p)
    joint.r *= i ? 1 + swelling * Math.exp(-((d / (3.2 * r0)) ** 2)) : 0.35
  }
}

/** Footholds in the shallows beside a bank. One stable order lets the count
 * add a tree without moving the others. */
export function mangroveSites(s: Settings, terrain: Terrain) {
  const { site, court } = bankPlan(s)
  const spots: { x: number; y: number; z: number; score: number }[] = []
  const rand = stream(9187 + Math.imul(Math.round(s.terrainSeed), 0x9e3779b1))
  // Leave the falls and the middle of the view open.
  for (let z = -0.4; z < 8.6; z += 0.22) {
    for (let x = -7.5; x < 7.5; x += 0.22) {
      const jitter = rand()
      const y = bedAt(terrain, x, z)
      if (y > 0.02 || y < deepest || Math.abs(x - poolAxis) < 1.75) continue
      if (site && covers(site, x, z, 0.6, 1)) continue
      if (court?.piers.some(p => covers(p, x, z, 0.6))) continue
      if (s.fire && Math.hypot(x - PIT.x, z - PIT.z) < 1.9) continue
      if (s.altar && Math.abs(x + 0.52) < 2.4 && Math.abs(z - 3.14) < 2) continue
      let firm = 0,
        open = 0,
        wide = 0,
        shore = 3
      for (let k = 0; k < 16; k++) {
        const a = (TAU * k) / 16
        const h = bedAt(terrain, x + Math.cos(a) * 0.6, z + Math.sin(a) * 0.6)
        if (h > deepest && h < 0.35) firm++
        if (h < -0.1) open++
        if (bedAt(terrain, x + Math.cos(a) * 1.05, z + Math.sin(a) * 1.05) < -0.1) wide++
        for (let r = 0.2; r < shore; r += 0.2) {
          if (bedAt(terrain, x + Math.cos(a) * r, z + Math.sin(a) * r) > 0.12) shore = r
        }
      }
      if (firm < 6 || open < 8 || wide < 6 || shore > 2.4) continue
      const want = 0.35 + 0.55 * s.rootReach
      const score =
        0.09 * firm +
        0.05 * open -
        0.8 * Math.abs(shore - want) -
        0.55 * Math.abs(y + 0.5) -
        0.07 * Math.abs(z - 3.6) +
        0.35 * jitter
      spots.push({ x, y, z, score })
    }
  }
  spots.sort((a, b) => b.score - a.score)
  const chosen: typeof spots = []
  for (const spot of spots) {
    // Alternate the banks while both have room, so the pool stays framed.
    if (chosen.length === maxMangroves) break
    if (chosen.every(c => Math.hypot(c.x - spot.x, c.z - spot.z) > 1.75)) chosen.push(spot)
  }
  return chosen
}

type Paths = TreeMesh['roots']

/** One arch: out from the trunk, over, straight down through the surface
 * and on into the bed. */
function arch(
  terrain: Terrain,
  from: Vector3,
  angle: number,
  reach: number,
  r0: number,
  r1: number,
  rand: () => number,
  steps: number,
  limit: number,
  parent?: Vector3,
) {
  const dx = Math.cos(angle),
    dz = Math.sin(angle)
  let R = reach
  let bed = 0
  for (; R > 0.05; R *= 0.84) {
    bed = bedAt(terrain, from.x + dx * R, from.z + dz * R)
    if (bed > limit && bed < from.y - 0.16) break
  }
  if (R <= 0.05) {
    R = 0.03
    bed = bedAt(terrain, from.x + dx * R, from.z + dz * R)
    if (bed > from.y - 0.05) return
  }
  // The ellipse ends just above the ground, or at the waterline. A root
  // bound for deeper mud drops the rest of the way almost plumb.
  const elbow = Math.max(bed, water - 0.12 - 0.2 * rand())
  const rise = from.y - elbow
  const joints: Joint[] = []
  const wander = 0.2 * reach * (rand() - 0.5),
    phase = rand() * TAU
  const lift = Math.min(0.13, 0.12 * R) * (0.4 + 0.8 * rand())
  const bend = Math.max(3, Math.round(steps * 0.72))
  for (let i = 0; i <= bend; i++) {
    // Rings gather at the joint, where the swelling needs them.
    const t = (i / bend) ** 1.3
    const a = t * Math.PI * 0.5
    const sway = wander * Math.sin(phase + 5 * t) * t
    const h = R * Math.sin(a) * (0.9 + 0.1 * t)
    joints.push({
      p: new Vector3(
        from.x + dx * h - dz * sway,
        from.y - rise * (1 - Math.cos(a)) + lift * Math.sin(Math.PI * t) ** 2 * (1 - t),
        from.z + dz * h + dx * sway,
      ),
      r: mix(r0, r1, t ** 0.7) * (1 + 0.05 * Math.sin(phase + 9 * t)),
      flex: 0,
      age: 0.12 + 0.3 * t,
    })
  }
  const knee = joints[joints.length - 1]!
  const foot = bedAt(terrain, knee.p.x + dx * 0.03, knee.p.z + dz * 0.03)
  const tail = Math.max(1, Math.round((knee.p.y - foot) / 0.22) + 1)
  const end = foot - 0.14
  for (let i = 1; i <= tail; i++) {
    const t = i / tail
    joints.push({
      p: new Vector3(
        knee.p.x + dx * 0.03 * t + 0.02 * Math.sin(phase + 4 * t) * t,
        mix(knee.p.y, end, t),
        knee.p.z + dz * 0.03 * t + 0.02 * Math.cos(phase + 3 * t) * t,
      ),
      r: r1 * mix(1, 0.72, t),
      flex: 0,
      age: 0.42 + 0.4 * t,
    })
  }
  if (parent) {
    // A fork leaves along the older root and parts from it gradually.
    let d = 0
    const straight = joints.map((joint, i) => (d += i ? joint.p.distanceTo(joints[i - 1]!.p) : 0))
    const part = Math.min(0.26, 0.5 * straight[bend]!)
    for (let i = 1; i <= bend; i++) {
      const t = clamp(straight[i]! / part),
        w = t * t * (3 - 2 * t)
      joints[i]!.p.multiplyScalar(w).addScaledVector(
        from.clone().addScaledVector(parent, straight[i]!),
        1 - w,
      )
    }
    // Relax the bend so that no single ring takes the whole turn.
    for (let pass = 0; pass < 4; pass++)
      for (let i = 1; i < bend; i++)
        joints[i]!.p.multiplyScalar(0.5)
          .addScaledVector(joints[i - 1]!.p, 0.25)
          .addScaledVector(joints[i + 1]!.p, 0.25)
  }
  return { joints, bed: foot }
}

function stilts(
  mesh: Mesh,
  s: Settings,
  terrain: Terrain,
  base: Vector3,
  trunk: (y: number) => Joint,
  top: number,
  sides: number,
  steps: number,
  seed: number,
  roots: Paths,
) {
  const rand = stream(seed)
  const count = Math.round(17 * s.rootDensity)
  // Find open water. Roots on that side stand farther out.
  let wx = 0,
    wz = 0
  for (let k = 0; k < 16; k++) {
    const a = (TAU * k) / 16
    const h = clamp(-bedAt(terrain, base.x + 1.3 * Math.cos(a), base.z + 1.3 * Math.sin(a)), -1, 1.6)
    wx += h * Math.cos(a)
    wz += h * Math.sin(a)
  }
  const seaward = Math.atan2(wz, wx)
  const plant = (
    from: Vector3,
    angle: number,
    reach: number,
    r0: number,
    r1: number,
    host: Host,
    parent?: Vector3,
  ) => {
    const root = arch(terrain, from, angle, reach, r0, r1, rand, steps, deepest - 0.35, parent)
    if (!root) return
    const { joints } = root
    collar(joints, parent ? 0.16 : 0.6)
    tube(mesh, joints, sides, Wood, 0.06, 7 * rand(), host)
    roots.push({ tree: mesh.tree, from, to: joints[joints.length - 1]!.p, bed: root.bed, palm: false })
    return joints
  }
  const stem = alongAxis(p => trunk(p.y))
  for (let i = 0; i < count; i++) {
    // Draw every random number before any test, so a change of spread
    // or height bends the same roots instead of dealing new ones.
    const [a, b, c, d, e, f] = [rand(), rand(), rand(), rand(), rand(), rand()] as const
    const level = (i * 0.618034 + 0.3 * a) % 1
    const angle = i * 2.39996 + 0.7 * (b - 0.5)
    // A few thin, late roots leave the trunk well above the main tier.
    const late = i % 6 === 5
    const y = late
      ? top + (0.14 + 0.34 * c) * Math.min(1, s.rootHeight + 0.2)
      : mix(water + 0.12 + 0.2 * s.rootHeight, top, level ** 0.8)
    const joint = trunk(y)
    const toward = 0.5 + 0.5 * Math.cos(angle - seaward)
    const reach =
      s.rootSpread *
      (0.3 + 0.62 * level + 0.3 * c) *
      (0.62 + 0.42 * s.rootHeight) *
      (1 + 0.22 * toward * s.rootReach)
    const r0 = late ? 0.015 + 0.006 * d : 0.019 + 0.024 * d * d
    // Start on the axis of the trunk. The knuckle hides inside the wood.
    const start = joint.p
      .clone()
      .add(new Vector3(Math.cos(angle), 0, Math.sin(angle)).multiplyScalar(joint.r * 0.2))
    const joints = plant(start, angle, reach, r0 * 1.25, r0 * 0.78, stem)
    if (!joints || e < 0.22) continue
    // An older arch forks before the water and sends a second leg outward.
    const fork = Math.round(joints.length * (0.3 + 0.16 * f))
    const at = joints[fork]!
    if (at.p.y > water + 0.18) {
      const side = f < 0.5 ? 1 : -1
      const wood = hostTube(joints),
        ahead = joints[fork + 1]!.p.clone()
          .sub(joints[fork - 1]!.p)
          .normalize()
      plant(
        at.p.clone(),
        angle + side * (0.35 + 0.5 * c),
        reach * (0.42 + 0.3 * d),
        at.r * 0.9,
        r0 * 0.6,
        wood,
        ahead,
      )
      if (e > 0.72)
        plant(
          at.p.clone(),
          angle - side * (0.5 + 0.5 * d),
          reach * (0.26 + 0.22 * c),
          at.r * 0.8,
          r0 * 0.52,
          wood,
          ahead,
        )
    }
  }
}

const up = new Vector3(0, 1, 0)

function rosette(
  mesh: Mesh,
  at: Vector3,
  dir: Vector3,
  flex: number,
  rand: () => number,
  blades: number,
  detail: boolean,
) {
  const x = new Vector3(),
    y = new Vector3(),
    out = new Vector3(),
    across = new Vector3()
  const n = new Vector3(),
    p = new Vector3()
  x.crossVectors(Math.abs(dir.y) > 0.95 ? new Vector3(1, 0, 0) : up, dir).normalize()
  y.crossVectors(dir, x)
  const turn = rand() * TAU
  for (let i = 0; i < blades; i++) {
    const a = turn + i * 2.39996
    const open = 0.35 + 0.62 * (i / blades) + 0.2 * rand()
    out
      .copy(dir)
      .multiplyScalar(Math.cos(open * 1.45))
      .addScaledVector(x, Math.cos(a) * Math.sin(open * 1.45))
      .addScaledVector(y, Math.sin(a) * Math.sin(open * 1.45))
      .normalize()
    // Outer leaves relax toward the light rather than hanging edge-on.
    out.y += 0.06
    out.normalize()
    across.crossVectors(out, up)
    if (across.lengthSq() < 0.02) across.copy(x)
    across.normalize()
    n.crossVectors(across, out).normalize()
    if (n.y < 0) n.negate()
    const length = 0.125 + 0.06 * rand(),
      width = length * (0.2 + 0.05 * rand())
    const base = at.clone().addScaledVector(out, 0.012)
    // The last of eight tints is a leaf about to drop.
    const tint = rand()
    const kind = Leaf + (tint > 0.97 ? 7 : Math.floor(tint * 7.2)) / 512
    const bow = 0.16 + 0.12 * rand()
    const stations = detail ? [0, 0.3, 0.68, 1] : [0, 0.45, 1]
    let row: number[] | undefined
    for (const t of stations) {
      const w = width * (t === 0 ? 0.12 : t === 1 ? 0 : t < 0.5 ? 0.98 : 0.86)
      const f = flex + 0.12 * t
      p.copy(base)
        .addScaledVector(out, t * length)
        .addScaledVector(n, -bow * length * t * t)
      const aux = Math.round(t * 15)
      const tilt = n.clone().addScaledVector(out, 1.4 * bow * t)
      if (t === 1) {
        const tip = mesh.vertex(p, tilt.normalize(), kind, f, aux | (1 << 4))
        mesh.tri(row![0]!, row![1]!, tip)
        mesh.tri(row![1]!, row![2]!, tip)
        break
      }
      const next = [-1, 0, 1].map(side => {
        const q = p
          .clone()
          .addScaledVector(across, side * w)
          .addScaledVector(n, Math.abs(side) * w * 0.3)
        return mesh.vertex(
          q,
          tilt
            .clone()
            .addScaledVector(across, -side * 0.42)
            .normalize(),
          kind,
          f,
          aux | ((side + 1) << 4),
        )
      })
      if (row) {
        for (let k = 0; k < 2; k++) {
          mesh.tri(row[k]!, row[k + 1]!, next[k]!)
          mesh.tri(next[k]!, row[k + 1]!, next[k + 1]!)
        }
      }
      row = next
    }
  }
}

function* mangrove(
  mesh: Mesh,
  s: Settings,
  terrain: Terrain,
  site: { x: number; y: number; z: number },
  index: number,
  level: number,
  roots: Paths,
): Generator<void, void, void> {
  const seed = 40503 + 7919 * index + Math.imul(Math.round(s.terrainSeed), 0x9e3779b1)
  const rand = stream(seed)
  const base = new Vector3(site.x, site.y, site.z)
  mesh.pivot = base
  const top = water + s.rootHeight * (0.92 + 0.16 * rand())
  const height = top + 0.95 + 0.55 * rand()
  const lean = new Vector3(poolAxis - site.x, 0, 0).normalize().multiplyScalar(0.05 + 0.13 * rand())
  lean.z = 0.24 * (rand() - 0.5)
  const kink = rand() * TAU
  const girth = 0.062 + 0.018 * rand()
  // The trunk is thickest where the roots leave it and dwindles below.
  const flexAt = (y: number) => 0.34 * clamp((y - top) / 2.2) ** 1.4
  const trunk = (y: number): Joint => {
    const t = clamp((y - site.y) / (height - site.y))
    const rise = Math.max(0, y - top)
    const below = clamp((top - y) / Math.max(0.1, top - site.y))
    return {
      p: new Vector3(
        site.x + lean.x * rise * 1.6 + 0.05 * Math.sin(kink + 4.6 * t) * t,
        y,
        site.z + lean.z * rise * 1.6 + 0.05 * Math.cos(kink + 3.7 * t) * t,
      ),
      r: girth * (y > top ? mix(1, 0.66, rise / (height - top)) : mix(1, 0.4, below ** 0.7)),
      flex: flexAt(y),
      age: 0.05,
    }
  }
  const sides = level ? 16 : 7
  const column: Joint[] = []
  const rings = level ? 18 : 10
  for (let i = 0; i <= rings; i++) column.push(trunk(mix(site.y - 0.16, height, i / rings)))
  tube(mesh, column, sides, Wood, 0.09, kink)
  roots.push({ tree: mesh.tree, from: trunk(top).p, to: column[0]!.p, bed: site.y, palm: false })
  stilts(mesh, s, terrain, base, trunk, top, level ? 10 : 5, level ? 21 : 11, seed ^ 0x51f3a, roots)
  yield

  // A low, spreading crown. Each limb forks and turns up toward the light.
  const limb = (from: Vector3, dir: Vector3, length: number, r: number, depth: number, host: Host) => {
    const joints: Joint[] = []
    const p = from.clone(),
      heading = dir.clone()
    const parts = depth > 2 ? 5 : depth ? 4 : 3
    const curl = new Vector3(rand() - 0.5, 0, rand() - 0.5).multiplyScalar(0.34)
    for (let i = 0; i <= parts; i++) {
      const t = i / parts
      joints.push({
        p: p.clone(),
        r: r * mix(1, 0.62, t),
        flex: flexAt(p.y) + (3 - depth) * 0.02,
        age: 0.14 + 0.19 * (3 - depth),
      })
      heading.addScaledVector(curl, 1 / parts)
      heading.y += (heading.y < 0.5 ? 0.13 : -0.04) * (1.2 - 0.2 * depth)
      heading.normalize()
      if (i < parts) p.addScaledVector(heading, length / parts)
    }
    tube(mesh, joints, level ? [4, 5, 7, 9][depth]! : 3, Wood, 0.03, kink, host)
    const wood = hostTube(joints)
    const tip = joints[parts]!
    if (!depth) {
      rosette(mesh, tip.p, heading, tip.flex, rand, level ? 15 : 10, level > 0)
      const half = joints[parts - 1]!
      rosette(
        mesh,
        half.p,
        heading.clone().addScaledVector(curl, 2).normalize(),
        half.flex,
        rand,
        level ? 11 : 7,
        level > 0,
      )
      return
    }
    const forks = depth > 1 ? 3 : rand() < 0.62 ? 3 : 2
    const spin = rand() * TAU
    const side = new Vector3()
      .crossVectors(Math.abs(heading.y) > 0.95 ? new Vector3(1, 0, 0) : up, heading)
      .normalize()
    const over = heading.clone().cross(side)
    for (let i = 0; i < forks; i++) {
      const a = spin + (TAU * i) / forks + 0.5 * rand()
      const spread = 0.42 + 0.34 * rand()
      const next = heading
        .clone()
        .addScaledVector(side, Math.cos(a) * spread * 1.35)
        .addScaledVector(over, Math.sin(a) * spread)
      next.normalize()
      limb(tip.p, next, length * (0.66 + 0.2 * rand()), tip.r * 0.9, depth - 1, wood)
    }
  }
  const crown = trunk(height)
  const limbs = 4 + Math.floor(rand() * 2)
  const start = rand() * TAU
  for (let i = 0; i < limbs; i++) {
    const a = start + (TAU * i) / limbs + 0.5 * (rand() - 0.5)
    const y = i === limbs - 1 ? height : mix(height - 0.42, height - 0.04, rand())
    const at = trunk(y)
    const dir =
      i === limbs - 1
        ? new Vector3(0.2 * Math.cos(a), 1, 0.2 * Math.sin(a))
        : new Vector3(Math.cos(a), 0.42 + 0.4 * rand(), Math.sin(a))
    limb(
      at.p,
      dir.normalize(),
      0.5 + 0.16 * rand(),
      crown.r * (0.66 + 0.16 * rand()),
      3,
      alongAxis(p => trunk(Math.min(p.y, height))),
    )
  }
}

/** The same number as hash() in common.wgsl. The last fract magnifies
 * rounding, so every step is rounded to a 32-bit float as on the GPU. */
export function hash(value: number) {
  const f = Math.fround
  const fract = (v: number) => f(v - Math.floor(v))
  const x = f(value),
    k = f(33.33)
  const a = fract(f(x * f(0.1031))),
    b = fract(f(x * f(0.103))),
    c = fract(f(x * f(0.0973)))
  const d = f(f(f(a * f(b + k)) + f(b * f(c + k))) + f(c * f(a + k)))
  return fract(f(f(f(a + d) + f(b + d)) * f(c + d)))
}

/** A rounder trunk drawn over the plain one while its roots are on. The
 * vertex holds an angle, a place along the trunk and the swelling there.
 * treeVS bends it with the palm. */
function palmTrunk(
  mesh: Mesh,
  girth: number,
  tall: number,
  foot: number,
  trunk: (height: number) => { r: number },
  flare: (height: number, a: number) => number,
  level: number,
) {
  const sides = level ? 42 : 16,
    rings = level ? 34 : 14
  const p = new Vector3(),
    n = new Vector3()
  let last = -1
  for (let i = 0; i <= rings; i++) {
    // Half of the rings shape the foot.
    const u = i / rings
    const height = foot - 0.2 + (tall + 0.2) * (0.22 * u + 0.78 * u ** 3)
    const v = (height - foot) / tall
    const first = mesh.next
    for (let k = 0; k <= sides; k++) {
      const a = (TAU * (k % sides)) / sides,
        ds = 0.02
      const { r } = trunk(height),
        swelling = flare(height, a)
      const lift = (trunk(height + ds).r + flare(height + ds, a) - r - swelling) / ds
      const turn = (flare(height, a + 0.05) - flare(height, a - 0.05)) / (0.1 * (r + swelling))
      n.set(Math.cos(a) + turn * Math.sin(a), -lift, Math.sin(a) - turn * Math.cos(a)).normalize()
      // The last ring closes inside the plain trunk, under the fronds.
      p.set((TAU * k) / sides, v, i === rings ? -0.4 * r : swelling)
      mesh.vertex(p, n, PalmTrunk, 0, Math.round(clamp(swelling / (0.12 * girth)) * 63))
    }
    if (last >= 0) {
      for (let k = 0; k < sides; k++) {
        mesh.tri(last + k, last + k + 1, first + k)
        mesh.tri(first + k, last + k + 1, first + k + 1)
      }
    }
    last = first
  }
}

/** Fibrous roots pour out of the swollen foot of a palm, follow the ground
 * and drop over the bank. */
function palmFoot(
  mesh: Mesh,
  s: Settings,
  terrain: Terrain,
  x: number,
  y: number,
  z: number,
  side: number,
  index: number,
  level: number,
  roots: Paths,
) {
  mesh.pivot = new Vector3(x, y, z)
  const rand = stream(77531 + 6151 * index + Math.imul(Math.round(s.terrainSeed), 0x9e3779b1))
  const ground = y + 0.18
  const girth = s.palmGirth
  const amount = s.palmRoots
  // Look for the nearest open water. A palm far from the bank spreads evenly.
  let wet = -1,
    shore = 5
  for (let k = 0; k < 32; k++) {
    const a = (TAU * k) / 32
    for (let r = 0.3; r < shore; r += 0.15)
      if (bedAt(terrain, x + r * Math.cos(a), z + r * Math.sin(a)) < water - 0.12) {
        shore = r
        wet = a
      }
  }
  const near = wet >= 0 && shore < 2.6
  // The trunk stands exactly where palms.wgsl draws it.
  const seed = 13.71 * index + 0.7
  // Rounded in the shader's order, or the hash lands elsewhere.
  const tall = (2.8 + 1.7 * hash(Math.fround(Math.fround(13.71) * index) + Math.fround(0.7))) * s.palmHeight
  const swell = Math.min(1.25, 0.55 + 0.5 * amount)
  const phase = rand() * TAU
  // Its foot swells into the crown of the roots, with a rib for each bundle.
  const flare = (height: number, a: number) => {
    const t = clamp((height - ground + 0.3) / (0.3 + 0.5 * swell))
    const ribs = 0.6 * Math.sin(7 * a + phase) + 0.4 * Math.sin(12 * a - 2 * phase)
    return girth * swell * (1 - t) ** 2.3 * (0.2 + 0.055 * ribs)
  }
  const trunk = (height: number) => {
    const v = (height - y) / tall
    return {
      x: x - side * tall * s.palmLean * (v - 0.65 * s.palmCurve * v * (1 - v)),
      z: z + 0.31 * Math.sin(4 * v + seed) * v,
      r: girth * (0.146 * (1 - s.palmTaper * v) + 0.084 * Math.exp(-12 * v)),
    }
  }
  palmTrunk(mesh, girth, tall, y, trunk, flare, level)
  const count = Math.round((level ? 72 : 36) * s.rootDensity * Math.min(1.5, 0.45 + 0.55 * amount))
  const p = new Vector3(),
    dir = new Vector3()
  for (let i = 0; i < count; i++) {
    const [a, b, c, d, e] = [rand(), rand(), rand(), rand(), rand()] as const
    const seek = near && i % 5 < 3
    // Strands run in loose bundles, with bare ground between them.
    const bundle = Math.sin((i % 7) * 12.99 + index * 4.1) * 43758.5
    const angle = seek
      ? wet + 2.1 * (bundle - Math.floor(bundle) - 0.5) + 0.34 * (a - 0.5)
      : i * 2.39996 + 0.6 * a
    const h = ground + 0.36 * swell * (0.05 + 0.42 * b)
    const core = trunk(h)
    const r0 = core.r + flare(h, angle)
    dir.set(Math.cos(angle), 0, Math.sin(angle))
    p.set(core.x, h, core.z).addScaledVector(dir, r0 * 0.86)
    const thick = (0.0062 + 0.0105 * c ** 3) * (0.8 + 0.25 * amount)
    // Most strands stay close to the trunk. Those that sense water run on.
    const length =
      amount ** 0.5 *
      s.rootSpread *
      (seek ? shore + 0.15 + s.rootReach * (0.35 + 0.65 * d) : 0.32 + 0.75 * d * d)
    const step = 0.075
    const joints: Joint[] = [{ p: p.clone(), r: thick * 1.25, flex: 0, age: 0.2 }]
    const from = p.clone()
    let heading = angle,
      bed = ground,
      buried = 0,
      face = 0
    let vy = -0.6
    // A hanging strand keeps growing until it finds ground or water.
    const planned = Math.max(5, Math.min(46, Math.round(length / step)))
    let total = planned
    for (let k = 1; k <= total; k++) {
      const t = k / total
      // On steep rock a strand runs straight down the face. On the flat it wanders.
      const d2 = terrain.spacing
      const gx = (bedAt(terrain, p.x + d2, p.z) - bedAt(terrain, p.x - d2, p.z)) / (2 * d2)
      const gz = (bedAt(terrain, p.x, p.z + d2) - bedAt(terrain, p.x, p.z - d2)) / (2 * d2)
      const slope = Math.hypot(gx, gz),
        steep = clamp((slope - 0.5) / 0.9)
      heading += (0.3 * Math.sin(k * 0.71 + 20 * e) + 0.5 * (rand() - 0.5)) * 0.42 * (1 - 0.8 * steep)
      if (seek && k % 3 === 0)
        heading += 0.2 * (1 - steep) * Math.atan2(Math.sin(wet - heading), Math.cos(wet - heading))
      const down = Math.atan2(-gz, -gx)
      heading += 0.55 * steep * Math.atan2(Math.sin(down - heading), Math.cos(down - heading))
      // Most strands let go before they cover a whole rock face.
      if (steep > 0.6 && p.y > water && ++face > 4 + 9 * b && e > 0.25) break
      const stride = step / Math.sqrt(1 + slope * slope)
      const nx = p.x + Math.cos(heading) * stride,
        nz = p.z + Math.sin(heading) * stride
      bed = bedAt(terrain, nx, nz)
      // The drawn rock is rougher than the height map where it is steep.
      const rest = bed + thick * (0.35 + 0.8 * Math.sin(k * 0.9 + 9 * d) ** 2) + Math.min(0.045, 0.03 * slope)
      const gap = p.y - rest
      if (gap > step * 1.1) {
        // Over an edge the strand hangs and swings back to the bank face.
        vy = Math.max(-1, vy - 0.45)
        const run = step * Math.sqrt(Math.max(0.03, 1 - vy * vy))
        const sway = step * (0.3 + 0.35 * c) * Math.sin(k * (0.38 + 0.3 * d) + 17 * e)
        p.x += Math.cos(heading) * run - Math.sin(heading) * sway
        p.z += Math.sin(heading) * run + Math.cos(heading) * sway
        p.y += vy * step
        if (k === total && p.y > water - 0.1 - 0.3 * b && total < planned + 24) total++
        p.y = Math.max(p.y, bedAt(terrain, p.x, p.z) + thick * 0.4)
      } else if (gap < -0.16) {
        // A steep rock. Slide sideways along its foot, or end underneath.
        heading += (e < 0.5 ? 1 : -1) * 0.8
        p.y -= 0.02
        if (++buried > 2) break
      } else {
        vy = -0.35
        p.set(nx, rest, nz)
      }
      joints.push({
        p: p.clone(),
        r: thick * mix(1, 0.3, t) * (0.88 + 0.24 * rand()),
        flex: p.y < water ? 0.05 * t : 0,
        age: 0.25 + 0.65 * t,
      })
    }
    // Tuck the end into the ground. Free ends under water keep their taper.
    const tail = joints[joints.length - 1]!
    const floor = bedAt(terrain, tail.p.x, tail.p.z)
    tail.r *= 0.3
    if (tail.p.y > water - 0.05 || tail.p.y - floor < 0.12) tail.p.y = Math.min(tail.p.y, floor - 0.03)
    tube(mesh, joints, level ? 5 : 3, PalmRoot, 0.05, 6 * e)
    roots.push({ tree: mesh.tree, from, to: tail.p, bed: floor, palm: true })
  }
}

/** Trees and roots for one scene, or nothing when they are off. The palms
 * come from the same planted sites as their trunks. Each step
 * grows one palm, or the roots or the crown of one mangrove. */
export function* growTrees(
  s: Settings,
  terrain: Terrain,
  palms: Float32Array,
  level: number,
): Generator<void, TreeMesh | undefined, void> {
  const mesh = new Mesh()
  const roots: Paths = []
  if (hasMangroves(s)) {
    const sites = mangroveSites(s, terrain).slice(0, Math.round(s.mangroves))
    for (const [i, site] of sites.entries()) {
      yield
      mesh.tree = 32 + i
      yield* mangrove(mesh, s, terrain, site, i, level, roots)
    }
  }
  for (let i = 0; i < rootedPalms(s); i++) {
    const [x, y, z, side] = palms.subarray(4 * i, 4 * i + 4) as unknown as [number, number, number, number]
    if (y < -50) continue
    yield
    mesh.tree = i
    palmFoot(mesh, s, terrain, x, y, z, side, i, level, roots)
  }
  return mesh.next ? { ...mesh.finish(), roots } : undefined
}

/** Grow every tree at once. */
export function treeRootMesh(s: Settings, terrain: Terrain, palms: Float32Array, level: number) {
  const growth = growTrees(s, terrain, palms, level)
  for (;;) {
    const step = growth.next()
    if (step.done) return step.value
  }
}
