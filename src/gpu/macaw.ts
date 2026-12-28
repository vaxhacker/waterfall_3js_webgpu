import { Vector3 } from 'three'

// A scarlet macaw facing +X, 1.13 units from the bill to the tip of the tail.
// The tail takes up half of that.
const scarlet = 0,
  gold = 1,
  cobalt = 2,
  ivory = 3,
  charcoal = 4,
  azure = 5

// How macaw.wgsl moves a vertex. Skin (0) and contour feathers stay in model
// space. Every other vane is stored flat in its own frame (along the shaft,
// height, across towards the trailing edge) and hung on the bones while
// drawing, so the fan can fold and open. The sleeve is the arm itself, laid
// out from the leading (0) to the trailing edge (1) and along the bones.
const flight = 1,
  covert = 2,
  lining = 3,
  sleeve = 4,
  rectrix = 5,
  contour = 6

type Row = readonly number[]
type Patch = (u: number, v: number) => Vector3

interface Placed {
  layer?: number
  side?: number
  /** Place on the bones: 0 shoulder, 0.25 elbow, 0.5 wrist, 1 fingertip. */
  station?: (u: number) => number
  /** Along the shaft, then from the leading to the trailing edge. */
  vane?: (u: number, v: number) => readonly [number, number]
  /** The point to scale, for the normal, when it is stored differently. */
  shape?: Patch
}

interface Vane {
  ink: number
  layer: number
  side: number
  station?: number
  length: number
  width: number
  /** Where the visible vane starts, along the shaft from the bone. */
  start?: number
  /** Height over the wing at the root and at the tip. */
  lift?: readonly [number, number]
  droop?: number
  /** Backward sweep of the tip, and how far the outer third narrows. */
  sabre?: number
  slot?: number
  /** Fraction of the length taken up by the tip. */
  round?: number
  /** Model space placement of a contour feather. */
  root?: Vector3
  aim?: Vector3
}

const pi = Math.PI
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** Catmull-Rom through evenly spaced rows. */
function along(rows: readonly Row[], t: number, field = 0) {
  const x = clamp(t) * (rows.length - 1)
  const i = Math.min(rows.length - 2, Math.floor(x)),
    f = x - i
  const at = (k: number) => rows[Math.min(rows.length - 1, Math.max(0, i + k))]![field]!
  const a = at(-1),
    b = at(0),
    c = at(1),
    d = at(2)
  return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
}

// Upper outline (x, y), lower outline (x, y) and half width of each body part.
const trunk: readonly Row[] = [
  [-0.216, -0.0135, -0.216, -0.0326, 0.0168],
  [-0.168, 0.0066, -0.168, -0.055, 0.0381],
  [-0.112, 0.0257, -0.112, -0.0762, 0.0582],
  [-0.05, 0.0425, -0.05, -0.0919, 0.075],
  [0.016, 0.0548, 0.016, -0.1009, 0.0862],
  [0.082, 0.0638, 0.082, -0.1009, 0.0907],
  [0.144, 0.0682, 0.144, -0.0908, 0.0862],
  [0.194, 0.0716, 0.194, -0.0748, 0.0755],
  [0.234, 0.0757, 0.234, -0.0616, 0.0675],
  [0.268, 0.0817, 0.268, -0.0522, 0.0628],
  [0.3, 0.0867, 0.3, -0.0437, 0.0602],
  [0.3342, 0.0855, 0.3342, -0.0355, 0.056],
  [0.3602, 0.0743, 0.3602, -0.0237, 0.0478],
  [0.3779, 0.0554, 0.3779, -0.0071, 0.0342],
  [0.3861, 0.0342, 0.3861, 0.0106, 0.0142],
]
const upperBill: readonly Row[] = [
  [0.3555, 0.0631, 0.3507, 0.0117, 0.0313],
  [0.3779, 0.0678, 0.3661, 0.0112, 0.0336],
  [0.3979, 0.0589, 0.3773, 0.0076, 0.0313],
  [0.4109, 0.0395, 0.3838, 0.0011, 0.0265],
  [0.4162, 0.0153, 0.3879, -0.0083, 0.0207],
  [0.4115, -0.0107, 0.3903, -0.0207, 0.0136],
  [0.4009, -0.0343, 0.3897, -0.0349, 0.0065],
  [0.3915, -0.049, 0.3891, -0.0484, 0.0007],
]
const lowerBill: readonly Row[] = [
  [0.3319, 0.0176, 0.3189, -0.0237, 0.0212],
  [0.3484, 0.0165, 0.3354, -0.0414, 0.0307],
  [0.3649, 0.0123, 0.3578, -0.0467, 0.0289],
  [0.3767, 0.0053, 0.3749, -0.036, 0.0207],
  [0.3832, -0.0048, 0.3838, -0.013, 0.0065],
]
// Vane lengths from the wrist to the fingertip, from the elbow to the wrist
// and from the middle of the tail outward.
const primaries: readonly Row[] = [
  [0.288],
  [0.296],
  [0.308],
  [0.326],
  [0.35],
  [0.38],
  [0.406],
  [0.42],
  [0.411],
  [0.355],
]
const secondaries: readonly Row[] = [[0.232], [0.244], [0.256], [0.267], [0.277], [0.285]]
const rectrices: readonly Row[] = [[0.58], [0.555], [0.485], [0.4], [0.325], [0.262]]

