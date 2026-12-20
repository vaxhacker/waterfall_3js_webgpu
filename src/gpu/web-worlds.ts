import { BufferGeometry, Float32BufferAttribute, Matrix4, Quaternion, Vector3 } from 'three'
import { ModelKit, type Point3 } from './kit'

// Original models built from repeated parts. The last vertex field selects a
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

// A pointed arch with a continuous soffit. The cornice closes its top
// and the piers at the corners cover the two ends.
function vault(m: ModelKit, radius: number, height: number, depth: number, ink: number) {
  const points: number[] = []
  const face = (a: Point3, b: Point3, c: Point3, d: Point3) => points.push(...a, ...b, ...c, ...c, ...d, ...a)
  const z = 1.6 * Math.cos(tau / 12)
  function section(i: number) {
    const t = Math.min(1, Math.abs(i) / 5)
    const x = Math.sign(i) * (Math.abs(i) === 6 ? radius + 0.104 : radius * Math.sin((tau * t) / 4))
    const y = 2.56 + height * (1 - 0.7 * t - 0.3 * t * t)
    const front = z + depth / 2,
      back = z - depth / 2
    return {
      a: [x, y, front],
      b: [x, 3.6, front],
      c: [x, y, back],
      d: [x, 3.6, back],
    } as const
  }
  for (let i = -6; i < 6; i++) {
    const l = section(i),
      r = section(i + 1)
    face(l.a, r.a, r.b, l.b)
    face(r.c, l.c, l.d, r.d)
    face(l.c, r.c, r.a, l.a)
  }
  m.add(surface(points), ink)
}

function arcade(m: ModelKit) {
  const z = 1.6
  m.column([0, 0.55, z], 0.203, 0.233, 0.173, lapis, 0, 8)
  m.column([0, 0.716, z], 0.124, 0.207, 0.167, brass, 0, 8)
  m.column([0, 1.591, z], 0.083, 0.124, 1.653, limestone, 0, 10)
  m.column([0, 0.878, z], 0.128, 0.133, 0.043, brass, 0, 10)
  m.column([0, 2.247, z], 0.098, 0.096, 0.044, brass, 0, 10)
  m.column([0, 2.37, z], 0.14, 0.092, 0.125, brass, 0, 8)
  m.column([0, 2.474, z], 0.194, 0.146, 0.149, lapis, 0, 8)
  m.column([0, 2.561, z], 0.212, 0.185, 0.08, brass, 0, 8)
  m.column([0, 3.046, z], 0.139, 0.116, 0.956, copper, 0, 6)
  m.column([0, 3.503, z], 0.176, 0.138, 0.154, brass, 0, 6)
  m.group(turn(-tau / 12), () => {
    vault(m, 0.657, 0.815, 0.189, brass)
    vault(m, 0.712, 0.88, 0.222, lapis)
    m.group(move(0, 3.475, 1.502).multiply(roll(tau / 8)), () =>
      m.box([0, 0, 0], [0.133, 0.133, 0.063], brass),
    )
    m.box([0, 0.271, 1.69], [1.11, 0.034, 0.061], brass)
    m.group(move(0, 0.273, 1.733).multiply(roll(tau / 8)), () =>
      m.box([0, 0, 0], [0.114, 0.114, 0.046], brass),
    )
  })
  // The outer ribs meet the joints between adjacent roof facets.
  beam(m, [0, 3.748, 2.026], [0, 3.934, 1.342], 0.048, brass, 0)
  beam(m, [0, 3.934, 1.342], [0, 4.434, 0.748], 0.048, brass, 0)
  beam(m, [0, 4.434, 0.748], [0, 4.682, 0.338], 0.048, brass, 0)
}

