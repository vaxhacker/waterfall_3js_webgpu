import { CatmullRomCurve3, Vector3 } from 'three'
import type { DeerKind } from '@waterfallsim/studio/scene/deer'
import { skins, type DeerMesh } from '@waterfallsim/studio/graphics/deer-form'
import { jointIndex, rigOf, type Animal, type Point3 } from '@waterfallsim/studio/graphics/deer-rig'

type Profile = readonly (readonly [at: number, size: number])[]
/** A point that grows out of a beam. Centimetres, as the animal carries its head. */
interface Tine {
  /** Where on the beam, from 0 at the burr to 1 at its tip. */
  at: number
  /** From the beam to the tip, and how far the middle bows out of that line. */
  to: Point3
  bow: Point3
  /** Antler age at which it first shows. */
  from: number
  /** Its thickness beside the beam's. */
  thick: number
  /** Half width in centimetres where it leaves a palm, which it is flat with. */
  flat?: number
}
interface Antler {
  /** The left beam. Centimetres from the burr. */
  beam: readonly Point3[]
  /** Half thickness of a full beam along its length. */
  radius: Profile
  /** What a palm adds to the half width, in the direction of `plane`. */
  palm?: Profile
  plane: Point3
  tines: readonly Tine[]
  /** Radians that the head hangs below level while the antlers stand as drawn. */
  pitch: number
  /** Where the bone stalk leaves a level skull .3 m long, in metres from the atlas. */
  foot: Point3
}

const antlersOf: Record<DeerKind, Antler> = {
  // One beam that sweeps out and forward, with every point standing up from it.
  'White-tailed deer': {
    beam: [
      [0, 0, 0],
      [1.6, 4, -2.6],
      [6, 8.6, -6],
      [12.5, 12.6, -7],
      [18.3, 16, -3],
      [21.4, 18.6, 4],
      [20.8, 20.6, 11.5],
      [17, 22, 18],
      [12, 23.2, 22.5],
    ],
    radius: [
      [0, 1.95],
      [0.06, 1.75],
      [0.3, 1.6],
      [0.6, 1.3],
      [0.85, 0.85],
      [1, 0.16],
    ],
    plane: [0, 1, 0.2],
    tines: [
      { at: 0.38, to: [-1.5, 21, -1.5], bow: [0.8, 0, -1.6], from: 0.18, thick: 0.62 },
      { at: 0.075, to: [-0.6, 10, 2.6], bow: [0.5, 0, 0.9], from: 0.3, thick: 0.5 },
      { at: 0.58, to: [-2.6, 18, 0.5], bow: [1, 0, -1.3], from: 0.42, thick: 0.62 },
      { at: 0.77, to: [-3, 10.5, 1.5], bow: [0.8, 0, -0.6], from: 0.68, thick: 0.62 },
    ],
    pitch: 0.4,
    foot: [0.025, 0.058, 0.046],
  },
  // Brow, bay and tray point forward, the crown is a cup of points at the top.
  'Red deer': {
    beam: [
      [0, 0, 0],
      [3, 6.5, -5],
      [9, 17, -13],
      [17, 30, -19],
      [25, 44, -21],
      [31, 58, -18.5],
      [34, 70, -14],
      [34.5, 81, -10],
    ],
    radius: [
      [0, 3.3],
      [0.05, 2.8],
      [0.35, 2.25],
      [0.7, 1.95],
      [0.84, 2.1],
      [0.93, 1.2],
      [1, 0.2],
    ],
    plane: [0, 0, 1],
    tines: [
      { at: 0.03, to: [5, 9, 29], bow: [2.5, -5.5, 0], from: 0.18, thick: 0.56 },
      { at: 0.46, to: [6, 9, 24], bow: [2, -4, 0], from: 0.3, thick: 0.5 },
      { at: 0.83, to: [-9, 17, -7], bow: [1, 0, -3], from: 0.42, thick: 0.62 },
      { at: 0.13, to: [6.5, 9.5, 23], bow: [2.5, -4.5, 0], from: 0.55, thick: 0.46 },
      { at: 0.85, to: [6, 15, 10], bow: [2, -1.5, 1], from: 0.66, thick: 0.6 },
      { at: 0.88, to: [8, 13, -8], bow: [2, -2, -1], from: 0.78, thick: 0.56 },
      { at: 0.9, to: [-8, 13, 6], bow: [-1, -1.5, 1], from: 0.9, thick: 0.52 },
    ],
    pitch: 0.33,
    foot: [0.026, 0.056, 0.048],
  },
  // The leading edge of the palm narrows to a point. The back fork grows
  // before the palm fills out, with shorter points lower down the trailing edge.
  'Fallow deer': {
    beam: [
      [0, 0, 0],
      [2.2, 4.5, -4.6],
      [6.8, 11.5, -10.8],
      [12.6, 20, -16.5],
      [19.5, 28.5, -20],
      [22.8, 37, -20.5],
      [22.6, 45, -18],
      [19.5, 52, -13.5],
    ],
    radius: [
      [0, 2.1],
      [0.06, 1.75],
      [0.35, 1.45],
      [0.55, 1.05],
      [0.9, 0.7],
      [1, 0.16],
    ],
    palm: [
      [0, 0],
      [0.45, 0],
      [0.6, 1.6],
      [0.75, 3],
      [0.8, 3.3],
      [0.88, 1.8],
      [0.95, 0.45],
      [1, 0],
    ],
    plane: [-0.5, 0, 1],
    tines: [
      { at: 0.035, to: [7, 8, 17], bow: [1.8, -3, 0], from: 0.18, thick: 0.6 },
      { at: 0.37, to: [-3, 10, 15], bow: [-1.8, -2.5, 0], from: 0.32, thick: 0.58 },
      { at: 0.77, to: [6.5, 10, -8.5], bow: [0.6, -1, -0.9], from: 0.42, thick: 0.95, flat: 2.4 },
      { at: 0.6, to: [8, 4.5, -12], bow: [0, -1.5, 0], from: 0.47, thick: 0.8, flat: 2 },
      { at: 0.5, to: [3.6, -2, -6.5], bow: [0, 0.8, 0], from: 0.59, thick: 0.65, flat: 1.4 },
      { at: 0.69, to: [4.5, 3, -7], bow: [0, -0.9, 0], from: 0.68, thick: 0.8, flat: 1.9 },
      { at: 0.84, to: [1.1, 8.5, -2.6], bow: [0, -0.3, -0.8], from: 0.79, thick: 0.88, flat: 1.7 },
    ],
    pitch: 0.34,
    foot: [0.0235, 0.058, 0.055],
  },
}

