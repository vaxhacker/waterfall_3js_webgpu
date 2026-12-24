import { readDeer, type DeerStance, type PlacedDeer } from '../sim/placed-deer'
import { openFalls } from '../sim/rock-seat'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { holdAt, settleOver, squareOf } from './deer-footing'
import { walk, type Path } from './deer-gait'
import { rigOf, type Animal } from './deer-rig'

/** One animal and the place it keeps to. */
export interface Deer {
  /** Its place in the list of the scene. */
  slot: number
  animal: Animal
  stance: DeerStance
  /** 0 to 1, its own for size, shade, antlers and habits. */
  seed: number
  size: number
  /** `y` is the height its hooves stand at, on average. */
  x: number; y: number; z: number
  /** Radians. 0 faces +Z, a left turn is positive. */
  heading: number
  /** Height of the ground, between the samples of the terrain. */
  ground: (x: number, z: number) => number
  /** Ways to walk, one after the other, back to where it began. */
  route: readonly Path[]
}

export function groundUnder(terrain: Terrain) {
  const d = terrain.spacing
  return (x: number, z: number) => {
    const { x: px, z: pz } = terrain.samplePosition(x - d / 2, z - d / 2), u = Math.min(1, Math.max(0, (x - px) / d)), v = Math.min(1, Math.max(0, (z - pz) / d))
    const at = (i: number, j: number) => terrain.at(px + i * d, pz + j * d)
    return (1 - v) * ((1 - u) * at(0, 0) + u * at(1, 0)) + v * ((1 - u) * at(0, 1) + u * at(1, 1))
  }
}

/** Where the falls come down on the pool: from side to side, and how far out. */
interface Splash { left: number; right: number; front: number }
function splashOf(s: Settings): Splash {
  const foot = openFalls(s)(0), x = foot.map((strand) => strand.x)
  return { left: Math.min(...x), right: Math.max(...x), front: Math.max(...foot.map((strand) => strand.z)) }
}

interface Spot { x: number; z: number; heading: number }
/** The size of an animal against the grown white-tail doe. */
const girth = (animal: Animal, size: number) => size * rigOf(animal).at.bladeL[1] / .865
const ahead = ({ x, z, heading }: Spot, fore: number, side = 0) => {
  const sin = Math.sin(heading), cos = Math.cos(heading)
  return [x + fore * sin + side * cos, z + fore * cos - side * sin] as const
}

/** What stands somewhere: an animal of a size, with habits of its own. */
type Body = Pick<Deer, 'animal' | 'size' | 'seed'>
/** Points along the back, from rump to breast, in heights at the withers. */
const along = [-.42, 0, .42] as const
/** Whether an animal can stand somewhere: out of the falls and clear of the
 * others, on ground or in shallow water, with a firm hold for every hoof that
 * its legs can reach. A walk keeps to easier slopes, but there a hoof may come
 * down beside an edge. */
function carries(splash: Splash, ground: Deer['ground'], body: Body, spot: Spot, stance: DeerStance, others: readonly Deer[], passing = false) {
  const tall = girth(body.animal, body.size) * .865, lying = stance === 'Lying down', back = along.map((at) => ahead(spot, at * tall))
  if (back.some(([x, z]) => x > splash.left - .2 * tall && x < splash.right + .2 * tall && z < splash.front + .35 * tall)) return false
  for (const other of others) {
    const size = girth(other.animal, other.size) * .865
    if (Math.hypot(other.x - spot.x, other.z - spot.z) > tall + size) continue
    if (along.some((at) => { const [ox, oz] = ahead(other, at * size); return back.some(([x, z]) => Math.hypot(ox - x, oz - z) < .3 * (tall + size)) })) return false
  }
  const deep = lying ? .03 : -.36 * tall, under = squareOf(body).map(([side, fore]) => ahead(spot, fore, side)), rough = under.map(([x, z]) => ground(x, z))
  // Most places are out of the question at a glance, whatever hold a hoof finds beside them.
  if (Math.min(...rough) < deep - .2 * tall || Math.max(...rough) - Math.min(...rough) > tall) return false
  const holds = under.map(([x, z]) => holdAt(ground, x, z, tall))
  const heights = holds.map(({ y }) => y), low = Math.min(...heights), { y, pitch, long, across } = settleOver(heights, tall, lying)
  if (low < deep) return false
  /** How far the ground comes up toward the back, over the slope of the trunk. */
  const bulge = Math.max(...back.map(([x, z], i) => ground(x, z) - y - along[i]! * tall * Math.sin(pitch)))
  if (lying) return long < .4 && across < .16 && Math.abs(bulge) < .09 * tall && back.every(([x, z]) => ground(x, z) > .02)
  if (long > (passing ? .3 : .52) || across > (passing ? .17 : .28) || bulge > .3 * tall || (!passing && holds.some(({ firm }) => !firm))) return false
  if (stance !== 'Drinking') return true
  const [wx, wz] = ahead(spot, .95 * tall), [fx, fz] = ahead(spot, .35 * tall)
  // The mouth comes down to the water only from a low bank.
  return ground(wx, wz) < -.04 && ground(fx, fz) > -.14 * tall && Math.max(heights[0]!, heights[1]!) < .24 * tall
}

