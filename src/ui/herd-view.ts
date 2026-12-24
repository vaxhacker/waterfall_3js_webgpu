import { herdOf, landOf, seedOf, settle, standsAt, strollFrom, type Deer, type Land } from '../gpu/deer-sites'
import { rigOf } from '../gpu/deer-rig'
import { bendSpace, type Point } from '../sim/bent-space'
import { CameraRig } from '../sim/camera'
import { PIT } from '../sim/hearth'
import { outlet } from '../sim/rock-contact'
import { readDeer, writeDeer, type PlacedDeer } from '../sim/placed-deer'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'

/** The picture somebody looks at: width over height, and the part of its width
 * that no window covers, from -1 at the left to 1 at the right. */
export interface Screen { aspect: number; free: readonly [from: number, to: number] }
/** A phone held upright, and a computer with HUSH open on the right. */
export const screens = { phone: { aspect: 390 / 844, free: [-1, 1] }, computer: { aspect: 1440 / 900, free: [-1, -1 / 3] } } as const satisfies Record<string, Screen>
/** The screen of now, with a window somewhere on it. One that leaves less than
 * a fifth free at either side is closed or folded to see the picture. */
export function screenBeside({ left, right }: Pick<DOMRect, 'left' | 'right'>, width: number, height: number): Screen {
  const before = left / width, after = 1 - right / width
  return { aspect: width / height, free: Math.max(before, after) < .2 ? [-1, 1] : before > after ? [-1, 2 * before - 1] : [1 - 2 * after, 1] }
}
/** How close to the edge of the picture a whole deer or tree comes. */
const edge = .95
/** `bend` moves a point as scenes that bend space do. */
export interface Shot extends Pick<CameraRig, 'vp' | 'camera'> { bend: (point: Point) => Point }

/** The picture a scene opens with. */
export function openingShot(s: Settings, terrain: Terrain, aspect: number): Shot {
  const rig = new CameraRig()
  rig.frame(s)
  rig.arrival = s.settle
  rig.reducedMotion = true
  rig.update(aspect, s.fov, 0, s, terrain)
  return { vp: rig.vp, camera: rig.camera, bend: (point) => bendSpace(s, point) }
}
/** Where a point is in the picture, from -1 to 1 across and up. */
export function inPicture({ vp: { elements: e }, bend }: Shot, point: Point) {
  const [x, y, z] = bend(point), w = e[3] * x + e[7] * y + e[11] * z + e[15]
  return { x: (e[0] * x + e[4] * y + e[8] * z + e[12]) / w, y: (e[1] * x + e[5] * y + e[9] * z + e[13]) / w, ahead: w > 0 }
}
/** Whether a point is in the picture. */
export const inside = (shot: Shot, point: Point) => {
  const { x, y, ahead } = inPicture(shot, point)
  return ahead && Math.abs(x) < edge && Math.abs(y) < edge
}
/** Nothing of the ground, nothing solid on it and no falling water is in between. */
export function open({ camera: { position: eye } }: Shot, [x, y, z]: Point, { ground, clear, splash }: Land) {
  const far = Math.hypot(eye.x - x, eye.z - z)
  for (let gone = .5; gone < far; gone += .2) {
    const t = gone / far, px = x + (eye.x - x) * t, py = y + (eye.y - y) * t, pz = z + (eye.z - z) * t, over = py - ground(px, pz)
    if (over < 0 || (over < 2.4 && !clear(px, pz, 0))) return false
    if (py < outlet.brink && pz < splash.front && px > splash.left - .3 && px < splash.right + .3) return false
  }
  return true
}
/** How far the spray drifts from the foot of the falls, in meters. */
const drift = .9
/** How high plants and spray stand over each cell of the ground, in the amounts of now. */
export function coverOf(s: Settings, terrain: Terrain, { splash: { left, right, front } }: Land) {
  const tops = new Map<number, number>(), { spacing } = terrain, spray = Math.min(1.5, s.spray / 60)
  if (s.foliage) for (const { x, z, top, wide, kind, from } of terrain.plants ?? []) if (from < (kind === 'foreground' ? s.foreground : s[kind] / 100)) {
    const hemp = kind === 'hemp', reach = .9 * wide * (hemp ? s.hempLeaf : 1), ground = terrain.at(x, z), height = (top - ground) * (hemp ? s.hempHeight : 1)
    for (let i = -reach; i <= reach; i += spacing) for (let j = -reach; j <= reach; j += spacing) if (i * i + j * j <= reach * reach) {
      const cell = terrain.cell(x + i, z + j)
      tops.set(cell, Math.max(ground + height, tops.get(cell) ?? -Infinity))
    }
  }
  return (x: number, z: number) => Math.max(tops.get(terrain.cell(x, z)) ?? -Infinity,
    x > left - drift && x < right + drift && z < front + drift ? spray : -Infinity)
}

