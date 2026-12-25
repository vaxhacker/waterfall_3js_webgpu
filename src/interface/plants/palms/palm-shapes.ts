import type { PalmKind } from '../../../simulation/plants/palms/palms'

/** Outlines of the six palms and of one frond in the wind, for the window of
 * the palms. All stand on the origin and grow up, and a hundred units are
 * about eight meters. */
type Point = readonly [x: number, y: number]
interface Feather { reach: number, rise: number, droop: number, pairs: number, leaf: number, hang: number, width: number, old?: number }

/** The same numbers in the same order every time. */
function dice(seed: number) {
  let state = seed
  return () => {
    state = (Math.imul(state ^ (state >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0
    return ((state ^ (state >>> 13)) >>> 0) / 4294967296
  }
}
const shape = (points: readonly Point[]) => `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`
const ball = (x: number, y: number, r: number) => `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`
/** A golden angle apart, so no two fronds cover each other. */
const golden = 2.39996

function trunk(x: number, height: number, { lean = 0, curve = 0, foot, top, bulge = 0, rough = 0 }: {
  lean?: number, curve?: number, foot: number, top: number, bulge?: number, rough?: number
}) {
  const at = (t: number): Point => [x + lean * height * (t - curve * t * (1 - t)), -height * t]
  const left: Point[] = [], right: Point[] = [], rows = 26
  for (let i = 0; i <= rows; i++) {
    const t = i / rows, [cx, cy] = at(t)
    const half = (foot + (top - foot) * Math.min(1, t * 1.05)) * (1 + .9 * Math.exp(-16 * t)) + bulge * Math.exp(-(((t - .5) / .2) ** 2))
      + rough * (i % 2 ? 1 : -.4)
    left.push([cx - half, cy])
    right.push([cx + half, cy])
  }
  return { path: shape([...left, ...right.reverse()]), top: at(1) }
}

/** One feather frond: a rib with leaflets on both sides, seen from the front. */
function feather([x, y]: Point, turn: number, age: number, { reach, rise, droop, pairs, leaf, hang, width }: Feather, roll: () => number) {
  const c = Math.cos(turn), s = Math.sin(turn) * .34
  const at = (t: number): Point => [x + c * reach * t * (1 - .12 * t), y - rise * (1 - 1.15 * age) * t + droop * (.55 + age) * t * t + s * reach * .35 * t]
  const rib = Array.from({ length: 15 }, (_, i) => at(i / 14))
  let path = shape([...rib.map(([rx, ry], i): Point => [rx, ry - .9 + i * .045]), ...rib.map(([rx, ry], i): Point => [rx, ry + .3 + i * .045]).reverse()])
  for (let i = 0; i < pairs; i++) {
    const t = .14 + .85 * (i + .5) / pairs, [px, py] = at(t), [qx, qy] = at(t + .02)
    const step = Math.hypot(qx - px, qy - py) || 1, tx = (qx - px) / step, ty = (qy - py) / step
    const length = leaf * Math.sin(Math.PI * (.14 + .8 * Math.sqrt(t))) * (.86 + .28 * roll()), half = width / 2
    // Leaflets sweep to the tip and hang. A frond seen end on shows them wider.
    const open = .62 + Math.abs(s)
    for (const side of [-1, 1]) {
      const ex = tx * .62 * length - side * ty * open * length * (.55 + .45 * (1 - Math.abs(c)))
      const ey = ty * .62 * length + side * tx * open * length * .8 + hang * length
      path += shape([[px - tx * half, py - ty * half], [px + tx * half, py + ty * half], [px + ex, py + ey]])
    }
  }
  return path
}
function crown(at: Point, fronds: number, look: Feather, seed: number) {
  const roll = dice(seed)
  return Array.from({ length: fronds }, (_, i) =>
    feather(at, i * golden + seed, (i + .5) / fronds * (look.old ?? 1), { ...look, reach: look.reach * (.82 + .3 * roll()) }, roll)).join('')
}
/** Round pleated leaves on long stalks, all round the crown, the old ones lowest. */
function fans([x, y]: Point, count: number, size: number, stalk: number, seed: number) {
  const roll = dice(seed), pleats = 19
  let path = ''
  for (let i = 0; i < count; i++) {
    const up = 1 - 1.75 * (i + .5) / count, ring = Math.sqrt(Math.max(0, 1 - up * up)), side = Math.cos(i * golden) * ring
    const far = stalk * (.85 + .3 * roll()), hx = x + side * far, hy = y - up * far + 2
    path += shape([[x - .7, y], [x + .7, y], [hx, hy]])
    // A leaf that points at the viewer shows its full round, one at the side its edge.
    const face = Math.atan2(up, side), squash = .42 + .58 * Math.abs(Math.sin(i * golden)) * ring
    for (let j = 0; j < pleats; j++) {
      const b = (j / (pleats - 1) - .5) * 4.3, long = size * (.82 + .18 * Math.cos(b * .6)), ca = Math.cos(b), sa = Math.sin(b) * squash
      const ux = Math.cos(face) * ca - Math.sin(face) * sa, uy = -(Math.sin(face) * ca + Math.cos(face) * sa), half = size * .075
      const mx = hx + ux * long * .66, my = hy + uy * long * .66
      path += shape([[hx, hy], [mx - uy * half, my + ux * half], [hx + ux * long, hy + uy * long + size * .14], [mx + uy * half, my - ux * half]])
    }
  }
  return path
}

const draw: Readonly<Record<PalmKind, () => string>> = {
  Coconut() {
    const { path, top } = trunk(0, 78, { lean: .3, curve: .9, foot: 2.5, top: 1.7 }), [x, y] = top
    return path + crown(top, 15, { reach: 34, rise: 24, droop: 27, pairs: 30, leaf: 11, hang: .5, width: 1.05 }, 3) + ball(x - 2.4, y + 4, 2) + ball(x + 2.2, y + 4.6, 2)
  },
  Royal() {
    const { path, top: [x, y] } = trunk(0, 92, { foot: 2.8, top: 2, bulge: 1.3 })
    const sleeve = shape([[x - 2.6, y], [x - 2.2, y - 9], [x - 1, y - 16], [x + 1, y - 16], [x + 2.2, y - 9], [x + 2.6, y]])
    return path + sleeve + crown([x, y - 14], 13, { reach: 31, rise: 27, droop: 27, pairs: 36, leaf: 9, hang: .3, width: .95 }, 11)
  },
  Fan() {
    const { path, top: [x, y] } = trunk(0, 74, { lean: .05, curve: .4, foot: 3, top: 2.3 }), roll = dice(5)
    const skirt = Array.from({ length: 46 }, () => {
      const to = x + (roll() - .5) * 11, from = (x + to) / 2
      return shape([[from - .8, y - 1], [from + .8, y - 1], [to, y + 10 + 17 * roll()]])
    })
    return path + skirt.join('') + fans([x, y - 1], 34, 11.5, 14, 8)
  },
  Date() {
    const { path, top } = trunk(0, 66, { lean: .05, curve: .3, foot: 3.9, top: 3.7, rough: .7 }), [x, y] = top, roll = dice(2)
    const dates = [-1, 1, -.4].flatMap(side => Array.from({ length: 15 }, () => ball(x + side * 7.5 + (roll() - .5) * 4, y + 6 + 8 * roll(), .85)))
    return path + dates.join('') + crown(top, 25, { reach: 33, rise: 33, droop: 20, pairs: 34, leaf: 7, hang: .08, width: .75, old: 1.05 }, 21)
  },
  Clump() {
    const roll = dice(17)
    return Array.from({ length: 6 }, (_, i) => {
      const side = (i - 2.5) / 2.5, { path, top } = trunk(side * 6, 19 + 23 * roll(), { lean: side * .42, curve: .5, foot: 1.05, top: .8 })
      return path + crown(top, 8, { reach: 17.5, rise: 19, droop: 13, pairs: 19, leaf: 7, hang: .2, width: .9 }, 31 + i)
    }).join('')
  },
  Jungle() {
    const { path, top } = trunk(-9, 96, { lean: .3, curve: 1.2, foot: 4.1, top: 2.9 }), [x, y] = top
    return path + crown(top, 23, { reach: 45, rise: 26, droop: 42, pairs: 46, leaf: 16, hang: .7, width: .9, old: 1.1 }, 42)
      + ball(x - 3, y + 5, 2.3) + ball(x + 2.6, y + 5.4, 2.3) + ball(x, y + 7, 2.3)
  },
}
const drawn = new Map<PalmKind, string>()
/** The outline of a palm as one path. */
export function palmShape(kind: PalmKind) {
  const path = drawn.get(kind) ?? draw[kind]()
  drawn.set(kind, path)
  return path
}

/** A frond standing a hundred units tall, laid over by a wind from 0 to 1. */
export function windShape(wind: number, seed: number) {
  const rows = 24, length = 80, spine: (readonly [x: number, y: number, way: number])[] = []
  let x = 0, y = 0, way = Math.PI / 2 + .08
  for (let i = 0; i <= rows; i++) {
    spine.push([x, y, way])
    way -= (.25 + 2.25 * wind ** 1.1) * 1.3 * (i / rows) ** .7 / rows
    x += Math.cos(way) * length / rows
    y -= Math.sin(way) * length / rows
  }
  const roll = dice(seed)
  let path = shape([...spine.map(([px, py], i): Point => [px - .7 + i * .02, py]), ...spine.map(([px, py], i): Point => [px + .3 + i * .02, py]).reverse()])
  for (let j = 5; j < 2 * rows; j++) {
    const t = j / (2 * rows), k = Math.floor(t * rows), part = t * rows - k, [px, py, angle] = spine[k]!, [qx, qy] = spine[k + 1]!
    const ax = px + (qx - px) * part, ay = py + (qy - py) * part, tx = Math.cos(angle) * .55, ty = -Math.sin(angle) * .55
    const long = 20 * Math.sin(Math.PI * (.12 + .82 * t)) * (.9 + .2 * roll())
    for (const side of [-1, 1]) {
      // Wind lays the leaflets of both sides over to the lee.
      const lie = angle + side * (.95 - .55 * wind) - (side > 0 ? .9 * wind : 0)
      path += shape([[ax - tx, ay - ty], [ax + tx, ay + ty], [ax + Math.cos(lie) * long, ay - Math.sin(lie) * long + .18 * long]])
    }
  }
  return path
}
