import { BufferGeometry, Float32BufferAttribute, Matrix4, Quaternion, SphereGeometry, Vector3 } from 'three'
import * as w from '@waterfallsim/studio/graphics/course-data'
import { ModelKit, type Point3 } from '@waterfallsim/studio/graphics/kit'

// Models built from repeated parts. The last vertex field selects a
// local transform within a model, like a nested Transform node in VRML.
const turn = (angle: number) => new Matrix4().makeRotationY(angle)
const roll = (angle: number) => new Matrix4().makeRotationZ(angle)
const pitch = (angle: number) => new Matrix4().makeRotationX(angle)
const move = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z)
const tau = Math.PI * 2

// Palette indices shared with archiveFS.
const limestone = 1,
  basalt = 2,
  brass = 3,
  blue = 4,
  orb = 5,
  lamp = 6,
  red = 7,
  alloy = 8,
  oak = 9,
  plaster = 10,
  clay = 11,
  canvas = 12,
  stripe = 13,
  lapis = 14,
  slate = 15,
  honey = 16,
  copper = 17,
  teak = 18

function beam(m: ModelKit, a: Point3, b: Point3, thickness: number, material: number, group: number) {
  const start = new Vector3(...a)
  const edge = new Vector3(...b).sub(start)
  const center = start.addScaledVector(edge, 0.5)
  const length = edge.length()
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), edge.normalize())
  m.group(new Matrix4().makeRotationFromQuaternion(q).setPosition(center), () =>
    m.box([0, 0, 0], [thickness, length, thickness], material, group),
  )
}

function surface(points: number[], indices?: number[]) {
  const mesh = new BufferGeometry()
  mesh.setAttribute('position', new Float32BufferAttribute(points, 3))
  if (indices) mesh.setIndex(indices)
  mesh.computeVertexNormals()
  return mesh
}

// The six bays share a spring line and one profile. Trace the inner edge
// out to the pier, then run the moulding back along the same curve.
function arch(m: ModelKit) {
  const z = 1.6 * Math.cos(tau / 12)
  const trim: number[] = [],
    wall: number[] = []
  const face = (p: number[], a: Point3, b: Point3, c: Point3, d: Point3) =>
    p.push(...a, ...b, ...c, ...c, ...d, ...a)
  function section(i: number, inset: number, depth: number) {
    const t = Math.abs(i / 8)
    const x = Math.sign(i) * (0.69 + inset) * Math.sin((t * tau) / 4)
    const y = 2.56 + (0.765 + inset) * (1 - 0.54 * t - 0.46 * t * t)
    return {
      front: [x, y, z + depth],
      back: [x, y, z - depth],
      top: [x, 3.5, z + depth],
      inside: [x, 3.5, z - depth],
    } as const
  }
  for (let i = -8; i < 8; i++) {
    const a = section(i, 0, 0.12),
      b = section(i + 1, 0, 0.12)
    const c = section(i, 0.067, 0.087),
      d = section(i + 1, 0.067, 0.087)
    face(trim, a.front, b.front, d.front, c.front)
    face(trim, b.back, a.back, c.back, d.back)
    face(trim, a.back, b.back, b.front, a.front)
    face(wall, c.front, d.front, d.top, c.top)
    face(wall, d.back, c.back, c.inside, d.inside)
  }
  m.add(surface(trim), brass)
  m.add(surface(wall), lapis)
  for (const side of [-1, 1]) {
    m.group(move(0.5 * side, 3.298, z + 0.089).multiply(roll(tau / 8)), () => {
      m.box([0, 0, 0], [0.155, 0.155, 0.036], brass)
      m.box([0, 0, 0.025], [0.094, 0.094, 0.038], lamp)
    })
  }
}

