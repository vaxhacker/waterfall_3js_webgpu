import { landOf, standsAt, type Deer, type Land } from '@waterfallsim/studio/graphics/deer-sites'
import { treesOf } from '@waterfallsim/studio/graphics/christmas/sites'
import type { Point } from '@waterfallsim/studio/scene/bent-space'
import { readDeer, writeDeer, type DeerRole, type DeerStance, type PlacedDeer } from '@waterfallsim/studio/scene/placed-deer'
import { seatRocks } from '@waterfallsim/studio/scene/rock-seat'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import type { Place } from '@waterfallsim/studio/ui/chosen'
import { backdropOf, bare, clearIn, contrastOf, coverOf, fallsIn, fitsFrame, frameOf, heightIn, inPicture, isWhole, lightOf, openingShot, roomOf, screened, screens, seenIn, shapeStep, tallOf, type Cover, type Frame, type Shot, type Standing } from '@waterfallsim/studio/ui/herd-view'
import { alongWalk, apart, bankTop, deerTreeGap, framed, grade, grounds, mirrored, named, placesKey, reaches, spread, type Group, type Offer, type Site, type Spot } from '@waterfallsim/studio/ui/sites'

/** One deer of an arrangement. Where it stands counts from the first one, in
 * heights of a grown doe: toward the middle of the pool, and toward the viewer. */
interface Part {
  role: DeerRole
  stance: DeerStance
  inward: number
  near: number
  /** Degrees from the side view, toward the viewer. 0 looks across the pool, 180 away from it. */
  turn: number
  /** How far from there it may find its ground, in the same heights. */
  reach?: number
}
interface Arrangement {
  id: string
  /** The first one is who it is about. The next ones have to be there too, up to `core`. */
  parts: readonly Part[]
  core: number
  /** Stands on the edge above, against the sky. */
  high?: boolean
  /** The ones after these stand on the other bank, counted from the first of them. */
  here?: number
}
const part = (role: DeerRole, stance: DeerStance, inward = 0, near = 0, turn = 10, reach = 1): Part => ({ role, stance, inward, near, turn, reach })
export const arrangements: readonly Arrangement[] = [
  { id: 'Alone', core: 1, parts: [part('male', 'Standing')] },
  { id: 'With a fawn', core: 2, parts: [part('female', 'Standing'), part('fawn', 'Standing', -1.4, .5, 30), part('fawn', 'Grazing', -2.6, .1, 20)] },
  { id: 'Drinking', core: 2, parts: [part('male', 'Standing', 0, 0, 20), part('female', 'Drinking', 2.2, .8, 0, 2.6), part('fawn', 'Standing', -1.2, .9, 30)] },
  { id: 'Family', core: 3, parts: [part('female', 'Standing', 0, 0, 0), part('fawn', 'Standing', -1.3, .9, 35), part('female', 'Grazing', -2.7, -.7, 10, 1.3)] },
  { id: 'Resting', core: 2, parts: [part('female', 'Standing', 0, 0, 20), part('female', 'Lying down', -1.7, .9, 0, 1.6), part('fawn', 'Lying down', -.3, 1.8, 50, 1.6)] },
  { id: 'Grazing', core: 3, parts: [part('female', 'Standing', 0, 0, 0), part('female', 'Grazing', -2.1, -.7, 10, 1.3), part('female', 'Grazing', -4.2, .3, 5, 1.6), part('fawn', 'Grazing', -1.2, 1.1, 25)] },
  { id: 'On the edge', core: 1, high: true, parts: [part('male', 'Standing', 0, 0, 0), part('female', 'Grazing', -2.4, -.3, 0, 1.3)] },
  { id: 'Both banks', core: 3, here: 2, parts: [part('female', 'Standing'), part('fawn', 'Standing', -1.4, .5, 30), part('male', 'Standing', 0, 0, 0), part('female', 'Grazing', -2.3, .4, 10, 1.4)] },
]

