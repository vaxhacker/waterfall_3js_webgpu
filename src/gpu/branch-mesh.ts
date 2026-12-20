import { Vector3 } from 'three'
import { branchLimit, type BranchSite } from '../sim/branches'
import type { Finish, Point, Triangle } from './architecture'
import type { Colony, Joint } from './branch-field'

type Corner = { p: Point; code: number }
type Emit = (a: Corner, b: Corner, c: Corner, pivot: Point, b0?: Point, c0?: Point) => void

// Keep the existing eight-float terrain stride. The low eleven bits encode
// the times to unfold. The other thirteen hold a normal, petal coordinates
// or a leaf profile point with its normal. All are exact float32 integers.
function corner(p: Vector3, u: number, v: number): Corner {
  return { p: p.toArray(), code: (Math.round(u * 63) << 11) | (Math.round(v * 127) << 17) }
}

function octahedral(normal: Vector3, uMax: number, vMax: number) {
  const { x, y, z } = normal.divideScalar(normal.manhattanLength() || 1)
  const u = z >= 0 ? x : (1 - Math.abs(y)) * (x < 0 ? -1 : 1)
  const v = z >= 0 ? y : (1 - Math.abs(x)) * (y < 0 ? -1 : 1)
  return Math.round((0.5 + 0.5 * u) * uMax) + (1 + uMax) * Math.round((0.5 + 0.5 * v) * vMax)
}

function bark(center: Vector3, axis: Vector3, normal: Vector3, radius: number, sides: number, grain?: number) {
  const out = normal.clone().projectOnPlane(axis).normalize()
  const across = axis.clone().cross(out)
  const ring = []
  for (let i = 0; i < sides; i++) {
    const angle = 2 * Math.PI * i / sides
    const radial = out.clone().multiplyScalar(Math.cos(angle)).addScaledVector(across, Math.sin(angle))
    const p = center.clone().addScaledVector(radial, radius)
    if (grain !== undefined) {
      // Ribs travel along the grain. The wood flattens against the wall.
      const ripple = 1 + 0.13 * Math.cos(3 * angle + grain) + 0.08 * Math.sin(5 * angle - grain)
      const x = Math.sin(angle) * 1.16
      const z = Math.cos(angle) * 0.76
      p.copy(center).addScaledVector(out, z * radius * ripple).addScaledVector(across, x * radius * ripple)
      radial.copy(out).multiplyScalar(z / 0.76 ** 2).addScaledVector(across, x / 1.16 ** 2)
    }
    ring.push({ p: p.toArray(), code: octahedral(radial, 63, 63) << 11 })
  }
  return ring
}

function holdfast(joint: Joint, start: Vector3, radius: number, emit: Emit) {
  const hold = joint.hold!
  const axis = hold.p.clone().sub(start).normalize()
  const width = Math.min(0.016, radius * 0.46)
  const across = axis.clone().cross(joint.n).normalize()
  const turn = Math.sin(6.2 * start.y + 4.3 * start.z)
  const shoulder = start.clone().lerp(hold.p, 0.37)
    .addScaledVector(joint.n, width * 0.63 + hold.lift).addScaledVector(across, width * 1.55 * turn)
  const grip = start.clone().lerp(hold.p, 0.71)
    .addScaledVector(joint.n, width * 0.32 + hold.lift).addScaledVector(across, width * (turn - 0.78))
  const pivot = start.toArray()
  const unfold: Emit = (a, b, c) => emit(a, b, c, pivot)
  const root = bark(shoulder, axis, joint.n, width * 0.69, 4)
  const tip = bark(grip, axis, hold.n, width * 0.35, 4)
  stem(bark(start, axis, joint.n, width, 4), root, unfold)
  stem(root, tip, unfold)
  stem(tip, bark(hold.p, axis, hold.n, width * 0.07, 4), unfold)
}

function stem(a: Corner[], b: Corner[], emit: Emit, pivot = a) {
  for (let k = 0; k < a.length; k++) {
    const next = (k + 1) % a.length
    const left = a[k]!
    const right = a[next]!
    const start = pivot[k]!.p
    const end = pivot[next]!.p
    emit(left, right, b[k]!, start, end, start)
    emit(b[k]!, right, b[next]!, start, end, end)
  }
}

// At a tight bend sample the cubic Hermite curve halfway along the wood.
// Bound the sideways correction to a centimetre in the support plane. Both
// halves open from the same ring, with bit 23 marking the half-step for bark.
function bend(a: Vector3, b: Vector3, from: Vector3, to: Vector3, normal: Vector3, width: number, grain: number) {
  const curve = from.clone().sub(to).projectOnPlane(normal)
  if (curve.lengthSq() < 0.14) return
  curve.multiplyScalar(0.125 * a.distanceTo(b)).clampLength(0, 0.01)
  const midpoint = a.clone().lerp(b, 0.5).add(curve)
  const axis = b.clone().sub(a).normalize()
  const ring = bark(midpoint, axis, normal, width, 8, grain)
  for (const v of ring) v.code |= 1 << 23
  return ring
}