function arcade(m: ModelKit) {
  const z = 1.6
  // Stepped capitals carry both intersecting arches. The flutes stop
  // between collars, leaving the inner clearance of the orrery intact.
  m.column([0, 0.58, z], 0.182, 0.215, 0.19, lapis, 0, 8)
  m.column([0, 0.718, z], 0.127, 0.196, 0.104, brass, 0, 8)
  m.column([0, 1.57, z], 0.088, 0.12, 1.63, limestone)
  for (let j = 0; j < 6; j++) {
    const a = (j * tau) / 6
    const flute = (y: number, r: number): Point3 => [r * Math.sin(a), y, z + r * Math.cos(a)]
    beam(m, flute(0.81, 0.114), flute(2.29, 0.085), 0.021, alloy, 0)
  }
  for (const y of [0.8, 2.3]) {
    const r = y < 1 ? 0.14 : 0.117
    m.column([0, y, z], r, r, 0.062, brass)
    m.column([0, y, z], r + 0.004, r + 0.004, 0.024, lapis)
  }
  m.column([0, 2.39, z], 0.175, 0.097, 0.13, brass, 0, 8)
  m.column([0, 2.486, z], 0.184, 0.175, 0.074, lapis, 0, 8)
  m.column([0, 2.561, z], 0.211, 0.185, 0.08, brass, 0, 8)
  m.column([0, 3.035, z], 0.137, 0.13, 0.896, lapis, 0, 6)
  m.column([0, 3.043, z + 0.131], 0.019, 0.019, 0.85, brass, 0, 6)
  m.group(turn(-tau / 12), () => arch(m))
}

// A ribbed planetarium dome. Alternating blue panels catch the sunset
// differently even in the flat-shaded WRLDS view. The ribs follow the
// meridians of the same mesh all the way to the brass pole.
function canopy(m: ModelKit) {
  m.column([0, 3.517, 0], 1.92, 1.8, 0.092, brass, 0, 6)
  m.column([0, 3.628, 0], 2.01, 1.92, 0.14, lapis, 0, 6)
  m.column([0, 3.704, 0], 2.065, 2.035, 0.044, brass, 0, 6)
  m.column([0, 3.771, 0], 1.55, 2.065, 0.097, copper, 0, 6)
  m.column([0, 3.835, 0], 1.51, 1.58, 0.063, brass, 0, 24)
  const profile = (i: number, j: number): Point3 => {
    const a = (i * tau) / 24,
      t = (j * 1.39) / 6
    const r = 1.49 * Math.cos(t)
    return [r * Math.sin(a), 3.86 + 0.93 * Math.sin(t), r * Math.cos(a)]
  }
  const dark: number[] = [],
    bright: number[] = []
  for (let i = 0; i < 24; i++) {
    const panel = i % 4 === 0 || i % 4 === 3 ? dark : bright
    for (let j = 0; j < 6; j++) {
      const a = profile(i, j),
        b = profile(i + 1, j)
      const c = profile(i + 1, j + 1),
        d = profile(i, j + 1)
      panel.push(...a, ...b, ...c, ...a, ...c, ...d)
      if (i % 2 === 0) beam(m, a, d, 0.037, brass, 0)
    }
  }
  m.add(surface(dark), lapis)
  m.add(surface(bright), blue)
  m.column([0, 4.795, 0], 0.18, 0.343, 0.103, brass)
  m.column([0, 4.98, 0], 0.046, 0.126, 0.29, lapis)
  m.ball([0, 5.14, 0], [0.163, 0.163, 0.163], alloy, 0, 12)
  m.group(move(0, 5.14, 0).multiply(roll(0.42)).multiply(pitch(1.14)), () =>
    m.loop([0, 0, 0], 0.343, 0.031, brass),
  )
}

// Adapted from the Web3D SIGGRAPH 98 examples. Keep face normals on
// the faceted stone and the small brass details, including the door pull.
function courseFace({ points, indices }: { points: readonly number[]; indices: readonly number[] }) {
  const triangles = []
  for (const i of indices) triangles.push(points[i * 3]!, points[i * 3 + 1]!, points[i * 3 + 2]!)
  return surface(triangles)
}