/** The place itself if it carries the animal as it faces now, or else the
 * nearest that does. A step up or down counts as half as far as one aside. */
function nearestSpot(splash: Splash, ground: Deer['ground'], body: Body, spot: Spot, stance: DeerStance, others: readonly Deer[], reach = 8): Spot | undefined {
  const level = ground(spot.x, spot.z)
  let best: Spot | undefined, least = Infinity
  // Finely at first, and in wider steps the farther away.
  for (let r = 0; r <= Math.min(reach, least); r += Math.max(.12, .07 * r)) {
    const count = Math.max(1, Math.ceil(2 * Math.PI * r / Math.max(.24, .14 * r)))
    for (let i = 0; i < count; i++) {
      const a = 2 * Math.PI * (i + r) / count, near = { ...spot, x: spot.x + r * Math.cos(a), z: spot.z + r * Math.sin(a) }
      const far = r + .5 * Math.abs(ground(near.x, near.z) - level)
      if (far < least && carries(splash, ground, body, near, stance, others)) { best = near; least = far }
    }
  }
  return best
}

/** Walks a way once from end to end: no hoof finds a hole or a ledge, so the
 * trunk stays nearly level and never jolts. */
function isEasy(ground: Deer['ground'], body: Body, way: Path) {
  const deer: Deer = { ...body, slot: 0, stance: 'Walking', x: 0, y: 0, z: 0, heading: 0, ground, route: [] }, tall = girth(body.animal, body.size) * .865
  let before: number | undefined
  for (let gone = 0; gone <= way.length; gone += .06 * tall) {
    const { y, pitch, roll } = walk(deer, way, gone)
    if (Math.abs(pitch) > .36 || Math.abs(roll) > .2 || (before !== undefined && Math.abs(y - before) > .036 * tall)) return false
    before = y
  }
  return true
}

/** Out and back: a few steps ahead, and a narrow loop home. It is empty where
 * the ground leaves no room to walk. */
function wayAround(splash: Splash, ground: Deer['ground'], body: Body, home: Spot, others: readonly Deer[]): readonly Path[] {
  const k = girth(body.animal, body.size), radius = .3 * k, turn = 1.9 * k
  const free = (fore: number, side: number, turned = 0) => {
    const [x, z] = ahead(home, fore, side)
    return carries(splash, ground, body, { x, z, heading: home.heading + turned }, 'Walking', others, true)
  }
  for (const hand of [1, -1]) {
    // There must be room for both lanes, and at either end for the turn.
    const lanes = (fore: number) => free(fore, 0) && free(fore, 2 * radius * hand), loop = (fore: number, way: number) => free(fore + way * radius, radius * hand, way * hand * Math.PI / 2)
    let length = 0
    if (!lanes(0) || !loop(0, -1)) continue
    while (length < 2.6 * k && lanes(length + .25 * k)) length += .25 * k
    while (length >= 1.2 * k && !loop(length, 1)) length -= .25 * k
    if (length < 1.2 * k) continue
    /** Around the end of the loop. The hooves take more steps than the way is long. */
    const bend = (fore: number, start: number, t: number) => {
      const a = start + Math.PI * t, way = start ? -1 : 1
      const [x, z] = ahead(home, fore + way * radius * Math.sin(Math.PI * t), hand * radius * (start ? 1 + Math.cos(Math.PI * t) : 1 - Math.cos(Math.PI * t)))
      return { x, z, heading: home.heading + hand * a }
    }
    const line = (fore: number, side: number, turned: number) => {
      const [x, z] = ahead(home, fore, side)
      return { x, z, heading: home.heading + turned }
    }
    const ways: readonly Path[] = [
      { length, at: (d) => line(d, 0, 0) },
      { length: length + 2 * turn, at: (d) => d < turn ? bend(length, 0, d / turn)
        : d < turn + length ? line(length + turn - d, 2 * radius * hand, Math.PI * hand) : bend(0, Math.PI, (d - turn - length) / turn) },
    ]
    if (ways.every((way) => isEasy(ground, body, way))) return ways
  }
  return []
}