const blade = [[1, 0.06], [2, 0.6], [3, 0.95], [4, 1], [5, 0.86], [6, 0.65], [7, 0.31]] as const
const simpleBlade = [[3, 0.93], [5, 0.8]] as const
const up = new Vector3(0, 1, 0)

function leaf(base: Vector3, joint: Joint, sign: number, rand: () => number, preview: boolean, emit: Emit) {
  const n = joint.n
  const out = up.clone().cross(n).normalize().multiplyScalar(sign)
    .addScaledVector(n, 0.42 + 0.92 * rand()).addScaledVector(up, 1.52 * rand() - 0.61)
  out.addScaledVector(n, Math.max(0, 0.39 - out.dot(n))).normalize()
  const length = (0.145 + 0.115 * rand()) * (joint.children.length ? 1 : 0.81)
  const across = out.clone().cross(n).normalize().applyAxisAngle(out, rand() * 1.15 - 0.575)
  const width = length * (0.23 + 0.19 * rand())
  const curl = 0.1 + rand() * 0.22
  const twist = sign * (0.69 - 3.89 * curl)
  const anchor = base.toArray()
  // The slope of the arch runs from the petiole to the tip. A slight fold
  // slopes away from the midrib on each side. Store 9 × 3 profile locations
  // in five bits, leaving eight to smooth the normal across the facets.
  const tangent = new Vector3()
  const span = new Vector3()
  function station(index: number) {
    const t = index / 8
    tangent.copy(out).addScaledVector(up, 0.28 - 1.02 * t)
      .addScaledVector(n, Math.PI * curl * Math.cos(t * Math.PI))
    span.copy(across).applyAxisAngle(out, twist * (t - 0.49))
    return t
  }
  function edge(p: Vector3, index: number, side: number) {
    const smooth = span.clone().addScaledVector(n, -0.43 * side).cross(tangent)
    return { p: p.toArray(), code: ((index * 3 + 1 + side) << 11) | (octahedral(smooth, 15, 15) << 16) }
  }
  station(0)
  let left = edge(base, 0, 0)
  let mid = left, right = left
  for (const [index, widthAt] of preview ? simpleBlade : blade) {
    const t = station(index)
    const asymmetry = 0.15 * Math.sin(11.31 * curl + 3.34 * t)
    const lobes = 0.12 * Math.sin(49 * length + 19 * t)
    const breadth = widthAt * (1 + lobes + (t - 0.5) * (curl - 0.21) * 3.4)
    const spine = base.clone().addScaledVector(out, t * length)
      .addScaledVector(up, length * t * (0.28 - 0.51 * t))
      .addScaledVector(span, width * asymmetry * breadth)
      .addScaledVector(n, length * curl * Math.sin(t * Math.PI))
    const raised = edge(spine, index, 0)
    const rim = spine.addScaledVector(n, -0.23 * width * breadth)
    const a = edge(rim.clone().addScaledVector(span, -(1 + asymmetry) * width * breadth), index, -1)
    const b = edge(rim.addScaledVector(span, (1 - asymmetry) * width * breadth), index, 1)
    if (left !== mid) {
      emit(left, mid, a, anchor)
      emit(mid, right, b, anchor)
    }
    emit(mid, raised, a, anchor)
    emit(mid, b, raised, anchor)
    left = a
    right = b
    mid = raised
  }
  station(8)
  const tip = edge(base.clone().addScaledVector(out, length).addScaledVector(up, -0.23 * length), 8, 0)
  emit(left, mid, tip, anchor)
  emit(mid, right, tip, anchor)
}

function flower(base: Vector3, n: Vector3, rand: () => number, emit: Emit) {
  const pivot = base.toArray()
  const size = 0.042 + rand() * 0.038
  const axis = n.clone().addScaledVector(up, rand() - 0.3).applyAxisAngle(up, Math.sin(size * 315) * 0.34).normalize()
  const x = up.clone().cross(axis).normalize()
  const y = axis.clone().cross(x)
  const center = base.clone().addScaledVector(axis, size * 1.61)
  const cup = corner(center, 0.17, 0.5)
  const start = rand() * Math.PI
  const crown = corner(center.clone().addScaledVector(axis, size * 0.27), 0.24, 0.5)
  const pollen = (angle: number) => corner(center.clone().addScaledVector(axis, size * 0.13)
    .addScaledVector(x, size * 0.226 * Math.cos(angle)).addScaledVector(y, size * 0.226 * Math.sin(angle)), 0.31, 0.2)
  // The pedicel, anthers and petals share the same stem pivot and wind.
  emit(corner(base.clone().addScaledVector(x, -0.006), 0, 0),
    corner(base.clone().addScaledVector(x, 0.006), 0, 1), cup, pivot)
  for (let i = 0; i < 5; i++) {
    const turn = start + i * Math.PI * 0.4
    const radial = x.clone().multiplyScalar(Math.cos(turn)).addScaledVector(y, Math.sin(turn))
    const length = size * (1 + 0.11 * Math.sin(2 * turn))
    const lift = size * (0.39 + 0.18 * Math.sin(turn))
    const edge = radial.clone().cross(axis).multiplyScalar(size * 0.415)
    const high = center.clone().addScaledVector(radial, length * 0.55).addScaledVector(axis, lift)
    const a = corner(high.clone().sub(edge), 0.6, 0)
    const b = corner(high.clone().add(edge), 0.6, 1)
    const rib = corner(high.addScaledVector(axis, -0.17 * size), 0.5, 0.5)
    const rim = center.clone().addScaledVector(radial, length * 0.85).addScaledVector(axis, lift * 1.12)
    emit(cup, a, rib, pivot)
    emit(cup, rib, b, pivot)
    const left = corner(rim.clone().addScaledVector(edge, -0.74), 0.91, 0.11)
    const right = corner(rim.clone().addScaledVector(edge, 0.78), 0.91, 0.89)
    const end = corner(rim.addScaledVector(radial, length * 0.16).addScaledVector(axis, -size * 0.14), 1, 0.5)
    emit(a, left, rib, pivot)
    emit(rib, left, end, pivot)
    emit(rib, end, right, pivot)
    emit(rib, right, b, pivot)
    const lobe = pollen(turn - Math.PI * 0.2)
    const next = pollen(turn + Math.PI * 0.2)
    emit(cup, lobe, next, pivot)
    emit(crown, lobe, next, pivot)
    const head = center.clone().addScaledVector(radial, size * 0.135).addScaledVector(axis, size * 0.34)
    emit(lobe, crown, corner(head, 0.23, 1), pivot)
  }
}