/** Spots of one arrangement that do. */
const enough = 45, plenty = 66
/** The first deer of an arrangement takes this much of the height of the picture, or nearly, if the scene has any place for that. */
const large = 1 / 8
/** What a place needs, and the little that has to do in a scene without any such
 * place. `steep` is the ground along a deer: it could stand on more, but looks as
 * if it fell. */
const good = { points: enough - 5, steep: .35, clear: .75, whole: true, turns: [10, 28, 172] }
// A narrow bank can carry a buck facing slightly away from the camera,
// with its antlers toward the middle of the picture.
const fair: typeof good = { points: 22, steep: .6, clear: .5, whole: false, turns: [0, 10, 28, 45, -28, -45, 135, 152, 172, -135] }

/** A place as a scene keeps it, which rounds it a little, and the deer that
 * stands exactly there. Nothing where a narrow spot does not bear that. */
function hold(s: Settings, land: Land, wish: PlacedDeer, slot: number, others: readonly Deer[]) {
  let [placed] = readDeer(writeDeer([wish]))
  for (let step = 0; placed && step < 4; step++) {
    const deer = standsAt(s, land, placed, slot, others)
    if (!deer) return
    if (apart(deer, placed) < 1e-6) return { placed, deer }
    placed = readDeer(writeDeer([{ ...placed, x: deer.x, z: deer.z }]))[0]
  }
}
type Held = NonNullable<ReturnType<typeof hold>>
/** One that has its place in an arrangement, with its points. */
type Counted = Held & { count: number }

/** Ground occupied by trees and boulders. A pose can be changed before
 * the survey has found the first mark, so this check needs no camera. */
export function deerSpace(s: Settings, terrain: Terrain) {
  const trees = s.xmasTrees ? treesOf(s, terrain).map(({ x, z, radius }) => ({ x, z, radius })) : []
  const rocks = seatRocks(s)
  return (deer: Standing & Partial<Pick<Deer, 'route'>>) => {
    if (!trees.length && !rocks.length) return
    const tall = tallOf(deer)
    for (const at of alongWalk(deer)) {
      if (rocks.some(rock => apart(rock, at) < .6 * rock.size + .5 * tall)) return 'Too close together'
      if (trees.some(tree => apart(tree, at) < deerTreeGap(tree.radius, deer.size, tall))) return 'Too close together'
    }
    return
  }
}

/** What the opening picture of one scene makes of a deer. */
class DeerView {
  readonly land: Land
  readonly shot: Shot
  readonly falls: Frame
  /** The other kind of picture. A scene is often sent from one to the other. For places beside an upright picture it is that one. */
  private readonly other: Shot
  private readonly cover: Cover
  private readonly lit: ReturnType<typeof lightOf>
  private readonly space: ReturnType<typeof deerSpace>
  constructor(readonly s: Settings, terrain: Terrain, screen: number, land: Land, cover: Cover, readonly needs = good, private readonly upright?: number) {
    this.land = land
    this.shot = openingShot(s, terrain, screen)
    this.falls = fallsIn(this.shot, this.land)
    this.other = openingShot(s, terrain, upright ?? (screen < screens.tablet ? screens.computer : screens.phone))
    this.cover = cover
    this.lit = lightOf(s, this.land)
    this.space = deerSpace(s, terrain)
  }
  get middle() { const { left, right } = this.land.splash; return (left + right) / 2 }
  /** The direction to the viewer. */
  toward({ x, z }: Place) { const { position: eye } = this.shot.camera; return Math.atan2(eye.x - x, eye.z - z) }
  /** Toward the middle of the pool: 1 is to the right in the picture. */
  inward(at: Place) { return at.x < this.middle ? 1 : -1 }