export function pavilion() {
  const m = new ModelKit()
  m.group(turn(tau / 12), () => {
    // Stepped stylobate with a narrow gilt reveal at the waterline.
    m.column([0, -0.737, 0], 2.08, 2.19, 1.77, basalt, 0, 6)
    m.column([0, 0.152, 0], 2.061, 2.102, 0.124, slate, 0, 6)
    m.column([0, 0.268, 0], 1.921, 1.975, 0.131, lapis, 0, 6)
    m.column([0, 0.378, 0], 1.857, 1.93, 0.112, brass, 0, 6)
    m.column([0, 0.45, 0], 1.854, 1.857, 0.085, limestone, 0, 6)
    for (let i = 0; i < 6; i++) m.group(turn((i * tau) / 6), () => arcade(m))
    m.column([0, 3.615, 0], 1.897, 1.745, 0.123, brass, 0, 6)
    m.column([0, 3.707, 0], 2.028, 1.898, 0.082, lapis, 0, 6)
    m.column([0, 3.84, 0], 1.34, 2.03, 0.193, copper, 0, 6)
    m.column([0, 4.177, 0], 0.75, 1.347, 0.518, lapis, 0, 6)
    m.column([0, 4.556, 0], 0.34, 0.76, 0.261, lapis, 0, 6)
  })
  m.column([0, 4.712, 0], 0.285, 0.383, 0.113, brass)
  m.column([0, 4.85, 0], 0.087, 0.27, 0.216, copper)
  m.column([0, 5.153, 0], 0.013, 0.124, 0.475, brass)
  m.ball([0, 4.997, 0], [0.132, 0.138, 0.132], brass, 0, 8)

  // The front flight continues below the pool surface.
  for (let i = 0; i < 5; i++) {
    const y = 0.468 - 0.101 * i,
      z = 1.717 + 0.204 * i
    m.box([0, y / 2 - 0.205, z], [1.144, y + 0.41, 0.226], slate)
    m.box([0, y - 0.013, z], [1.18, 0.045, 0.224], limestone)
  }
  for (const side of [-1, 1]) {
    m.column([0.632 * side, 0.116, 2.545], 0.121, 0.146, 0.664, lapis, 0, 6)
    m.column([0.632 * side, 0.452, 2.545], 0.081, 0.146, 0.119, brass, 0, 6)
  }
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

  // A shallow camber between the laths, with a red band woven near the tip.
  // Leave two bays open at the heel so the pitch remains visible from the front.
  for (let row = 2; row < 10; row++) {
    const points: number[] = []
    const indices: number[] = []
    for (let i = 0; i <= 4; i++) {
      const u = i / 4
      const depth = 0.024 + 0.062 * Math.sin(Math.PI * u)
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
  m.column([0, 0.236, 0], 1.35, 1.41, 0.077, honey, house)
  m.column([0, 0.69, 0], 0.886, 0.973, 0.86, clay, house)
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
          m.box([0, -0.157, 0.046], [0.245, 0.044, 0.095], clay, house)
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

export function mill() {
  const m = new ModelKit()
  millTower(m)
  m.group(turn(tau / 8), () => jetty(m))
  // A timber curb supports the red cap. The windshaft passes through this
  // drum, with the forward bearing sitting just outside the gable.
  m.column([0, 3.115, 0], 0.636, 0.666, 0.119, oak, house)
  m.column([0, 3.35, 0], 0.622, 0.633, 0.381, clay, house)
  m.column([0, 3.572, 0], 0.611, 0.768, 0.122, clay, house)
  m.column([0, 3.806, 0], 0.324, 0.652, 0.38, clay, house)
  m.column([0, 4.053, 0], 0.096, 0.325, 0.134, clay, house)
  m.column([0, 4.167, 0], 0.044, 0.123, 0.192, brass, house)
  m.box([0, 3.425, 0.589], [0.46, 0.451, 0.32], oak, house)
  m.box([0, 3.511, 0.734], [0.327, 0.302, 0.129], clay, house)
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

export function saucer() {
  const m = new ModelKit()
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
export function tower() {
  const m = new ModelKit()
  m.box([0, -0.681, 0], [1.614, 1.665, 1.614], basalt, 30)
  m.box([0, 0.151, 0], [1.685, 0.101, 1.685], slate, 30)
  for (let i = 0; i < 10; i++) {
    const r = 1.54 - 0.073 * i
    const floor = 31 + i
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
export function study() {
  const m = new ModelKit()
  m.ball([-0.91, 0, 0], [0.69, 0.69, 0.69], red, 50)
  m.group(move(0.91, 0, 0).multiply(roll(-0.223)).multiply(turn(0.31)).multiply(pitch(-0.18)), () =>
    m.box([0, 0, 0], [1.23, 1.23, 1.23], blue, 50),
  )
  return m.mesh()
}