/** Whether no more than a leaf or a little spray is in front of a point. */
export function bare({ camera: { position: eye } }: Shot, [x, y, z]: Point, cover: ReturnType<typeof coverOf>) {
  const far = Math.hypot(eye.x - x, eye.z - z), step = .1
  let hidden = 0
  for (let gone = .3; gone < far && hidden < .15; gone += step) {
    const t = gone / far
    if (cover(x + (eye.x - x) * t, z + (eye.z - z) * t) > y + (eye.y - y) * t) hidden += step
  }
  return hidden < .15
}

type Standing = Pick<Deer, 'x' | 'y' | 'z' | 'size' | 'animal' | 'heading' | 'stance'>
/** How high the head comes, in heights at the withers: a male with its antlers, and the others with their ears up. */
const topOf = ({ animal: { role }, stance }: Pick<Deer, 'animal' | 'stance'>) =>
  stance === 'Lying down' ? .95 : stance === 'Grazing' || stance === 'Drinking' ? 1.05 : role === 'male' ? 1.65 : 1.4
/** Points of a deer, from [fore, up] in heights at the withers. */
function pointsOf({ x, y, z, size, animal, heading }: Standing, at: readonly (readonly [fore: number, up: number])[]): Point[] {
  const tall = size * rigOf(animal).at.bladeL[1], sin = Math.sin(heading), cos = Math.cos(heading)
  return at.map(([fore, up]) => [x + fore * tall * sin, y + up * tall, z + fore * tall * cos])
}
/** From rump to nose and from the hooves to the tips of the antlers. */
const outline = (deer: Standing) => pointsOf(deer, [[-.55, .1], [.4, .1], [-.55, 1.05], [.85, topOf(deer) + .1]])
/** Rump, belly, back, shoulder and the legs down to the hocks. */
const trunk = [[-.55, .8], [-.55, .4], [-.2, .9], [.1, .7], [.35, .9], [.4, .4]] as const
/** How much of a deer shows. Nothing without its head and the tips of its antlers. */
function shownOf(deer: Standing, shows: (point: Point) => boolean) {
  const water = ([x, y, z]: Point): Point => [x, Math.max(.05, y), z], head = pointsOf(deer, [[.85, 1.35], [.6, 1.15], [.6, topOf(deer)]])
  return head.every((point) => shows(water(point))) ? pointsOf(deer, trunk).filter((point) => shows(water(point))).length / trunk.length : 0
}
/** How much of a deer a picture shows, from 0 to 1. */
export const seenIn = (shot: Shot, deer: Standing, land: Land) => shownOf(deer, (point) => inside(shot, point) && open(shot, point, land))
/** Whether a picture has all of a deer in it, from head to hoof. Water may cover its legs. */
export const isWhole = (shot: Shot, deer: Standing, land: Land) => outline(deer).every(([x, y, z]) => inside(shot, [x, y, z]) && open(shot, [x, Math.max(.05, y), z], land))
/** How much of its head, back and trunk is clear of leaves and spray, from 0 to 1. */
export function clearIn(shot: Shot, deer: Standing, cover: ReturnType<typeof coverOf>) {
  const points = pointsOf(deer, [[.85, 1.35], [.6, topOf(deer)], [.35, .9], [0, .75], [-.4, .85]])
  return points.filter((point) => bare(shot, point, cover)).length / points.length
}
/** The part of the picture a deer takes, from the water or the ground up. */
export function frameOf(shot: Shot, deer: Standing) {
  const [rump, chest, back, head] = outline(deer), tall = deer.size * rigOf(deer.animal).at.bladeL[1], top = deer.y + topOf(deer) * tall
  const xs = [rump!, chest!, back!, head!].map((point) => inPicture(shot, point).x), foot = Math.max(deer.y, deer.y < 0 ? 0 : -Infinity)
  return { left: Math.min(...xs), right: Math.max(...xs), bottom: Math.max(-1, inPicture(shot, [deer.x, foot, deer.z]).y), top: inPicture(shot, [deer.x, top, deer.z]).y }
}
type Frame = ReturnType<typeof frameOf>
/** How much of the height of the picture a deer has. */
export const heightIn = (shot: Shot, deer: Standing) => { const { top, bottom } = frameOf(shot, deer); return (top - bottom) / 2 }

