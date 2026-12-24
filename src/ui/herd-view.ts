import { herdOf, landOf, seedOf, standsAt, strollFrom, type Deer, type Land } from '../gpu/deer-sites'
import { rigOf } from '../gpu/deer-rig'
import { readDeer, writeDeer, type PlacedDeer, type PlacedHerd } from '../sim/placed-deer'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { bare, coverOf, inside, open, openingShots, type Point, type Shot } from './opening-view'

/** From rump to nose and from the hooves to the tips of the antlers. */
function outline({ x, y, z, size, animal, heading }: Pick<Deer, 'x' | 'y' | 'z' | 'size' | 'animal' | 'heading'>): Point[] {
  const tall = size * rigOf(animal).at.bladeL[1], sin = Math.sin(heading), cos = Math.cos(heading), top = animal.role === 'male' ? 2.1 : 1.55
  return [[-.55, .1], [.4, .1], [-.55, 1.1], [.85, top]].map(([fore, up]) => [x + fore! * tall * sin, y + up! * tall, z + fore! * tall * cos])
}
type Standing = Parameters<typeof outline>[0]
/** Whether a picture has all of a deer in it, from head to hoof. */
export const isWhole = (shot: Shot, deer: Standing, land: Land) => outline(deer).every((point) => inside(shot, point) && open(shot, point, land))
/** Whether no more than a few leaves or a little spray are in front of its trunk and head. */
export function isPlain(shot: Shot, deer: Standing, cover: ReturnType<typeof coverOf>) {
  const [, , , nose] = outline(deer), trunk: Point = [deer.x, deer.y + .75 * deer.size * rigOf(deer.animal).at.bladeL[1], deer.z]
  return [nose!, trunk].every((point) => bare(shot, point, cover))
}
/** What the pictures show of a deer: one for each that has all of it, and one
 * more where no plant and no spray is in the way. Nought unless that is more than `least`. */
function worth(shots: readonly Shot[], deer: Standing, land: Land, cover: ReturnType<typeof coverOf>, least: number) {
  const points = outline(deer), framed = shots.filter((shot) => points.every((point) => inside(shot, point)))
  if (2 * framed.length <= least) return 0
  const sum = framed.reduce((sum, shot) => sum + (points.every((point) => open(shot, point, land)) ? isPlain(shot, deer, cover) ? 2 : 1 : 0), 0)
  return sum > least ? sum : 0
}

/** Around the middle of the falls, where a herd changes sides. */
const middle = -.7
/** Whoever is this near to the deer in the picture goes with it. */
const company = 3.4
/** Nobody climbs a cliff to be in the picture. */
const highest = 2.6
/** A place for every 40 cm of the ground that a scene opens with. */
const places = Array.from({ length: 31 * 31 }, (_, i) => ({ x: -6.7 + .4 * (i % 31), z: -3.6 + .4 * Math.floor(i / 31) }))

/** The place nearest to its own where the pictures show the most of a deer, and
 * more than `least`. Its side of the falls comes first, then its own direction. */
function bestPlace(s: Settings, land: Land, cover: ReturnType<typeof coverOf>, shots: readonly Shot[], deer: PlacedDeer, slot: number, least: number) {
  const body = { animal: { kind: s.deerKind, role: deer.role }, size: s.deerSize * (.96 + .08 * seedOf(slot)) }, right = deer.x > middle
  // Most places are out of the picture, whoever could stand there.
  const wishes = places.filter(({ x, z }) => {
    const y = Math.max(0, land.ground(x, z))
    return y < highest && 2 * shots.filter((shot) => inside(shot, [x, y + .4 * body.size, z])).length > least
  }).flatMap(({ x, z }) => {
    // Closer to the viewer it is larger, so a step that way counts for less than one back.
    const across = x > middle !== right, heading = across ? -deer.heading : deer.heading, near = z - deer.z
    const away = Math.hypot(x - (across ? 2 * middle - deer.x : deer.x), near > 0 ? near / 3 : 2 * near) + (across ? 1 : 0) + Math.max(0, land.ground(x, z) - .8)
    return [1, .4].map((turn, i) => ({ across, away: away + i, placed: { ...deer, x, z, heading: turn * heading } }))
  }).sort((a, b) => a.away - b.away)
  let best: { across: boolean, placed: PlacedDeer } | undefined, count = least
  for (const { across, placed } of wishes) {
    if (!worth(shots, { ...body, ...placed, y: Math.max(-.2, land.ground(placed.x, placed.z)), heading: placed.heading * Math.PI / 180 }, land, cover, count)) continue
    const now = standsAt(s, land, placed, slot), more = now ? worth(shots, now, land, cover, count) : 0
    if (!now || !more) continue
    best = { across, placed: { ...placed, x: now.x, z: now.z } }
    count = more
    if (count === 2 * shots.length) break
  }
  return best
}