/** Attach each tapering ring to its predecessor and each blade to a joint.
 * Newly opening forks grow from inside their parent, never across open air. */
export function branchMesh(colonies: Colony[], preview: boolean, tri: Triangle<Finish>) {
  let vertices = 0
  return colonies.map(({ joints, prop, root, priority, phase }, id): BranchSite => {
    let state = Math.floor(phase * 4294967296)
    const rand = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      return state / 4294967296
    }
    const sides = preview ? 3 : root ? 8 : 4
    const radius = joints.map((j, i) =>
      (root ? 0.0114 : 0.0042) * Math.sqrt(j.mass) * (0.8 + 0.36 * phase) * (!i ? 0.34 : j.children.length ? 1 : 0.21))
    // Bury the first ring so a shoot emerges through the stone. Keep tips
    // close to the surface and let the thicker base sit proud of it.
    const centers = joints.map((j, i) => {
      const offset = root ? 0.0008 + 0.46 * radius[i]! : 0.002 + 0.66 * radius[i]!
      return j.p.clone().addScaledVector(j.n, i ? offset + j.lift : -1.13 * radius[i]!)
    })
    const axes = joints.map((joint, i) => {
      const next = joint.children[0] ?? i
      const prev = joint.parent < 0 ? i : joint.parent
      return centers[next]!.clone().sub(centers[prev]!).normalize()
    })
    const rings = joints.map((joint, i) => {
      const grain = root ? 6.28 * phase + 0.21 * joint.depth : undefined
      return bark(centers[i]!, axes[i]!, joint.n, radius[i]!, sides, grain)
    })
    const forks = []
    let depth = 0
    for (let i = 1; i < joints.length; i++) {
      const tip = joints[i]!
      depth = Math.max(depth, tip.depth)
      const start = tip.parent
      const lateral = joints[start]!.children[1] === i
      const bud = (tip.depth - 1) | (tip.gate << 5)
      if (lateral) forks.push(bud | (tip.mass << 11))
      const emit = (kind: number, reveal = bud): Emit => (a, b, c, na, nb = na, nc = na) => {
        tri(a.p, b.p, c.p, kind + id / branchLimit, [a.code | reveal, b.code | reveal, c.code | reveal], na, nb, nc)
        vertices += 3
      }
      const end = centers[i]!
      const base = centers[start]!
      const ring = lateral
        ? bark(base, end.clone().sub(base).normalize(), joints[start]!.n, Math.min(radius[start]!, radius[i]! * 1.13), sides)
        : rings[start]!
      const wood = emit(root ? 23 : 20)
      const curve = root && !preview && !lateral && start
        ? bend(base, end, axes[start]!, axes[i]!, tip.n, 0.5 * (radius[start]! + radius[i]!),
            6.28 * phase + 0.21 * (tip.depth - 0.5))
        : undefined
      if (curve) stem(ring, curve, wood)
      stem(curve ?? ring, rings[i]!, wood, ring)
      if (tip.hold) holdfast(tip, end, radius[i]!, emit(23, bud + 1 + (tip.gate ? 32 : 0)))
      if (root) continue
      const side = i % 2 ? 1 : -1
      leaf(end, tip, side, rand, preview, emit(21))
      if (!preview && (tip.children.length === 0 || rand() < 0.42)) leaf(end, tip, -side, rand, false, emit(21))
      if (!tip.children.length && !preview) flower(end, tip.n, rand, emit(22))
    }
    const { p, n } = joints[0]!
    return {
      x: p.x, y: p.y, z: p.z, nx: n.x, ny: n.y, nz: n.z,
      prop, root, priority, phase, depth, forks: Uint16Array.from(forks), end: vertices,
    }
  })
}
