import type { Antler, Profile } from './deer-antler-kinds'
import type { Settings } from '../sim/settings'
import type { Point3 } from './deer-rig'

/** What the settings make of a pair of antlers. All but the first two are 1 as nature has it. */
export interface Rack {
  /** From 0, shed, to 1, the full head of an old male. */
  age: number
  velvet: number
  points: number
  spread: number
  thick: number
  /** Length of the points. */
  long: number
  curve: number
  /** Left against right, and odd points. */
  uneven: number
}
export const wholeRack: Rack = { age: 1, velvet: 0, points: 1, spread: 1, thick: 1, long: 1, curve: 1, uneven: 1 }
const rackKeys = Object.keys(wholeRack) as (keyof Rack)[]
export const sameRack = (a: Rack, b: Rack) => rackKeys.every((key) => a[key] === b[key])
export const rackKey = (rack: Rack) => rackKeys.map((key) => rack[key]).join()

/** In hundredths, the steps of the sliders, so that automation does not ask for more shapes than anybody sees. */
export function rackOf(s: Settings): Rack {
  const step = (x: number) => Math.round(100 * x) / 100
  return {
    age: step(s.deerAntlers), velvet: step(s.deerVelvet), points: step(s.deerPoints), spread: step(s.deerSpread), thick: step(s.deerThickness),
    long: step(s.deerPointLength), curve: step(s.deerCurve), uneven: 4 * step(s.deerUneven),
  }
}

/** A bent, tapering piece as a list of rows: the stalk, the beam or one point. Centimetres. */
export interface Limb {
  part: 'stalk' | 'beam' | 'tine'
  /** The way from its foot, its middle, its direction, and the two ways across it. */
  s: number[]
  middle: Point3[]
  T: Point3[]
  U: Point3[]
  V: Point3[]
  /** Half sizes along U and V. */
  wide: number[]
  thick: number[]
  /** How pale each row is, as tips are. */
  pale: number[]
  /** Over how much it melts into the others. */
  web: number
  /** From the burr to where it begins. */
  start: number
  /** Its own number, for its grain, and the cells of the grain around it. */
  key: number
  around: number
  /** A ball that holds it. */
  heart: Point3
  reach: number
}

const { abs, acos, exp, floor, hypot, max, min, round, sign, sin, sqrt } = Math
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const clamp = (x: number) => min(1, max(0, x))
export const smooth = (lo: number, hi: number, x: number) => {
  const t = clamp((x - lo) / (hi - lo))
  return t * t * (3 - 2 * t)
}
const dot = (a: Point3, b: Point3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: Point3, b: Point3): Point3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const along = (a: Point3, b: Point3, t: number): Point3 => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t]
export const between = (a: Point3, b: Point3, t: number): Point3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
export const unit = ([x, y, z]: Point3): Point3 => {
  const l = sqrt(x * x + y * y + z * z) || 1
  return [x / l, y / l, z / l]
}
export const apart = (a: Point3, b: Point3) => sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2)
/** Straight lines between the pairs of a profile. */
export function read(profile: Profile, x: number) {
  let i = 1
  while (i < profile.length - 1 && profile[i]![0] < x) i++
  const [x0, y0] = profile[i - 1]!, [x1, y1] = profile[i]!
  return mix(y0, y1, clamp((x - x0) / (x1 - x0)))
}
/** A number from 0 to 1 that belongs to a deer, a side and a place, and one from -1 to 1. */
export function chance(seed: number, side: number, place: number) {
  const x = sin(seed * 127.1 + side * 311.7 + place * 74.7) * 43758.5453
  return x - floor(x)
}
export const either = (seed: number, side: number, place: number) => 2 * chance(seed, side, place) - 1