  /** Points that a deer gets for its place in the picture alone, 72 at most. */
  plain(deer: Standing) {
    const { shot, falls } = this, frame = frameOf(shot, deer), { animal: { role }, stance } = deer
    const usual = (role === 'fawn' ? .55 : role === 'male' ? 1 : .88) * (stance === 'Standing' ? 1 : stance === 'Lying down' ? .6 : .72), high = (frame.top - frame.bottom) / 2 / usual
    const points = framed(frame, falls, Math.min(grade(high, .055, .115), grade(high, .42, .24)))
    if (!points) return 0
    // From the side a deer is a deer, and it looks into the picture with some room before its nose.
    const side = Math.abs(Math.sin(deer.heading - this.toward(deer))), right = Math.sin(deer.heading - this.toward(deer)) > 0
    const ahead = (right ? 1 - frame.right : 1 + frame.left) / (frame.right - frame.left), looksIn = right === this.inward(deer) > 0
    return points + 12 * grade(high, .07, .15) + 12 * grade(side, .4, .85) * grade(ahead, .2, 1.4) * (looksIn ? 1 : .6) + 5 * +this.mirror(deer)
  }
  private mirror(deer: Standing) { return mirrored(this.shot, this.land, deer.x, deer.y + .7 * tallOf(deer), deer.z) }
  /** All its points, about 100 for the best. Nothing where it is cut off, hidden, in the way or about to fall. */
  count(deer: Standing, least = 0) {
    const { shot, other, land, land: { ground }, s, needs } = this, plain = this.plain(deer), tall = tallOf(deer)
    if (!plain || plain + 34 <= least) return 0
    // An upright picture never shows half a deer.
    if (this.upright && reaches(roomOf(other, deer))) return 0
    if (this.space(deer) || screened(shot, deer, .6 * tall, land)) return 0
    const along = (fore: number) => ground(deer.x + fore * tall * Math.sin(deer.heading), deer.z + fore * tall * Math.cos(deer.heading))
    if (Math.abs(along(.42) - along(-.42)) > needs.steep * .84 * tall || !(needs.whole ? isWhole(shot, deer, land) : fitsFrame(shot, deer)) || seenIn(shot, deer, land) < .8) return 0
    const clear = clearIn(shot, deer, this.cover)
    if (clear < needs.clear) return 0
    // A deer that nobody makes out against its rock, or in the haze, loses more than a well-framed one gains.
    const contrast = contrastOf(shot, deer, s, land, this.lit)
    return plain + 40 * grade(contrast, .1, .65) - 14 - 25 * grade(contrast, .2, .08) + 7 * clear + (isWhole(other, deer, land) ? 3 : 0)
  }
  /** Whether the sky is behind its head. */
  against(deer: Standing) {
    const tall = tallOf(deer), head: Point = [deer.x + .5 * tall * Math.sin(deer.heading), deer.y + 1.2 * tall, deer.z + .5 * tall * Math.cos(deer.heading)]
    return backdropOf(this.shot, this.s, this.land, this.lit)(head).what === 'sky'
  }
  /** Whether both stay apart in the picture: no head behind another one, and no outlines that just touch. */
  clearOf(a: Standing, b: Standing) {
    const [one, two] = [frameOf(this.shot, a), frameOf(this.shot, b)], gap = Math.max(one.left - two.right, two.left - one.right) / Math.min(one.right - one.left, two.right - two.left)
    if (gap > .06) return true
    const above = Math.max(one.bottom - two.top, two.bottom - one.top) / Math.min(one.top - one.bottom, two.top - two.bottom)
    return above > 0 || (gap < -.05 && gap > -.25 && Math.abs(a.y - b.y) + Math.abs(apart(a, b)) > .8)
  }
  flaw = (deer: Standing, only?: 'space') => {
    const blocked = this.space(deer)
    if (blocked || only === 'space') return blocked
    const { shot, falls, land, needs } = this, frame = frameOf(shot, deer), quarter = (falls.right - falls.left) / 4
    if (frame.right > falls.left + 1.4 * quarter && frame.left < falls.right - 1.4 * quarter && frame.bottom < falls.top && frame.top > falls.bottom && deer.z < land.splash.front + 1) return 'It hides the falls here'
    const whole = (needs.whole ? isWhole(shot, deer, land) : fitsFrame(shot, deer)) && seenIn(shot, deer, land) >= .8
    return whole && (bare(shot, [deer.x, deer.y + tallOf(deer), deer.z], this.cover) || clearIn(shot, deer, this.cover) >= needs.clear) && !(this.upright && reaches(roomOf(this.other, deer))) ? undefined : 'Out of sight here'
  }
}

