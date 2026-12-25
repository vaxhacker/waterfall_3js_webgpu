import { antlersOf, type Antler } from './deer-antler-kinds'
import { along, clamp, cross, evenly, limbsOf, mix, smooth, stalkOf, standing, unit, type Rack, type Limb } from './deer-antler-limbs'
import { palmOf } from './deer-palm'
import { longestFur, skins, type DeerMesh } from './deer-form'
import { jointIndex, rigOf, type Animal, type Point3 } from './deer-rig'

const { PI, abs, cos, exp, floor, hypot, imul, max, min, round, sin, sqrt } = Math

/** A number from 0 to 1 for a cell of a surface. */
function cell(i: number, j: number, key: number) {
  let h = imul(i, 0x27d4eb2f) ^ imul(j, 0x165667b1) ^ imul(key, 0x9e3779b1)
  h = imul(h ^ h >>> 15, 0x85ebca6b)
  return ((h ^ h >>> 13) >>> 0) / 4294967296
}
/** Soft noise that closes after `around` cells of x. */
function noise(x: number, y: number, around: number, key: number) {
  const i = floor(x), j = floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j), a = i % around, b = (i + 1) % around
  return mix(mix(cell(a, j, key), cell(b, j, key), u), mix(cell(a, j + 1, key), cell(b, j + 1, key), u), v)
}
/** Beads of bone, `around` of them in a ring, as high as 1. */
function beadsAt(turn: number, s: number, around: number, key: number) {
  const x = turn * around, y = s / .55, i = floor(x), j = floor(y)
  let high = 0
  for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
    const c = (a + around) % around, size = cell(c, b, key + 2)
    if (size < .3) continue
    const far = hypot(x - a - .2 - .6 * cell(c, b, key), y - b - .2 - .6 * cell(c, b, key + 1)) / (.35 + .45 * size)
    if (far < 1) high = max(high, size * (1 - far * far))
  }
  return high
}
/** How far the bone stands out in centimetres, and how deep in a furrow it is, from 0 to 1. */
function relief({ part, key, around, start, s: way, thick, pale }: Limb, turn: number, i: number, amount: number, beads: number): readonly [out: number, deep: number] {
  const s = way[i]!, far = start + s, r = thick[i]!, rough = amount * (1 - smooth(.1, .75, pale[i]!)), beam = part === 'beam'
  const drift = noise(turn * around, far / 9, around, key + 20)
  // Blood ran in furrows along the bone while it grew. They run together and part again.
  const line = (cells: number, long: number, k: number) => 1 - abs(2 * noise(turn * cells + .9 * drift, far / long, cells, key + k) - 1)
  const deep = clamp(.55 * smooth(.6, 1, line(around, 20, 30)) + .4 * smooth(.6, 1, line(2 * around, 12, 40)))
  const near = (1 - smooth(.25 * beads, beads, far)) * (beam ? 1 : 1 - smooth(1, 7, s)), bead = near > 0 ? near * beadsAt(turn, far, beam ? 17 : 10, key + 50) : 0
  const ring = beam ? exp(-(((s - .62) / .5) ** 2)) : 0, knob = ring > .02 ? ring * (smooth(.25, .75, noise(turn * 17, 7 + s / .7, 17, key + 60)) - .4) : 0
  return [
    rough * (.17 * bead * min(1.3, r) - .1 * deep * min(1, r) + .6 * knob * min(1.4, r)) + .05 * r * (drift - .5),
    rough * clamp(deep * (1 - .7 * bead) + .35 * near * (1 - bead) + .5 * ring * (.5 - knob)),
  ]
}