/** A herd as one: on the other side of the falls if its deer in the picture
 * is there, and with whoever stood near that one still beside it. */
function follow({ ground }: Land, herd: PlacedHerd, slot: number, { across, placed }: { across: boolean, placed: PlacedDeer }, near: number) {
  const sides = herd.map((deer) => deer && across ? { ...deer, x: 2 * middle - deer.x, heading: -deer.heading } : deer), { x, z } = sides[slot]!
  return writeDeer(sides.map((deer, i) => {
    if (i === slot || !deer || Math.hypot(deer.x - x, deer.z - z) > near) return i === slot ? placed : deer
    const beside = { ...deer, x: deer.x + placed.x - x, z: deer.z + placed.z - z }, y = ground(beside.x, beside.z)
    return y > -.4 && y < highest ? beside : deer
  }))
}

/** Whoever is to walk and has no room for it goes to the nearest place in the wide picture that has. */
function letWalk(s: Settings, land: Land, terrain: Terrain, wide: Shot) {
  const fits = (x: number, z: number) => land.ground(x, z) < highest && inside(wide, [x, land.ground(x, z) + .6, z])
  const slots = readDeer(s.deer), herd = herdOf(s, terrain)
  for (const [slot, deer] of slots.entries()) if (deer?.stance === 'Walking' && !herd.find((one) => one.slot === slot)?.route.length) {
    slots[slot] = strollFrom(s, land, deer, slot, herd.filter((one) => one.slot !== slot), fits) ?? deer
  }
  return writeDeer(slots)
}

/** The herd of these settings, brought to where the opening picture of the
 * scene shows one of its deer whole on both shapes, or on one if no ground
 * is in the other. The first deer comes first. */
export function herdInView(s: Settings, terrain: Terrain) {
  const land = landOf(s, terrain), cover = coverOf(s, terrain, land), shots = openingShots(s, terrain)
  /** The best that each picture shows. */
  const shown = (deer: string) => {
    const there = herdOf({ ...s, deer }, terrain)
    return shots.map((shot) => Math.max(0, ...there.map((one) => worth([shot], one, land, cover, 0))))
  }
  const total = (views: readonly number[]) => views.reduce((sum, view) => sum + view, 0)
  let best = s.deer, views = shown(best)
  for (const slot of readDeer(s.deer).keys()) {
    // One deer can be in one picture and another in the other.
    const herd = readDeer(best), deer = herd[slot], empty = shots.filter((_, i) => views[i]! < 2)
    if (!deer || deer.stance === 'Walking' || !empty.length) continue
    const place = bestPlace(s, land, cover, empty, deer, slot, 0)
    // Its company can be in its way there.
    if (place) for (const near of [company, 0]) {
      const text = follow(land, herd, slot, place, near), now = shown(text)
      if (total(now) > total(views)) { best = text; views = now }
    }
  }
  const walking = letWalk({ ...s, deer: best }, land, terrain, shots.at(-1)!)
  return total(shown(walking)) < total(views) ? best : walking
}

const sameDeer = (a: string, b: string) => {
  const others = readDeer(b)
  return readDeer(a).every((deer, i) => deer?.role === others[i]?.role && deer?.stance === others[i]?.stance)
}
/** Ready-made looks as a scene knows them: the same deer make the same look,
 * wherever they stand. */
export const looksOf = (looks: Readonly<Record<string, Partial<Settings>>>, { deer }: Settings) =>
  Object.fromEntries(Object.entries(looks).map(([name, look]) => [name, look.deer && sameDeer(look.deer, deer) ? { ...look, deer } : look]))
