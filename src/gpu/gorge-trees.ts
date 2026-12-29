/**
 * The trees and the undergrowth of the Basalt gorge: Douglas firs, bigleaf
 * maples, ferns, shrubs and grass, and maple shoots in front of the viewer.
 *
 * Every plant is wood and sprays. A spray is one triangle, and the shader cuts
 * it into twigs, leaflets or leaves (gorge-trees.wgsl). It carries what it is
 * in the last bits of its shade, and how far it sways behind the point of its
 * material. Where the trees stand is in gorge-places.ts. Small plants take root
 * on the finished rock, so they follow every change of it.
 */
import { approach, crossing, leaning } from '@waterfallsim/studio/scene/basalt-gorge'
import {
  gorgeShoots,
  gorgeShoreCover,
  gorgeTreePlaces,
  gorgeValley,
  gorgeWoods,
  type TreePlace,
} from '@waterfallsim/studio/scene/gorge-places'
import { rockNoise } from '@waterfallsim/studio/scene/rock-profile'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Finish } from '@waterfallsim/studio/graphics/architecture'
import { dice } from '@waterfallsim/studio/graphics/christmas/shape'
import { OVERHANG } from '@waterfallsim/studio/graphics/lake-cliff'

type Point = [x: number, y: number, z: number]
type Triangle = (
  a: Point,
  b: Point,
  c: Point,
  material: Finish,
  shade: Finish,
  na?: Point,
  nb?: Point,
  nc?: Point,
) => void

const { sin, cos, PI, sqrt, max, min, abs } = Math
const TAU = 2 * PI,
  LEAF = 1,
  WOOD = 2
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (v: number, a: number, b: number) => min(b, max(a, v))
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
/** Math.hypot takes several times as long. */
const length = (x: number, y: number, z: number) => sqrt(x * x + y * y + z * z)
const unit = (x: number, y: number, z: number): Point => {
  const n = length(x, y, z) || 1
  return [x / n, y / n, z / n]
}
const cross = (a: Point, b: Point): Point => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
/** From `p`, so far along `a` and so far along `b`. */
const along = (p: Point, a: Point, s: number, b: Point = a, t = 0): Point => [
  p[0] + a[0] * s + b[0] * t,
  p[1] + a[1] * s + b[1] * t,
  p[2] + a[2] * s + b[2] * t,
]

/** What the shader cuts a spray into. On wood the first two tell the bark of a
 * fir from the mossy one of a maple. `half` is one half of a single large leaf. */
const cuts = { bough: 0, maple: 1, frond: 2, shrub: 3, grass: 4, half: 5, twig: 6 } as const
type Cut = keyof typeof cuts
/** Shade in steps of 1/32. The ten bits below hold the cut, one of eight tones and one of sixteen patterns. */
export const sprayCode = (shade: number, cut: Cut, tone: number, pattern: number) =>
  Math.round(clamp(shade, 0.1, 1.9) * 32) / 32 +
  (cuts[cut] + 8 * clamp(Math.floor(tone), 0, 7) + 64 * clamp(Math.floor(pattern), 0, 15)) / 32768

/** How finely plants are built: for a computer, a phone and a small picture. Fewer sprays are larger ones. */
interface Detail {
  boughs: number
  sprays: number
  wood: boolean
  under: number
}
const details = {
  full: { boughs: 1, sprays: 1, wood: true, under: 1 },
  light: { boughs: 0.52, sprays: 0.38, wood: true, under: 0.42 },
  small: { boughs: 0.4, sprays: 0.2, wood: false, under: 0.16 },
} satisfies Record<string, Detail>

/** How a tree gives way to the wind at a place: not at its foot, most at its tip. */
type Sway = (y: number) => number