/** The middle of the falls in a picture, where no deer belongs. */
function fallsIn(shot: Shot, { splash: { left, right, front } }: Land, lip: number): Frame {
  const [a, b] = [left, right].map((x) => inPicture(shot, [x, 0, front]).x).sort((a, b) => a - b) as [number, number], quarter = (b - a) / 4
  return { left: a + quarter, right: b - quarter, bottom: inPicture(shot, [(left + right) / 2, 0, front]).y, top: inPicture(shot, [(left + right) / 2, lip, front]).y }
}
const meets = (a: Frame, b: Frame) => a.left < b.right && a.right > b.left && a.bottom < b.top && a.top > b.bottom

/** The ways to the sun and to whatever lights a place by night. */
export function lightOf(s: Settings, { ground }: Land) {
  const up = s.elevation * Math.PI / 180, turn = (180 - s.sun) * Math.PI / 180, sun: Point = [Math.cos(up) * Math.sin(turn), Math.sin(up), Math.cos(up) * Math.cos(turn)]
  return ([x, y, z]: Point) => {
    if (s.fire && Math.hypot(x - PIT.x, z - PIT.z) < 4) return true
    if (s.elevation <= 1) return false
    for (let gone = .3; gone < 16; gone += .3) {
      const h = y + sun[1] * gone
      if (h > 9) return true
      if (h < ground(x + sun[0] * gone, z + sun[2] * gone)) return false
    }
    return true
  }
}
/** How bright the open sky is behind a deer, and how strong the light that comes from it. */
const skies: Record<Settings['sky'], readonly [sky: number, light: number]> = { Sunlight: [.85, 1], Sunset: [.7, .8], Moonlight: [.12, .3], Nebula: [.15, .3] }
/** How well a deer stands out, from 0 to 1: how much lighter or darker it is
 * than what lies behind its back, neck and head. All tones run from 0 to 1. */
export function contrastOf({ camera: { position: eye } }: Shot, deer: Standing, s: Settings, { ground, splash, water: level }: Land, lit: (point: Point) => boolean) {
  const points = pointsOf(deer, [[-.4, .8], [0, .8], [.35, .9], [.6, 1.15], [.75, topOf(deer) - .2]]), [sky, light] = skies[s.sky], sun = light * Math.min(1.2, s.sunlight)
  const glows = s.liquid === 'Magma' || s.liquid === 'Plasma', own = .2 + (lit(points[1]!) ? .16 * sun : 0)
  const falls = .45 + .3 * sky, water = .25 + .28 * sky, snow = s.weather === 'Snow' || s.weather === 'Blizzard' ? Math.min(1, s.snowCover / 60) * (.4 + .5 * sky) : 0
  const against = (tone: number) => Math.min(1, Math.abs(tone - own) / .3)
  /** Lava is a net of black crust and bright cracks, and hides a deer nearly as well as rock. */
  const liquid = (tone: number) => glows ? .5 : against(tone)
  const behind = ([x, y, z]: Point) => {
    const far = Math.hypot(x - eye.x, y - eye.y, z - eye.z), [dx, dy, dz] = [(x - eye.x) / far, (y - eye.y) / far, (z - eye.z) / far]
    for (let gone = .5; gone < 30; gone += .25) {
      const px = x + dx * gone, py = y + dy * gone, pz = z + dz * gone, floor = ground(px, pz)
      if (py < 5 && pz < splash.front && pz > splash.front - 1.5 && px > splash.left + .2 + .06 * py && px < splash.right - .2 - .06 * py) return liquid(falls)
      // Rock comes in every shade, and a brown one hides a deer in any light.
      if (py < Math.max(level, floor)) return floor < level ? liquid(water) : snow ? against(snow) : Math.min(.45, against(.15 + (lit([px - .4 * dx, py - .4 * dy, pz - .4 * dz]) ? .18 * sun : 0)))
      if (py > 9) return against(sky)
    }
    // Beyond the land the rock goes on.
    return dy > .2 ? against(sky) : .2
  }
  return points.reduce((sum, point) => sum + behind(point), 0) / points.length
}