/** The distance to one limb or to all, which way it grows, and the nearest row. */
const one = { d: 0, x: 0, y: 0, z: 0, row: 0 }, all = { d: 0, x: 0, y: 0, z: 0 }
/** Fills `one` for a limb. It looks near the row `guess`, or everywhere below 0. */
function nearest({ middle, T, U, V, wide, thick }: Limb, [px, py, pz]: Point3, guess: number, reach = 3) {
  const last = middle.length - 2
  let best = Infinity, row = 0, share = 0, from = guess
  const look = (i: number) => {
    const a = middle[i]!, b = middle[i + 1]!, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], x = px - a[0], y = py - a[1], z = pz - a[2]
    const t = clamp((x * dx + y * dy + z * dz) / (dx * dx + dy * dy + dz * dz || 1)), ex = x - t * dx, ey = y - t * dy, ez = z - t * dz, far = ex * ex + ey * ey + ez * ez
    if (far >= best) return
    best = far
    row = i
    share = t
  }
  if (guess < 0) {
    for (let i = 0; i < last; i += 5) look(i)
    look(last)
    from = row
  }
  for (let i = max(0, from - reach), to = min(last, from + reach); i <= to; i++) look(i)
  const a = middle[row]!, b = middle[row + 1]!, i = share < .5 ? row : row + 1, t = T[i]!, u = U[i]!, v = V[i]!
  const w = mix(wide[row]!, wide[row + 1]!, share), h = mix(thick[row]!, thick[row + 1]!, share), r = min(w, h)
  const qx = px - mix(a[0], b[0], share), qy = py - mix(a[1], b[1], share), qz = pz - mix(a[2], b[2], share), past = (row === 0 && share === 0) || (row === last && share === 1)
  const x = qx * u[0] + qy * u[1] + qz * u[2], y = qx * v[0] + qy * v[1] + qz * v[2], z = past ? qx * t[0] + qy * t[1] + qz * t[2] : 0
  const gx = x / (w * w), gy = y / (h * h), gz = z / (r * r), k0 = sqrt((x / w) ** 2 + (y / h) ** 2 + (z / r) ** 2), k1 = sqrt(gx * gx + gy * gy + gz * gz) || 1e-6
  one.row = row
  one.d = k0 > 1e-4 ? k0 * (k0 - 1) / k1 : -r
  one.x = (gx * u[0] + gy * v[0] + gz * t[0]) / k1
  one.y = (gx * u[1] + gy * v[1] + gz * t[1]) / k1
  one.z = (gx * u[2] + gy * v[2] + gz * t[2]) / k1
}
/** A limb close by, and the row of it to look at. */
interface Beside { limb: Limb; row: number; part: number }
/** All of an antler as one body, in `all`: how far a point is outside of it. Every
 * limb gets its part of the surface there, from 0 to 1, and its nearest row. */
function melted(limbs: readonly Beside[], p: Point3) {
  for (let i = 0; i < limbs.length; i++) {
    const beside = limbs[i]!
    nearest(beside.limb, p, beside.row)
    beside.row = one.row
    const web = max(.05, beside.limb.web), keep = i ? clamp(.5 + .5 * (one.d - all.d) / web) : 0
    all.d = i ? mix(one.d, all.d, keep) - web * keep * (1 - keep) : one.d
    all.x = mix(one.x, all.x, keep)
    all.y = mix(one.y, all.y, keep)
    all.z = mix(one.z, all.z, keep)
    for (let k = 0; k < i; k++) limbs[k]!.part *= keep
    beside.part = 1 - keep
  }
}

/** From an antler's own centimetres to the animal, in metres and with a level head. */
function carried(animal: Animal, antler: Antler, rack: Rack, side: number) {
  const { pitch, foot } = antler
  const { at: { head: atlas }, skull } = rigOf(animal), scale = skull / .3, out = standing(antler, rack, scale), low = cos(pitch), over = sin(pitch)
  const turn = ([x, y, z]: Point3): Point3 => [side * x, y * low + z * over, z * low - y * over]
  const place = (p: Point3): Point3 => {
    const [x, y, z] = turn(p)
    return [side * out / 100 + x / 100, atlas[1] + foot[1] * scale + y / 100, atlas[2] + foot[2] * scale + z / 100]
  }
  return { turn, place, scale, aside: out - 100 * foot[0] * scale }
}
/** The left (1) or right (-1) antler in points: the ends of its beam and of
 * every point, and what lies between them, for a frame that has to hold it. */