/** Indexed triangles on the shared 32-byte layout: position, normal, the
 * pigment with the place on the wing (ink + 8 · station), and the layer with
 * two 8-bit vane coordinates. A negative layer is a feather on the left. */
export function macaw(quality = 2): { vertices: Float32Array; indices: Uint32Array } {
  const level = quality >= 2 ? 2 : quality >= 1 ? 1 : 0
  const detail = (low: number, high: number, ultra: number) => [low, high, ultra][level]!
  const vertices: number[] = [],
    indices: number[] = []

  function surface(cols: number, rows: number, ink: number, point: Patch, placed: Placed = {}) {
    const { layer = 0, side = 1, station = () => 0, vane = (u, v) => [u, v], shape = point } = placed
    const base = vertices.length / 8,
      e = 0.002
    // The rig mirrors a wing. Mirror contour feathers here.
    const mirror = layer === contour ? side : 1
    for (let i = 0; i <= cols; i++) {
      const u = i / cols
      for (let j = 0; j <= rows; j++) {
        const v = j / rows
        const p = point(u, v)
        const lengthwise = shape(Math.min(1, u + e), v).sub(shape(Math.max(0, u - e), v))
        const n = shape(u, v + e)
          .sub(shape(u, v - e))
          .cross(lengthwise)
          .normalize()
        const [s, t] = vane(u, v)
        const tag = layer * 65536 + Math.round(255 * s) * 256 + Math.round(255 * t)
        const place = 8 * Math.round(1023 * station(u))
        vertices.push(p.x, p.y, mirror * p.z, n.x, n.y, mirror * n.z, ink + place, layer ? side * tag : 0)
        if (i === cols || j === rows) continue
        const k = base + i * (rows + 1) + j,
          next = k + rows + 1
        indices.push(k, next, k + 1, k + 1, next, next + 1)
      }
    }
  }

  // A closed skin between an upper and a lower outline.
  function loft(cols: number, sides: number, ink: number, waist: number, rows: readonly Row[]) {
    surface(cols, sides, ink, (t, v) => {
      const h = Math.sin(2 * pi * v)
      const top = new Vector3(along(rows, t), along(rows, t, 1))
      const bottom = new Vector3(along(rows, t, 2), along(rows, t, 3))
      const p = bottom.clone().lerp(top, waist)
      return p.lerp(h > 0 ? top : bottom, Math.abs(h)).setZ(-along(rows, t, 4) * Math.cos(2 * pi * v))
    })
  }
  loft(detail(12, 20, 32), detail(9, 14, 20), scarlet, 0.47, trunk)
  loft(detail(3, 5, 7), detail(6, 8, 10), charcoal, 0.42, lowerBill)
  loft(detail(6, 9, 14), detail(6, 9, 12), ivory, 0.42, upperBill)

  // A vane bows around its shaft. The narrow outer web leads and the broad
  // inner web trails, under the neighbour nearer the body.
  const shaft = 0.38,
    webs = detail(1, 2, 2)
  function vane(cols: number, o: Vane) {
    const { length, width, start = 0, droop = 0, sabre = 0, slot = 0, round = 0.24, root, aim } = o
    const [rise, fall] = o.lift ?? [0, 0]
    // Crowd the rows near the tip.
    const reach = (u: number) => 1 - (1 - u) ** 1.45
    const web = (v: number) => (webs === 1 ? v : v < 0.5 ? 2 * shaft * v : mix(shaft, 1, 2 * v - 1))
    const flat = (s: number, t: number) => {
      const u = reach(s)
      const end = Math.max(0, (u - 1 + round) / round)
      const across =
        width *
        (web(t) - shaft) *
        (0.44 + 0.56 * smooth(u / 0.36)) *
        (1 - slot * smooth((u - 0.4) / 0.32)) *
        Math.max(0.05, Math.sqrt(Math.max(0, 1 - end * end)))
      const lift =
        mix(rise, fall, u) - droop * length * u * u - 0.07 * across - (0.08 * across * across) / width
      return new Vector3(start + (length - start) * u, lift, across + sabre * length * u * u)
    }
    let point: Patch = flat
    if (root && aim) {
      const x = aim.clone().normalize()
      const z = new Vector3(0, 0, -1).addScaledVector(x, x.z).normalize(),
        y = z.clone().cross(x)
      point = (u, v) => {
        const p = flat(u, v)
        return root.clone().addScaledVector(x, p.x).addScaledVector(y, p.y).addScaledVector(z, p.z)
      }
    }
    surface(cols, webs, o.ink, point, {
      layer: o.layer,
      side: o.side,
      station: () => o.station ?? 0,
      vane: (u, v) => [reach(u), web(v)],
    })
  }

  // Airfoil around the bones. It thins towards the fingertip.
  function arm(u: number, v: number, scale: boolean) {
    const turn = Math.sin(2 * pi * v),
      chord = 0.5 - 0.5 * Math.cos(2 * pi * v)
    const thick = along([[0.02], [0.028], [0.0235], [0.0175], [0.0115], [0.0065], [0.0025]], u)
    const h = thick * turn * (turn > 0 ? 0.86 : 0.5) * (1.24 - 0.62 * chord) + 0.004 * (1 - chord)
    return scale ? new Vector3(0.37 * u, h, 0.1 * chord * (1.4 - u)) : new Vector3(chord, h, u)
  }

  for (const side of [-1, 1]) {
    surface(detail(5, 10, 14), detail(6, 10, 12), scarlet, (u, v) => arm(u, v, false), {
      layer: sleeve,
      side,
      station: u => u,
      shape: (u, v) => arm(u, v, true),
      vane: (u, v) => [u, 0.5 - 0.5 * Math.cos(2 * pi * v)],
    })
    // Six graduated tail feathers a side. The long scarlet pair lies on top.
    const tail = detail(3, 5, 6)
    for (let i = 0; i < tail; i++) {
      const f = i / (tail - 1)
      vane(detail(4, 7, 12), {
        layer: rectrix,
        side,
        station: 0.542 + 0.417 * f,
        ink: f > 0.55 ? cobalt : scarlet,
        length: along(rectrices, f),
        width: 0.047 * (6 / tail) ** 0.7,
        lift: [-0.006 * f, -0.006 * f],
        sabre: -0.02,
        round: 0.55,
      })
    }
    // Ten primaries on the hand and the secondaries on the forearm. Fewer,
    // wider vanes cover the same fan at the lower levels.
    const hand = detail(7, 9, 10)
    for (let i = 0; i < hand; i++) {
      const f = i / (hand - 1)
      vane(detail(4, 7, 13), {
        layer: flight,
        side,
        ink: cobalt,
        station: 0.52 + 0.48 * f,
        length: along(primaries, f),
        width: (0.056 - 0.011 * f) * (10 / hand) ** 0.8,
        start: 0.012,
        droop: 0.04,
        sabre: 0.035 + 0.05 * f,
        slot: 0.4 * smooth((f - 0.3) / 0.5),
        round: 0.2 + 0.16 * f,
      })
    }
    const forearm = detail(5, 9, 12),
      inner = detail(2, 3, 4)
    for (let i = 0; i < forearm + inner; i++) {
      const f = i / (forearm - 1),
        g = Math.max(0, i - forearm + 1) / inner
      vane(detail(3, 5, 10), {
        layer: flight,
        side,
        ink: cobalt,
        station: g ? 0.25 - 0.19 * g : 0.498 - 0.248 * f,
        length: g ? 0.222 - 0.06 * g : along(secondaries, 1 - f),
        width: 0.054 * (12 / forearm) ** 0.8,
        start: 0.01,
        droop: 0.06,
        round: 0.17,
      })
    }
    // Covert rows over the wing: feathers per level, first and last station,
    // length, width, start of the vane, height at root and tip, and the
    // station where yellow turns to blue. The last row is red.
    for (const [counts, from, to, length, width, start, rise, fall, bright] of [
      [[4, 7, 9], 0.95, 0.53, 0.118, 0.036, -0.01, 0.0095, 0.0045, 0],
      [[5, 8, 13], 0.5, 0.1, 0.112, 0.036, -0.012, 0.016, 0.0055, 0.36],
      [[4, 8, 13], 0.55, 0.07, 0.074, 0.033, -0.024, 0.0215, 0.0105, 0.52],
      [[0, 7, 13], 0.58, 0.06, 0.047, 0.03, -0.036, 0.0245, 0.0165, 1],
    ] as const) {
      const count = counts[level]
      for (let i = 0; i < count; i++) {
        const station = mix(from, to, i / (count - 1))
        vane(detail(2, 3, 6), {
          layer: covert,
          side,
          station,
          ink: bright === 1 ? scarlet : station < bright ? gold : cobalt,
          length,
          width: width * (counts[2] / count) ** 0.9,
          start,
          lift: [level ? rise : rise + 0.005, fall],
          droop: 0.04,
          round: 0.42,
        })
      }
    }
    if (!level) continue
    // Red lining under the wing, scapulars from the back over the shoulder
    // joint, and pale blue coverts above and below the root of the tail.
    const linings = detail(0, 7, 15),
      scapulars = detail(0, 4, 7)
    for (let i = 0; i < linings; i++)
      vane(detail(0, 2, 5), {
        layer: lining,
        side,
        ink: scarlet,
        station: mix(0.94, 0.08, i / (linings - 1)),
        length: 0.112,
        width: 0.54 / linings,
        start: -0.008,
        lift: [-0.0085, -0.0095],
        round: 0.42,
      })
    for (let i = 0; i < scapulars; i++) {
      const f = i / (scapulars - 1)
      vane(detail(0, 3, 6), {
        layer: contour,
        side,
        station: 1,
        ink: scarlet,
        length: mix(0.075, 0.115, f),
        width: 0.042,
        root: new Vector3(mix(0.15, 0.02, f), 0.059 - 0.006 * f, mix(0.042, 0.056, f)),
        aim: new Vector3(-1, -0.02 - 0.06 * f, mix(0.42, 0.1, f)),
        droop: 0.05,
        round: 0.45,
      })
    }
    for (let i = 0; i < detail(0, 2, 3); i++)
      for (const [x, y, length, slope] of [
        [-0.088, 0.0315, 0.125, -0.21],
        [-0.112, -0.072, 0.15, 0.32],
      ] as const)
        vane(detail(0, 3, 6), {
          layer: contour,
          side,
          ink: azure,
          length: length - 0.02 * i,
          width: 0.036,
          root: new Vector3(x + 0.017 * i, y - 0.002 * i * Math.sign(y), 0.008 + 0.015 * i),
          aim: new Vector3(-1, slope, 0.02 + 0.05 * i),
          droop: 0.05,
          round: 0.45,
        })
  }
  return { vertices: new Float32Array(vertices), indices: new Uint32Array(indices) }
}
