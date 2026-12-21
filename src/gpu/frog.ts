import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import { ModelKit, type Point3 } from './kit'

// One body length from rump to snout, looking along +Z. Each station
// gives Z, half width, underside and the top of the skull or spine.
const snout = [0.51, 0.003, 0.268, 0.275] as const
const crossSections = [
  [-0.49, 0.004, 0.127, 0.133],
  [-0.477, 0.066, 0.088, 0.178],
  [-0.428, 0.115, 0.057, 0.232],
  [-0.352, 0.171, 0.032, 0.28],
  [-0.258, 0.203, 0.021, 0.323],
  [-0.176, 0.22, 0.015, 0.342],
  [-0.084, 0.238, 0.017, 0.351],
  [0.006, 0.239, 0.032, 0.353],
  [0.073, 0.252, 0.047, 0.363],
  [0.131, 0.274, 0.061, 0.377],
  [0.192, 0.273, 0.075, 0.386],
  [0.247, 0.259, 0.086, 0.386],
  [0.305, 0.233, 0.108, 0.375],
  [0.365, 0.204, 0.142, 0.352],
  [0.416, 0.17, 0.179, 0.335],
  [0.457, 0.129, 0.215, 0.323],
  [0.486, 0.087, 0.238, 0.307],
  [0.505, 0.042, 0.255, 0.29],
  snout,
] as const

// Interpolate the same contour at each detail level.
function contour(u: number, field: 0 | 1 | 2 | 3) {
  const i = Math.floor(u), t = u - i
  const sample = (k: number) => (crossSections[Math.max(0, i + k)] ?? snout)[field]
  const a = sample(-1), b = sample(0), c = sample(1), d = sample(2)
  return b + t * 0.5 * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
}

const bell = (x: number) => Math.exp(-x * x)
const clamp = (x: number) => Math.min(1, Math.max(0, x))

// Build each eye in a frame facing out and slightly up. Use the same
// frame to carve the recess, roll in the lid and close the cornea.
const eyeCenter = new Vector3(0.197, 0.395, 0.289)
const eyeAxis = new Vector3(0.72, 0.228, 0.655).normalize()
const eyeRight = new Vector3(0, 1, 0).cross(eyeAxis).normalize()
const eyeUp = eyeAxis.clone().cross(eyeRight)

function trunk(t: number, a: number) {
  const u = t * (crossSections.length - 1)
  const z = contour(u, 0), width = contour(u, 1)
  const bottom = contour(u, 2), top = contour(u, 3)
  if (t === 0 || t === 1) return new Vector3(0, (bottom + top) / 2, z)
  const head = clamp((z - 0.02) / 0.102)
  const c = Math.cos(a), s = -Math.sin(a)
  // Full, flat jaw with the widest ring at the lip and a softer chin.
  const lip = 0.224 + 0.068 * z + 0.048 * z * z + 0.014 * bell((z - 0.12) / 0.09)
  const center = (top + bottom) * 0.5 * (1 - head) + lip * head
  const h = c * (1 + 0.226 * s * s * head)
  let y = center + h * (h > 0 ? top - center : center - bottom)
  let x = width * s * (1 + head * (0.089 * c * c + 0.039 * Math.sin(4 * c) + 0.018 * bell((c - 0.16) / 0.13)))
  const dorsal = Math.max(0, c)
  // A continuous brow rolls into the back. The folds converge toward
  // the pelvis and frame a subtle depression over the urostyle.
  const orbit = bell((z - 0.243) / 0.126)
  const brow = orbit * bell((Math.abs(s) - 0.696) / 0.32)
  const fold = bell((Math.abs(s) - 0.637) / 0.111)
  const ridge = 0.016 * fold * bell((z + 0.073) / 0.369)
  y += dorsal * (0.123 * brow + ridge - 0.011 * bell(s / 0.21) * bell((z + 0.127) / 0.26))
  x += s * dorsal * (0.036 * orbit + ridge * 0.83)
  // Paired nasal humps forward of the canthus.
  y += dorsal * 0.012 * bell((Math.abs(x) - 0.098) / 0.033) * bell((z - 0.442) / 0.034)
  const p = new Vector3(Math.abs(x), y, z)
  if (z > 0.1 && y > 0.25) {
    const d = p.clone().sub(eyeCenter)
    const r2 = (d.dot(eyeRight) / 0.08) ** 2 + (d.dot(eyeUp) / 0.061) ** 2
    const recess = clamp(2.16 - r2) * clamp(1 + d.dot(eyeAxis) * 18)
    p.addScaledVector(eyeAxis, -0.019 * recess)
  }
  p.x *= Math.sign(x)
  return p
}