const { PI, abs, cos, exp, max, min, sin } = Math
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (lo: number, hi: number, x: number) => {
  const t = min(1, max(0, (x - lo) / (hi - lo)))
  return t * t * (3 - 2 * t)
}
const vec = ([x, y, z]: Point3) => new Vector3(x, y, z)
const curveOf = (points: Vector3[]) => new CatmullRomCurve3(points, false, 'centripetal')
/** Straight lines between the pairs of a profile. */
function read(profile: Profile, x: number) {
  const next = profile.findIndex(([at]) => at >= x),
    i = next < 0 ? profile.length - 1 : max(1, next),
    [x0, y0] = profile[i - 1]!,
    [x1, y1] = profile[i]!
  return mix(y0, y1, min(1, max(0, (x - x0) / (x1 - x0))))
}
/** A number from 0 to 1 that belongs to a deer, a side and a place. */
function chance(seed: number, side: number, place: number) {
  const x = sin(seed * 127.1 + side * 311.7 + place * 74.7) * 43758.5453
  return x - Math.floor(x)
}

/** A bent, tapering piece: the stalk, the beam or one point. */
interface Limb {
  part: 'stalk' | 'beam' | 'tine'
  curve: CatmullRomCurve3
  /** Half width and half thickness in centimetres, a part of the way along. */
  size: (t: number) => readonly [wide: number, thick: number]
  /** Which way it is wide. */
  plane: Vector3
  /** Centimetres from the burr where it begins, and how pale the beam is there. */
  start: number
  pale: number
  /** Whether it is a point on a palm, which has no neck. */
  flat?: boolean
}

const varied = (seed: number, side: number, place: number, spread: number) =>
  1 + spread * (2 * chance(seed, side, place) - 1)
