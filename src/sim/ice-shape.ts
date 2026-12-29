// The shape of a frozen fall: icicles that join into a column around the
// water, and the cone of spray and the snow below it. Plain numbers that
// follow from the settings and the ice clock alone.
import { airNoise } from '@waterfallsim/studio/scene/optics'
import { designSurface } from '@waterfallsim/studio/scene/designer-flow'
import { riverFlow } from '@waterfallsim/studio/scene/discharge'
import { iceAge, poolCover } from '@waterfallsim/studio/scene/ice-cone'
import { rockNoise, rockOut, type RockProfile } from '@waterfallsim/studio/scene/rock-profile'
import { slideFront, slides } from '@waterfallsim/studio/scene/rock-slide'
import type { Settings } from '@waterfallsim/studio/scene/settings'

const clamp = (n: number) => Math.min(1, Math.max(0, n))
const smooth = (a: number, b: number, n: number) => {
  const t = clamp((n - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const mix = (a: number, b: number, f: number) => a + (b - a) * f
/** Ice begins as nothing, so no piece of it is suddenly there. */
const begin = (q: number) => smooth(0, .1, q)

/** One icicle. It hangs from its root, and its tip lies `drift` away from
 * straight below. A small bend follows the arc of the water. */
export interface Icicle {
  x: number; y: number; z: number
  length: number; radius: number
  drift: readonly [number, number]
  bend: number
  /** Wider than deep, along `turn`. */
  flat: number
  turn: number
  seed: number
  /** 0 is white and full of air, 1 so thin that the water shows through. */
  thin: number
  /** How far it has come, 0 to 1. */
  growth: number
  /** 1 for a drop that swells on a tip and falls `length` metres. */
  drop?: number
  /** 2 hangs from the frozen ground at the edge of the hole. */
  start?: number
  /** How far a drop is from its pace times the time of the scene, in rounds. */
  apart?: number
}

type Spot = { x: number; y: number; z: number }
/** The mean path of the main falls: a place across (-.5 to .5) and a share of
 * the drop give a point in the scene. */
export type WaterPath = (x: number, h: number) => Spot

const outlet = { x: -.72, brink: 6.48, z: -3.26 } as const
const across = 17, down = 25

/** A small table of the falls, so that a time lapse reads it for nothing.
 * `freeze` is what the water itself has lost, never what froze around it. */
export function waterPath(s: Settings, level = 0, freeze = 0): WaterPath {
  const still = Object.assign(Object.create(s) as Settings, { pulse: 0, sputter: 0, fallFlutter: 0, laminarRipple: 0, freeze })
  const surface = designSurface(still, 0)
  const rows = Array.from({ length: down }, (_, j) => surface.station(j / (down - 1)))
  const table = Array.from({ length: across }, (_, i) => {
    const at = surface.filament(i / (across - 1) - .5)
    return rows.map((row) => at(row))
  })
  return (x, h) => {
    const u = clamp(x + .5) * (across - 1), t = Math.sqrt(clamp(h)) * (down - 1)
    const i = Math.min(across - 2, Math.floor(u)), j = Math.min(down - 2, Math.floor(t)), a = u - i, b = t - j
    const read = (key: 'x' | 'z') => mix(mix(table[i]![j]![key], table[i + 1]![j]![key], a),
      mix(table[i]![j + 1]![key], table[i + 1]![j + 1]![key], a), b)
    return { x: outlet.x + read('x'), y: mix(outlet.brink, level, clamp(h)), z: outlet.z + read('z') }
  }
}

/** Nothing is random here: the same scene grows the same ice every time. */
export const chance = (i: number, salt: number) => {
  let h = Math.imul(i + 1, 374761393) ^ Math.imul(salt + 1, 668265263)
  h = Math.imul(h ^ h >>> 13, 1274126177)
  return ((h ^ h >>> 16) >>> 0) / 4294967296
}

/** Where on the outline of the falls a turn of 0 to 1 lies. The front takes
 * most of it: 0 is the left edge, .3 the middle of the front, .6 the right. */
function outline(turn: number) {
  const a = Math.PI * (turn < front ? turn / front : 1 + (turn - front) / (1 - front))
  return { x: -.5 * Math.cos(a), front: Math.sin(a), facing: Math.atan2(Math.sin(a), -Math.cos(a)) }
}
const front = .62
/** A place around the shell counts from the middle of the back. */
const back = (1 + front) / 2

/** The part of the front that closes last, where the water stays in sight. */
const gap = { x: .13, wide: .2 } as const

/** One pillar of the column. Neighbors overlap, and the shader melts them into
 * a single shell with folds between them. Metres. */
export interface Pillar {
  /** Around the falls, from the middle of the back. */
  at: number
  /** Down from the lip. */
  reach: number
  /** Half its width, and how far it stands out. */
  half: number
  out: number
}
export const pillarCount = 38, pathRows = 13

/** The shell of the column: how far it is around the falls, and its pillars.
 * Colder only ever makes a pillar longer, wider and thicker. */
export function columnShell(s: Settings, path: WaterPath, age = iceAge(s)) {
  const wide = Math.abs(path(.5, .25).x - path(-.5, .25).x), around = 2 * wide + 1.5
  const drop = path(0, 0).y - path(0, 1).y, free = 1 - .74 * s.iceCone, pillars: Pillar[] = []
  // The brow on the lip comes first, and it comes slowly.
  const brow = s.iceColumn > 0 ? smooth(.03, .2, age * s.iceColumn) : 0
  if (!(brow > 0)) return { around, pillars, brow: 0 }
  for (let i = 0; i < pillarCount; i++) {
    const luck = (salt: number) => chance(i, salt), place = (i + .15 + .7 * luck(1)) / pillarCount
    const side = outline((place + back) % 1)
    // The middle of the front closes last, where the water stays in sight.
    const open = side.front > 0 ? Math.exp(-(((side.x - gap.x) / gap.wide) ** 2)) : .3
    const birth = clamp(.04 + .12 * luck(2) + .44 * open), q = clamp((age * s.iceColumn - birth) / (.94 - birth))
    if (!(q > 0)) continue
    const group = rockNoise(6.3 * place, .5, 31), edge = smooth(.24, .5, Math.abs(side.x)), big = luck(3) ** 1.6
    const share = free * (.8 + .55 * group + .3 * luck(4) + .25 * edge) * (.12 + .88 * q ** .7) * mix(.8, 1.2, clamp(s.icicles / 3))
    // The last ones have little of the winter left, so they take their time.
    const come = begin(q / 2)
    pillars.push({
      at: place * around, reach: Math.min(1.04, share) * drop * come,
      half: (.13 + .2 * big) * (.45 + .55 * Math.sqrt(q)) * s.iceRidge ** .5,
      out: (.1 + .2 * big) * (.3 + .7 * Math.sqrt(q)) * s.iceRidge * come,
    })
  }
  return { around, pillars, brow }
}

/** The mean falls as rows for the shader: left xz and right xz, then the depth
 * in the middle. Rows lie even in time, so the lip gets most of them. */
export function pathTable(path: WaterPath) {
  return Array.from({ length: pathRows }, (_, i) => {
    const h = (i / (pathRows - 1)) ** 2, left = path(-.5, h), right = path(.5, h)
    return [left.x, left.z, right.x, right.z, path(0, h).z, 0, 0, 0]
  }).flat()
}

/** A few thin icicles hang free at both edges of the column. */
export function columnIcicles(s: Settings, path: WaterPath, age = iceAge(s), detail = 1): Icicle[] {
  if (!(s.iceColumn > 0) || !(age > 0)) return []
  const icicles: Icicle[] = [], drop = path(0, 0).y - path(0, 1).y, count = 44
  for (let i = 0; i < count; i++) {
    const luck = (salt: number) => chance(1000 + i, salt)
    // Low quality leaves some out. The others stay where they are.
    if (luck(10) > detail) continue
    const right = i % 2, turn = (right ? front : 1) + (luck(1) - .62) * .2, { x, front: ahead, facing } = outline((turn + 1) % 1)
    const birth = .03 + .35 * luck(2), q = clamp((age * s.iceColumn - birth) / (.97 - birth))
    if (!(q > 0)) continue
    const reach = (.03 + .3 * luck(5) ** 2) * (.2 + .8 * q ** .8) * begin(q), from = path(x, 0), to = path(x, reach)
    const off = .1 + .16 * luck(9), nx = Math.cos(facing), nz = Math.sin(facing)
    icicles.push({
      x: from.x + off * nx, y: from.y + .06 * luck(7) - .03, z: from.z + .5 * off * nz - .08,
      length: reach * drop * mix(.72, 1.28, clamp(s.icicles / 5)), radius: (.01 + .024 * luck(6) ** 1.5) * (.35 + .65 * Math.sqrt(q)) * begin(q) * s.iceRidge,
      drift: [to.x - from.x + .05 * nx, (to.z - from.z) * .7 + .2 * Math.max(0, ahead)],
      bend: .6, flat: 1.1, turn: facing + Math.PI / 2, seed: 1 + 97 * luck(8), thin: .2, growth: q,
    })
  }
  return icicles
}

/** The front of the rock as Terrain keeps it: the highest stone at x and a
 * depth of z - y. */
export type RockFace = (x: number, d: number) => number

/** Rows of thick icicles beside the falls, where a ledge stands out and water
 * seeps from under it. Only the stone decides where, so no setting moves one. */
export function seepIcicles(s: Settings, wall: RockFace | readonly RockEdge[], path: WaterPath, level = 0, age = iceAge(s), detail = 1): Icicle[] {
  if (!(s.iceSeeps > 0) || !(age > 0)) return []
  const icicles: Icicle[] = []
  const middle = path(0, .5).x, clear = Math.abs(path(.5, .7).x - path(-.5, .7).x) * .5 + .55
  const slide = slides(s) ? slideFront(s) : undefined
  for (const { i, x, y, z, free, wet } of typeof wall === 'function' ? rockEdges(wall, level) : wall) {
    const luck = (salt: number) => chance(9000 + i, salt)
    if (Math.abs(x - middle) < clear) continue
    // The rock of a slide hides what is behind it, and stops what grows down on it.
    const air = slide && Math.abs(x - slide.x) < slide.half ? .15 + airAbove(slide, x, y - .15, z) : y - level
    if (air < .2) continue
    // Where a bed only just became wet, its icicles are still short.
    // The first half of the control lets every icicle grow, so none is there at once.
    const seeping = begin((wet - .62 + .34 * s.iceSeeps) * 1.5) * smooth(0, .5, s.iceSeeps)
    if (!(seeping > 0) || luck(1) > .82) continue
    const birth = .1 + .35 * luck(2) + .25 * (1 - wet), q = clamp((age - birth) / (.98 - birth))
    if (!(q > 0)) continue
    const thick = luck(3) < .28, below = Math.min(air, y - level)
    if (!thick && luck(15) > detail) continue
    const length = Math.min(below, (thick ? .75 + .9 * wet : .2 + .8 * luck(4) * wet) * Math.min(1.9, free + .75)) * (.15 + .85 * q) * begin(q) * seeping
    icicles.push({
      x: x + .04 * (luck(5) - .5), y: y + .02, z: z - .1 + .05 * luck(6), length,
      radius: (thick ? .032 + .04 * luck(7) : .01 + .022 * luck(7)) * (.4 + .6 * Math.sqrt(q)) * Math.sqrt(begin(q) * seeping) * s.iceRidge,
      drift: [.03 * (luck(8) - .5), -.02], bend: 1, flat: thick ? 1.35 : 1.05, turn: Math.PI, seed: 1 + 97 * luck(9),
      thin: thick ? 0 : .2, growth: q,
    })
  }
  return icicles
}

/** Metres from a place down to the rock of a slide, 0 inside it. */
function airAbove(slide: RockProfile, x: number, y: number, z: number) {
  let down = 0
  while (down < y && rockOut(slide, x, y - down) < z - .04) down += .1
  return down
}

/** An edge of the rock that water drips from. `free` is the air below it in
 * metres, and `wet` how much water seeps out there, 0 to 1. */
export type RockEdge = { i: number, x: number, y: number, z: number, free: number, wet: number }

/** The wettest beds: long stretches with a few dry ones between. */
export const seepage = (x: number, bed = 71) => rockNoise(.95 * x, 3.5, bed)

function rockEdges(face: RockFace, level: number) {
  const edges: RockEdge[] = [], step = .05
  for (let i = 0, x = -4.8; x < 2.8; i++, x += .085) {
    let best = 0, root: Spot | undefined
    for (let d = -6.6; d < -.6; d += step) {
      const y = face(x, d), under = face(x, d + 2 * step)
      if (y < level + .55 || y > 3.95 || y < 0) continue
      // Down a plumb wall the height falls as fast as d grows. More means the
      // stone steps back below: an edge that water drips from.
      const free = y - Math.max(level, under) - 2 * step
      if (free > .16 && free * (.7 + .6 * rockNoise(.6 * x, y, 13)) > best) {
        best = free
        root = { x, y, z: d + y }
      }
    }
    if (root) edges.push({ i, ...root, free: best, wet: seepage(x) })
  }
  return edges
}

/** The hole at the foot of the cone wears a fringe where the stream wets its edge. */
export function holeIcicles(s: Settings, { hole, height }: FrozenGround, age = iceAge(s)): Icicle[] {
  if (!hole.radius) return []
  return Array.from({ length: 22 }, (_, i): Icicle => {
    const luck = (salt: number) => chance(12000 + i, salt), a = Math.PI * (1.04 + .92 * (i + luck(1)) / 22)
    const q = clamp((age - .35 - .2 * luck(2)) / .5), r = hole.radius * (.86 + .16 * luck(3))
    return {
      x: hole.x + r * Math.cos(a), y: -1, z: hole.z + r * Math.sin(a) / .85, length: (.1 + .4 * luck(4) * Math.min(1, height)) * q,
      radius: (.008 + .02 * luck(5)) * s.iceRidge * Math.sqrt(q), drift: [0, .03], bend: 1, flat: 1.1, turn: Math.PI, seed: 201 + 97 * luck(6),
      thin: .3, growth: q, start: 2,
    }
  }).filter((i) => i.growth > 0)
}

const noise = (x: number, z: number) => airNoise(x, z) + .5

/** How far a place lies from the ice, below zero where the ice is. This follows
 * the outline of `frozenGround` in ice-cone.wgsl, with the same noise. */
export function iceGap({ x: cx, z: cz, along, half, height, cover, lead, hole }: FrozenGround, x: number, z: number) {
  const a = (x - cx) * along[0] + (z - cz) * along[1], across = (z - cz) * along[0] - (x - cx) * along[1]
  const r = Math.hypot(Math.max(0, Math.abs(a) - half), across)
  const wander = .55 + .9 * noise(.8 * x + 17, .8 * z + 17), open = mix(9, lead, smooth(0, .8, cover)) * wander
  const below = z - hole.z, d = Math.max(0, below)
  const middle = hole.x + .62 * Math.sin(.62 * d) * smooth(0, 2.5, d) + .17 * Math.sin(2.1 * d + 1)
  const stream = Math.hypot(x - middle, 1.4 * Math.min(0, below)) - open
  let edge = stream
  if (height > .3) {
    const front = r - Math.hypot(hole.x - cx, hole.z - cz)
    const torn = (noise(1.4 * x + 63, 1.4 * z + 63) - .5) * 1.5 + (noise(4.3 * x + 27, 4.3 * z + 27) - .5) * .5
    edge = Math.max(edge, -2 * front - .2 + torn * clamp(open - .3))
  }
  edge = Math.min(edge, r - mix(1.1, -.5, smooth(.2, .9, height)) * (1 + .4 * (wander - 1)))
  if (hole.radius) {
    const dx = x - hole.x, ragged = .72 + .55 * noise(2.7 * dx + 1, 2.7 * below + 1)
    edge = Math.min(edge, Math.hypot(dx, .85 * below) / ragged - hole.radius + 2 * Math.max(0, below - Math.max(0, -stream)))
  }
  const skin = cover * open * (.08 + .62 * smooth(.22, .74, noise(1.15 * x + 41, 1.15 * z + 41)) + .14 * (noise(4.7 * x, 4.7 * z) - .3))
  return -edge - skin
}

/** How much of a floating plant the ice leaves, from 1 to 0. It shrinks as the
 * ice comes near and is gone before it would stick out of the snow. */
export function openShare(ground: FrozenGround, x: number, z: number, radius: number) {
  if (ground.cover <= 0) return 1
  // The mesh of the ice is coarser than its outline.
  const spare = .05, here = iceGap(ground, x, z) - spare, ring = 1.25 * radius
  let room = here > 0 ? ring : 0
  for (let i = 0; room && i < 10; i++) {
    const turn = .2 * Math.PI * i, there = iceGap(ground, x + ring * Math.cos(turn), z + ring * Math.sin(turn)) - spare
    if (there < 0) room = Math.min(room, ring * here / (here - there))
  }
  return Math.max(clamp((room / radius - .5) / .6), 1 - smooth(0, .04, ground.cover))
}

/** Water runs down the icicles and drips from the thin tips. The picture's own
 * clock moves the drops, so nothing here changes while they fall. */
export function drips(icicles: readonly Icicle[], level = 0, most = 48): Icicle[] {
  const thin = icicles.filter((i) => i.radius < .05 && i.y - i.length > level + .3), step = Math.max(1, thin.length / most)
  return Array.from({ length: Math.min(most, thin.length) }, (_, k) => thin[Math.floor(k * step)]!).map((i): Icicle => ({
    x: i.x + i.drift[0], y: i.y - i.length, z: i.z + i.drift[1], length: i.y - i.length - level,
    radius: .007 + .005 * (i.seed % 1), drift: [0, 0], bend: 1, flat: 1, turn: 0, seed: i.seed, thin: 1, growth: i.growth, drop: 1,
  }))
}

/** Mild air makes the ice drip faster. */
export const dripThaw = (s: Settings) => clamp(s.airTemp / 6)
/** How many times a second a drop swells and falls, as dropPlace() in
 * ice-cone.wgsl has it. `left` is what has not melted of the ice. The share of the
 * seed is rounded as the shader does it, because it counts for all the time since. */
export const dripPace = ({ seed, length }: Icicle, s: Settings, left: number) =>
  1 / ((1 + 2.5 * (Math.fround(Math.fround(seed) * Math.fround(7.31)) % 1)) / Math.max(.05, s.iceDrip * mix(.35, 1.6, dripThaw(s))) + Math.sqrt(2 * length * left / 9.81))

/** The cone of frozen spray, the snow over the pool and the way the water
 * takes through it. Lengths in metres. */
export interface FrozenGround {
  x: number; z: number
  /** The crest of the falls runs this way over the cone, half this long. */
  along: readonly [number, number]
  half: number
  height: number
  radius: number
  /** Share of the pool that is frozen over. */
  cover: number
  /** Half the width of the water that stays open. */
  lead: number
  /** The one dark hole on the front of the cone. */
  hole: { x: number; z: number; radius: number }
  /** Still open on top while water falls into it. */
  crater: number
}

export function frozenGround(s: Settings, path: WaterPath, age = iceAge(s)): FrozenGround {
  // Early in the winter the falls wash away what freezes below them.
  const q = smooth(.16, 1, age), height = s.iceCone * .74 * outlet.brink * q ** .8
  const h = 1 - Math.min(.9, height / outlet.brink)
  const left = path(-.5, h), right = path(.5, h), middle = path(0, h), foot = path(0, 1)
  const dx = right.x - left.x, dz = right.z - left.z, long = Math.hypot(dx, dz) || 1
  const radius = s.iceConeWidth * (.55 + .62 * height)
  const flow = Math.sqrt(Math.max(0, riverFlow(s)) / 10.5)
  const lead = .17 + .34 * flow
  const x = mix(foot.x, middle.x, .7), z = mix(foot.z, middle.z, .7) + .3
  return {
    x, z, along: [dx / long, dz / long], half: .42 * long, height, radius,
    // Rock icicles alone leave the pool as it is.
    cover: poolCover(s, age), lead,
    hole: { x: x + .22 * radius, z: z + 1.05 * radius, radius: (.13 + .38 * lead) * smooth(.3, .6, height) },
    crater: 1 - .75 * smooth(.6, 1, age),
  }
}