function vaulted(m: ModelKit, edition: number) {
  function post(x: number, z: number, height: number) {
    const [base, shaft, cap, lip, top] = w.layers
    m.group(
      move(x, 0, z).scale(new Vector3(w.scale[0] * girth, w.scale[1] * height, w.scale[2] * girth)),
      () => {
        m.box(base, w.sizes[0], slate)
        m.column(shaft, w.radius, w.radius, w.height, limestone, 0, 20)
        m.group(move(...cap), () => m.add(courseFace(w.capital), brass))
        m.box(lip, w.sizes[1], brass)
        m.box(top, w.sizes[2], slate)
      },
    )
  }

  function bay(x: number, y: number, z: number, span = 1, alongZ = false) {
    m.group(move(x, y, z).scale(new Vector3(alongZ ? 1 : span, span, alongZ ? span : 1)), () => {
      for (let i = 0; i < 4; i++) {
        m.group(turn((i * tau) / 4), () => {
          m.add(courseFace(w.vault), lapis)
          m.group(move(...w.inset), () => m.add(courseFace(w.rib), brass))
        })
      }
    })
  }

  // The course model is intended to be walked through. Shorten the
  // outer bays to keep its footprint within the 4:3 title shot.
  const wings = edition !== 1
  const cross = edition === 3
  // Leave a clear radius of 1.38 around the rotating rings at full size.
  const girth = wings ? 0.7 : 1
  const span = cross ? 0.27 : 0.38
  const scale = new Vector3(cross ? 1.12 : wings ? 0.94 : 1.23, 0.97, cross ? 1.12 : 1.23)
  const reach = cross ? 1.75 : 1.4
  const width = cross ? 1.75 : wings ? 2.08 : 1.4
  m.group(move(0, 0.46, 0).scale(scale), () => {
    m.box([0, -0.8, 0], [width * 2, 1.6, reach * 2], slate)
    m.box([0, -0.105, 0], [width * 2 + 0.018, 0.035, reach * 2 + 0.018], brass)
    for (const [x, y, z] of w.bays) {
      if (!x && !z) bay(x, y, z)
      else if ((wings && x) || (cross && z)) {
        bay(Math.sign(x) * (1 + span), y * 0.72, Math.sign(z) * (1 + span), span, !!z)
      }
    }
    for (const [x, , z] of w.posts) {
      if (Math.abs(x) === 1 && Math.abs(z) === 1) post(x, z, 1)
      else if (wings && Math.abs(x) === 3) post(Math.sign(x) * (1 + 2 * span), z, 0.72)
      else if (cross && Math.abs(z) === 3) post(x, Math.sign(z) * (1 + 2 * span), 0.72)
    }
    for (const side of [-1, 1]) {
      const x = side * width * 0.94
      m.box([x, 0.026, 0], [0.064, 0.05, 2.02], brass)
    }
  })
  for (let i = 0; i < 4; i++) {
    const edge = reach * scale.z + 0.11 + i * 0.22
    const width = 1.46 + i * 0.14
    const y = 0.37 - 0.103 * i
    m.box([0, y - 0.45, edge], [width, 0.9, 0.22], slate)
    m.box([0, y, edge], [width + 0.015, 0.029, 0.22], plaster)
    m.box([0, y - 0.017, edge + 0.11], [width, 0.025, 0.018], brass)
  }
}

function dome(m: ModelKit) {
  m.group(turn(tau / 12), () => {
    m.column([0, -0.737, 0], 2.08, 2.19, 1.77, basalt, 0, 6)
    m.column([0, 0.152, 0], 2.061, 2.102, 0.124, slate, 0, 6)
    m.column([0, 0.268, 0], 1.921, 1.975, 0.131, lapis, 0, 6)
    m.column([0, 0.378, 0], 1.857, 1.93, 0.112, brass, 0, 6)
    m.column([0, 0.45, 0], 1.854, 1.857, 0.085, limestone, 0, 6)
    for (let i = 0; i < 6; i++) m.group(turn((i * tau) / 6), () => arcade(m))
    canopy(m)
  })

  // A splayed flight with light along the nosings and a pair of little
  // planets on the newels. The lowest riser continues below the pool.
  for (let i = 0; i < 5; i++) {
    const y = 0.483 - 0.107 * i,
      z = 1.69 + 0.204 * i,
      w = 1.18 + i * 0.12
    m.box([0, y / 2 - 0.15, z], [w, y + 0.3, 0.212], lapis)
    m.box([0, y - 0.013, z], [w + 0.024, 0.044, 0.224], limestone)
    m.box([0, y - 0.047, z + 0.105], [w, 0.025, 0.018], brass)
  }
  for (const side of [-1, 1]) {
    const x = 0.92 * side
    m.column([x, 0.116, 2.545], 0.121, 0.146, 0.664, lapis, 0, 6)
    m.column([x, 0.452, 2.545], 0.081, 0.146, 0.119, brass, 0, 6)
    m.ball([x, 0.58, 2.545], [0.106, 0.106, 0.106], alloy, 0, 10)
  }
}