/** How far a pair is from the straight spikes of a first one. */
const shaped = (age: number) => smooth(0.08, 0.4, age)
/** The line of the main beam, in centimetres from the burr. A first pair is
 * short spikes. Later ones keep the line of the beam and grow longer. */
function beamOf({ beam }: Antler, age: number, seed: number, side: number) {
  const grown = mix(0.2, 1, smooth(0.02, 0.95, age)),
    lean = 1.5 * grown * (chance(seed, side, 20) - 0.5)
  const full = curveOf(beam.map(vec)).getLength(),
    spike = 1 - shaped(age)
  return curveOf(
    beam.map((p, i) => {
      const along = i / (beam.length - 1),
        bend = lean * along ** 2
      const straight = new Vector3(0.3, 0.92, 0.24 * along).multiplyScalar(0.8 * full * along)
      return vec(p)
        .lerp(straight, spike)
        .multiplyScalar(grown * varied(seed, side, 0, 0.05))
        .add(new Vector3(bend, 0, -bend))
    }),
  )
}
/** How much of a point has grown, and its own size. */
const tineSize = ({ from }: Tine, i: number, age: number, seed: number, side: number) =>
  smooth(from - 0.04, from + 0.3, age) * varied(seed, side, i + 1, 0.16)

/** The pieces of one antler, in centimetres from the burr, on the left side. */
function limbsOf(antler: Antler, age: number, seed: number, side: number): Limb[] {
  const { radius, palm, plane, tines } = antler,
    stout = mix(0.42, 1, smooth(0, 1, age)),
    broad = smooth(0.42, 0.95, age)
  const curve = beamOf(antler, age, seed, side)
  const length = curve.getLength(),
    thick = (t: number) => stout * read(radius, t)
  const width = (t: number) => (palm ? broad * read(palm, t) : 0)
  const foot = thick(0.06)
  const grownBy = tines.map((tine, i) => tineSize(tine, i, age, seed, side))
  // Now and then an animal lacks one of the late points on one side.
  const there = (i: number) => grownBy[i]! >= 0.06 && (i <= 2 || chance(seed, side, i + 40) >= 0.12)
  // The beam is broader where a point leaves it, and never quite even between.
  const uneven = (t: number) =>
    tines.reduce(
      (sum, { at, flat }, i) =>
        sum + (there(i) && !flat ? 0.2 * grownBy[i]! * exp(-((((t - at) * length) / (1.6 * foot)) ** 2)) : 0),
      1 + 0.05 * sin(0.8 * t * length + 40 * chance(seed, side, 30)) * smooth(0, 0.1, t),
    )
  const limbs: Limb[] = [
    {
      part: 'stalk',
      start: -4,
      pale: 0,
      plane: new Vector3(0, 0, 1),
      curve: curveOf([new Vector3(-0.6, -3.4, 1.4), new Vector3(-0.3, -1.6, 0.6), new Vector3(0, 0.15, 0)]),
      size: t => [mix(1.02, 0.86, t) * foot, mix(1.02, 0.86, t) * foot],
    },
    {
      part: 'beam',
      start: 0,
      pale: 0,
      plane: vec(plane),
      curve,
      size: t => [thick(t) * uneven(t) + width(t), thick(t) * uneven(t)],
    },
  ]
  tines.forEach(({ at, to, bow, thick: part, flat = 0 }, i) => {
    if (!there(i)) return
    const size = grownBy[i]!
    const tip = vec(to).multiplyScalar(size),
      out = vec(bow).multiplyScalar(size),
      base = thick(at)
    // On a palm a point starts near the edge, not in the middle.
    const root = curve
      .getPointAt(at)
      .addScaledVector(tip.clone().normalize(), (flat ? 0.55 : 0.72) * width(at))
    const on = (t: number, bent: number) => root.clone().addScaledVector(tip, t).addScaledVector(out, bent)
    const stem = max(0.35, part * base * (0.6 + 0.4 * size)),
      long = tip.length()
    limbs.push({
      part: 'tine',
      start: at * length,
      pale: smooth(0.6, 1, at),
      flat: flat > 0,
      curve: curveOf([root, on(0.36, 1), on(0.72, 0.75), on(1, 0)]),
      // One that is flat with a palm is wide along the beam, not across it.
      plane: flat ? curve.getTangentAt(at) : abs(to[2]) > to[1] ? new Vector3(1, 0, 0) : new Vector3(0, 0, 1),
      size: t => {
        // Thick where it leaves the beam, then an even taper to a rounded point.
        const flare = flat ? 1 : 1 + 0.75 * exp(-max(0, t * long - 0.6 * base) / (0.55 * base))
        const r = stem * flare * (0.08 + 0.92 * (1 - t) ** 0.62)
        return [r + broad * flat * size * (1 - smooth(0, 0.85, t)), r]
      },
    })
  })
  return limbs
}