/** The same line with points at even distances. */
export function evenly(line: readonly Point3[], steps: number): Point3[] {
  const far = [0]
  for (let i = 1; i < line.length; i++) far.push(far[i - 1]! + apart(line[i]!, line[i - 1]!))
  let i = 1
  return Array.from({ length: steps + 1 }, (_, k) => {
    const s = far.at(-1)! * k / steps
    while (i < line.length - 1 && far[i]! < s) i++
    return between(line[i - 1]!, line[i]!, clamp((s - far[i - 1]!) / (far[i]! - far[i - 1]! || 1)))
  })
}
/** A smooth line through points, in even steps. */
function lineThrough(points: readonly Point3[], steps: number) {
  const fine: Point3[] = [], last = points.length - 1
  for (let i = 0; i < last; i++) for (let k = 0; k < 8; k++) {
    const t = k / 8, [a, b, c, d] = [points[max(0, i - 1)]!, points[i]!, points[i + 1]!, points[min(last, i + 2)]!]
    const at = (x: 0 | 1 | 2) => b[x] + .5 * t * (c[x] - a[x] + t * (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x] + t * (3 * (b[x] - c[x]) + d[x] - a[x])))
    fine.push([at(0), at(1), at(2)])
  }
  return evenly([...fine, points[last]!], steps)
}
/** A place on a line of even steps, from 0 to 1. */
function on(line: readonly Point3[], t: number) {
  const x = t * (line.length - 1), i = min(line.length - 2, floor(x))
  return between(line[i]!, line[i + 1]!, x - i)
}
const lengthOf = (line: readonly Point3[]) => (line.length - 1) * apart(line[0]!, line[1]!)
export const directions = (line: readonly Point3[]) => line.map((_, i) => unit(along(line[min(line.length - 1, i + 1)]!, line[max(0, i - 1)]!, -1)))
/** The part of `way` that stands across `t`. */
export const across = (way: Point3, t: Point3) => unit(along(way, t, -dot(way, t)))
/** `way` turned about a straight line: 0 lies on it, 1 as it was, more turns farther. */
function turned(way: Point3, straight: Point3, much: number): Point3 {
  const angle = acos(max(-1, min(1, dot(way, straight)))), full = sin(angle)
  if (full < 1e-4) return way
  const a = sin((1 - much) * angle) / full, b = sin(much * angle) / full
  return unit([a * straight[0] + b * way[0], a * straight[1] + b * way[1], a * straight[2] + b * way[2]])
}
/** What turns the direction `a` into `b`, done to `p`. */
function swung(p: Point3, a: Point3, b: Point3): Point3 {
  const axis = cross(a, b), c = dot(a, b), turn = cross(axis, p), lift = dot(axis, p) / max(.2, 1 + c)
  return [p[0] * c + turn[0] + axis[0] * lift, p[1] * c + turn[1] + axis[1] * lift, p[2] * c + turn[2] + axis[2] * lift]
}
/** No less than `least`, with a soft bend that is `wide` both ways. */
function atLeast(x: number, least: number, wide: number) {
  const over = x - least
  return over > wide ? x : least + (over > -wide ? (over + wide) ** 2 / (4 * wide) : 0)
}
/** Keeps a point of a limb that is `r` thick on its own side of the head, and off the forehead and the ears.
 * `middle` is the way from the burr to the other side, `scale` the size of the skull. */
function inTheClear([x, y, z]: Point3, r: number, middle: number, scale: number): Point3 {
  const out = max(0, (x + middle) / scale - 2.5), ear = scale * 5.6 * (1 - exp(-out / 2.6)) + 1.6 * r + .2, behind = smooth(.3, 4, out) * smooth(22, 14, out) * smooth(.3, -2.7, z / scale)
  const brow = 1.35 * r + 1.1 - .25 * z, before = smooth(.5, 3, z) * smooth(11, 6, out)
  let up = mix(y, atLeast(y, ear, 1), behind)
  up = mix(up, atLeast(up, brow, 1), before)
  return [atLeast(x + middle, .9 * r + .3, 1.2) - middle, up, z]
}

const beamSteps = 48
/** The line of the main beam. A first pair is short spikes. Later ones take
 * the line of the beam and grow longer. */
function beamOf({ beam, rise, tines }: Antler, { age, spread, curve, uneven }: Rack, seed: number, side: number, middle: number, scale: number, r: number) {
  const natural = lineThrough(beam, beamSteps), ways = directions(natural), own = (place: number) => uneven * either(seed, side, place)
  const shaped = smooth(.06, .55, age), step = lengthOf(natural) / beamSteps * mix(.16, 1, 1 - (1 - age) ** 1.7) * (1 + .035 * own(0))
  const straight = unit(rise), bend = shaped * curve * (1 + .05 * own(1)), wave = 6.3 * chance(seed, 0, 5)
  let p: Point3 = [0, 0, 0]
  const line = [p]
  for (let i = 0; i < beamSteps; i++) {
    const t = (i + .5) / beamSteps, [x, y, z] = turned(unit(along(ways[i]!, ways[i + 1]!, 1)), straight, bend)
    // It never runs quite true.
    let way: Point3 = [(x + .07 * own(2) * t) * spread ** 1.4 * (1 + .05 * own(4)) + .03 * sin(9 * t + wave), y + .025 * sin(12 * t + 2 * wave), z + .06 * own(3) * t + .03 * sin(10 * t + 3 * wave)]
    // And it turns aside a little wherever a point leaves it.
    for (const { at, to } of tines) {
      const past = (t - at) / .05
      if (abs(past) < 4) way = along(way, unit(to), -.14 * shaped * sign(past) * exp(-abs(past)))
    }
    p = along(p, unit(way), step)
    line.push(p)
  }
  return { ways, line: evenly(line.map((q) => inTheClear(q, r, middle, scale)), beamSteps) }
}