export function antlerPoints(animal: Animal, rack: Rack, seed: number, side: 1 | -1) {
  const antler = antlersOf[animal.kind], { place, scale } = carried(animal, antler, rack, side), limbs = limbsOf(antler, rack, seed, side, scale, 6)
  const edge = antler.palm ? palmOf(antler.palm, limbs[0]!, rack, seed, side, 6)[0]?.at(-1) ?? [] : [], blade = edge.map(({ p }) => place(p))
  return { ends: [...limbs.map(({ middle }) => place(middle.at(-1)!)), ...blade], all: [...limbs.flatMap(({ middle }) => middle.map(place)), ...blade] }
}
/** The top of an antler, where a hand would take it. It goes over from one
 * point to the next while they grow past each other. */
export function antlerTip(animal: Animal, rack: Rack, seed: number, side: 1 | -1): Point3 {
  const { pitch } = antlersOf[animal.kind], { ends } = antlerPoints(animal, rack, seed, side), heights = ends.map(([, y, z]) => 100 * (y * cos(pitch) - z * sin(pitch)))
  const top = max(...heights), shares = heights.map((y) => exp(1.5 * (y - top))), sum = shares.reduce((a, b) => a + b)
  const at = (k: 0 | 1 | 2) => ends.reduce((total, end, i) => total + end[k] * shares[i]! / sum, 0)
  return [at(0), at(1), at(2)]
}