export function planter(tri: Triangle) {
  let sway: Sway = () => 0
  const kind = (base: number, p: Point) => base + clamp(sway(p[1]), 0, 0.95)
  /** The plants that follow stand like this in the wind. */
  const bend = (next: Sway) => {
    sway = next
  }
  const spray = (a: Point, b: Point, c: Point, normal: Point, code: number) =>
    tri(a, b, c, [kind(LEAF, a), kind(LEAF, b), kind(LEAF, c)], code, normal)
  /** A spray in the plane across `facing`, `half` as wide as its base and turned by `turn`. */
  function tuft(
    [x, y, z]: Point,
    [fx, fy, fz]: Point,
    half: number,
    turn: number,
    normal: Point,
    code: number,
  ) {
    const flat = abs(fy) > 0.9 ? 0 : 1 / (sqrt(fx * fx + fz * fz) || 1),
      sx = flat ? fz * flat : 1,
      sz = -fx * flat
    const ux = fy * sz,
      uy = fz * sx - fx * sz,
      uz = -fy * sx,
      c = half * cos(turn),
      s = half * sin(turn)
    // Along its base, and from there to its tip.
    const ax = sx * c + ux * s,
      ay = uy * s,
      az = sz * c + uz * s,
      bx = ux * c - sx * s,
      by = uy * c,
      bz = uz * c - sz * s
    const lx = x - 0.58 * bx,
      ly = y - 0.58 * by,
      lz = z - 0.58 * bz
    spray(
      [lx - ax, ly - ay, lz - az],
      [lx + ax, ly + ay, lz + az],
      [x + 1.15 * bx, y + 1.15 * by, z + 1.15 * bz],
      normal,
      code,
    )
  }
  function limb(a: Point, b: Point, ra: number, rb: number, sides: number, code: number) {
    const way = unit(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      u = abs(way[1]) > 0.95 ? unit(way[1], -way[0], 0) : unit(-way[2], 0, way[0]),
      v = cross(way, u)
    const material: Finish = [kind(WOOD, a), kind(WOOD, a), kind(WOOD, b)],
      other: Finish = [kind(WOOD, a), kind(WOOD, b), kind(WOOD, b)]
    let last: Point = u
    for (let i = 1; i <= sides; i++) {
      const q = (TAU * i) / sides,
        n: Point = along([0, 0, 0], u, cos(q), v, sin(q))
      tri(along(a, last, ra), along(a, n, ra), along(b, n, rb), material, code, last, n, n)
      tri(along(a, last, ra), along(b, n, rb), along(b, last, rb), other, code, last, n, last)
      last = n
    }
  }
  return { bend, spray, tuft, limb }
}
type Planter = ReturnType<typeof planter>

/**
 * A Douglas fir: uneven boughs that hang and turn up again at their ends, gaps
 * where some have broken off, a ragged top. `near` is how closely it is looked at.
 */
export function fir(
  { bend, spray, limb }: Planter,
  { x, y, z, height, spread, seed }: TreePlace,
  near: number,
  detail: Detail,
) {
  const close = near > 0.5,
    r = dice(seed),
    girth = (close ? 0.0105 : 0.007) * height,
    swing = TAU * r(),
    crooked = 0.03 * r(),
    fuller = TAU * r(),
    low = (0.08 + 0.2 * r()) * (close ? 1 : 0.6),
    tone = 8 * r(),
    wood = sprayCode(1, 'bough', tone, 16 * r())
  const trunk = (t: number): Point => {
    const off = height * crooked * sin(2.6 * t)
    return [x + off * cos(swing), y + height * t, z + off * sin(swing)]
  }
  bend(at => {
    const up = clamp((at - y) / height, 0, 1)
    return 0.22 * height * up * sqrt(up)
  })
  const pieces = !detail.wood ? 1 : close ? 6 : 2,
    thick = (t: number) => girth * (1 - 0.93 * max(0, t)) * (1 + 0.7 * smooth(0.05, -0.05, t))
  const joints = Array.from({ length: pieces + 1 }, (_, i) => (i ? i / pieces : -0.06))
  for (let i = 1; i < joints.length; i++)
    limb(
      trunk(joints[i - 1]!),
      trunk(joints[i]!),
      thick(joints[i - 1]!),
      thick(joints[i]!),
      close ? 6 : 3,
      wood,
    )

  const many = Math.round((close ? 96 : 44) * detail.boughs),
    fronds = close ? 7.5 : 2.6,
    full = close ? 1.12 : 2.3
  for (let i = 0; i < many; i++) {
    const t = low + (0.985 - low) * ((i + 0.8 * r()) / many) ** 0.92,
      u = (t - low) / (1 - low),
      way = 2.4 * i + 1.3 * (r() - 0.5),
      own = r(),
      whole = r()
    const out: Point = [cos(way), 0, sin(way)],
      side: Point = [-sin(way), 0, cos(way)],
      root = trunk(t)
    // Boughs of very different length, more of them toward the light.
    const reach =
      (0.5 *
        spread *
        ((1 - u) ** 0.78 * min(1, 0.45 + 1.9 * u) * (0.42 + 0.78 * own) * (1 + 0.24 * cos(way - fuller)) +
          (close ? 0.035 : 0.06))) /
      detail.boughs ** 0.15
    const rise = -0.1 + 1.05 * u ** 1.7 + 0.3 * (r() - 0.5),
      drop = 0.62 * (1 - 0.8 * u) * (0.6 + 0.7 * r()),
      lift = 0.2 * (1 - u)
    const at = (s: number): Point => {
      const far = reach * s,
        end = max(0, s - 0.6)
      return [
        root[0] + out[0] * far,
        root[1] + reach * (rise * s - drop * s * s + 6.25 * lift * end * end),
        root[2] + out[2] * far,
      ]
    }
    const dead = whole < 0.1 && u < 0.7
    if (close && detail.wood) {
      limb(root, at(0.5), 0.16 * thick(t) + 0.0012, 0.0016, 3, wood)
      limb(at(0.5), at(dead ? 0.8 : 0.95), 0.0016, 0.0006, 3, wood)
    }
    if (dead) continue
    // Little light reaches the inside of the crown and what hangs under it.
    const light = (s: number) => 0.3 + 0.62 * s + 0.26 * u + 0.16 * (r() - 0.5)
    const steps = max(1, Math.round(fronds * (0.35 + 0.65 * min(1.3, (2 * reach) / spread))))
    for (let k = 0; k < steps; k++) {
      const s = 0.14 + (0.78 * (k + r())) / steps
      for (const hand of [-1, 1]) {
        const long = full * reach * (0.22 + 0.36 * (1 - s)) * (0.7 + 0.6 * r()),
          open = 0.65 + 0.45 * r(),
          half = ((close ? 0.3 : 0.36) * long) / reach,
          sag = 0.16 + 0.42 * r() * (1 - 0.6 * u)
        const tip = at(s),
          on = long * cos(open),
          off = hand * long * sin(open)
        tip[0] += out[0] * on + side[0] * off
        tip[1] -= sag * long
        tip[2] += out[2] * on + side[2] * off
        spray(
          at(max(0, s - half)),
          at(min(1, s + half)),
          tip,
          unit(out[0] * 0.55 + hand * side[0] * 0.3, 0.8, out[2] * 0.55 + hand * side[2] * 0.3),
          sprayCode(light(s), 'bough', tone, 16 * r()),
        )
      }
      if (close && r() < 0.7) {
        // Twigs that hang straight down give the bough its fringe.
        const long = reach * (0.16 + 0.2 * r()),
          half = (0.11 * long) / reach + 0.04,
          foot = at(s)
        spray(
          at(max(0, s - half)),
          at(min(1, s + half)),
          along(foot, [0, 1, 0], -long, side, 0.3 * long * (r() - 0.5)),
          unit(out[0], 0.35, out[2]),
          sprayCode(0.75 * light(s), 'bough', tone, 16 * r()),
        )
      }
    }
    const last = at(0.76),
      wide = 0.13 * reach + 0.004
    spray(
      along(last, side, -wide),
      along(last, side, wide),
      along(at(1), out, 0.1 * reach),
      unit(out[0] * 0.5, 0.85, out[2] * 0.5),
      sprayCode(light(1), 'bough', tone, 16 * r()),
    )
  }
  // The leader stands free above the last boughs.
  const top = trunk(0.95),
    tip = trunk(1.03)
  for (const q of [0, PI / 2])
    spray(
      along(top, [cos(q), 0, sin(q)], -0.014 * height),
      along(top, [cos(q), 0, sin(q)], 0.014 * height),
      tip,
      [0, 1, 0],
      sprayCode(1.05, 'bough', tone, 3),
    )
}

/**
 * A bigleaf maple: two or three slim, crooked stems from one foot that fork again
 * and again, with leaves in flat, airy layers and gaps between them. `toward` is
 * the way it leans, in x.
 */
export function maple(
  { bend, tuft, limb }: Planter,
  { x, y, z, height, spread, seed, toward = 0 }: TreePlace,
  detail: Detail,
) {
  const r = dice(seed),
    tone = 8 * r(),
    swell = 0.5 * spread,
    limbs: [a: Point, b: Point, ra: number, rb: number, level: number][] = [],
    pads: { at: Point; size: number }[] = []
  function grow(from: Point, way: Point, long: number, thick: number, level: number) {
    const parts = 3,
      first = 6 * r(),
      crook = level ? 0.9 : 0.5
    let at = from,
      d = way
    for (let i = 0; i < parts; i++) {
      // Each piece turns aside, and the next one reaches for the light again.
      d = unit(
        d[0] + crook * (r() - 0.5),
        d[1] * (level < 2 ? 1 : 0.8) + 0.5 * crook * (r() - 0.5) + (level < 2 ? 0.12 : 0.04),
        d[2] + crook * (r() - 0.5),
      )
      const next = along(at, d, long / parts),
        ra = thick * (1 - 0.16 * i),
        rb = thick * (1 - 0.16 * (i + 1)),
        last = i === parts - 1
      limbs.push([at, next, ra, rb, level])
      at = next
      if (level === 3) {
        // Some have no leaves, and none hang below the foot.
        if (i && r() < 0.86 && at[1] > 0.1) pads.push({ at, size: 0.7 + 0.6 * r() })
        continue
      }
      for (let k = 0; k < (level ? i : max(1, i)); k++) {
        const turn = first + 2.4 * (i * 2 + k) + 0.8 * (r() - 0.5),
          open = (last ? 0.55 : 0.95) + 0.35 * (r() - 0.5),
          u = abs(d[1]) > 0.9 ? unit(d[1], -d[0], 0) : unit(-d[2], 0, d[0]),
          v = cross(d, u)
        const aside = along([0, 0, 0], u, cos(turn), v, sin(turn)),
          out = along([0, 0, 0], d, cos(open), aside, sin(open))
        grow(
          at,
          unit(out[0], out[1] * (level ? 0.7 : 0.9), out[2]),
          long * (0.62 + 0.3 * r()),
          rb * (last ? 0.78 : 0.6),
          level + 1,
        )
      }
    }
  }
  const stems = 2 + Math.round(r()),
    round = 6 * r()
  for (let i = 0; i < stems; i++) {
    const turn = round + (TAU * i) / stems,
      lean = 0.3 + 0.3 * r()
    grow(
      [0.02 * cos(turn), -0.06, 0.02 * sin(turn)],
      unit(lean * cos(turn) + 0.3 * toward, 1, lean * sin(turn) + 0.1),
      0.3 + 0.12 * r(),
      0.0125 - 0.002 * i,
      0,
    )
  }

  // Grown freely, then fitted into its height and width.
  let tall = 0.1,
    wide = 0.1
  for (const { at } of pads) {
    tall = max(tall, at[1])
    wide = max(wide, abs(at[0]), abs(at[2]))
  }
  const pad = 0.105 * spread,
    up = (height - 0.5 * pad) / tall,
    across = (swell - 0.6 * pad) / wide
  const fit = (p: Point): Point => {
    const share = clamp(p[1] / tall, 0, 1),
      over = toward * 0.3 * swell * share
    return [x + p[0] * across + over, y + p[1] * up, z + p[2] * across + 0.14 * swell * share]
  }
  bend(at => {
    const up = clamp((at - y) / height, 0, 1)
    return 0.36 * height * up * sqrt(up)
  })
  // The thinnest twigs are for a computer only.
  const bark = sprayCode(1, 'maple', tone, 16 * r()),
    finest = !detail.wood ? 1 : detail.sprays < 1 ? 2 : 3
  for (const [a, b, ra, rb, level] of limbs)
    if (level <= finest)
      limb(fit(a), fit(b), ra * height, max(0.0011, rb * height), level < 1 ? 7 : level < 2 ? 5 : 3, bark)
  const middle: Point = fit([0, 0.62 * tall, 0]),
    sprays = 22 * detail.sprays,
    half = 0.035 / detail.sprays ** 0.42
  for (const { at, size } of pads) {
    const home = fit(at),
      own = tone + 1.6 * (r() - 0.5),
      reach = pad * size
    for (let i = 0; i < sprays; i++) {
      const turn = TAU * r(),
        far = sqrt(r()),
        h = 2 * r() - 1,
        m: Point = [far * cos(turn), 0.3 * h * (1.15 - far * 0.7) - 0.26 * far * far, far * sin(turn)]
      const p = along(home, m, reach),
        out: Point = [(p[0] - middle[0]) / swell, (p[1] - middle[1]) / height, (p[2] - middle[2]) / swell]
      // Leaves lie like shingles: they face up and out, and their ends hang.
      const facing = unit(
        0.8 * out[0] + 0.9 * (r() - 0.5),
        0.75 + 0.5 * r(),
        0.8 * out[2] + 0.35 + 0.9 * (r() - 0.5),
      )
      const inside = clamp(length(out[0], 1.3 * out[1], out[2]), 0, 1),
        shade = 0.3 + 0.3 * inside + 0.3 * (h + 1) * (0.5 + 0.5 * inside) + 0.25 * out[1] + 0.14 * (r() - 0.5)
      tuft(
        p,
        facing,
        half * (0.75 + 0.5 * r()),
        TAU * r(),
        unit(0.9 * out[0] + 0.5 * m[0], 0.55 + 0.5 * h, 0.9 * out[2] + 0.5 * m[2] + 0.15),
        sprayCode(shade, 'maple', own, 16 * r()),
      )
    }
  }
}

/** Fronds around one root. They rise, and the lower ones hang over. */
export function fern(
  { spray }: Planter,
  at: Point,
  normal: Point,
  size: number,
  tone: number,
  r: () => number,
  many: number,
) {
  const axis = unit(0.55 * normal[0], 0.55 * normal[1] + 0.6, 0.55 * normal[2] + 0.12),
    u = unit(axis[1], -axis[0], 0),
    v = cross(axis, u),
    first = TAU * r()
  for (let i = 0; i < many; i++) {
    const turn = first + 2.4 * i,
      rise = 0.95 - 1.15 * (i / many) + 0.3 * (r() - 0.5),
      long = size * (0.7 + 0.5 * r()),
      wide = 0.23 * long
    const out = along([0, 0, 0], u, cos(turn), v, sin(turn)),
      way = unit(out[0] + axis[0] * rise, out[1] + axis[1] * rise, out[2] + axis[2] * rise)
    const across = cross(way, axis),
      side = unit(across[0], across[1], across[2]),
      base = along(at, axis, 0.004),
      tip = along(base, way, long)
    tip[1] -= 0.28 * long
    spray(
      along(base, side, -wide),
      along(base, side, wide),
      tip,
      unit(0.5 * out[0] + normal[0], 0.8 + normal[1], 0.5 * out[2] + normal[2]),
      sprayCode(0.6 + 0.4 * r() + 0.2 * rise, 'frond', tone, 16 * r()),
    )
  }
}

/** A low shrub: sprays of small leaves in a loose heap that leans off the rock. */
export function shrub(
  { tuft }: Planter,
  at: Point,
  normal: Point,
  size: number,
  tone: number,
  r: () => number,
  many: number,
  cut: Cut,
) {
  const half = (0.42 * size) / sqrt(many / 12)
  for (let i = 0; i < many; i++) {
    const a = TAU * r(),
      e = r(),
      w = sqrt(1 - 0.8 * e * e),
      q = 0.35 + 0.65 * r()
    const m = unit(cos(a) * w + 0.7 * normal[0], e + 0.4 * normal[1], sin(a) * w + 0.7 * normal[2]),
      p: Point = [
        at[0] + 1.2 * size * q * m[0],
        at[1] + 0.85 * size * q * m[1],
        at[2] + 1.2 * size * q * m[2],
      ]
    tuft(
      p,
      unit(m[0] + 0.7 * (r() - 0.5), 0.7 + 0.5 * r(), m[2] + 0.4 + 0.7 * (r() - 0.5)),
      half * (0.7 + 0.6 * r()),
      TAU * r(),
      unit(m[0], m[1] + 0.5, m[2]),
      sprayCode(0.36 + 0.5 * q + 0.24 * e, cut, tone + (r() - 0.5), 16 * r()),
    )
  }
}

/** Grass or long moss. It stands on level ground and hangs down a wall. */
export function grass(
  { spray }: Planter,
  at: Point,
  normal: Point,
  size: number,
  tone: number,
  r: () => number,
  many: number,
) {
  const steep = 1 - smooth(0.35, 0.8, normal[1])
  for (let i = 0; i < many; i++) {
    const turn = TAU * r(),
      long = size * (0.6 + 0.8 * r()),
      side = unit(cos(turn), 0, sin(turn) * 0.5),
      half = 0.26 * long
    const end = along(
      along(at, normal, long * (0.35 + 0.35 * steep)),
      [side[2], 1 - 1.75 * steep, side[0]],
      0.75 * long,
    )
    spray(
      along(end, side, -half),
      along(end, side, half),
      along(at, side, 0.2 * size * (r() - 0.5)),
      unit(normal[0], 0.6 + normal[1], normal[2]),
      sprayCode(0.6 + 0.45 * r(), 'grass', tone, 16 * r()),
    )
  }
}

/** Metres of rock from one place to look for a plant to the next. */
const pitch = 0.055
/** Visits places on the drawn rock that lie on an even grid, seen from the front
 * or, on level ground, from above. They stay the same for a finer or a coarser mesh. */
function onRock(
  ground: Float32Array,
  visit: (at: Point, normal: Point, part: number, wet: number, key: number) => void,
) {
  for (let i = 0; i < ground.length; i += 24) {
    if (ground[i + 6] !== OVERHANG) continue
    const ax = ground[i]!,
      ay = ground[i + 1]!,
      az = ground[i + 2]!,
      bx = ground[i + 8]!,
      by = ground[i + 9]!,
      bz = ground[i + 10]!,
      cx = ground[i + 16]!,
      cy = ground[i + 17]!,
      cz = ground[i + 18]!
    const left = min(ax, bx, cx),
      right = max(ax, bx, cx),
      first = Math.ceil(left / pitch)
    // Most triangles are smaller than the grid and lie between two of its lines.
    if (first * pitch > right || right < -8.5 || left > 7.5 || max(az, bz, cz) < -5 || max(ay, by, cy) < 0.06)
      continue
    const n = unit(
      (by - ay) * (cz - az) - (bz - az) * (cy - ay),
      (bz - az) * (cx - ax) - (bx - ax) * (cz - az),
      (bx - ax) * (cy - ay) - (by - ay) * (cx - ax),
    )
    if (n[1] < -0.2) continue
    const level = n[1] > 0.8,
      [av, bv, cv] = level ? [az, bz, cz] : [ay, by, cy],
      area = (bx - ax) * (cv - av) - (bv - av) * (cx - ax)
    if (abs(area) < 1e-9) continue
    const code = 2 * abs(ground[i + 7]!),
      part = Math.floor(code)
    const low = Math.ceil(min(av, bv, cv) / pitch),
      high = max(av, bv, cv)
    for (let p = first; p * pitch <= right; p++)
      for (let q = low; q * pitch <= high; q++) {
        const b = ((p * pitch - ax) * (cv - av) - (q * pitch - av) * (cx - ax)) / area,
          c = ((bx - ax) * (q * pitch - av) - (bv - av) * (p * pitch - ax)) / area
        if (b < 0 || c < 0 || b + c > 1) continue
        visit(
          [
            ax + b * (bx - ax) + c * (cx - ax),
            ay + b * (by - ay) + c * (cy - ay),
            az + b * (bz - az) + c * (cz - az),
          ],
          n,
          part,
          (code - part - 0.05) / 0.9,
          Math.imul(p, 73856093) ^ Math.imul(q, 19349663) ^ +level,
        )
      }
  }
}

/** One spray of leaves close to the rock. Many of them cover it, as low plants and moss do. */
function cover({ tuft }: Planter, at: Point, normal: Point, half: number, tone: number, r: () => number) {
  const kind = r(),
    cut = kind < 0.4 ? 'shrub' : kind < 0.6 ? 'maple' : kind < 0.85 ? 'frond' : 'grass',
    lift = 0.004 + 0.022 * r()
  const facing = unit(normal[0] + 0.8 * (r() - 0.5), normal[1] + 0.4 * r(), normal[2] + 0.5 * (r() - 0.5))
  tuft(
    along(at, normal, lift),
    facing,
    half,
    TAU * r(),
    unit(normal[0], normal[1] + 0.4, normal[2]),
    sprayCode(0.5 + 15 * lift * r() + 0.2 * normal[1], cut, tone, 16 * r()),
  )
}

/** Ferns, shrubs and grass in a tangle over the shoulders and the lower walls, and some on the ledges of the high wall. */
function undergrowth(plant: Planter, s: Settings, ground: Float32Array, detail: Detail) {
  const seed = (Math.round(s.terrainSeed) % 997) + 11,
    patch = (x: number, y: number, id: number) => rockNoise(x + 17.3 * id, y + 61 * id, seed)
  if (!s.ledgeCover) return
  const reach = s.ledgeScale
  const { under } = detail,
    fewer = (n: number) => max(3, Math.round(n * (0.4 + 0.6 * under))),
    larger = 1 / sqrt(mix(0.5, 1, under))
  onRock(ground, (spot, normal, part, wet, key) => {
    const r = dice(((key ^ Math.imul(seed, 0x9e3779b1)) >>> 0) / 4294967296),
      rank = r(),
      low = r()
    if (min(rank / 0.4, low / 0.9) > under) return
    // Thin whole clumps by site. Keep the random sequence of each survivor.
    if (s.ledgeCover < 100 && (Math.imul(key ^ seed, 0x85ebca6b) >>> 0) / 4294967296 >= s.ledgeCover / 100)
      return
    // Off the grid by up to half a step along the rock, or they would stand in rows.
    const [nx, ny, nz] = normal,
      turn = sqrt(nx * nx + nz * nz) || 1,
      ax = nz / turn,
      az = -nx / turn,
      a = pitch * (r() - 0.5),
      b = pitch * (r() - 0.5)
    const x = spot[0] + ax * a + ny * az * b,
      y = spot[1] + (nz * ax - nx * az) * b,
      z = spot[2] + az * a - ny * ax * b,
      own = x - leaning(z),
      steep = 1 - ny
    // The water, its stream and the bridge stay free.
    if (abs(own + 0.68) < 0.32 + 0.1 * smooth(1.5, 0.4, y) && y < 2.2) return
    // Leave the deck and seats clear, while letting the ledges around
    // each abutment carry the same ferns and shrubs as the rest of the bank.
    const bank = abs(x - crossing.x),
      depth = abs(z - crossing.z)
    if (y > 2.05 && y < 2.62 && bank < 0.68 && depth < 0.146) return
    const at: Point = [x, y, z],
      kind = r(),
      luck = r()
    // Patches of thick and thin growth. Most places are out before they are asked for.
    const drift = () =>
      0.6 * patch(1.7 * x + 0.5 * z, 1.7 * y - 0.5 * z, 1) + 0.4 * patch(4.5 * x + z, 4.5 * y - z, 3)
    // Only a few of these places get a plant and need its tone.
    const toned = () =>
      8 * clamp(0.25 + 1.1 * (patch(0.8 * x, 0.8 * y + 0.5 * z, 2) - 0.3) + 0.35 * (luck - 0.5), 0, 0.99)
    plant.bend(() => 0.06 + 0.06 * kind)
    if (part === 2) {
      // On the high wall one metre stands for thirty: bushes on ledges, more of them where it is damp.
      // Few on the hill behind it, which the firs hide.
      const ledge = smooth(0.35, 0.8, normal[1]),
        damp = smooth(5.6, 4.6, y) * smooth(-0.5, 0.2, own) * smooth(2.4, 1, own)
      const chance = under * (0.5 * ledge + 0.1 * damp + 0.02) * (z < -3.6 ? 0.25 : 1)
      if (
        rank > chance ||
        abs(own + 0.72) < 0.34 + 0.12 * (6.5 - y) ||
        rank > chance * smooth(0.35, 0.6, drift())
      )
        return
      const tone = toned()
      if (kind < 0.7) shrub(plant, at, normal, reach * (0.035 + 0.055 * r() ** 2), tone, r, fewer(6), 'shrub')
      else grass(plant, at, normal, reach * 0.07, tone, r, 3)
      return
    }
    if (y > 2.29 && approach(x, z) > 0.3) return
    // Thick patches with rock between them. Fewer and larger plants far to the
    // sides, and behind the edge, where the trees hide them.
    const verge =
      smooth(0.38, 0.55, bank) * smooth(1.32, 0.94, bank) * smooth(0.63, 0.34, depth) * smooth(1.91, 2.26, y)
    // Plants in the trail margins root on the actual slope. Smaller fronds
    // cling on the steepest faces and shrubs fill the shoulders above them.
    if (verge > 0 && depth > 0.15 && low < verge * under * (0.58 + 0.65 * drift())) {
      const size = reach * larger * (0.068 + 0.07 * r())
      if (ny < 0.28 || kind > 0.46) fern(plant, spot, normal, size, toned(), r, fewer(9))
      else shrub(plant, spot, normal, size, toned(), r, fewer(13), 'shrub')
      return
    }
    const far = smooth(2, 4.6, abs(own + 0.7)),
      behind = smooth(1.3, -0.6, z),
      hidden = (1 - 0.72 * far) * (1 - 0.6 * behind) * (1 + verge)
    const upper = smooth(1, 1.5, y),
      dry = 1 - 0.55 * wet * (1 - upper)
    if (low > under * 0.88 * mix(0.6, 1, upper) * dry * hidden && rank > under * 0.25 * dry * hidden) return
    const thick = smooth(0.36, 0.6, drift() + 0.14 * upper),
      scale = reach * larger * (1 + 0.55 * far) * (1 + 0.3 * behind)
    if (low < under * mix(0.1, 0.88, thick) * mix(0.6, 1, upper) * dry * hidden)
      cover(plant, at, normal, scale * (0.032 + 0.02 * r()), toned(), r)
    if (
      rank >
      under *
        (0.04 + 0.15 * thick + 0.06 * upper) *
        mix(1, 0.5, smooth(0.75, 1, steep) * (1 - upper)) *
        dry *
        hidden
    )
      return
    // Shrubs hold the drier ground above, ferns the damp and shaded rock.
    const small = scale * mix(0.7, 1, upper),
      shrubs = 0.2 + 0.35 * upper * thick,
      ferns = 0.36 + 0.2 * wet,
      tone = toned()
    if (kind < shrubs)
      shrub(
        plant,
        at,
        normal,
        small * (0.045 + 0.08 * r() ** 1.6),
        tone,
        r,
        fewer(8),
        r() < 0.45 ? 'maple' : 'shrub',
      )
    else if (kind < shrubs + ferns) fern(plant, at, normal, small * (0.065 + 0.045 * r()), tone, r, fewer(8))
    else grass(plant, at, normal, small * (0.08 + 0.08 * r()), tone, r, 3)
  })
}

/** Young maples on the near shore, with their leaves in clusters on side twigs,
 * and low ferns, shrubs and grass between them. They fill the lower edge of the picture. */
function shoots(plant: Planter, s: Settings, detail: Detail) {
  for (const { x, y, z, height, seed, spread } of gorgeShoots(s)) {
    const r = dice(seed),
      tone = 8 * r(),
      bark = sprayCode(0.9, 'bough', tone, 3)
    plant.bend(at => 0.3 * clamp((at - y) / height, 0, 1.3))
    const way = unit(0.5 * (r() - 0.5) - 0.1, 1, 0.25 * (r() - 0.6)),
      stem = (t: number): Point =>
        along(
          [x, y - 0.03, z],
          way,
          height * t,
          [cos(9 * seed), 0, sin(9 * seed)],
          0.12 * height * sin(3 * t),
        )
    for (let i = 0; i < 3; i++)
      plant.limb(stem(i / 3), stem((i + 1) / 3), 0.0024 * (1 - i / 4), 0.0024 * (1 - (i + 1) / 4), 4, bark)
    const twigs = 4 + Math.round(3 * r()),
      each = Math.round(7 * mix(0.45, 1, detail.under))
    for (let i = 0; i < twigs; i++) {
      const t = 0.22 + (0.78 * (i + 0.6 * r())) / twigs,
        turn = 2.4 * i + 6 * seed,
        out = unit(cos(turn), 0.35 + 0.7 * t, sin(turn)),
        long = height * (0.2 + 0.24 * r()) * (1.25 - 0.6 * t),
        foot = stem(t)
      const twig = (u: number): Point => along(foot, out, long * u, [0, 1, 0], -0.28 * long * u * u)
      plant.limb(foot, twig(1), 0.0012, 0.0005, 3, bark)
      for (let k = 0; k < each; k++) {
        // Two and two along the twig, one at its end. They hang, turned every way, and the young ones are small.
        const u = min(1, 0.3 + (0.8 * Math.floor(k / 2 + 0.5)) / (each / 2)),
          hand = k % 2 ? 1 : -1,
          size = spread * (0.6 + 0.9 * r()) * (1.2 - 0.45 * u)
        const aside = unit(
          out[0] - hand * 1.3 * out[2] + 0.7 * (r() - 0.5),
          0.45 - 1.1 * r(),
          out[2] + hand * 1.3 * out[0] + 0.7 * (r() - 0.5),
        )
        const facing = unit(1.5 * (r() - 0.5) + 0.3 * out[0], 0.3 + 0.9 * r(), 0.45 + 1.3 * (r() - 0.5))
        leaf(
          plant,
          twig(u),
          aside,
          facing,
          size,
          0.1 + 0.75 * r() ** 2,
          sprayCode(0.7 + 0.45 * r(), 'half', tone + 3 * (r() - 0.5), 16 * r()),
        )
      }
    }
  }
  const low = gorgeShoreCover(s),
    step = detail.under < 0.3 ? 3 : detail.under < 1 ? 2 : 1
  for (let i = 0; i < low.length; i += step) {
    const { x, y, z, height, seed } = low[i]!,
      r = dice(seed),
      tone = 8 * r(),
      kind = r(),
      at: Point = [x, y, z]
    plant.bend(() => 0.05 + 0.06 * kind)
    if (kind < 0.4) fern(plant, at, [0, 1, 0], 1.25 * height, tone, r, 7)
    else if (kind < 0.75) shrub(plant, at, [0, 1, 0], height, tone, r, 9, kind < 0.6 ? 'maple' : 'shrub')
    else grass(plant, at, [0, 1, 0], 1.5 * height, tone, r, 5)
  }
}

/** One large leaf. `way` runs from its stalk to its tip, and its halves are lifted by `fold`. */
function leaf(
  { spray }: Planter,
  foot: Point,
  way: Point,
  facing: Point,
  size: number,
  fold: number,
  code: number,
) {
  const side = unit(...cross(way, facing)),
    up = cross(side, way),
    tip = along(foot, way, 2.05 * size)
  for (const hand of [-1, 1]) {
    const flat = 1.35 * size * cos(fold),
      lean = hand * fold
    spray(
      foot,
      along(along(foot, way, 0.95 * size), side, hand * flat, up, 1.35 * size * sin(fold)),
      tip,
      unit(up[0] - lean * side[0], up[1] - lean * side[1], up[2] - lean * side[2]),
      code,
    )
  }
}

/** All that grows in the gorge. `ground` is the mesh of its rock, eight numbers a corner. */
export function gorgeTrees(
  s: Settings,
  ground: Float32Array,
  tri: Triangle,
  preview = false,
  light = preview,
) {
  const detail: Detail = preview ? details.small : light ? details.light : details.full,
    plant = planter(tri),
    { shoulders, rim } = gorgeTreePlaces(s)
  for (const place of shoulders)
    if (place.kind === 'maple') maple(plant, place, detail)
    else fir(plant, place, 1, detail)
  for (const place of rim) fir(plant, place, 0, detail)
  // The forest behind them is seen over the rim only, so half of it does for a small picture.
  for (const [i, place] of gorgeWoods(s).entries())
    if (!preview || i % 2) fir(plant, place, 0, { ...detail, boughs: 0.32 * detail.boughs })
  for (const [i, place] of gorgeValley(s).entries())
    if (!preview || i % 3 === 0) fir(plant, place, 0, { ...detail, boughs: 0.34 * detail.boughs })
  undergrowth(plant, s, ground, detail)
  shoots(plant, s, detail)
}