/** How much point `i` of `count` has grown at a share of them all. Each begins while the one before it still grows. */
export const inTurn = (i: number, count: number, share: number) => smooth(0, 2, share * (count + 1) - i)
/** How much of each point has grown. */
function grown({ tines, more, odd }: Antler, { age, points, uneven }: Rack, seed: number, side: number) {
  const own = (i: number) => 1 + max(-.6, .15 * uneven * either(seed, side, i + 11)), wild = smooth(1.6, 4, uneven)
  return [
    // The last ones to come are the first to go, with fewer points, and one or the other is missing on a wild head.
    ...tines.map(({ from }, i) => smooth(from - .04, from + .3, age) * inTurn(i, tines.length, points) * own(i) * (i > 1 && chance(seed, side, i + 41) < .3 ? 1 - wild : 1)),
    ...more.map(({ from }, i) => smooth(from, .8, age) * inTurn(i, more.length, points - 1) * own(i + 20)),
    ...odd.map(({ from }, i) => chance(seed, 0, 60 + i) < .5 === side > 0 ? smooth(from, .8, age) * wild * smooth(0, .5, points) : 0),
  ]
}

/** Rows along a line, `step` apart, closer together at a rounded tip and around the burr. */
function rowsOf(line: readonly Point3[], step: number, blunt: number, burr: boolean) {
  const long = lengthOf(line), body = max(.3 * long, long - blunt), n = max(3, round(body / step)), at = Array.from({ length: n + 1 }, (_, i) => body * i / n)
  if (burr && step < 2) at.splice(1, at.findIndex((s) => s > 1.7) - 1, .12, .28, .45, .65, .88, 1.12, 1.4)
  for (const q of step < 1 ? [.35, .62, .82, .95, 1] : [.6, 1]) at.push(body + (long - body) * q)
  return at.map((s) => on(line, s / long))
}
/** The end of a ball: what is left of the size at `t`, from 0 to 1, with a tip as round as `blunt`. */
const closing = (t: number, long: number, blunt: number) => sqrt(max(.0004, 1 - max(0, 1 - long * (1 - t) / blunt) ** 2))
/** A limb from its rows. `size` gives half width, half thickness and paleness. Its foot is wide toward `way`. */
function limb(part: Limb['part'], rows: Point3[], way: Point3, size: (t: number, s: number) => readonly [number, number, number], rest: Pick<Limb, 'web' | 'start' | 'key' | 'around'>): Limb {
  const s = [0]
  for (let i = 1; i < rows.length; i++) s.push(s[i - 1]! + apart(rows[i]!, rows[i - 1]!))
  const T = directions(rows), U = [across(way, T[0]!)], sizes = s.map((x) => size(x / s.at(-1)!, x))
  // Carried along, so that it never twists.
  for (let i = 1; i < T.length; i++) U.push(across(swung(U[i - 1]!, T[i - 1]!, T[i]!), T[i]!))
  const heart = rows[rows.length >> 1]!
  return {
    part, s, middle: rows, T, U, V: T.map((t, i) => cross(t, U[i]!)), wide: sizes.map(([w]) => w), thick: sizes.map(([, h]) => h), pale: sizes.map(([, , pale]) => pale), ...rest,
    heart, reach: max(...rows.map((p, i) => apart(p, heart) + sizes[i]![0])),
  }
}

/** How stout the antlers of a head are. A burr is this much wider than the beam in it. */
const stoutness = ({ age, velvet, thick }: Rack) => mix(.4, 1, smooth(0, 1, age)) * thick * (1 + .14 * velvet), burr = 1.3
/** Centimetres from the middle of the head to a burr. Stout ones stand farther apart, so that they never meet. */
export const standing = ({ foot, radius }: Antler, rack: Rack, scale: number) => max(100 * foot[0] * scale, .87 * burr * stoutness(rack) * radius[0]![1] + .2)
/** The pieces of one antler, in centimetres from the burr, on the left side.
 * `step` is the way from one row of points to the next, `scale` the size of the skull. */