/** From an antler's own centimetres to the animal, in metres and with a level head. */
function carried(animal: Animal, { pitch, foot }: Antler, side: number) {
  const {
      at: { head: atlas },
      skull,
    } = rigOf(animal),
    scale = skull / 0.3,
    low = cos(pitch),
    over = sin(pitch)
  const turn = ({ x, y, z }: Vector3): Point3 => [side * x, y * low + z * over, z * low - y * over]
  const place = (p: Vector3): Point3 => {
    const [x, y, z] = turn(p)
    return [
      side * foot[0] * scale + x / 100,
      atlas[1] + foot[1] * scale + y / 100,
      atlas[2] + foot[2] * scale + z / 100,
    ]
  }
  return { turn, place }
}

/** The top of the left (1) or right (-1) antler. From the end of the first
 * spike it goes over to the point that stands highest on a full head. */
export function antlerTip(animal: Animal, age: number, seed: number, side: 1 | -1): Point3 {
  const antler = antlersOf[animal.kind],
    { beam, tines } = antler,
    curve = beamOf(antler, age, seed, side),
    full = curveOf(beam.map(vec))
  // A late point can be missing on one side, so only the first three count.
  const tops = tines.slice(0, 3).map(({ at, to }) => full.getPointAt(at).y + to[1]),
    i = tops.indexOf(max(...tops)),
    tine = tines[i]!
  const end = curve.getPointAt(1)
  if (tops[i]! > beam.at(-1)![1])
    end.lerp(
      curve.getPointAt(tine.at).addScaledVector(vec(tine.to), tineSize(tine, i, age, seed, side)),
      shaped(age),
    )
  return carried(animal, antler, side).place(end)
}

/** How far the tips of a full palm can swing sideways when the head turns.
 * The outer fork can reach well past the highest point of the beam. */
export function palmReach(animal: Animal, seed: number, side: 1 | -1) {
  const shape = antlersOf[animal.kind]
  if (!shape.palm) return 0
  const { place } = carried(animal, shape, side)
  const [, y, z] = rigOf(animal).at.head
  return max(
    ...limbsOf(shape, 1, seed, side).map(({ curve }) => {
      const [tx, ty, tz] = place(curve.getPoint(1))
      return Math.hypot(tx, (ty - y) * sin(shape.pitch) + (tz - z) * cos(shape.pitch))
    }),
  )
}

/** Antlers of an animal at an age from 0 (shed) to 1 (full head), in the
 * places of the rig, on joint `head`. `seed` makes them its own. */