const degrees = 180 / Math.PI
/** Every spot of the land where a buck stands well, best first. */
function* spotsFor(view: DeerView, inset = false): Generator<undefined, (Spot & Held)[]> {
  const { s, needs, land: { ground, water, wades } } = view, body = { animal: { kind: s.deerKind, role: 'male' as const }, size: s.deerSize, stance: 'Standing' as const }
  const tall = tallOf(body), wishes: { deer: Standing, plain: number }[] = [], found: (Spot & Held)[] = []
  const turns = inset ? [16, -16, 48, -48] : needs.turns
  for (const [i, at] of grounds.entries()) {
    if (i % 24 === 0) yield
    const x = at.x + (inset ? .15 * view.inward(at) : 0), z = at.z, y = ground(x, z)
    if (y < water - (wades ? .3 * tall : -.03)) continue
    const point = inPicture(view.shot, [x, y + .8 * tall, z])
    if (!point.ahead || Math.max(Math.abs(point.x), Math.abs(point.y)) > .95) continue
    for (const turn of turns) {
      const deer = { ...body, x, y, z, heading: headingAt(view, { x, z }, turn) }, plain = view.plain(deer)
      if (plain > 24) wishes.push({ deer, plain })
    }
  }
  wishes.sort((a, b) => b.plain - a.plain)
  const stand = (deer: Standing): (Spot & Held) | undefined => {
    const held = hold(s, view.land, { role: 'male', stance: 'Standing', x: deer.x, z: deer.z, heading: turned(deer.heading) }, 0, [])
    return held && { ...held, x: held.deer.x, y: held.deer.y, z: held.deer.z, count: view.count(held.deer) }
  }
  for (const { deer } of wishes) {
    if (found.length >= (inset ? 3 : 160)) break
    if (found.some((other) => apart(other, deer) < .32)) continue
    yield
    // On a narrow bank the guessed footing can clip the rump even
    // though the saved position, a few centimetres away, is whole.
    if (!inset && view.count(deer) < needs.points) continue
    yield
    const spot = stand(deer)
    if (spot && spot.count >= needs.points) found.push(spot)
  }
  found.sort((a, b) => b.count - a.count)
  // The best ones look around once more: the last step to an edge counts.
  for (const [n, { deer }] of found.slice(0, 12).entries()) for (const [across, along] of nearby) {
    yield
    const x = deer.x + across, z = deer.z + along, near = { ...deer, x, y: ground(x, z), z }
    if (view.count(near) <= found[n]!.count) continue
    const spot = stand(near)
    if (spot && spot.count > found[n]!.count) found[n] = spot
  }
  return found.sort((a, b) => b.count - a.count)
}
const turned = (heading: number) => ((heading * degrees) % 360 + 360) % 360
/** Radians: so far from the side view toward the viewer, looking across the pool. */
const headingAt = (view: DeerView, at: Place, turn: number) => view.toward(at) + view.inward(at) * (90 - turn) / degrees

const nearby = [[0, .15], [.15, 0], [-.15, 0], [0, -.15]] as const
/** Rings around a wish, the nearest first. */
const rings = [[0, 1], [.35, 6], [.7, 8], [1, 10]].flatMap(([far, count]) => Array.from({ length: count! }, (_, i) => [far! * Math.sin(2 * Math.PI * (i + .3) / count!), far! * Math.cos(2 * Math.PI * (i + .3) / count!)] as const))

