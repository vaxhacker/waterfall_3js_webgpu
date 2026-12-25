import type { Palm } from './deer-antler-kinds'
import { across, along, apart, between, clamp, cross, either, inTurn, mix, read, smooth, unit, type Rack, type Limb } from './deer-antler-limbs'
import type { Point3 } from './deer-rig'

const { abs, cos, exp, floor, max, min, round, sin, sqrt } = Math
/** A point of a palm, in the centimetres of its antler. `blade` goes from 0 in the beam to 1. */
export interface PalmSpot { p: Point3; n: Point3; lay: Point3; shade: number; pale: number; turn: number; far: number; blade: number }

const dot = (a: Point3, b: Point3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
/** How far `p` is from the line between `a` and `b`. */
function off(p: Point3, a: Point3, b: Point3) {
  const d = along(b, a, -1), q = along(p, a, -1)
  return apart(q, along([0, 0, 0], d, clamp(dot(q, d) / (dot(d, d) || 1))))
}

/** The points along the edge that have grown: place on the beam and length. */
function pointsOf({ points, more }: Palm, { age, long, uneven, velvet, points: many }: Rack, seed: number, side: number) {
  const own = (place: number) => uneven * either(seed, side, place), wild = smooth(1.6, 4, uneven), stub = long * (1 - .1 * velvet)
  return [
    ...points.map(([at, l, from], i) => [at + .008 * own(i + 130), l * stub * smooth(from - .04, from + .26, age) * inTurn(i, points.length, many)
      * (1 + max(-.7, .22 * own(i + 140))) * (own(i + 150) < -.5 * uneven ? 1 - .8 * wild : 1)] as const),
    ...more.map(([at, l, from], i) => [at + .008 * own(i + 160), l * stub * smooth(from, .8, age) * inTurn(i, more.length, many - 1)] as const),
  ].filter(([, l]) => l > .02)
}

/** The outline is enough for framing and dragging the antlers. */
export function palmOutline(palm: Palm, beam: Limb, rack: Rack, seed: number, side: number, step: number) {
  const { s, middle, T } = beam, { thick, velvet, uneven } = rack, broad = smooth(.2, .9, rack.age) * mix(thick, 1, .35)
  if (broad < .02) return
  const whole = s.at(-1)!, from = palm.deep[0]![0], to = palm.deep.at(-1)![0], points = pointsOf(palm, rack, seed, side)
  /** Where a place on the beam is, which way the palm grows from it, and how deep it is there. */
  const root = (t: number) => {
    let i = 0
    while (i < s.length - 2 && s[i + 1]! < t * whole) i++
    const x = clamp((t * whole - s[i]!) / (s[i + 1]! - s[i]! || 1)), up = unit(between(T[i]!, T[i + 1]!, x)), back = across(palm.back, up), lean = read(palm.lean, t)
    const depth = broad * read(palm.deep, t) * (1 + .05 * sin(31 * t + 40 * seed) + .05 * min(2, uneven) * sin(47 * t + 90 * seed + side))
    return { t, up, depth, p: between(middle[i]!, middle[i + 1]!, x), out: along(along([0, 0, 0], back, cos(lean)), up, sin(lean)), across: cross(up, back), thick: mix(beam.thick[i]!, beam.thick[i + 1]!, x) }
  }
  // Centimetres along the edge without its points, which stand in it at even widths.
  const fine = 120, edgeAt = (t: number) => { const { p, out, depth } = root(t); return along(p, out, depth) }, far = [0]
  for (let i = 1, last = edgeAt(from); i <= fine; i++) {
    const next = edgeAt(mix(from, to, i / fine))
    far.push(far[i - 1]! + apart(next, last))
    last = next
  }
  const round1 = far.at(-1)!, placeOf = (t: number) => {
    const x = clamp((t - from) / (to - from)) * fine, i = min(fine - 1, floor(x))
    return mix(far[i]!, far[i + 1]!, x - i)
  }
  const teeth = points.map(([at, long]) => ({ at: placeOf(at), long, wide: (2.1 + .13 * long) * mix(1, thick, .35) * (1 + .35 * velvet) }))
  const n = max(8, round(round1 / (1.5 * step))), places = Array.from({ length: n + 1 }, (_, i) => round1 * i / n)
  for (const { at, wide } of teeth) for (const d of step < 1.5 ? [0, .13, .32, .6, 1] : [0, .6]) places.push(at + d * wide, at - d * wide)
  let i = 0
  const columns = places.filter((l) => l >= 0 && l <= round1).sort((a, b) => a - b).filter((l, k, all) => !k || l - all[k - 1]! > .04).map((l) => {
    while (i < fine - 1 && far[i + 1]! < l) i++
    const base = root(mix(from, to, (i + clamp((l - far[i]!) / (far[i + 1]! - far[i]! || 1))) / fine))
    // A tooth has hollow flanks and a rounded tip.
    const tip = max(0, ...teeth.map(({ at, long, wide }) => long * max(0, 1.12 - sqrt(((l - at) / wide) ** 2 + .0144)) ** 2))
    // Where the palm ends it still has a direction, inside of the beam.
    return { ...base, l, tip, reach: max(.25, base.depth + tip) }
  })
  type Column = typeof columns[number]
  // The points curve up along the beam, and the whole blade is a shallow cup.
  const at = ({ p, out, up, across: side, depth }: Column, far: number) => along(along(along(p, out, far), up, .045 * max(0, far - depth) ** 2), side, -.0065 * far * far)
  return { columns, at, edge: columns.map((column) => at(column, column.reach)), whole, broad }
}

/** The blade of an antler as two sheets of rows, which meet at its edge. A row
 * runs from the bottom of the palm to its top. The first lies in the beam, the last is the edge. */
export function palmOf(palm: Palm, beam: Limb, rack: Rack, seed: number, side: number, step: number): PalmSpot[][][] {
  const outline = palmOutline(palm, beam, rack, seed, side, step)
  if (!outline) return []
  const { columns, at, edge, whole, broad } = outline, { thick, velvet } = rack
  const steps = max(3, round(8 / (step / .6) ** .6)), last = columns.length - 1
  const plate = (.6 + .2 * thick + .3 * velvet) * smooth(0, .3, broad)
  const rows = Array.from({ length: steps + 1 }, (_, j) => columns.map((column, k) => {
    const { thick: r, depth, tip, reach } = column, far = (1 - (1 - j / steps) ** 1.7) * reach, p = at(column, far)
    let inside = Infinity
    for (let e = max(0, k - 14); e < min(last, k + 14); e++) inside = min(inside, off(p, edge[e]!, edge[e + 1]!))
    // As thick as the beam where it leaves it, then an even plate, round at its edge.
    const half = plate + max(0, 1.02 * r - plate) * exp(-((far / (3.5 * r)) ** 2))
    return { p, far, inside, h: j === steps ? 0 : half * sqrt(1 - (1 - min(1, inside / half)) ** 2), pale: .85 * smooth(.15, 1, (far - depth) / max(1, tip)) * min(1, tip / 4), blade: smooth(r, r + 3, far) }
  }))
  return [1, -1].map((face) => {
    const lifted = rows.map((row) => row.map(({ p, h }, k) => along(p, columns[k]!.across, face * h)))
    return rows.map((row, j) => row.map(({ far, inside, pale, blade }, k) => {
      const { across: side, l, t } = columns[k]!, a = along(lifted[j]![min(last, k + 1)]!, lifted[j]![max(0, k - 1)]!, -1), lay = unit(along(lifted[min(steps, j + 1)]![k]!, lifted[max(0, j - 1)]![k]!, -1))
      const n = unit(cross(lay, a)), facing = face * dot(n, side) < 0 ? -1 : 1, rim = j === steps ? .75 : 0
      return {
        p: lifted[j]![k]!, n: unit(along(along([0, 0, 0], n, facing * (1 - rim)), lay, rim)), lay, pale, blade,
        shade: 1 - .2 * smooth(.2, 1.6, inside) * smooth(3, 0, far), turn: 1 - abs(l / 17 % 2 - 1), far: t * whole + far,
      }
    }))
  })
}