/** From the side, and a little toward the viewer. */
const turns = [1.45, -1.45, 1.05, -1.05, .8, -.8] as const
/** The banks end here. A deer stands higher up only where they have no good place. */
const highest = 2.6
/** A place for every 30 cm of the ground that scenes open with. */
const places = Array.from({ length: 74 * 61 }, (_, i) => ({ x: -11 + .3 * (i % 74), z: -4 + .3 * Math.floor(i / 74) }))
/** A narrow ledge can lie between two of them. */
const between = [[.15, 0], [0, .15], [.15, .15]].flatMap(([dx, dz]) => places.map(({ x, z }) => ({ x: x + dx!, z: z + dz! })))
/** The edge of the land above, beside the falls, where a deer stands against the sky. */
const above = Array.from({ length: 74 * 34 }, (_, i) => ({ x: -11 + .3 * (i % 74), z: -9 + .3 * Math.floor(i / 74) }))
/** What a place is worth from which on no other is asked for. */
const good = .2
/** How large the first deer of a look should be in the picture, and what is large enough. */
const goal = 1 / 8, plenty = 1 / 4
const grows = (height: number) => height < goal ? (height / goal) ** 2.5 : 1 + .35 * Math.min(1, (height - goal) / (plenty - goal)) - 2 * Math.max(0, height - .42)
/** How much more a place for the first deer counts at most because the other screen shows it too. */
const both = .2

/** A place as a scene keeps it, which rounds it a little, and the deer that
 * stands exactly there. Nothing where a narrow spot does not bear that. */
function hold(s: Settings, land: Land, wish: PlacedDeer, slot: number) {
  let [placed] = readDeer(writeDeer([wish]))
  for (let step = 0; placed && step < 4; step++) {
    const deer = standsAt(s, land, placed, slot)
    if (!deer) return
    if (Math.hypot(deer.x - placed.x, deer.z - placed.z) < 1e-6) return { placed, deer }
    placed = readDeer(writeDeer([{ ...placed, x: deer.x, z: deer.z }]))[0]
  }
}