/** Points around an oval at even distances. */
function oval(w: number, h: number, sides: number): readonly (readonly [number, number])[] {
  const dots = (n: number) => Array.from({ length: n }, (_, k): Point3 => [w * cos(2 * PI * k / n), h * sin(2 * PI * k / n), 0])
  const line = w < 1.35 * h ? dots(sides) : dots(96)
  return (w < 1.35 * h ? line : evenly([...line, line[0]!], sides)).map(([x, y]) => [x, y])
}
/** Antlers of an animal, in the places of the rig, on joint `head`. `seed` makes them its own. */
export function antlers(animal: Animal, rack: Rack, seed: number, level: number, mesh: DeerMesh) {
  if (rack.age <= 0) return
  const antler = antlersOf[animal.kind], step = [.6, 1.25, 2.8, 5.2][level]!, spacing = [.5, 1, 2, 3.4][level]!
  const amount = [1, .9, .4, 0][level]! * (1 - .9 * rack.velvet) * mix(.5, 1, smooth(0, .8, rack.age))
  for (const side of [1, -1]) {
    const { turn, place, scale, aside } = carried(animal, antler, rack, side), limbs = limbsOf(antler, rack, seed, side, scale, step)
    for (const limb of [...limbs, stalkOf(limbs[0]!, aside)]) {
      const { part, s, middle, T, U, V, wide, thick, pale, start, web } = limb, stalk = part === 'stalk', last = middle.length - 1
      const sides = max(level < 2 ? 7 : 4, min(level ? 22 : 38, round(max(2 * PI * max(...thick.slice(2)), 3.2 * max(...wide)) / spacing)))
      const rows = middle.map((c, i) => {
        const corners = oval(wide[i]!, thick[i]!, sides), own: Beside = { limb, row: i, part: 1 }, close = stalk ? [own] : limbs.flatMap((other) => {
          if (other === limb) return own
          const room = wide[i]! + max(other.web, web)
          if (hypot(c[0] - other.heart[0], c[1] - other.heart[1], c[2] - other.heart[2]) > other.reach + room) return []
          nearest(other, c, -1)
          return one.d < room ? { limb: other, row: one.row, part: 0 } : []
        })
        const spot = (k: number) => {
          const [x, y] = corners[k]!
          let p = along(along(c, U[i]!, x), V[i]!, y), n = unit(along(along([0, 0, 0], U[i]!, x / wide[i]! ** 2), V[i]!, y / thick[i]! ** 2)), other = 0, tip = pale[i]!, far = start + s[i]!
          if (stalk) return { p, n, tip, far: s[i]! - 6, shade: 1, other, hidden: false }
          if (close.length > 1) {
            melted(close, p)
            if (own.part < .03) return { p, n, tip, far, shade: 1, other: 1, hidden: true }
            for (let again = level < 2 ? 3 : 2; again && abs(all.d) > .01; again--) {
              p = [p[0] - all.x * all.d, p[1] - all.y * all.d, p[2] - all.z * all.d]
              melted(close, p)
            }
            n = unit([all.x, all.y, all.z])
            // Paint must not jump where limbs meet either.
            tip = far = 0
            for (const beside of close) {
              const { limb, row, part } = beside
              if (beside !== own) other = max(other, part)
              tip += part * limb.pale[row]!
              far += part * (limb.start + limb.s[row]!)
            }
          }
          const share = own.part, [out, deep] = relief(limb, k / sides, i, amount, antler.beads), fork = 1 - min(.35, .5 * min(share, other))
          // Limbs share a surface where they meet. Those with less of it dive under the one with the most.
          return {
            tip, far, other, n, p: along(p, n, out * share - .14 * max(0, 1 - share / max(.01, other)) ** 2),
            shade: fork * (1 - .75 * deep * smooth(.5, .95, share)) * (part === 'beam' ? 1 - .4 * exp(-s[i]! / .2) : 1), hidden: false,
          }
        }
        const ring = Array.from({ length: sides }, (_, k) => spot(k))
        return [...ring, ring[0]!]
      })
      const ids = rows.map((row, i) => row.map(({ p, n, tip, far, shade, other }, k) => {
        const beside = [row[k === sides ? 1 : k + 1]!, row[k ? k - 1 : sides - 1]!, rows[min(last, i + 1)]![k]!, rows[max(0, i - 1)]![k]!] as const, [right, left, above, below] = beside
        // The relief turns the light, except where a neighbor lies inside of another limb.
        const smoothed = beside.some((a) => a.hidden) ? 1 : smooth(.02, .4, other), slope = unit(cross(along(right.p, left.p, -1), along(above.p, below.p, -1)))
        return mesh.add({
          p: place(p), n: turn(i === last ? T[i]! : unit(along(along([0, 0, 0], slope, 1 - smoothed), n, smoothed))), lay: turn(T[i]!), joints: [jointIndex.head], weights: [1], skin: skins.antler, shade,
          // Bone has no fur. Here it tells how much of another limb is in this place, less than 0, or how flat a palm is.
          fur: -longestFur * smooth(.08, .48, other),
          // For the shader: once around, how much of a tip it is, and metres from the burr, less than 0 on the stalk.
          thin: k / sides, spare: tip, own: far / 100,
        })
      }))
      const face = (a: number, b: number, c: number) => mesh.face(...(side > 0 ? [a, b, c] : [a, c, b]))
      for (let i = 0; i < last; i++) for (let k = 0; k < sides; k++) {
        if ([rows[i]!, rows[i + 1]!].every((row) => row[k]!.hidden && row[k + 1]!.hidden)) continue
        const [a, b, c, d] = [ids[i]![k]!, ids[i]![k + 1]!, ids[i + 1]![k]!, ids[i + 1]![k + 1]!]
        face(a, b, c)
        // A tip closes in one point. The stalk stays open under the burr.
        if (stalk || i < last - 1) face(b, d, c)
      }
    }
    if (!antler.palm) continue
    for (const [f, sheet] of palmOf(antler.palm, limbs[0]!, rack, seed, side, step).entries()) {
      const ids = sheet.map((row) => row.map(({ p, n, lay, shade, pale, turn: thin, far, blade }) => mesh.add({
        p: place(p), n: turn(n), lay: turn(lay), joints: [jointIndex.head], weights: [1], skin: skins.antler, shade, thin, spare: pale, own: far / 100,
        fur: longestFur * blade,
      })))
      for (let i = 0; i + 1 < ids.length; i++) for (let k = 0; k + 1 < ids[i]!.length; k++) {
        const [a, b, c, d] = [ids[i]![k]!, ids[i]![k + 1]!, ids[i + 1]![k]!, ids[i + 1]![k + 1]!]
        mesh.face(...(f === 0) === side > 0 ? [a, b, c, b, d, c] : [a, c, b, b, c, d])
      }
    }
  }
}