export function pavilion(edition = 0) {
  const m = new ModelKit()
  if (edition) vaulted(m, edition)
  else dome(m)
  m.column([0, 0.488, 0], 1.051, 1.12, 0.039, brass, 0, 12)
  m.column([0, 0.499, 0], 1, 1, 0.028, lapis, 0, 12)
  m.column([0, 0.555, 0], 0.436, 0.52, 0.125, slate)
  m.column([0, 0.719, 0], 0.19, 0.35, 0.235, lapis)
  m.column([0, 0.923, 0], 0.44, 0.185, 0.186, brass)
  m.column([0, 1.036, 0], 0.392, 0.439, 0.059, lapis)
  m.ball([0, 0, 0], [1, 1, 1], orb, 1, 20)
  // The two independent pivots counter-rotate. Each ring clears both the
  // stonework and its companion, including at the largest radius.
  for (const [group, radius, angle] of [
    [1, 1.14, 0.93],
    [2, 1.305, -1.071],
  ] as const) {
    m.group(pitch(angle), () => {
      m.loop([0, 0, 0], radius, 0.039, brass, group)
      m.ball([radius, 0, 0], [0.069, 0.069, 0.069], brass, group, 8)
    })
  }
  return m.mesh()
}

const house = 10,
  rotor = 11
// Eleven sail bars twist from root to tip. The laths, cloth and spars
// all follow this same surface, even where the lattice is left uncovered.
function sailPoint(row: number, width: number, depth = 0): Point3 {
  const t = row / 10
  const x = width * (0.5 + 0.057 * t)
  return [x, 0.72 + row * 0.22, depth + x * (0.26 - 0.24 * t)]
}

function sail(m: ModelKit) {
  m.box([0, 0.83, -0.047], [0.118, 1.66, 0.132], oak, rotor)
  m.box([0, 1.69, 0.018], [0.081, 2.57, 0.077], oak, rotor)
  for (const r of [0.38, 0.57, 1.55]) m.box([0, r, -0.015], [0.128, 0.056, 0.18], brass, rotor)
  for (let j = 0; j <= 10; j++) beam(m, sailPoint(j, -0.27), sailPoint(j, 1.05), 0.032, oak, rotor)
  for (const x of [-0.24, 0.34, 0.67, 1]) beam(m, sailPoint(0, x), sailPoint(10, x), 0.034, oak, rotor)

  // A narrow painted leading board sits forward of the spar. The
  // trailing lattice on the opposite side is visible with the sail furled.
  for (let i = 0; i < 10; i++) {
    beam(m, sailPoint(i, -0.181, 0.033), sailPoint(i + 1, -0.181, 0.033), 0.061, clay, rotor)
  }
  // A shallow camber between the laths, with a red band woven near the tip.
  // Leave two bays open at the heel so the pitch remains visible from the front.
  for (let row = 2; row < 10; row++) {
    const points: number[] = []
    const indices: number[] = []
    for (let i = 0; i <= 10; i++) {
      const u = i / 10
      const depth = 0.028 + 0.068 * Math.sin(Math.PI * u)
      for (const j of [row, row + 1]) points.push(...sailPoint(j, 0.04 + 0.94 * u, depth))
      const k = i * 2
      if (i) indices.push(k - 2, k, k - 1, k - 1, k, k + 1)
    }
    m.add(surface(points, indices), row === 8 ? stripe : canvas, rotor)
  }
}