export function antlers(animal: Animal, age: number, seed: number, level: number, mesh: DeerMesh) {
  if (age <= 0) return
  const shape = antlersOf[animal.kind]
  const sides = [24, 14, 7, 5][level]!,
    step = [0.55, 1.1, 2.4, 5][level]!

  for (const side of [1, -1]) {
    const { turn, place } = carried(animal, shape, side)
    for (const { part, curve, size, plane, start, pale, flat } of limbsOf(shape, age, seed, side)) {
      const long = curve.getLength(),
        rows = max(3, Math.round(long / step)),
        stalk = part === 'stalk',
        beam = part === 'beam'
      const stations = Array.from({ length: rows + 1 }, (_, i) => i / rows)
      // More rows around the burr, which is less than a centimetre high.
      if (beam && level < 2) stations.splice(1, 1, ...[0.15, 0.35, 0.6, 0.85, 1.15].map(cm => cm / long))
      const rings = stations.map(t => {
        const middle = curve.getPointAt(t),
          T = curve.getTangentAt(t),
          cm = t * long,
          [w, h] = size(t)
        const U = plane.clone().addScaledVector(T, -plane.dot(T)).normalize(),
          V = T.clone().cross(U)
        // How fast it widens here, so that flares and tips are lit as they are shaped.
        const before = max(0, t - 0.1 / long),
          after = min(1, t + 0.1 / long),
          [w0, h0] = size(before),
          [w1, h1] = size(after)
        const run = (after - before) * long,
          collar = beam ? 0.24 * exp(-(((cm - 0.6) / 0.45) ** 2)) : 0
        return Array.from({ length: sides + 1 }, (_, k) => {
          const a = (2 * PI * k) / sides,
            c = cos(a),
            s = sin(a)
          // The burr is a collar of knobs around the foot of the beam.
          const knob = collar * (0.55 + 0.9 * chance(seed, 3 * side, k % sides))
          // Long, shallow furrows that fade towards the polished tips. The shader cuts finer ones into them.
          const furrow = stalk
            ? 0
            : 0.05 *
              (1 - smooth(0.45, 0.85, t)) *
              (sin(5 * a + 2.4 * sin(0.23 * cm + 9 * seed)) +
                0.5 * sin(3 * a - 1.7 * sin(0.31 * cm + 4 * seed)))
          const swell = 1 + knob + furrow * (w > 2 * h ? 0.3 : 1)
          const widens =
            (c * c * (w1 - w0) + s * s * (h1 - h0)) / run - (2 * h * knob * (cm - 0.6)) / 0.45 ** 2
          return mesh.add({
            p: place(
              middle
                .clone()
                .addScaledVector(U, w * swell * c)
                .addScaledVector(V, h * swell * s),
            ),
            n: turn(
              U.clone()
                .multiplyScalar(c / w)
                .addScaledVector(V, s / h)
                .normalize()
                .addScaledVector(T, -max(-1.5, min(1.5, widens)))
                .normalize(),
            ),
            lay: turn(T),
            joints: [jointIndex.head],
            weights: [1],
            fur: 0,
            skin: skins.antler,
            shade: 1 - (beam ? 0.4 * exp(-2 * cm) : stalk || flat ? 0 : 0.45 * exp(-cm / 1.6)),
            // For the shader: once around, how much of a tip it is, and metres from the burr, less than 0 on the stalk.
            thin: k / sides,
            spare: max(pale, smooth(beam ? 0.6 : 0.35, 1, t)),
            own: (start + cm) / 100,
          })
        })
      })
      const face = (a: number, b: number, c: number) => mesh.face(...(side > 0 ? [a, b, c] : [a, c, b]))
      for (let i = 0; i + 1 < rings.length; i++)
        for (let k = 0; k < sides; k++) {
          const [a, b, c, d] = [rings[i]![k]!, rings[i]![k + 1]!, rings[i + 1]![k]!, rings[i + 1]![k + 1]!]
          face(a, b, c)
          face(b, d, c)
        }
      const [first, ...cap] = rings.at(-1)!
      for (let k = 0; k + 2 < sides; k++) face(first!, cap[k]!, cap[k + 1]!)
      if (!beam) continue
      // Around the stalk the burr is closed from below.
      const down = curve.getTangentAt(0).negate(),
        [w] = size(0)
      const U = plane.clone().addScaledVector(down, -plane.dot(down)).normalize(),
        V = U.clone().cross(down)
      const under = Array.from({ length: sides }, (_, k) => {
        const a = (2 * PI * k) / sides
        return mesh.add({
          p: place(
            U.clone()
              .multiplyScalar(1.1 * w * cos(a))
              .addScaledVector(V, 1.1 * w * sin(a)),
          ),
          n: turn(down),
          lay: turn(U),
          joints: [jointIndex.head],
          weights: [1],
          fur: 0,
          skin: skins.antler,
          shade: 0.5,
          thin: k / sides,
          spare: 0,
          own: 0,
        })
      })
      for (let k = 1; k + 1 < sides; k++) face(under[0]!, under[k + 1]!, under[k]!)
    }
  }
}
