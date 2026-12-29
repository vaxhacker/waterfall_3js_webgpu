import { floodLimit, shoreBand } from '@waterfallsim/studio/scene/flood-memory'
import { PIT } from '@waterfallsim/studio/scene/hearth'
import { readDeer, type DeerStance, type PlacedDeer } from '@waterfallsim/studio/scene/placed-deer'
import { redwoodGround } from '@waterfallsim/studio/scene/redwoods'
import { outlet } from '@waterfallsim/studio/scene/rock-contact'
import { openFalls } from '@waterfallsim/studio/scene/rock-seat'
import type { Liquid } from '@waterfallsim/studio/scene/liquids'
import { slides } from '@waterfallsim/studio/scene/rock-slide'
import { authoredSettings, type Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import {
  holdAt,
  settleOver,
  squareOf,
  standingRise,
  type Hold,
} from '@waterfallsim/studio/graphics/deer-footing'
import { walk, type Path } from '@waterfallsim/studio/graphics/deer-gait'
import { drinkAt } from '@waterfallsim/studio/graphics/deer-pose'
import { rigOf, type Animal } from '@waterfallsim/studio/graphics/deer-rig'
import { trunkGround } from '@waterfallsim/studio/graphics/redwoods/sites'
import { treeTrunks } from '@waterfallsim/studio/graphics/tree-trunks'

/** One animal and the place it keeps to. */
export interface Deer {
  /** Its place in the list of the scene. */
  slot: number
  animal: Animal
  stance: DeerStance
  /** 0 to 1, its own for size, shade, antlers and habits. */
  seed: number
  size: number
  /** The size it was placed with, while an LFO changes the other. */
  placed?: number
  /** `y` is the height its hooves stand at, on average. */
  x: number
  y: number
  z: number
  /** Individual footholds of a placed animal, before it moves. */
  footing?: readonly Hold[]
  /** Radians. 0 faces +Z, a left turn is positive. */
  heading: number
  /** Height of the ground, between the samples of the terrain. */
  ground: (x: number, z: number) => number
  /** Ways to walk, one after the other, back to where it began. */
  route: readonly Path[]
  /** It stands for its portrait and does not turn its face all the way round. */
  posing?: boolean
}

export function groundUnder(terrain: Terrain) {
  const d = terrain.spacing,
    { heights } = terrain,
    row = Math.sqrt(heights.length)
  return (x: number, z: number) => {
    const { x: px, z: pz } = terrain.samplePosition(x - d / 2, z - d / 2),
      u = Math.min(1, Math.max(0, (x - px) / d)),
      v = Math.min(1, Math.max(0, (z - pz) / d))
    const cell = terrain.cell(x - d / 2, z - d / 2)
    // The four samples lie side by side, but not at the rim of the land.
    if (cell >= 0 && cell % row < row - 1 && cell + row < heights.length)
      return (
        (1 - v) * ((1 - u) * heights[cell]! + u * heights[cell + 1]!) +
        v * ((1 - u) * heights[cell + row]! + u * heights[cell + row + 1]!)
      )
    const at = (i: number, j: number) => terrain.at(px + i * d, pz + j * d)
    return (1 - v) * ((1 - u) * at(0, 0) + u * at(1, 0)) + v * ((1 - u) * at(0, 1) + u * at(1, 1))
  }
}

/** Where the falls come down on the pool: from side to side, and how far out.
 * On a slide the water covers the rock, and is wider on some ledges than below. */
interface Splash {
  left: number
  right: number
  front: number
}
function splashOf(s: Settings): Splash {
  const falls = openFalls(s),
    foot = falls(0),
    x = (slides(s) ? [0, 1.5, 3, 4.5, 6].flatMap(falls) : foot).map(strand => strand.x)
  const left = Math.min(...x),
    right = Math.max(...x),
    front = Math.max(...foot.map(strand => strand.z))
  const { freeze, lip } = authoredSettings(s)
  if (!freeze) return { left, right, front }
  // The ice hangs down on both sides of the water as well, and grows out from the wall.
  const wide = 2.35 * lip,
    { x: middle, z } = outlet
  return {
    left: Math.min(left, middle - wide),
    right: Math.max(right, middle + wide),
    front: Math.max(front, z + 2),
  }
}

/** Where the belly begins, in heights at the withers. No deer goes in deeper. */
const belly = 0.46
/** Lava, metal, acid and whatever sticks are no place for a deer. */
const waters: ReadonlySet<Liquid> = new Set<Liquid>(['Water', 'Kool-Aid', 'Mud'])
/** Nor is hot water, or a pool with a skin of ice on it. */
const wadesIn = ({ liquid, liquidMix, temperature, freeze, iceGlaze }: Settings) =>
  waters.has(liquid) && !liquidMix && temperature < 45 && (freeze <= 35 || !iceGlaze)

/** As high as the pool ever stands: at the top of a flood, with the tide on it. */
const highWater = (s: Settings) => floodLimit(s) + (s.orreryEnabled && !s.hardFloor ? s.orreryTide : 0)

/** A drinking place must still have water when the tide and flood recede. */
const lowWater = (s: Settings) => shoreBand(s)[0] - (s.orreryEnabled && !s.hardFloor ? 0.5 * s.orreryTide : 0)

/** The ground of a scene, and whatever on it leaves no room for a deer. */
export interface Land {
  ground: Deer['ground']
  splash: Splash
  /** Height of the pool, at the top of its floods. */
  water: number
  lowWater: number
  inPool: (x: number, z: number) => boolean
  /** How deep a deer goes into the pool, in heights at the withers. Nothing
   * where it is no water, or freezes over. */
  wades: number
  /** Nothing solid, no tree and no fire is this near to a place. */
  clear: (x: number, z: number, near: number) => boolean
  /** A column, a wall or a machine stands right here. */
  built: (x: number, z: number) => boolean
}
export function landOf(s: Settings, terrain: Terrain): Land {
  const { solid, spacing } = terrain,
    { fire } = s,
    trunks = treeTrunks(s, terrain)
  const wood = trunkGround(s, terrain),
    scene = authoredSettings(s)
  return {
    ground: groundUnder(terrain),
    splash: splashOf(s),
    water: highWater(scene),
    lowWater: lowWater(scene),
    wades: wadesIn(scene) ? belly : 0,
    inPool: (x, z) => terrain.cell(x, z) >= 0,
    clear(x, z, near) {
      if (wood(x, z, near)) return false
      if (trunks.some(trunk => Math.hypot(x - trunk.x, z - trunk.z) < trunk.near + near)) return false
      if (fire && Math.hypot(x - PIT.x, z - PIT.z) < 1.5 + near) return false
      if (solid)
        for (let i = -near; i <= near; i += spacing)
          for (let j = -near; j <= near; j += spacing) {
            if (i * i + j * j <= near * near && solid[terrain.cell(x + i, z + j)]) return false
          }
      return true
    },
    built: (x, z) => !!solid?.[terrain.cell(x, z)],
  }
}

const landKeys = new WeakMap<Settings, { terrain: Terrain; key: string }>()
/** Changes whenever landOf() leaves other room: where the water comes down,
 * where trunks stand, and the fire. An edit makes a new scene. */
export function landKey(s: Settings, terrain: Terrain) {
  const scene = authoredSettings(s),
    last = landKeys.get(scene)
  if (last?.terrain === terrain) return last.key
  const { left, right, front } = splashOf(scene)
  const key = [
    +!!scene.fire,
    redwoodGround(scene),
    left,
    right,
    front,
    ...treeTrunks(scene, terrain).flatMap(({ x, z }) => [x, z]),
  ].join()
  landKeys.set(scene, { terrain, key })
  return key
}

interface Spot {
  x: number
  z: number
  heading: number
}
/** The size of an animal against the grown white-tail doe. */
const girth = (animal: Animal, size: number) => (size * rigOf(animal).at.bladeL[1]) / 0.865
const ahead = ({ x, z, heading }: Spot, fore: number, side = 0) => {
  const sin = Math.sin(heading),
    cos = Math.cos(heading)
  return [x + fore * sin + side * cos, z + fore * cos - side * sin] as const
}

/** What stands somewhere: an animal of a size, with habits of its own. */
type Body = Pick<Deer, 'animal' | 'size' | 'seed'>
/** Points along the back, from rump to breast, in heights at the withers. */
const along = [-0.42, 0, 0.42] as const
/** A deer needs this much room to every side of its back, in the same measure. */
const room = 0.3
const backOf = (spot: Spot, tall: number) => along.map(at => ahead(spot, at * tall))

/** Everywhere that the back of a deer comes, on its place and on its way, and how far that is from its place. */
interface Track {
  points: readonly (readonly [x: number, z: number])[]
  far: number
}
const tracks = new WeakMap<Deer, Track>()
function trackOf(deer: Deer) {
  const known = tracks.get(deer)
  if (known) return known
  const tall = girth(deer.animal, deer.size) * 0.865
  const spots = [
    deer,
    ...deer.route.flatMap(({ length, at }) =>
      Array.from({ length: Math.ceil(length / (room * tall)) }, (_, i) => at(i * room * tall)),
    ),
  ]
  const points = spots.flatMap(spot => backOf(spot, tall)),
    track = { points, far: Math.max(...points.map(([x, z]) => Math.hypot(x - deer.x, z - deer.z))) }
  tracks.set(deer, track)
  return track
}
/** Whether an animal has room somewhere: out of the falls, clear of whatever
 * is solid, and of the others and their ways. */
function hasRoom({ splash, clear }: Land, tall: number, spot: Spot, others: readonly Deer[]) {
  const back = backOf(spot, tall)
  if (
    back.some(
      ([x, z]) =>
        x > splash.left - 0.2 * tall && x < splash.right + 0.2 * tall && z < splash.front + 0.35 * tall,
    )
  )
    return false
  for (const other of others) {
    const { points, far } = trackOf(other),
      apart = room * (tall + girth(other.animal, other.size) * 0.865)
    if (Math.hypot(other.x - spot.x, other.z - spot.z) > far + 0.42 * tall + apart) continue
    if (points.some(([ox, oz]) => back.some(([x, z]) => Math.hypot(ox - x, oz - z) < apart))) return false
  }
  return back.every(([x, z]) => clear(x, z, room * tall)) && clear(...ahead(spot, 0.8 * tall), 0.12 * tall)
}
/** Whether an animal can stand somewhere: where it has room, on ground or in
 * shallow water, with a firm hold for every hoof that its legs can reach. A
 * walk keeps to easier slopes, but there a hoof may come down beside an edge. */
function carries(
  land: Land,
  body: Body,
  spot: Spot,
  stance: DeerStance,
  others: readonly Deer[],
  passing = false,
) {
  const { ground, water, wades } = land,
    tall = girth(body.animal, body.size) * 0.865,
    lying = stance === 'Lying down',
    back = backOf(spot, tall)
  if (stance === 'Drinking' && !wades) return false
  const deep = water + (lying || !wades ? 0.03 : (passing ? -0.36 : -wades) * tall),
    under = squareOf(body).map(([side, fore]) => ahead(spot, fore, side)),
    rough = under.map(([x, z]) => ground(x, z))
  // Most places are out of the question at a glance, whatever hold a hoof finds beside them.
  if (Math.min(...rough) < deep - 0.2 * tall || Math.max(...rough) - Math.min(...rough) > tall) return false
  if (!hasRoom(land, tall, spot, others)) return false
  const holds = under.map(([x, z]) => holdAt(ground, x, z, tall))
  const heights = holds.map(({ y }) => y),
    low = Math.min(...heights),
    { y, pitch, roll, long, across } = settleOver(heights, tall, lying)
  if (low < deep) return false
  /** How far the ground comes up toward the back, over the slope of the trunk. */
  const bulge = Math.max(...back.map(([x, z], i) => ground(x, z) - y - along[i]! * tall * Math.sin(pitch)))
  if (lying)
    return (
      long < 0.4 &&
      across < 0.16 &&
      Math.abs(bulge) < 0.09 * tall &&
      back.every(([x, z]) => ground(x, z) > water + 0.02)
    )
  if (
    long > (passing ? 0.37 : 0.52) ||
    across > (passing ? 0.22 : 0.28) ||
    bulge > 0.3 * tall ||
    (!passing && holds.some(({ firm }) => !firm))
  )
    return false
  if (stance !== 'Drinking') return true
  // A wet point beyond the bank is of no use if the muzzle lands short
  // of it. Check the low-water reach, allowing for small steps and sway.
  const level = land.lowWater,
    [fx, fz] = ahead(spot, 0.35 * tall)
  if (Math.max(heights[0]!, heights[1]!) > level + 0.24 * tall || ground(fx, fz) <= water - wades * tall)
    return false
  const { animal, size } = body,
    rig = rigOf(animal),
    target = (level - y) / size
  const sip = drinkAt(rig, target, pitch, roll, standingRise(rig.at.bladeL[1]))
  if (sip.height > target || sip.reach * size < 0.68 * tall) return false
  const [x, z] = ahead(spot, sip.reach * size, sip.side * size),
    radius = 0.055 * tall
  const wet = (x: number, z: number) => land.inPool(x, z) && ground(x, z) < level - 0.025 * tall
  return (
    wet(x, z) &&
    wet(x - radius, z) &&
    wet(x + radius, z) &&
    wet(x, z - radius) &&
    wet(x, z + radius) &&
    land.clear(x, z, 0.1 * tall)
  )
}

/** The place itself if it carries the animal as it faces now, or else the
 * nearest that does. A step up or down counts as half as far as one aside. */
function nearestSpot(
  land: Land,
  body: Body,
  spot: Spot,
  stance: DeerStance,
  others: readonly Deer[],
  reach = 8,
  accept?: (spot: Spot) => boolean,
): Spot | undefined {
  const { ground } = land,
    level = ground(spot.x, spot.z)
  let best: Spot | undefined,
    least = Infinity
  // Finely at first, and in wider steps the farther away.
  for (let r = 0; r <= Math.min(reach, least); r += Math.max(0.12, 0.07 * r)) {
    const count = Math.max(1, Math.ceil((2 * Math.PI * r) / Math.max(0.24, 0.14 * r)))
    for (let i = 0; i < count; i++) {
      const a = (2 * Math.PI * (i + r)) / count,
        near = { ...spot, x: spot.x + r * Math.cos(a), z: spot.z + r * Math.sin(a) }
      const far = r + 0.5 * Math.abs(ground(near.x, near.z) - level)
      if (far < least && carries(land, body, near, stance, others) && (!accept || accept(near))) {
        best = near
        least = far
      }
    }
  }
  return best
}

function roomAlong(land: Land, tall: number, way: Path, others: readonly Deer[]) {
  for (let gone = 0; gone <= way.length; gone += room * tall)
    if (!hasRoom(land, tall, way.at(gone), others)) return false
  return true
}

/** Walks a way once from end to end: there is room all along, and no hoof
 * finds a hole or a ledge, so the trunk stays nearly level and never jolts. */
function isEasy(land: Land, body: Body, way: Path, others: readonly Deer[]) {
  const deer: Deer = {
      ...body,
      slot: 0,
      stance: 'Walking',
      x: 0,
      y: 0,
      z: 0,
      heading: 0,
      ground: land.ground,
      route: [],
    },
    tall = girth(body.animal, body.size) * 0.865,
    square = squareOf(body)
  if (!roomAlong(land, tall, way, others)) return false
  let before: number | undefined
  for (let gone = 0; gone <= way.length; gone += 0.06 * tall) {
    const { x, y, z, heading, pitch, roll, feet } = walk(deer, way, gone),
      sin = Math.sin(heading),
      cos = Math.cos(heading)
    // No leg has to reach far below the others, nor much farther from its shoulder or hip than the 1.05 of level ground.
    if (
      feet.some((foot, i) => {
        const fore = (foot.x - x) * sin + (foot.z - z) * cos,
          side = (foot.x - x) * cos - (foot.z - z) * sin,
          joint = square[i]![1],
          down = y + side * roll - foot.y
        return (
          !foot.fold &&
          (down + fore * pitch > 0.07 * tall ||
            Math.hypot(tall + down + joint * pitch, fore - joint) > (i < 2 ? 1.12 : 1.2) * tall)
        )
      })
    )
      return false
    if (
      Math.abs(pitch) > 0.38 ||
      Math.abs(roll) > 0.22 ||
      (before !== undefined && Math.abs(y - before) > 0.036 * tall)
    )
      return false
    before = y
  }
  return true
}

/** Out and back: a few steps ahead, and a narrow loop home. It is empty where
 * the ground leaves no room to walk. */
function wayAround(land: Land, body: Body, home: Spot, others: readonly Deer[]): readonly Path[] {
  const k = girth(body.animal, body.size),
    radius = 0.3 * k,
    turn = 1.9 * k,
    step = 0.25 * k
  const free = (fore: number, side: number, turned = 0) => {
    const [x, z] = ahead(home, fore, side)
    return carries(land, body, { x, z, heading: home.heading + turned }, 'Walking', others, true)
  }
  for (const hand of [1, -1]) {
    // There must be room for both lanes, and at either end for the turn.
    const lanes = (fore: number) => free(fore, 0) && free(fore, 2 * radius * hand),
      loop = (fore: number, way: number) =>
        free(fore + way * radius, radius * hand, (way * hand * Math.PI) / 2)
    if (!lanes(0) || !loop(0, -1)) continue
    let far = 0
    while (far < 10 && lanes((far + 1) * step)) far++
    /** Around the end of the loop. The hooves take more steps than the way is long. */
    const bend = (fore: number, start: number, t: number) => {
      const a = start + Math.PI * t,
        way = start ? -1 : 1
      const [x, z] = ahead(
        home,
        fore + way * radius * Math.sin(Math.PI * t),
        hand * radius * (start ? 1 + Math.cos(Math.PI * t) : 1 - Math.cos(Math.PI * t)),
      )
      return { x, z, heading: home.heading + hand * a }
    }
    const line = (fore: number, side: number, turned: number) => {
      const [x, z] = ahead(home, fore, side)
      return { x, z, heading: home.heading + turned }
    }
    // The longest way that is easy, and two steps ahead at least.
    for (let steps = far; steps >= 2; steps--)
      if (loop(steps * step, 1)) {
        const length = steps * step,
          ways: readonly Path[] = [
            { length, at: d => line(d, 0, 0) },
            {
              length: length + 2 * turn,
              at: d =>
                d < turn
                  ? bend(length, 0, d / turn)
                  : d < turn + length
                    ? line(length + turn - d, 2 * radius * hand, Math.PI * hand)
                    : bend(0, Math.PI, (d - turn - length) / turn),
            },
          ]
        if (ways.every(way => isEasy(land, body, way, others))) return ways
      }
  }
  return []
}

/** The nearest walkable loop, with the least turn from the given direction.
 * A new placement can rule out a loop that crosses another app's scenery. */
function walking(
  land: Land,
  slot: number,
  body: Body,
  wish: Spot,
  others: readonly Deer[],
  reach: number,
  accept?: (deer: Deer) => boolean,
) {
  // Stay on the bank where a standing deer would be, not on a cliff above.
  const still = nearestSpot(land, body, wish, 'Standing', others, reach)
  if (!still) return
  const level = land.ground(still.x, still.z)
  // The saved herd resolves in slot order. A later neighbour may rule
  // out a route, but cannot shorten the one the scene will actually use.
  const before = others.filter(other => other.slot < slot),
    after = others.filter(other => other.slot > slot)
  const tall = girth(body.animal, body.size) * 0.865
  for (let r = 0; r <= reach; r += 0.4)
    for (const turn of [0, 1, -1, 2, -2, 3, -3, 4]) {
      const count = Math.max(1, Math.ceil((2 * Math.PI * r) / 0.6))
      for (let i = 0; i < count; i++) {
        const a = (2 * Math.PI * i) / count,
          home = {
            x: wish.x + r * Math.cos(a),
            z: wish.z + r * Math.sin(a),
            heading: wish.heading + (turn * Math.PI) / 4,
          }
        if (
          Math.abs(land.ground(home.x, home.z) - level) >= 1 ||
          !carries(land, body, home, 'Walking', others)
        )
          continue
        const route = wayAround(land, body, home, before)
        if (!route.length || (after.length && !route.every(way => roomAlong(land, tall, way, after))))
          continue
        const deer = standing(land, slot, body, home, 'Walking', route)
        if (!accept || accept(deer)) return deer
      }
    }
  return
}

/** Changes whenever something besides the land moves the deer of a scene: its
 * room, or what is in the pool and how high. It goes by what somebody set, so
 * no LFO moves a deer. */
export function siteKey(s: Settings, terrain: Terrain) {
  const scene = authoredSettings(s)
  return [landKey(s, terrain), wadesIn(scene), highWater(scene), lowWater(scene)].join()
}

/** The deer of a scene on their ground, in the order they were placed. One
 * that finds no place at all is left out. */
export function herdOf(s: Settings, terrain: Terrain): Deer[] {
  const land = landOf(s, terrain),
    herd: Deer[] = []
  for (const [slot, placed] of readDeer(s.deer).entries())
    if (placed) {
      const deer = settle(s, land, placed, slot, herd)
      if (deer) herd.push(deer)
    }
  return herd
}
/** A place in the list gives a deer its own size, shade and habits. */
export const seedOf = (slot: number) => (0.37 + 0.618034 * slot) % 1
const bodyOf = (s: Settings, { role }: PlacedDeer, slot: number): Body => {
  const seed = seedOf(slot)
  return {
    animal: { kind: s.deerKind, role },
    seed,
    size: authoredSettings(s).deerSize * (0.96 + 0.08 * seed),
  }
}
const wishOf = ({ x, z, heading }: PlacedDeer): Spot => ({ x, z, heading: (heading * Math.PI) / 180 })
function standing(
  { ground }: Land,
  slot: number,
  body: Body,
  spot: Spot,
  stance: DeerStance,
  route: readonly Path[] = [],
): Deer {
  const tall = girth(body.animal, body.size) * 0.865
  const footing = squareOf(body).map(([side, fore]) => holdAt(ground, ...ahead(spot, fore, side), tall))
  return {
    slot,
    ...body,
    stance,
    ...spot,
    y: footing.reduce((sum, foot) => sum + foot.y, 0) / footing.length,
    footing,
    ground,
    route,
  }
}
/** One deer where it was put, or on the nearest ground that carries it, clear
 * of the others. */
export function settle(
  s: Settings,
  land: Land,
  placed: PlacedDeer,
  slot: number,
  others: readonly Deer[],
): Deer | undefined {
  const { stance } = placed,
    body = bodyOf(s, placed, slot),
    wish = wishOf(placed)
  if (stance === 'Walking') {
    const deer = walking(land, slot, body, wish, others, 2)
    if (deer) return deer
  }
  // Water or a level bed is worth a few steps, and no more.
  const spot = nearestSpot(
    land,
    body,
    wish,
    stance,
    others,
    stance === 'Drinking' || stance === 'Lying down' ? 2.5 : 8,
  )
  if (spot) return standing(land, slot, body, spot, stance)
  // With no water in reach a thirsty deer grazes, and one that finds no level bed stays on its feet.
  const second: DeerStance = stance === 'Drinking' ? 'Grazing' : 'Standing',
    other = nearestSpot(land, body, wish, second, others)
  return other && standing(land, slot, body, other, second)
}
/** The same deer within `reach` of its place, but only as it is and clear of the others.
 * The map can choose among nearby footholds or routes before it checks the final saved position. */
export function standsAt(
  s: Settings,
  land: Land,
  placed: PlacedDeer,
  slot: number,
  others: readonly Deer[] = [],
  reach = 0.25,
  accept?: (deer: Deer) => boolean,
): Deer | undefined {
  const body = bodyOf(s, placed, slot),
    wish = wishOf(placed)
  if (placed.stance === 'Walking') return walking(land, slot, body, wish, others, reach, accept)
  // A mark scored for a buck may hide a grazing doe a few centimetres downhill.
  const at = (spot: Spot) => standing(land, slot, body, spot, placed.stance)
  const check = accept && reach > 0 ? (spot: Spot) => accept(at(spot)) : undefined
  const spot = nearestSpot(land, body, wish, placed.stance, others, reach, check)
  return spot && at(spot)
}