function millTower(m: ModelKit) {
  // Masonry quay, darker at the water line. The landing remains below the
  // sweep of the sails and the balcony is braced back to the tapered tower.
  m.column([0, -0.68, 0], 1.35, 1.49, 1.68, basalt, house, 12)
  m.column([0, 0.174, 0], 1.38, 1.36, 0.125, slate, house)
  m.column([0, 0.221, 0], 1.271, 1.274, 0.085, slate, house)
  m.column([0, 0.69, 0], 0.886, 0.973, 0.86, plaster, house)
  m.column([0, 2.145, 0], 0.566, 0.857, 2.17, plaster, house)
  m.column([0, 1.096, 0], 1.239, 1.182, 0.107, oak, house)
  m.column([0, 1.152, 0], 1.25, 1.25, 0.034, plaster, house)
  for (let i = 0; i < 12; i++) {
    m.group(turn((i * tau) / 12), () => {
      beam(m, [0, 0.68, 0.91], [0, 1.068, 1.208], 0.063, oak, house)
      m.box([0, 1.288, 1.225], [0.041, 0.32, 0.041], oak, house)
      const angle = tau / 12
      for (const y of [1.3, 1.434])
        beam(m, [0, y, 1.225], [Math.sin(angle) * 1.225, y, Math.cos(angle) * 1.225], 0.031, oak, house)
    })
    // Fixtures sit on the flat face between successive polygon vertices.
    m.group(turn(((i + 0.5) * tau) / 12), () => {
      if (i === 11 || i === 5) {
        m.box([0, 0.552, 0.902], [0.36, 0.56, 0.117], oak, house)
        m.box([0, 0.55, 0.975], [0.26, 0.54, 0.04], copper, house)
        m.box([0.076, 0.491, 1.003], [0.045, 0.088, 0.019], brass, house)
        for (const y of [0.372, 0.575]) m.box([-0.086, y, 0.999], [0.142, 0.024, 0.016], basalt, house)
        m.box([0, 0.692, 1.0], [0.174, 0.119, 0.015], lamp, house)
        m.box([0, 0.842, 0.946], [0.413, 0.075, 0.198], plaster, house)
      }
      if (i % 2 === 1) return
      for (const y of [1.76, 2.57]) {
        const radius = (0.857 - (y - 1.06) * 0.134) * Math.cos(tau / 24)
        m.group(move(0, y, radius).multiply(pitch(-0.133)), () => {
          m.box([0, 0, 0.018], [0.202, 0.31, 0.052], oak, house)
          m.box([0, 0, 0.046], [0.149, 0.25, 0.012], lamp, house)
          m.box([0, 0, 0.057], [0.019, 0.262, 0.012], oak, house)
          m.box([0, 0.021, 0.058], [0.154, 0.018, 0.014], oak, house)
          m.box([0, -0.157, 0.046], [0.245, 0.044, 0.095], limestone, house)
          for (const side of [-1, 1]) {
            m.box([side * 0.15, 0, 0.021], [0.091, 0.296, 0.024], copper, house)
            for (const dy of [-0.096, 0.096])
              m.box([side * 0.15, dy, 0.038], [0.093, 0.018, 0.012], oak, house)
          }
        })
      }
    })
  }
}

function jetty(m: ModelKit) {
  // A low boarding stage beside the mill. Mount the paired piles outside
  // the stringers and leave a clear walk around the quay to the door.
  const dock = 12
  for (const side of [-1, 1]) {
    const x = 0.323 * side
    m.box([x, 0.083, 2.408], [0.092, 0.128, 2.32], oak, dock)
    for (const z of [1.73, 2.51, 3.307]) {
      const post = x * 1.21
      m.column([post, -0.522, z], 0.081, 0.099, 1.937, oak, dock, 8)
      m.column([post, 0.359, z], 0.085, 0.086, 0.047, basalt, dock, 8)
      m.column([post, 0.449, z], 0.078, 0.083, 0.023, honey, dock, 8)
      beam(m, [post, -0.32, z], [post, 0.087, z - 0.329], 0.068, oak, dock)
    }
  }
  for (let i = 0; i < 14; i++) {
    m.box([0, 0.145, 1.541 + 0.15 * i], [0.754, 0.068, 0.136], i % 3 === 0 ? honey : teak, dock)
  }
  m.box([0, 0.168, 1.405], [0.785, 0.113, 0.198], slate, dock)
  m.box([0, 0.217, 1.405], [0.801, 0.038, 0.215], honey, dock)
}

/** A ribbed cap above a fixed curb. The bearing sits on its forward gable.
 * Two diagonal outriggers carry a winding wheel down to the gallery at
 * the back. Leave the whole forward half free for the inclined windshaft. */