/** Finds ground for one deer of an arrangement, near the place it should have. */
function* place(view: DeerView, { role, stance, inward, near, turn, reach = 1 }: Part, from: Place, slot: number, others: readonly Deer[]): Generator<undefined, Counted | undefined> {
  const { s, land } = view, tall = tallOf({ size: s.deerSize, animal: { kind: s.deerKind, role: 'female' } }), toward = view.toward(from), way = view.inward(from)
  const wish = { x: from.x + tall * (way * inward * Math.cos(toward) + near * Math.sin(toward)), z: from.z + tall * (-way * inward * Math.sin(toward) + near * Math.cos(toward)) }
  let best: Counted | undefined
  for (const [dx, dz] of rings) for (const more of [0, 25, -25]) {
    const at = { x: wish.x + reach * tall * dx, z: wish.z + reach * tall * dz }, heading = headingAt(view, at, turn + more)
    const rough: Standing = { ...at, y: land.ground(at.x, at.z), heading, stance, size: s.deerSize, animal: { kind: s.deerKind, role } }
    // Nobody belongs to the others from the top of a boulder.
    if (Math.abs(rough.y - land.ground(from.x, from.z)) > 1.1 * tall || view.plain(rough) < 20) continue
    yield
    const held = hold(s, land, { ...at, role, stance, heading: turned(heading) }, slot, others)
    if (!held || !others.every((other) => view.clearOf(held.deer, other))) continue
    const count = view.count(held.deer)
    if (count >= enough && count > (best?.count ?? 0)) best = { ...held, count }
    if (count >= plenty) return best
  }
  return best
}

/** The best way to put up an arrangement in this scene, if there is any. */
function* arrange(view: DeerView, { parts, core, high = false, here = parts.length }: Arrangement, spots: readonly (Spot & Held)[]): Generator<undefined, string | undefined> {
  const { middle } = view, banks = spots.filter(({ y }) => y <= bankTop), edge = spots.filter(({ y, deer }) => y > bankTop && view.against(deer))
  // The banks come first, unless they have nothing nearly as good as the edge.
  const fit = high ? edge : banks.length && banks[0]!.count > (edge[0]?.count ?? 0) - 12 ? banks : spots, most = parts.length > 1 ? 10 : 3
  const size = (spot: Held) => heightIn(view.shot, { ...spot.deer, animal: { ...spot.deer.animal, role: parts[0]!.role } })
  const near = spread([large, .95 * large].map((least) => fit.filter((spot) => size(spot) >= least)).find((some) => some.length) ?? [], .7, most, middle)
  let best: { text: string, count: number } | undefined
  for (const [n, lead] of [...near, ...spread(fit, .7, most, middle)].entries()) {
    if (best && n >= near.length) break
    const herd: Counted[] = []
    /** Whoever the others stand around: the first deer, and then the first one on the other bank. */
    let around: Place | undefined = lead
    for (const [i, one] of parts.entries()) {
      const others = herd.map(({ deer }) => deer), over = i === here ? banks.filter(({ x }) => x < middle !== lead.x < middle).slice(0, 6) : [around]
      let found: Counted | undefined
      if (!i && one.role === 'male') found = lead
      for (const from of over) found ??= yield* place(view, one, from, herd.length, others)
      if (found) herd.push(found)
      else if (i < core) break
      if (found && (!i || i === here)) around = found.deer
    }
    if (herd.length < core) continue
    const [main, ...rest] = herd.map(({ count }) => count) as [number, ...number[]]
    const count = rest.length ? .5 * main + .5 * rest.reduce((sum, one) => sum + one, 0) / rest.length + 1.5 * rest.length : main
    if (count > (best?.count ?? view.needs.points + 10)) best = { count, text: writeDeer(herd.map(({ placed }) => placed)) }
    if (count > 82) break
  }
  return best?.text
}

/** A small, even pass over both banks for the first paint. Check the exact
 * quantized foothold and the camera before exposing a mark. The full search
 * can refine the framing and build group layouts while the map is usable. */