/** What a picture asks of a place, for one scene. */
class Lookout {
  readonly shot: Shot
  private readonly falls: Frame
  constructor(private readonly s: Settings, private readonly land: Land, private readonly cover: ReturnType<typeof coverOf>, private readonly lit: (point: Point) => boolean, terrain: Terrain, private readonly screen: Screen) {
    this.shot = openingShot(s, terrain, screen.aspect)
    this.falls = fallsIn(this.shot, land, 5)
  }
  /** What a deer is worth at most, by its size and its place in the picture alone. */
  private most(deer: Standing) {
    const { shot, screen: { free: [from, to] } } = this, share = shownOf(deer, (point) => inside(shot, point))
    if (!share) return 0
    const frame = frameOf(shot, deer), middle = (frame.left + frame.right) / 2, wide = frame.right - frame.left
    // Behind the window nobody sees it, and before the falls it is in the way.
    const behind = Math.min(1, (Math.max(0, frame.right - to) + Math.max(0, from - frame.left)) / wide)
    return grows((frame.top - frame.bottom) / 2) * share ** 2 * this.side(deer) * (1 - .6 * behind) * (meets(frame, this.falls) ? .3 : 1) * (1 - Math.max(0, Math.abs(middle) - .75))
  }
  /** From the side a deer is a deer. A little toward the viewer is as good, and away from the viewer is not. */
  private side({ x, z, heading }: Standing) {
    const { position: eye } = this.shot.camera, toward = Math.cos(heading - Math.atan2(eye.x - x, eye.z - z))
    return toward > 0 ? 1 - .7 * Math.max(0, toward - .5) : 1 + .9 * toward
  }
  /** What a deer is worth here: large, from the side, in the open and against another tone.
   * Nothing if that is no more than `least`, which saves most of the work. */
  worth(deer: Standing, least = 0) {
    const { shot, s, land, cover, lit } = this, most = this.most(deer), framed = most > least && shownOf(deer, (point) => inside(shot, point))
    if (!framed) return 0
    const open = most * (seenIn(shot, deer, land) / framed) ** 2
    if (open <= least) return 0
    const clear = open * (.1 + .9 * clearIn(shot, deer, cover) ** 2)
    if (clear <= least) return 0
    const worth = clear * (.1 + .9 * Math.min(1, contrastOf(shot, deer, s, land, lit) / .7) ** 1.5)
    return worth > least ? worth : 0
  }
  /** The best place for a deer in this picture, however poor it is. `also` is what it counts on the other screen. */
  find(placed: PlacedDeer, slot: number, others?: readonly Standing[], also?: (deer: Standing) => number) {
    let best: ReturnType<typeof this.among>
    for (const all of [places, between, above]) {
      const own = this.among(all, placed, slot, others, also)
      if (own && own.count > (best?.count ?? 0)) best = own
      if (best && best.count > good) break
    }
    return best
  }
  private among(all: typeof places, placed: PlacedDeer, slot: number, others: readonly Standing[] = [], also: (deer: Standing) => number = () => 0) {
    const { s, land, shot: { camera: { position: eye } } } = this, body = { animal: { kind: s.deerKind, role: placed.role }, stance: placed.stance, size: s.deerSize * (.96 + .08 * seedOf(slot)) }
    const tall = body.size * rigOf(body.animal).at.bladeL[1]
    const wishes = all.flatMap(({ x, z }) => {
      const y = land.ground(x, z), view = Math.atan2(eye.x - x, eye.z - z)
      if (y > highest !== (all === above) || y < land.water + (land.wades ? -land.wades * tall : .03)) return []
      const middle = inPicture(this.shot, [x, y + .8 * tall, z])
      if (!middle.ahead || Math.max(Math.abs(middle.x), Math.abs(middle.y)) > 1.4) return []
      return turns.map((turn) => {
        const deer = { ...body, x, y, z, heading: view + turn }
        return { deer, most: this.most(deer) }
      })
    }).filter(({ most }) => most > 0).sort((a, b) => b.most - a.most)
    let best: { placed: PlacedDeer, deer: Deer, count: number } | undefined, count = 0
    for (const { deer, most } of wishes) {
      if (most * (1 + both) <= count) break
      if (others.some((other) => Math.hypot(other.x - deer.x, other.z - deer.z) < 1.2 * tall) || !this.worth(deer, count / (1 + both))) continue
      const wish = { ...placed, x: deer.x, z: deer.z, heading: deer.heading * 180 / Math.PI }, there = hold(s, land, wish, slot), worth = there ? this.worth(there.deer) * (1 + both * Math.min(1, also(there.deer))) : 0
      if (!there || worth <= count) continue
      count = worth
      best = { ...there, count }
    }
    return best
  }
  /** Whether the outline of another one runs into that of a deer. */
  touches(other: Standing, deer: Standing) {
    const { left, right, bottom, top } = frameOf(this.shot, deer), gap = .15 * (right - left)
    return meets(frameOf(this.shot, other), { left: left - gap, right: right + gap, bottom, top })
  }
}
/** Whoever is this near to the first deer of a look stays with it. */
const company = 3.4

/** Whoever is to walk and has no room for it goes to the nearest place in the picture that has. */
function letWalk(s: Settings, land: Land, terrain: Terrain, shot: Shot, high: number) {
  const fits = (x: number, z: number) => land.ground(x, z) < high && inside(shot, [x, land.ground(x, z) + .6, z])
  const slots = readDeer(s.deer), herd = herdOf(s, terrain)
  for (const [slot, deer] of slots.entries()) if (deer?.stance === 'Walking' && !herd.find((one) => one.slot === slot)?.route.length) {
    slots[slot] = strollFrom(s, land, deer, slot, herd.filter((one) => one.slot !== slot), fits) ?? deer
  }
  return writeDeer(slots)
}