function millCap(m: ModelKit) {
  const cap = 13
  const profile: readonly Point3[] = [
    [0.72, 3.29, 0.72],
    [0.75, 3.42, 0.8],
    [0.62, 3.66, 0.72],
    [0.45, 3.84, 0.63],
    [0.23, 3.94, 0.47],
    [0.04, 3.965, 0.26],
  ]
  const contour = (side: number, row: number): Point3 => {
    const [a, h, b] = profile[row]!
    const t = (tau * side) / 16
    return [Math.sin(t) * a, h, b * Math.cos(t) - 0.055]
  }
  // Each face of the weatherboards is split along the same diagonal.
  for (let i = 0; i < 16; i++) {
    const panel: number[] = []
    for (let j = 0; j < profile.length - 1; j++) {
      const a = contour(i, j)
      const b = contour(i + 1, j)
      const c = contour(i + 1, j + 1)
      const d = contour(i, j + 1)
      panel.push(...a, ...b, ...c, ...a, ...c, ...d)
      if (!(i % 2)) beam(m, a, d, 0.029, copper, cap)
    }
    m.add(surface(panel), clay, cap)
  }
  // The curb and skirt hide the joint between the two moving parts.
  m.column([0, 3.129, 0], 0.657, 0.657, 0.172, oak, house)
  m.column([0, 3.246, 0], 0.697, 0.684, 0.127, plaster, house)
  m.column([0, 3.301, 0], 0.751, 0.731, 0.073, oak, house)
  m.column([0, 3.309, 0], 0.765, 0.764, 0.022, brass, house)
  m.box([0, 3.966, -0.05], [0.102, 0.053, 0.601], copper, cap)
  m.box([0, 3.465, 0.643], [0.427, 0.493, 0.25], oak, cap)
  m.box([0, 3.493, 0.768], [0.337, 0.384, 0.052], clay, cap)
  // Rear bracing and the wheel used to turn the cap to windward.
  m.box([0, 3.363, -0.37], [2.02, 0.074, 0.083], oak, cap)
  m.box([0, 3.364, -0.791], [1.13, 0.078, 0.061], oak, cap)
  const top: Point3 = [0, 3.633, -0.66],
    tail: Point3 = [0, 1.425, -1.332]
  beam(m, top, tail, 0.101, oak, cap)
  for (const side of [-1, 1]) {
    beam(m, [0.976 * side, 3.363, -0.37], [0.03 * side, 1.627, -1.29], 0.049, honey, cap)
    beam(m, [0.514 * side, 3.363, -0.791], [0.043 * side, 2.179, -1.122], 0.046, teak, cap)
    m.box([side * 0.96, 3.363, -0.372], [0.043, 0.094, 0.097], brass, cap)
  }
  m.group(move(0, 1.736, -1.387), () => {
    m.loop([0, 0, 0], 0.253, 0.021, oak, cap)
    for (let i = 0; i < 4; i++)
      m.group(roll((i * tau) / 8), () => m.box([0, 0, 0], [0.023, 0.541, 0.021], teak, cap))
    m.ball([0, 0, 0], [0.048, 0.048, 0.149], copper, cap, 8)
  })
  m.column([0, 4.068, -0.12], 0.012, 0.022, 0.239, brass, cap, 6)
  m.ball([0, 4.189, -0.12], [0.04, 0.046, 0.04], brass, cap, 8)
}

function quay(m: ModelKit) {
  // The stone facing steps into the water. Irregular joints and individual
  // projecting capstones interrupt the circular footing at the tide line.
  for (let i = 0; i < 22; i++)
    m.group(turn((i * tau) / 22), () => {
      const rise = 0.015 * Math.cos(i * 3.17)
      const at = 1.305 + 0.026 * Math.sin(i * 2.81)
      m.box([0, 0.026 + rise, at], [0.372, 0.304, 0.21], i % 3 ? slate : basalt, 14)
      m.box([0, 0.192 + 0.2 * rise, 1.301], [0.37, 0.104, 0.214], i % 4 ? limestone : slate, 14)
      if (!(i % 3)) {
        m.box([0, -0.12, 1.43], [0.25, 0.35 + 0.081 * Math.sin(i), 0.143], basalt, 14)
        m.ball([0.101, -0.099, 1.498], [0.28, 0.186, 0.23], slate, 14, 7)
      }
    })
  for (let i = 0; i < 12; i++)
    m.group(turn((i * tau) / 12), () => {
      const angle = tau / 12
      beam(
        m,
        [0, 1.154, 1.225],
        [Math.sin(angle) * 1.225, 1.43, Math.cos(angle) * 1.225],
        0.021,
        honey,
        house,
      )
      m.box([0, 1.432, 1.225], [0.059, 0.047, 0.061], copper, house)
      if (!(i % 3)) {
        const at: Point3 = [0, 0.292, 1.199]
        m.box(at, [0.123, 0.105, 0.105], basalt, house)
        m.loop([0, 0.286, 1.252], 0.055, 0.01, brass, house)
      }
    })
}