export function firstPlaces(s: Settings, terrain: Terrain, screen: number): Offer<Standing> {
  const land = landOf(s, terrain)
  const cover = coverOf(s, terrain, land)
  let result = cover.next()
  while (!result.done) result = cover.next()
  const body = { animal: { kind: s.deerKind, role: 'male' as const }, size: s.deerSize, stance: 'Standing' as const }
  const space = 1.5 * tallOf(body)
  const spots: SpotWithHeading[] = []
  let view = new DeerView(s, terrain, screen, land, result.value)
  let aside = false
  for (let pass = 0; pass < (screen < screens.tablet ? 3 : 2); pass++) {
    if (pass === 1) view = new DeerView(s, terrain, screen, land, result.value, fair)
    if (pass === 2) {
      aside = true
      view = new DeerView(s, terrain, screens.computer, land, result.value, fair, screen + shapeStep)
    }
    // A stride across the columns avoids filling just one side of the map.
    for (let i = 0; i < 320 && spots.length < 8; i++) {
      const at = grounds[(i * 877 + 31) % grounds.length]!
      const { x, z } = at, y = land.ground(x, z)
      if (y < land.water - .3 * land.wades || spots.some(one => apart(one, at) < space)) continue
      const heading = headingAt(view, at, 10)
      if (view.plain({ ...body, x, y, z, heading }) <= 24) continue
      const placed = readDeer(writeDeer([{ x, z, role: 'male', stance: 'Standing', heading: turned(heading) }]))[0]!
      const deer = standsAt(s, land, placed, 0, [], 0)
      if (!deer) continue
      const count = view.count(deer)
      if (count >= view.needs.points && !view.flaw(deer)) spots.push({ x: deer.x, y: deer.y, z: deer.z, heading: placed.heading, count })
    }
    if (spots.length) break
  }
  return { sites: named(spots.sort((a, b) => b.count - a.count), land), groups: [], done: false, aside, flaw: view.flaw }
}
type SpotWithHeading = Spot & { heading: number }

export const deerKey = (s: Settings, terrain: Terrain, screen: number) =>
  ['deer', s.deerKind, s.deerSize, s.xmasTrees, s.xmasTrees && s.xmasKind, s.xmasTrees && s.xmasWidth, placesKey(s, terrain, screen)].join()
function* placesOn(s: Settings, terrain: Terrain, screen: number, needs: typeof good, upright?: number): Generator<Offer<Standing> | undefined, Offer<Standing>> {
  const ground = landOf(s, terrain)
  yield
  const view = new DeerView(s, terrain, screen, ground, yield* coverOf(s, terrain, ground), needs, upright), { land, middle, flaw } = view, aside = !!upright
  yield
  let spots = yield* spotsFor(view)
  // Before asking someone to turn a phone, try halfway between columns
  // of the usual grid with a few more directions to face.
  if (!spots.length && screen < 1 && needs === fair) spots = yield* spotsFor(view, true)
  const tall = tallOf({ size: s.deerSize, animal: { kind: s.deerKind, role: 'female' } })
  const sites: Site[] = named(spread(spots, 1.5 * tall, 12, middle).map(({ x, y, z, count, placed: { heading } }) => ({ x, y, z, count, heading })), land)
  if (!sites.length) return { sites, groups: [], flaw, done: true, aside }
  yield { sites, groups: [], flaw, done: false, aside }
  const groups: Group[] = []
  for (const arrangement of needs === good ? arrangements : arrangements.slice(0, 1)) {
    const text = yield* arrange(view, arrangement, spots)
    if (text && !groups.some((group) => group.text === text)) groups.push({ id: arrangement.id, text })
    yield { sites, groups: [...groups], flaw, done: false, aside }
  }
  // A marked spot has passed the checks for one buck, even if no arrangement
  // earned the extra points needed to win the comparison.
  if (!groups.length) groups.push({ id: 'Alone', text: writeDeer([spots[0]!.placed]) })
  return { sites, groups, flaw, done: true, aside }
}
/** The good places for deer in a scene, and then the arrangements that fit it. A
 * scene without any has the best it can do for a single deer, and an upright
 * picture without even that has the places of a wide one. */
export function* deerPlaces(s: Settings, terrain: Terrain, screen: number) {
  let offer: Offer<Standing> | undefined
  // The window may be a little wider than the shape that stands for it.
  for (const upright of screen < screens.tablet ? [undefined, screen + shapeStep] : [undefined]) for (const needs of [good, fair]) {
    offer = yield* placesOn(s, terrain, upright ? screens.computer : screen, needs, upright)
    if (offer.sites.length) return offer
  }
  return offer!
}