export function limbsOf(antler: Antler, rack: Rack, seed: number, side: number, scale: number, step: number): Limb[] {
  const { radius, crown, palm, tines, more, odd, web } = antler, { velvet, long, curve, uneven } = rack
  const middle = standing(antler, rack, scale), { ways, line } = beamOf(antler, rack, seed, side, middle, scale, stoutness(rack) * read(antler.radius, .1)), run = directions(line), length = lengthOf(line)
  // Under velvet everything is stouter, and the tips are round.
  const stout = stoutness(rack), full = smooth(.4, .95, rack.age), end = stout * (read(radius, 1) + .3 * velvet), lump = 40 * mix(chance(seed, 0, 30), chance(seed, side, 30), smooth(0, 1, uneven))
  const limbs = [limb('beam', rowsOf(line, step, end, true), [0, 1, .2], (t, s) => {
    // The burr is a collar that stands out all around the foot. Skin still covers it while the antler grows.
    const collar = (burr - 1) * (1 - .6 * velvet) * exp(-(((s - .62) / .5) ** 2)) + .05 * exp(-s / 2), foot = s < .2 ? mix(.8, 1, s / .2) : 1
    const h = stout * (read(radius, t) + (crown ? full * read(crown, t) : 0) + .3 * velvet * t ** 3) * (1 + .03 * sin(.36 * s + lump) * smooth(0, .1, t)) * foot * (1 + collar) * closing(t, length, end)
    return [h, h, .9 * smooth(palm ? .9 : .72, 1, t)]
  }, { web: 0, start: 0, key: 1, around: 8 })]

  const sizes = grown(antler, rack, seed, side), lines: Point3[][] = []
  for (const [i, { at, by, to, thick, on: fork }] of [...tines, ...more, ...odd].entries()) {
    const size = sizes[i]!, parent = fork === undefined ? line : lines[fork]!
    lines.push([])
    if (size < .02 || !parent.length) continue
    // It turns with its beam, and without any curve it is straight.
    // A stout one leaves the beam a little higher, off the skull.
    const place = min(.97, max(at * (1 + .05 * uneven * either(seed, side, i + 71)), fork === undefined ? 1.6 * stout * thick / length : 0))
    const base = fork === undefined ? place : tines[fork]!.at, now = unit(on(run, base)), was = unit(on(ways, base))
    const astray = (n: number) => .12 * hypot(...to) * uneven * either(seed, side, i + n), grow = size * long * (1 - .06 * velvet)
    const bent = ([x, y, z]: Point3, part: number) => swung([x + part * astray(91), y, z + part * astray(111)], was, turned(now, was, .7))
    const root = on(parent, place), tip = bent(to, 1), handle = between(along([0, 0, 0], tip, .5), bent(by, .5), curve)
    const path = evenly(Array.from({ length: 17 }, (_, j) => {
      const t = j / 16
      return inTheClear(along(along(root, handle, 2 * t * (1 - t) * grow), tip, t * t * grow), stout * thick, middle, scale)
    }), 16)
    lines[i] = path
    const r = stout * thick * (.5 + .5 * min(1, size)) * min(1, 6 * size), blunt = r * mix(.16, .5, velvet), whole = lengthOf(path)
    limbs.push(limb('tine', rowsOf(path, step, blunt, false), now, (t, s) => {
      // Broad where it leaves the beam, then an even taper to a rounded tip.
      const h = r * mix(.22 * exp(-t / .14) + .16 + .62 * (1 - t ** 2.4), .2 * exp(-t / .14) + .62 + .18 * (1 - t), velvet) * closing(t, whole, blunt)
      return [h * (1 + .32 * exp(-s / (1.6 * thick))), h, smooth(.42, 1, t)]
    }, { web: web * r, start: place * length, key: i + 2, around: 5 }))
  }
  return limbs
}
/** The bone under the burr is a part of the skull and wears its fur. `aside` is how far the burr stands from its usual place. */
export function stalkOf({ thick, ...beam }: Limb, aside: number): Limb {
  // It ends inside of the beam, which leans back, so that nobody looks in under the burr.
  const middle: Point3[] = [[-1.6 - aside, -4.6, .8], [-.9 - .7 * aside, -3.2, .5], [-.4 - .3 * aside, -1.9, .25], [-.1, -.9, .1], [0, 0, 0], along([0, 0, 0], beam.T[0]!, 1)]
  const T = directions(middle), U = T.map((t) => across([0, 0, 1], t))
  // It widens on its way down, to come out of the skull at a steep angle.
  const sizes = [.5, .8, .7, .3, 0, -.2 * thick[0]!].map((wider) => 1.05 * thick[0]! + wider)
  return { ...beam, part: 'stalk', s: [0, 1.6, 3.2, 4.6, 5.5, 5.9], middle, T, U, V: T.map((t, i) => cross(t, U[i]!)), wide: sizes, thick: sizes, pale: [0, 0, 0, 0, 0, 0] }
}