export function mill(edition = 0) {
  const m = new ModelKit()
  if (edition) {
    // Windmill.wrl's cylindrical mill and projecting door, with the
    // articulated sails and jetty anchored at the existing shaft.
    m.column([0, 1.53, 0], 0.93, 0.93, 3.08, plaster, house, 20)
    // The projecting rim stays behind the back of the inclined sail stock.
    m.column([0, 3.68, 0], 0.045, 0.99, 1.24, clay, 13, 20)
    m.column([0, 3.07, 0], 1.01, 1.01, 0.074, brass, house, 20)
    m.ball([0, 4.34, 0], [0.088, 0.088, 0.088], brass, house)
    m.group(turn(tau / 8).multiply(move(0, 0.24, 0.934)), () => {
      m.add(courseFace(w.millDoor).scale(0.43, 0.46, 0.42), teak, house)
      m.box([0, 0.95, 0.073], [0.285, 0.36, 0.02], lamp, house)
      m.box([0, 0.95, 0.09], [0.025, 0.36, 0.03], brass, house)
      m.box([0, 0.95, 0.09], [0.28, 0.025, 0.03], brass, house)
    })
    for (let i = 0; i < 10; i++)
      m.group(turn((i * tau) / 10), () => {
        m.box([0, 2.38, 0.93], [0.255, 0.63, 0.051], lapis, house)
        m.box([0, 2.37, 0.962], [0.16, 0.5, 0.018], lamp, house)
        m.box([0, 2.38, 0.98], [0.2, 0.038, 0.026], brass, house)
      })
  } else millTower(m)
  m.group(turn(tau / 8), () => jetty(m))
  if (!edition) millCap(m)
  quay(m)
  m.group(pitch(Math.PI / 2), () => {
    m.column([0, -0.454, 0], 0.104, 0.104, 1.088, oak, rotor)
    m.column([0, -0.146, 0], 0.211, 0.192, 0.179, basalt, rotor)
    m.column([0, 0, 0], 0.194, 0.207, 0.204, clay, rotor)
    m.column([0, 0.122, 0], 0.149, 0.171, 0.086, brass, rotor)
  })
  m.ball([0, 0, 0.162], [0.091, 0.091, 0.064], oak, rotor, 8)
  for (let i = 0; i < 4; i++) m.group(roll((i * tau) / 4), () => sail(m))
  return m.mesh()
}