/** Places for whoever comes along: the one asked for, and then all around it. */
const around = [0, .7, 1.4, 2.2, 3, 4, 5.2].flatMap((far) => Array.from({ length: far ? 10 : 1 }, (_, i) => [far * Math.sin(i * Math.PI / 5), far * Math.cos(i * Math.PI / 5)] as const))

/** The herd of a look, brought to where the opening picture of the scene shows
 * it on this screen. The first deer gets the best place there is, and takes
 * along whoever stands near it. The next one that is grown comes into the picture
 * of the other screen, if that has none. Where this screen has no place for the
 * first, it stands in the picture of the other, and whoever fits here comes here.
 * No other deer touches the outline of the first, and beyond that they stay
 * where they are. */
export function herdInView(s: Settings, terrain: Terrain, screen: Screen = screens.computer) {
  const land = landOf(s, terrain), cover = coverOf(s, terrain, land), lit = lightOf(s, land), herd = readDeer(s.deer)
  const [here, there] = [screen, screen.aspect < 1 ? screens.computer : screens.phone].map((screen) => new Lookout(s, land, cover, lit, terrain, screen)) as [Lookout, Lookout]
  const lead = herd.findIndex(Boolean), first = herd[lead]
  if (!first) return s.deer
  const best = here.find(first, lead, undefined, (deer) => there.worth(deer)), main = best ?? there.find(first, lead)
  if (!main) return s.deer
  const high = Math.max(highest, main.deer.y + .8), turn = main.placed.heading - first.heading, sin = Math.sin(turn * Math.PI / 180), cos = Math.cos(turn * Math.PI / 180)
  const placed = [...herd], standing: Deer[] = [main.deer]
  placed[lead] = main.placed
  const put = (slot: number, own: { placed: PlacedDeer, deer: Deer }) => {
    placed[slot] = own.placed
    standing.push(own.deer)
  }
  const free = (deer: Deer) => !here.touches(deer, main.deer) && standing.every((other) => Math.hypot(other.x - deer.x, other.z - deer.z) > .8 * (deer.size + other.size))
  const other = best ? there : here
  let seen = other.worth(main.deer) > .4
  for (const [slot, deer] of herd.entries()) if (deer && slot !== lead) {
    const dx = deer.x - first.x, dz = deer.z - first.z, near = Math.hypot(dx, dz) < company
    if (!seen && (!best || (!near && deer.role !== 'fawn')) && (deer.stance === 'Standing' || deer.stance === 'Grazing')) {
      const own = other.find(deer, slot, standing)
      if (own && free(own.deer)) {
        put(slot, own)
        seen = true
        continue
      }
    }
    const beside = near ? { ...deer, x: main.deer.x + dx * cos + dz * sin, z: main.deer.z + dz * cos - dx * sin, heading: deer.heading + turn } : deer
    const place = (stance: PlacedDeer['stance']) => {
      for (const [x, z] of around) {
        const wish = { ...beside, stance, x: beside.x + x, z: beside.z + z }, own = land.ground(wish.x, wish.z) < high ? hold(s, land, wish, slot) : undefined
        if (!own || !free(own.deer)) continue
        if (stance === deer.stance) return own
        // It keeps its thirst, and drinks as soon as there is water in reach.
        const placed = { ...own.placed, stance: deer.stance }, there = settle(s, land, placed, slot, standing)
        if (there && free(there)) return { placed, deer: there }
      }
      return undefined
    }
    const own = place(deer.stance) ?? (deer.stance === 'Drinking' ? place('Grazing') : undefined)
    if (own) put(slot, own)
  }
  return letWalk({ ...s, deer: writeDeer(placed) }, land, terrain, here.shot, high)
}

const sameDeer = (a: string, b: string) => {
  const others = readDeer(b)
  return readDeer(a).every((deer, i) => deer?.role === others[i]?.role && deer?.stance === others[i]?.stance)
}
/** Ready-made looks as a scene knows them: the same deer make the same look,
 * wherever they stand. */
export const looksOf = (looks: Readonly<Record<string, Partial<Settings>>>, { deer }: Settings) =>
  Object.fromEntries(Object.entries(looks).map(([name, look]) => [name, look.deer && sameDeer(look.deer, deer) ? { ...look, deer } : look]))
