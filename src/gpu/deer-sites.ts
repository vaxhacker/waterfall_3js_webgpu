import { readDeer, type DeerStance, type PlacedDeer } from '../sim/placed-deer'
import { openFalls } from '../sim/rock-seat'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import type { Path } from './deer-gait'
import { feetOf } from './deer-pose'
import { rigOf, type Animal } from './deer-rig'

/** One animal and the place it keeps to. */
export interface Deer {
  animal: Animal
  stance: DeerStance
  /** 0 to 1, its own for size, shade, antlers and habits. */
  seed: number
  size: number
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

/** Whether an animal can stand somewhere: all four hooves on firm ground of
 * about one height or in shallow water, out of the falls, and clear of the
 * others. On its way through, a hoof may come down beside an edge. */
function carries(splash: Splash, ground: Deer['ground'], animal: Animal, size: number, spot: Spot, stance: DeerStance, others: readonly Deer[], passing = false) {
  const k = girth(animal, size), lying = stance === 'Lying down'
  if (spot.x > splash.left - .6 * k && spot.x < splash.right + .6 * k && spot.z < splash.front + .9 * k) return false
  if (others.some((o) => Math.hypot(o.x - spot.x, o.z - spot.z) < .4 * (k + girth(o.animal, o.size)))) return false
  let low = Infinity, high = -Infinity
  for (const [x, , z] of feetOf(rigOf(animal))) {
    const [fx, fz] = ahead(spot, size * z, size * x), y = ground(fx, fz)
    // A hoof beside an edge would hang in the air or stand in stone.
    if (!passing) for (const [dx, dz] of [[.07, 0], [-.07, 0], [0, .07], [0, -.07]] as const) if (Math.abs(ground(fx + dx, fz + dz) - y) > .075) return false
    low = Math.min(low, y)
    high = Math.max(high, y)
  }
  const [bx, bz] = ahead(spot, 0), belly = ground(bx, bz)
  if (low < (lying ? .03 : -.2 * k) || high > 4.6 || high - low > (lying ? .14 : passing ? .36 : .3) * k || belly > high + .1 * k) return false
  if (stance !== 'Drinking') return true
  const [wx, wz] = ahead(spot, .82 * k), [fx, fz] = ahead(spot, .3 * k)
  return ground(wx, wz) < -.04 && ground(fx, fz) > -.12 * k
}

/** The nearest place that carries the animal, as it faces now. */
function nearestSpot(splash: Splash, ground: Deer['ground'], animal: Animal, size: number, spot: Spot, stance: DeerStance, others: readonly Deer[], reach = 8): Spot | undefined {
  for (let r = 0; r <= reach; r += .12) {
    const count = Math.max(1, Math.ceil(2 * Math.PI * r / .24))
    for (let i = 0; i < count; i++) {
      const a = 2 * Math.PI * (i + r) / count, near = { ...spot, x: spot.x + r * Math.cos(a), z: spot.z + r * Math.sin(a) }
      if (carries(splash, ground, animal, size, near, stance, others)) return near
    }
  }
  return
}

/** Out and back: a few steps ahead, and a narrow loop home. It is empty where
 * the ground leaves no room to walk. */
function wayAround(splash: Splash, ground: Deer['ground'], animal: Animal, size: number, home: Spot, others: readonly Deer[]): readonly Path[] {
  const k = girth(animal, size), radius = .3 * k, turn = 1.9 * k
  const free = (fore: number, side: number) => {
    const [x, z] = ahead(home, fore, side)
    return carries(splash, ground, animal, size, { x, z, heading: home.heading }, 'Walking', others, true)
  }
  for (const hand of [1, -1]) {
    let length = 0
    while (length < 2.6 * k && free(length + .25 * k, 0) && free(length + .25 * k, 2 * radius * hand)) length += .25 * k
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
    return [
      { length, at: (d) => line(d, 0, 0) },
      { length: length + 2 * turn, at: (d) => d < turn ? bend(length, 0, d / turn)
        : d < turn + length ? line(length + turn - d, 2 * radius * hand, Math.PI * hand) : bend(0, Math.PI, (d - turn - length) / turn) },
    ]
  }
  return []
}

/** A place close by with a way to walk, in the direction it was given or with
 * the least turn away from it. */
function roomToWalk(splash: Splash, ground: Deer['ground'], animal: Animal, size: number, wish: Spot, others: readonly Deer[]) {
  for (const reach of [1.2, 3]) for (const turn of [0, 1, -1, 2, -2, 3, -3, 4]) for (let r = 0; r <= reach; r += .3) {
    const count = Math.max(1, Math.ceil(2 * Math.PI * r / .45))
    for (let i = 0; i < count; i++) {
      const a = 2 * Math.PI * i / count, home = { x: wish.x + r * Math.cos(a), z: wish.z + r * Math.sin(a), heading: wish.heading + turn * Math.PI / 4 }
      if (!carries(splash, ground, animal, size, home, 'Walking', others)) continue
      const route = wayAround(splash, ground, animal, size, home, others)
      if (route.length) return { home, route }
    }
  }
  return
}

/** The deer of a scene on their ground, in the order they were placed. One
 * that finds no place at all is left out. */
export function herdOf(s: Settings, terrain: Terrain): Deer[] {
  const ground = groundUnder(terrain), splash = splashOf(s), herd: Deer[] = []
  for (const [i, placed] of readDeer(s.deer).entries()) if (placed) {
    const deer = settle(s, splash, ground, placed, i, herd)
    if (deer) herd.push(deer)
  }
  return herd
}
function settle(s: Settings, splash: Splash, ground: Deer['ground'], { x, z, heading, role, stance }: PlacedDeer, slot: number, others: readonly Deer[]): Deer | undefined {
  const animal: Animal = { kind: s.deerKind, role }, seed = (.37 + .618034 * slot) % 1, size = s.deerSize * (.96 + .08 * seed)
  const wish = { x, z, heading: heading * Math.PI / 180 }
  // With no water in reach a thirsty deer grazes, and one that finds no level bed stays on its feet.
  if (stance === 'Walking') {
    const walk = roomToWalk(splash, ground, animal, size, wish, others)
    if (walk) return { animal, stance, seed, size, ...walk.home, y: ground(walk.home.x, walk.home.z), ground, route: walk.route }
  }
  const second: DeerStance = stance === 'Drinking' ? 'Grazing' : 'Standing'
  const found = nearestSpot(splash, ground, animal, size, wish, stance, others), spot = found ?? nearestSpot(splash, ground, animal, size, wish, second, others)
  if (!spot) return
  return { animal, stance: found ? stance : second, seed, size, ...spot, y: ground(spot.x, spot.z), ground, route: [] }
}