export function saucer(edition = 0) {
  const m = new ModelKit()
  if (edition) {
    // Space2.wrl uses scaled spheres for its swept wings and engine pods.
    function hull(parent: Matrix4, count: number) {
      for (const [i, part] of w.plane.slice(0, count).entries()) {
        const [x, y, z, angle] = part.rotation
        const transform = new Matrix4().makeRotationAxis(new Vector3(x, y, z), angle)
        transform.setPosition(part.center[0], part.center[1], part.center[2])
        transform.scale(new Vector3(...part.size))
        const matrix = parent.clone().multiply(transform)
        // The tail reuses the two wings and fuselage at 40 percent.
        if (i === 6) hull(matrix, 3)
        else
          m.add(
            new SphereGeometry(1, 20, 12).applyMatrix4(matrix),
            [blue, blue, alloy, lapis, brass, brass, 0, copper][i]!,
            20,
          )
      }
    }
    hull(new Matrix4().makeScale(0.46, 0.46, 0.46), w.plane.length)
    for (const sign of [-1, 1]) {
      m.ball([-0.55, 0, sign * 0.69], [0.07, 0.04, 0.045], lamp, 20)
      m.ball([-0.34, 0.005, sign * 0.69], [0.26, 0.045, 0.075], alloy, 20)
    }
    return m.mesh()
  }
  // A dark equatorial belt separates the polished shell from the thruster.
  m.ball([0, 0, 0], [1, 0.25, 1], alloy, 20)
  m.ball([0, 0.18, 0], [0.5, 0.35, 0.5], blue, 20)
  m.column([0, 0.213, 0], 0.492, 0.542, 0.064, slate, 20, 20)
  m.column([0, -0.036, 0], 1.012, 0.96, 0.111, basalt, 20, 24)
  m.column([0, -0.105, 0], 0.982, 0.909, 0.051, alloy, 20, 24)
  m.column([0, -0.202, 0], 0.68, 0.46, 0.113, slate, 20, 16)
  m.column([0, -0.251, 0], 0.502, 0.418, 0.044, alloy, 20, 16)
  m.column([0, -0.315, 0], 0.334, 0.199, 0.103, lamp, 20, 16)
  for (let i = 0; i < 12; i++)
    m.group(turn((tau * i) / 12), () => {
      m.box([0, 0.081, 0.94], [0.149, 0.094, 0.08], slate, 20)
      m.box([0, 0.078, 0.985], [0.103, 0.063, 0.03], lamp, 20)
    })
  return m.mesh()
}
export function tower(edition = 0) {
  const m = new ModelKit()
  m.box([0, -0.681, 0], [1.614, 1.665, 1.614], basalt, 30)
  m.box([0, 0.151, 0], [1.685, 0.101, 1.685], slate, 30)
  for (let i = 0; i < 10; i++) {
    const r = 1.54 - 0.073 * i
    const floor = 31 + i
    if (edition) {
      // Eight repeated TowerPart bays per floor around a lit core.
      const radius = r * 0.49
      m.group(move(0, 0.19 + i * 0.683, 0), () => {
        m.column([0, 0.34, 0], radius * 0.5, radius * 0.5, 0.68, lapis, floor, 16)
        m.column([0, 0.345, 0], radius * 0.52, radius * 0.52, 0.206, lamp, floor, 16)
        m.column([0, 0.65, 0], radius * 1.12, radius * 1.12, 0.073, brass, floor, 8)
        for (let j = 0; j < 8; j++)
          m.group(turn(((j + 0.5) * tau) / 8), () => {
            const half = radius * Math.sin(tau / 16)
            const z = radius * Math.cos(tau / 16)
            m.add(courseFace(w.arch).scale(half, 0.26, 1).translate(0, 0.32, z), limestone, floor)
            m.add(courseFace(w.pier).scale(0.09, 0.095, 0.09).translate(-half, 0.3325, z), brass, floor)
            m.column([-half, 0.31, z], 0.035, 0.041, 0.62, limestone, floor, 6)
          })
      })
      continue
    }
    m.group(move(0, 0.246 + i * 0.683, 0).multiply(turn(0.124 * i)), () => {
      m.box([0, 0, 0], [r, 0.113, r], alloy, floor)
      m.box([0, 0.344, 0], [r * 0.718, 0.6, r * 0.718], lapis, floor)
      m.box([0, 0.342, 0], [r * 0.735, 0.18, r * 0.735], lamp, floor)
      m.box([0, 0.597, 0], [r * 0.88, 0.073, r * 0.88], slate, floor)
      for (let j = 0; j < 4; j++)
        m.group(turn((j * tau) / 4), () => {
          m.box([r * 0.355, 0.31, r * 0.355], [0.086, 0.533, 0.086], copper, floor)
          m.box([0, 0.34, r * 0.372], [0.051, 0.26, 0.039], slate, floor)
        })
    })
  }
  // A single mast rides on the topmost active level.
  m.column([0, 0, 0], 0.29, 0.384, 0.195, lapis, 41, 8)
  m.column([0, 0.135, 0], 0.28, 0.31, 0.089, brass, 41, 8)
  m.column([0, 0.303, 0], 0.092, 0.246, 0.249, copper, 41, 8)
  m.column([0, 0.544, 0], 0.03, 0.051, 0.316, brass, 41, 8)
  m.ball([0, 0.714, 0], [0.056, 0.071, 0.056], lamp, 41, 8)
  return m.mesh()
}
export function study(edition = 0) {
  const m = new ModelKit()
  if (edition) {
    // GlowDoor and the floating Tread from the Doorway example.
    m.group(move(0, -0.55, -0.4).scale(new Vector3(0.215, 0.215, 0.215)), () => {
      m.add(courseFace(w.door).scale(1.17, 1.09, 1.1), brass, 50)
      m.add(courseFace(w.door).translate(0, 0, 0.04), lamp, 50)
      m.add(courseFace(w.handle).translate(0, 0, 0.055), slate, 50)
      m.add(courseFace(w.door).scale(0.96, 0.98, 1).translate(0, 0, -0.09), lamp, 50)
    })
    for (let i = 0; i < 4; i++) {
      m.group(move(0, -0.56 - i * 0.125, -0.31 + i * 0.29).scale(new Vector3(0.146, 0.146, 0.146)), () => {
        m.box([0, 0, 0], w.tread, slate, 50)
        m.box([0, 0, 1], [10, 0.12, 0.08], brass, 50)
        if (i === 0 || i === 3)
          for (const [x, y, z] of w.finials) {
            if (y === 1) m.ball([x, y, z], [1, 1, 1], alloy, 50, 12)
            else m.add(courseFace(w.pyramid).scale(1, 0.52, 1).translate(x, y, z), brass, 50)
          }
      })
    }
    return m.mesh()
  }
  m.ball([-0.91, 0, 0], [0.69, 0.69, 0.69], red, 50)
  m.group(move(0.91, 0, 0).multiply(roll(-0.223)).multiply(turn(0.31)).multiply(pitch(-0.18)), () =>
    m.box([0, 0, 0], [1.23, 1.23, 1.23], blue, 50),
  )
  return m.mesh()
}
