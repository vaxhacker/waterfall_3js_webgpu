import type { Deer, Land } from '../../../renderer/objects/deer/deer-sites'
import { rigOf } from '../../../renderer/objects/deer/deer-rig'
import { treeTrunks } from '../../../renderer/plants/tree-trunks'
import { bendSpace, type Point } from '../../../simulation/plants/palms/bent-space'
import { CameraRig } from '../../../simulation/camera/camera'
import { PIT } from '../../../simulation/fire/hearth'
import { outlet } from '../../../simulation/land/rocks/rock-contact'
import type { Settings } from '../../../simulation/settings/settings'
import type { Terrain } from '../../../simulation/land/terrain/terrain'

/** Shapes of picture, width over height: a phone held upright, a tablet and a computer. */
export const screens = { phone: 390 / 844, tablet: 4 / 3, computer: 1440 / 900 } as const
/** Upright windows come in all shapes. Their places are judged in steps this wide. */
export const shapeStep = .01
/** The shape that places are judged in for a window of this size, which shows all of it. */
export function screenOf(width: number, height: number): number {
  const shape = width / height, wide = [screens.computer, screens.tablet].find((aspect) => aspect <= shape + .02)
  return wide ?? screens.phone + shapeStep * Math.floor((shape - screens.phone) / shapeStep + .01)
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
export const inPicture = (shot: Shot, point: Point) => project(shot, shot.bend(point))
function project({ vp: { elements: e } }: Shot, [x, y, z]: Point) {
  const w = e[3] * x + e[7] * y + e[11] * z + e[15]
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
/** Whether something hangs or stands at a point. */
export type Cover = (x: number, y: number, z: number) => boolean
/** Where plants, spray, ground fog and the crowns of palms hide what is behind them, in the amounts of now. Plants are many, so it goes in steps. */
export function* coverOf(s: Settings, terrain: Terrain, { ground, water, splash: { left, right, front } }: Land): Generator<undefined, Cover> {
  const tops = new Float32Array(terrain.heights.length).fill(-Infinity), { spacing } = terrain, spray = Math.min(1.5, s.spray / 60)
  if (s.foliage) for (const [i, { x, z, top, wide, kind, from }] of (terrain.plants ?? []).entries()) if (from < (kind === 'foreground' ? s.foreground : s[kind] / 100)) {
    if (i % 32 === 0) yield
    const hemp = kind === 'hemp', reach = .9 * wide * (hemp ? s.hempLeaf : 1), foot = terrain.at(x, z), height = (top - foot) * (hemp ? s.hempHeight : 1)
    for (let i = -reach; i <= reach; i += spacing) for (let j = -reach; j <= reach; j += spacing) if (i * i + j * j <= reach * reach) {
      const cell = terrain.cell(x + i, z + j)
      if (cell >= 0 && tops[cell]! < foot + height) tops[cell] = foot + height
    }
  }
  // A crown hangs in the air: what stands under it shows.
  const from = new Float32Array(tops.length).fill(Infinity), to = new Float32Array(tops.length).fill(-Infinity)
  for (const { palm } of treeTrunks(s, terrain)) if (palm) {
    const { x, y, z, height, lean: [across, along] } = palm, reach = 1.2
    for (let i = -reach; i <= reach; i += spacing) for (let j = -reach; j <= reach; j += spacing) if (i * i + j * j <= reach * reach) {
      const cell = terrain.cell(x + across * height + i, z + along * height + j)
      if (cell >= 0) [from[cell], to[cell]] = [Math.min(from[cell]!, y + height - .6), Math.max(to[cell]!, y + height + .5)]
    }
  }
  const wide = .25 * s.pineHeight * s.pineWidth
  for (const { x, z, pine } of treeTrunks(s, terrain)) if (pine) {
    const foot = terrain.at(x, z)
    for (let i = -wide; i <= wide; i += spacing) for (let j = -wide; j <= wide; j += spacing) {
      const cell = terrain.cell(x + i, z + j), top = foot + s.pineHeight * (1 - Math.hypot(i, j) / wide)
      if (cell >= 0 && tops[cell]! < top && top > foot) tops[cell] = top
    }
  }
  const fog = s.groundFog * s.fogOpacity > 20 ? water + 2.2 * s.fogHeight : -Infinity
  return (x, y, z) => {
    const cell = terrain.cell(x, z)
    return y < tops[cell]! || (y > from[cell]! && y < to[cell]!) || (y < spray && x > left - drift && x < right + drift && z < front + drift) ||
      (y < fog && Math.hypot(x - s.fogX, z - s.fogZ) < .8 * s.fogRadius && ground(x, z) < water + .4)
  }
}

/** Whether a building may stand before a thing, which is `wide` to each side. The
 * land knows where the columns are and not how high, so nobody stands behind
 * any. Down by the water it is only the steps of the bank. */
export const screened = ({ camera: { position: eye } }: Shot, { x, y, z }: Pick<Deer, 'x' | 'y' | 'z'>, wide: number, { built }: Land) => y > 1.2 && [-wide, 0, wide].some((aside) => {
  const dx = eye.x - x - aside, dz = eye.z - z, far = Math.hypot(dx, dz)
  for (let gone = 0; gone < far; gone += .15) if (built(x + aside + dx * gone / far, z + dz * gone / far)) return true
  return false
})

/** Whether no more than a leaf or a little spray is in front of a point. */
export function bare({ camera: { position: eye } }: Shot, [x, y, z]: Point, cover: Cover) {
  const far = Math.hypot(eye.x - x, eye.z - z), step = .1
  let hidden = 0
  for (let gone = .3; gone < far && hidden < .15; gone += step) {
    const t = gone / far
    if (cover(x + (eye.x - x) * t, y + (eye.y - y) * t, z + (eye.z - z) * t)) hidden += step
  }
  return hidden < .15
}

/** Where something is in a picture, from -1 to 1 across and up. */
export interface Frame { left: number; right: number; bottom: number; top: number }

export type Standing = Pick<Deer, 'x' | 'y' | 'z' | 'size' | 'animal' | 'heading' | 'stance' | 'footing'>
/** How high the back of a deer is over its feet, in meters. */
export const tallOf = ({ size, animal }: Pick<Deer, 'size' | 'animal'>) => size * rigOf(animal).at.bladeL[1]
/** As in deerRide: the whole animal rides the ground under its middle.
 * Only the lower legs reach toward the ground under each hoof. */
function ride(shot: Shot, deer: Standing) {
  const { x, y, z, stance } = deer, [bx, by, bz] = shot.bend([x, y, z]), tall = tallOf(deer)
  return (point: Point) => {
    const [px, py, pz] = point, up = (py - y) / tall
    const body: Point = [px + (bx - x), py + (by - y), pz + (bz - z)]
    if (up >= .6 || stance === 'Lying down') return project(shot, body)
    const foot = shot.bend(point), t = Math.max(0, (up - .06) / .54), mix = t * t * (3 - 2 * t)
    return project(shot, [foot[0] + mix * (body[0] - foot[0]), foot[1] + mix * (body[1] - foot[1]), foot[2] + mix * (body[2] - foot[2])])
  }
}
/** Near an edge the centre line alone is not enough. Check both sides of
 * the rump, muzzle and full-grown rack in heights at the withers. Keep the
 * same room when the antlers are shed or the deer is perfectly still. */
export function fitsFrame(shot: Shot, deer: Standing) {
  const { x, y, z, heading, animal: { kind, role }, stance } = deer
  const tall = tallOf(deer), across = tall * Math.cos(heading), along = tall * Math.sin(heading), inView = ride(shot, deer)
  const fits = (at: Point, limit = .99) => {
    const point = inView(at)
    return point.ahead && Math.abs(point.x) <= limit && Math.abs(point.y) <= limit
  }
  const both = (fore: number, up: number, wide: number) => {
    for (const side of [-wide, wide]) {
      if (!fits([x + fore * along + side * across, y + up * tall, z + fore * across - side * along])) return false
    }
    return true
  }
  const low = stance === 'Lying down', down = stance === 'Drinking' || stance === 'Grazing'
  // On a slope a hoof can be well below the average height of the four.
  // Leave a little room beyond each hold for the tip of the hoof as it shifts.
  if (!low && deer.footing?.some(foot => !fits([foot.x, Math.max(0, foot.y), foot.z], .98))) return false
  if (low && (!both(-.5, 0, .22) || !both(.5, 0, .22))) return false
  if (!both(-.65, low ? .4 : .85, .16) || !both(low ? 1 : 1.2, down ? .15 : low ? .7 : 1, .1)) return false
  if (role !== 'male') return both(.85, topOf(deer), .24)
  const wide = kind === 'Red deer' ? .48 : kind === 'Fallow deer' ? .41 : .36
  return both(1.12, down ? .65 : low ? 1.2 : kind === 'White-tailed deer' ? 1.6 : 1.95, wide)
}
/** How high the head comes, in heights at the withers: a male with its antlers, and the others with their ears up. */
const topOf = ({ animal: { role }, stance }: Pick<Deer, 'animal' | 'stance'>) =>
  stance === 'Lying down' ? .95 : stance === 'Grazing' || stance === 'Drinking' ? 1.05 : role === 'male' ? 1.65 : 1.4
/** Points of a deer, from [fore, up] in heights at the withers. */
function pointsOf({ x, y, z, size, animal, heading }: Standing, at: readonly (readonly [fore: number, up: number])[]): Point[] {
  const tall = tallOf({ size, animal }), sin = Math.sin(heading), cos = Math.cos(heading)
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
function visible(shot: Shot, deer: Standing, land: Land) {
  const at = ride(shot, deer)
  return (point: Point) => {
    const { x, y, ahead } = at(point)
    return ahead && Math.abs(x) < edge && Math.abs(y) < edge && open(shot, [point[0], Math.max(.05, point[1]), point[2]], land)
  }
}
export const seenIn = (shot: Shot, deer: Standing, land: Land) => shownOf(deer, visible(shot, deer, land))
/** Whether a picture has all of a deer in it, from head to hoof. Water may cover its legs. */
export const isWhole = (shot: Shot, deer: Standing, land: Land) => fitsFrame(shot, deer) && outline(deer).every(visible(shot, deer, land))
/** How much of its head, back and trunk is clear of leaves and spray, from 0 to 1. */
export function clearIn(shot: Shot, deer: Standing, cover: Cover) {
  const points = pointsOf(deer, [[.85, 1.35], [.6, topOf(deer)], [.35, .9], [0, .75], [-.4, .85]])
  return points.filter((point) => bare(shot, point, cover)).length / points.length
}
/** The part of the picture a deer takes, from the water or the ground up. */
export function frameOf(shot: Shot, deer: Standing): Frame {
  const [rump, chest, back, head] = outline(deer), tall = tallOf(deer), top = deer.y + topOf(deer) * tall
  const at = ride(shot, deer), xs = [rump!, chest!, back!, head!].map((point) => at(point).x), foot = Math.max(deer.y, 0)
  return { left: Math.min(...xs), right: Math.max(...xs), bottom: Math.max(-1, at([deer.x, foot, deer.z]).y), top: at([deer.x, top, deer.z]).y }
}
/** The same part with room to spare on both sides, and for its head when it looks around. */
export function roomOf(shot: Shot, deer: Standing): Frame {
  const frame = frameOf(shot, deer), tall = tallOf(deer), [[x, y, z]] = pointsOf(deer, [[.4, 1]]) as [Point]
  const at = ride(shot, deer), xs = [-1.2, 1.2].map((turn) => at([x + .7 * tall * Math.sin(deer.heading + turn), y, z + .7 * tall * Math.cos(deer.heading + turn)]).x)
  const more = .25 * (frame.right - frame.left)
  return { ...frame, left: Math.min(frame.left, ...xs) - more, right: Math.max(frame.right, ...xs) + more }
}
/** How much of the height of the picture a deer has. */
export const heightIn = (shot: Shot, deer: Standing) => { const { top, bottom } = frameOf(shot, deer); return (top - bottom) / 2 }

/** The falls in a picture, from side to side and from the pool to the lip. */
export function fallsIn(shot: Shot, { splash: { left, right, front } }: Land): Frame {
  const [a, b] = [left, right].map((x) => inPicture(shot, [x, 0, front]).x).sort((a, b) => a - b) as [number, number], middle = (left + right) / 2
  return { left: a, right: b, bottom: inPicture(shot, [middle, 0, front]).y, top: inPicture(shot, [middle, 5, front]).y }
}
/** How much of one frame lies in another, from 0 to 1. */
export const within = (a: Frame, b: Frame) =>
  Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.top, b.top) - Math.max(a.bottom, b.bottom)) / ((a.right - a.left) * (a.top - a.bottom))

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
/** What lies behind a point of the opening picture, and how light it is, from 0 to 1. */
export function backdropOf({ camera: { position: eye } }: Shot, s: Settings, { ground, splash, water: level }: Land, lit: (point: Point) => boolean) {
  const [sky, light] = skies[s.sky], sun = light * Math.min(1.2, s.sunlight), falls = .45 + .3 * sky, water = .25 + .28 * sky
  const snow = s.weather === 'Snow' || s.weather === 'Blizzard' ? Math.min(1, s.snowCover / 60) * (.4 + .5 * sky) : 0
  return ([x, y, z]: Point): { what: 'falls' | 'water' | 'snow' | 'rock' | 'sky' | 'far'; tone: number } => {
    const far = Math.hypot(x - eye.x, y - eye.y, z - eye.z), [dx, dy, dz] = [(x - eye.x) / far, (y - eye.y) / far, (z - eye.z) / far]
    for (let gone = .5; gone < 30; gone += .25) {
      const px = x + dx * gone, py = y + dy * gone, pz = z + dz * gone, floor = ground(px, pz)
      if (py < 5 && pz < splash.front && pz > splash.front - 1.5 && px > splash.left + .2 + .06 * py && px < splash.right - .2 - .06 * py) return { what: 'falls', tone: falls }
      if (py < Math.max(level, floor)) return floor < level ? { what: 'water', tone: water } : snow ? { what: 'snow', tone: snow }
        : { what: 'rock', tone: .15 + (lit([px - .4 * dx, py - .4 * dy, pz - .4 * dz]) ? .18 * sun : 0) }
      if (py > 9) return { what: 'sky', tone: sky }
    }
    // Beyond the land the rock goes on.
    return dy > .2 ? { what: 'sky', tone: sky } : { what: 'far', tone: .15 }
  }
}
/** How much the glare of a low sun in misty air washes out in its direction, from 0 to 1. */
function glareOf({ camera: { position: eye } }: Shot, s: Settings) {
  const up = s.elevation * Math.PI / 180, turn = (180 - s.sun) * Math.PI / 180, bright = s.elevation > 1 ? .8 * Math.min(1, s.mist / 50) * Math.min(1, s.sunlight) : 0
  return ([x, y, z]: Point) => {
    const dx = x - eye.x, dy = y - eye.y, dz = z - eye.z, toSun = (dx * Math.cos(up) * Math.sin(turn) + dy * Math.sin(up) + dz * Math.cos(up) * Math.cos(turn)) / Math.hypot(dx, dy, dz)
    return toSun > 0 ? bright * toSun ** 8 : 0
  }
}
/** How well a deer stands out, from 0 to 1: how much lighter or darker it is
 * than what lies behind its back, neck and head. */
export function contrastOf(shot: Shot, deer: Standing, s: Settings, land: Land, lit: (point: Point) => boolean) {
  const points = pointsOf(deer, [[-.4, .8], [0, .8], [.35, .9], [.6, 1.15], [.75, topOf(deer) - .2]]), behind = backdropOf(shot, s, land, lit), glare = glareOf(shot, s)
  const glows = s.liquid === 'Magma' || s.liquid === 'Plasma', own = .2 + (lit(points[1]!) ? .16 * skies[s.sky][1] * Math.min(1.2, s.sunlight) : 0)
  return points.reduce((sum, point) => {
    const { what, tone } = behind(point), against = Math.min(1, Math.abs(tone - own) / .3)
    // Rock comes in every shade, and a brown one hides a deer in any light. Lava is a net
    // of black crust and bright cracks, and hides a deer nearly as well.
    return sum + (1 - glare(point)) * (what === 'far' ? .2 : what === 'rock' ? Math.min(.45, against) : glows && (what === 'falls' || what === 'water') ? .5 : against)
  }, 0) / points.length
}