export function frog(level: number) {
  const indices: number[] = []
  const kit = new ModelKit(indices)
  const sides = 6 + level * 5
  const rings = 20 + level * 16

  // Shared vertices across the seam. A shaft includes its round ends
  // in the same surface so the highlights follow the muscle into a joint.
  function loft(ink: number, rows: number, around: number,
    point: (t: number, a: number, row: number) => Vector3, cap: 'both' | 'front' | 'open' = 'both') {
    const positions: number[] = [], faces: number[] = []
    // Use one vertex at each pole instead of collapsing an entire ring
    // into near-zero area triangles. The eyelid has two open boundaries.
    let previous = 0
    for (let j = 0; j <= rows; j++) {
      const pole = (j === 0 && cap === 'both') || (j === rows && cap !== 'open')
      const count = pole ? 1 : around
      const base = positions.length / 3
      for (let k = 0; k < count; k++) {
        positions.push(...point(j / rows, k * 2 * Math.PI / around, j).toArray())
      }
      if (j === 0) continue
      const last = base - previous
      for (let k = 0; k < around; k++) {
        const a = previous + k % last, b = previous + (k + 1) % last
        const c = base + k % count, d = base + (k + 1) % count
        if (a !== b) faces.push(a, b, c)
        if (c !== d) faces.push(b, d, c)
      }
      previous = base
    }
    const surface = new BufferGeometry()
    surface.setAttribute('position', new Float32BufferAttribute(positions, 3))
    surface.setIndex(faces)
    surface.computeVertexNormals()
    kit.add(surface, ink)
  }

  loft(0, (crossSections.length - 1) * (1 + level), rings, trunk)
  for (const side of [-1, 1]) {
    const at = ([x, y, z]: Point3) => new Vector3(side * x, y, z)
    const up = new Vector3(0, 1, 0)
    // The skin rolls down into an almond-shaped opening. The transparent
    // dome and the folded lids share its perimeter and look out laterally.
    const rim = (a: number, [w, h, depth]: Point3) => {
      const u = Math.cos(a) * side, v = Math.sin(a)
      const curve = v * (1 - 0.137 * u * u) + 0.038 * u
      const p = eyeCenter.clone().addScaledVector(eyeAxis, depth)
        .addScaledVector(eyeRight, w * u).addScaledVector(eyeUp, h * curve)
      p.y -= 4.9 * Math.min(0, depth) ** 2
      p.x *= side
      return p
    }
    const lid = [
      [0.078, 0.061, -0.125], [0.118, 0.096, -0.078], [0.12, 0.104, -0.044],
      [0.107, 0.088, -0.009], [0.096, 0.078, 0.011],
      [0.086, 0.067, 0.018], [0.08, 0.061, 0.01],
    ] as const
    const segments = 12 + 12 * level
    loft(1, lid.length - 1, segments, (_, a, i) => rim(a, lid[i] ?? lid[0]), 'open')
    loft(2, 3 + 2 * level, segments, (t, a) => {
      const r = 1 - t
      return rim(a, [r * 0.08, r * 0.061, 0.01 + 0.032 * (1 - r * r)])
    }, 'front')

    // The joint centers double as pivots during a hop (frogVS).
    function limb(ink: number, start: Point3, end: Point3, r0: number, r1: number,
      muscle: number, arch: number, splay: number, height = 1) {
      const a = at(start), b = at(end)
      const axis = b.clone().sub(a).normalize()
      const x = up.clone().cross(axis).normalize()
      const y = axis.clone().cross(x)
      const cap = 2 + level
      const rows = (ink === 5 || ink === 7 ? 2 : 4) + level * 2 + 2 * cap
      loft(ink, rows, sides, (_, angle, i) => {
        const v = (i - cap) / (rows - 2 * cap)
        const t = clamp(v)
        const angleAtEnd = (i < cap ? (i - cap) / cap : Math.max(0, i - rows + cap) / cap) * (Math.PI / 2)
        const swell = Math.sin(t * Math.PI)
        const radius = r0 + t * (r1 - r0) + muscle * swell * (1.22 - 0.5 * t)
        const p = a.clone().lerp(b, t)
        p.x += side * splay * swell
        p.y += arch * swell
        const r = radius * Math.cos(angleAtEnd)
        return p.addScaledVector(axis, radius * Math.sin(angleAtEnd))
          .addScaledVector(x, r * Math.cos(angle)).addScaledVector(y, height * r * Math.sin(angle))
      })
    }
    const hip: Point3 = [0.126, 0.157, -0.337]
    const knee: Point3 = [0.303, 0.124, -0.048]
    const heel: Point3 = [0.327, 0.055, -0.488]
    const ankle: Point3 = [0.418, 0.03, -0.17]
    const elbow: Point3 = [0.324, 0.163, 0.051]
    const wrist: Point3 = [0.302, 0.033, 0.255]
    limb(3, hip, knee, 0.087, 0.068, 0.044, 0.04, 0.021, 1.13)
    limb(4, knee, heel, 0.064, 0.037, 0.021, 0.005, 0.053, 0.99)
    limb(5, heel, ankle, 0.032, 0.025, 0.002, -0.005, -0.018, 0.89)
    limb(7, [0.185, 0.178, 0.113], elbow, 0.069, 0.047, 0.003, -0.004, 0)
    limb(8, elbow, wrist, 0.046, 0.028, 0.017, -0.016, 0.018, 0.97)
    for (const fore of [true, false]) {
      const palm = fore ? wrist : ankle
      const ink = fore ? 9 : 6
      const digits = fore
        ? [[0.107, -0.92], [0.146, -0.17], [0.178, 0.45], [0.13, 1.21]] as const
        : [[0.104, -0.39], [0.145, -0.025], [0.19, 0.35], [0.209, 0.81], [0.132, 1.36]] as const
      loft(ink, 4 + level, sides, (t, a) => {
        const angle = (t - 0.5) * Math.PI
        return new Vector3(side * palm[0] + 0.044 * Math.cos(angle) * Math.cos(a),
          0.023 + 0.021 * Math.cos(angle) * Math.sin(a), palm[2] + 0.049 * Math.sin(angle))
      })
      let previous: Vector3 | undefined
      for (const [i, [length, turn]] of digits.entries()) {
        const dir = at([Math.sin(turn), 0, Math.cos(turn)])
        const transverse = up.clone().cross(dir)
        const base = at(palm)
        base.x += side * 0.055 * (i / (digits.length - 1) - 0.5)
        const finger = (t: number) => {
          const p = base.clone().addScaledVector(dir, t * length)
          p.y = 0.01 + 0.014 * (1 - t) ** 2 + 0.008 * bell((t - 0.42) / 0.182)
          return p.addScaledVector(transverse, side * 0.012 * Math.sin(Math.PI * t) * Math.sin(turn + 0.1))
        }
        // Taper from the knuckle, then widen again to a flattened tip.
        const rows = 5 + 2 * level
        loft(ink, rows, 4 + level * 2, (_, a, j) => {
          const t = j <= rows - 3 ? 0.777 * j / (rows - 3)
            : j === rows - 2 ? 0.884 : j === rows - 1 ? 0.951 : 1
          const r = j === rows ? 0 : 0.0145 - 0.009 * t + 0.0025 * bell((t - 0.39) / 0.084)
            + 0.0072 * bell((t - 0.919) / 0.073)
          return finger(t).addScaledVector(transverse, r * Math.cos(a)).addScaledVector(up, r * 0.675 * Math.sin(a))
        }, 'front')
        if (!fore) {
          const tip = finger(0.76)
          if (previous) {
            const joint = at(palm)
            const notch = previous.clone().lerp(tip, 0.5).lerp(joint, 0.3)
            notch.y = 0.009
            const web = new BufferGeometry().setFromPoints([joint, previous, notch, tip])
            web.setIndex(side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2])
            web.computeVertexNormals()
            kit.add(web, ink)
          }
          previous = tip
        }
      }
    }
  }
  return { vertices: kit.mesh(), indices: new Uint32Array(indices) }
}