/** The nearest place with a way to walk, with the least turn away from the
 * direction it was given. */
function roomToWalk(splash: Splash, ground: Deer['ground'], body: Body, wish: Spot, others: readonly Deer[]) {
  for (let r = 0; r <= 2; r += .4) for (const turn of [0, 1, -1, 2, -2, 3, -3, 4]) {
    const count = Math.max(1, Math.ceil(2 * Math.PI * r / .6))
    for (let i = 0; i < count; i++) {
      const a = 2 * Math.PI * i / count, home = { x: wish.x + r * Math.cos(a), z: wish.z + r * Math.sin(a), heading: wish.heading + turn * Math.PI / 4 }
      if (!carries(splash, ground, body, home, 'Walking', others)) continue
      const route = wayAround(splash, ground, body, home, others)
      if (route.length) return { home, route }
    }
  }
  return
}

/** The deer of a scene on their ground, in the order they were placed. One
 * that finds no place at all is left out. */
export function herdOf(s: Settings, terrain: Terrain): Deer[] {
  const ground = groundUnder(terrain), splash = splashOf(s), herd: Deer[] = []
  for (const [slot, placed] of readDeer(s.deer).entries()) if (placed) {
    const deer = settle(s, ground, placed, slot, herd, splash)
    if (deer) herd.push(deer)
  }
  return herd
}
/** A place in the list gives a deer its own size, shade and habits. */
export const seedOf = (slot: number) => (.37 + .618034 * slot) % 1
/** One deer where it was put, or on the nearest ground that carries it, clear
 * of the others. */
export function settle(s: Settings, ground: Deer['ground'], { x, z, heading, role, stance }: PlacedDeer, slot: number, others: readonly Deer[], splash = splashOf(s)): Deer | undefined {
  const seed = seedOf(slot), body: Body = { animal: { kind: s.deerKind, role }, seed, size: s.deerSize * (.96 + .08 * seed) }
  const wish = { x, z, heading: heading * Math.PI / 180 }
  const stand = (spot: Spot, stance: DeerStance, route: readonly Path[] = []): Deer => {
    const heights = squareOf(body).map(([side, fore]) => { const [x, z] = ahead(spot, fore, side); return holdAt(ground, x, z, girth(body.animal, body.size) * .865).y })
    return { slot, ...body, stance, ...spot, y: heights.reduce((sum, y) => sum + y) / heights.length, ground, route }
  }
  if (stance === 'Walking') {
    const walk = roomToWalk(splash, ground, body, wish, others)
    if (walk) return stand(walk.home, stance, walk.route)
  }
  // Water or a level bed is worth a few steps, and no more.
  const spot = nearestSpot(splash, ground, body, wish, stance, others, stance === 'Drinking' || stance === 'Lying down' ? 2.5 : 8)
  if (spot) return stand(spot, stance)
  // With no water in reach a thirsty deer grazes, and one that finds no level bed stays on its feet.
  const second: DeerStance = stance === 'Drinking' ? 'Grazing' : 'Standing', other = nearestSpot(splash, ground, body, wish, second, others)
  return other && stand(other, second)
}
