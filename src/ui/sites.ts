import { siteKey, type Deer, type Land } from '@waterfallsim/studio/graphics/deer-sites'
import { outlet } from '@waterfallsim/studio/scene/rock-contact'
import { authoredSettings, type Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import type { Place } from '@waterfallsim/studio/ui/chosen'
import { poolArea } from '@waterfallsim/studio/ui/deer-land'
import { openingShot, type Frame, type Shot } from '@waterfallsim/studio/ui/herd-view'

/**
 * Where on the land of a scene a deer or a Christmas tree stands well. The
 * apps judge the places, here is what they share. The same scene has the same
 * places every time: nothing here asks for a window, the clock or chance.
 */

/** A spot that was looked at, with its points: how good it is, up to 100. */
export interface Spot extends Place { readonly y: number, readonly count: number }
/** One of the good places of a scene. */
export interface Site extends Spot {
  /** Where it is, in words. */
  readonly name: string
  /** The way to face there, in degrees. 0 faces the viewer, 90 faces right. */
  readonly heading: number
  /** How tall something may be there, in meters. */
  readonly height?: number
}
/** Several things in their places, ready for the setting that holds them. */
export interface Group { readonly id: string, readonly text: string }
/** What a scene offers to an app in one shape of picture. */
export interface Offer<Thing> {
  /** Best first. */
  readonly sites: readonly Site[]
  readonly groups: readonly Group[]
  /** Nothing more is coming. */
  readonly done: boolean
  /** These places are beside an upright picture, which has none of its own. A wide one shows them. */
  readonly aside: boolean
  /** Why a spot does not work. An explicit pose or height can change the
   * framing, but still needs space on the ground. */
  readonly flaw: (thing: Thing, only?: 'space') => string | undefined
}

/** From 0 at `none` to 1 at `full`. */
export const grade = (value: number, none: number, full: number) => Math.min(1, Math.max(0, (value - none) / (full - none)))
export const apart = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.z - b.z)

/** HUSH allows for the spread of the boughs, TINSEL for the size of the
 * animal. Keep both clearances whichever one arrived first. */
export const deerTreeGap = (radius: number, size: number, tall: number) =>
  Math.max(.8 * radius + .5 * tall, .7 * radius + .8 * size)

/** The room between a deer and a tree applies all along a walk, including
 * the turns. Sample the same path whether the tree or the deer came first. */
export function* alongWalk(deer: Place & Partial<Pick<Deer, 'route'>>): Generator<Place> {
  yield deer
  if (deer.route) for (const way of deer.route) for (let d = 0; d < way.length; d += .1) yield way.at(d)
}

/** The banks end here, in meters above the pool. Higher up is the edge beside the falls. */
export const bankTop = 2.6

const step = .3, rows = 45
/** A spot for every 30 cm of the ground that the map in the window shows. */
export const grounds: readonly Place[] = Array.from({ length: rows * Math.floor(poolArea.across / step) }, (_, i) => ({ x: poolArea.x + step * (.5 + Math.floor(i / rows)), z: poolArea.z + .2 + step * (i % rows) }))

/** How a thing lies in the picture, whatever it is: 43 points at most. It has
 * room to every edge, leaves the falls free, is near a line that divides the
 * picture in three, and on the side that has more room. Nothing if it is cut
 * off or in the way of the falls. */
export function framed(frame: Frame, falls: Frame, large: number) {
  const gap = Math.min(1 + frame.left, 1 - frame.right, 1 + frame.bottom, 1 - frame.top) / 2
  if (gap < .02 || !large) return 0
  const quarter = (falls.right - falls.left) / 4, tall = frame.top - frame.bottom, wide = frame.right - frame.left
  const over = (from: number, to: number) => Math.max(0, Math.min(frame.right, to) - Math.max(frame.left, from)) * Math.max(0, Math.min(frame.top, falls.top) - Math.max(frame.bottom, falls.bottom)) / (wide * tall)
  const middle = over(falls.left + quarter, falls.right - quarter), all = over(falls.left, falls.right)
  if (middle > .1) return 0
  const at = (frame.left + frame.right) / 2, third = (Math.abs(at) - 1 / 3) / 2
  const free = [Math.max(0, 1 + falls.left), Math.max(0, 1 - falls.right)] as const, own = at < (falls.left + falls.right) / 2 ? free[0] : free[1]
  return 15 * large + 10 * (1 - 5 * middle) * grade(all - middle, .5, .2) + 8 * grade(gap, .02, .05) + 5 * Math.exp(-(third ** 2) / (2 * .17 ** 2)) + 5 * Math.min(1, own / Math.max(.01, ...free))
}

/** Whether a picture cuts a thing off at its edge, or shows it. Beside the picture nothing does. */
export const reaches = ({ left, right, bottom, top }: Frame) => left < 1 && right > -1 && bottom < 1 && top > -1

/** The good places among all spots: the best ones, well apart, and on both banks. */
export function spread<T extends Spot>(spots: readonly T[], room: number, most: number, middle: number): T[] {
  const chosen: T[] = []
  while (chosen.length < most) {
    let best: T | undefined, worth = 0
    for (const spot of spots) {
      if (chosen.some((other) => apart(other, spot) < room)) continue
      const beside = chosen.filter((other) => other.x < middle === spot.x < middle && other.y > bankTop === spot.y > bankTop).length
      const count = spot.count * .93 ** beside
      if (count > worth) { best = spot; worth = count }
    }
    if (!best) break
    chosen.push(best)
  }
  return chosen
}

/** Says where each place is. Two of the same name get a number. */
export function named<T extends Spot>(spots: readonly T[], { ground, water, splash: { left, right, front } }: Land): (T & { name: string })[] {
  const names = spots.map(({ x, y, z }) => {
    const wet = [0, 1, 2, 3, 4, 5].some((i) => ground(x + 1.1 * Math.cos(i * 1.047), z + 1.1 * Math.sin(i * 1.047)) < water)
    return `${x < (left + right) / 2 ? 'left' : 'right'}, ${y > bankTop ? 'up on the edge' : z < front + 1.8 ? 'near the falls' : wet ? 'by the water' : 'on the bank'}`
  })
  return spots.map((spot, i) => {
    const before = names.slice(0, i).filter((name) => name === names[i]).length
    return { ...spot, name: before ? `${names[i]!}, ${before + 1}` : names[i]! }
  })
}

/** As near to the hand as the ground lets a thing come: in small steps from
 * where it was, and aside where the straight way ends. It never jumps. */
export function slide(from: Place, hand: Place, fits: (place: Place) => boolean): Place {
  let at = from, left = apart(from, hand)
  for (let n = 0; n < 24 && left > .01; n++) {
    const towards = Math.atan2(hand.z - at.z, hand.x - at.x), far = Math.min(.1, left)
    const next = [0, .5, -.5, 1.1, -1.1].map((aside) => ({ x: at.x + far * Math.cos(towards + aside), z: at.z + far * Math.sin(towards + aside) }))
      .find((place) => apart(place, hand) < left - .005 && fits(place))
    if (!next) break
    at = next
    left = apart(at, hand)
  }
  return at
}

const pictureKeys = [
  // The camera matrix does not include the bend applied to the scene.
  'space', 'warp', 'pattern', 'amplitude', 'frequency', 'folds', 'pi',
  'sky', 'sunlight', 'elevation', 'sun', 'fire', 'weather', 'snowCover', 'spray', 'liquid', 'liquidMix', 'temperature', 'freeze', 'iceGlaze',
  'mist', 'groundFog', 'fogOpacity', 'fogHeight', 'fogRadius', 'fogX', 'fogZ',
  'foliage', 'foreground', 'grass', 'shrubs', 'hemp', 'hempHeight', 'hempLeaf', 'pines', 'pineHeight', 'pineWidth', 'rocks',
  'palmHeight', 'palmLean', 'palmKind', 'palmOther', 'palmShare',
] as const satisfies readonly (keyof Settings)[]
const seen = new WeakMap<Settings, { terrain: Terrain, screen: number, key: string }>()
/** Changes with whatever the places of a scene depend on: its land, its opening picture, its light and its plants. */
export function placesKey(s: Settings, terrain: Terrain, screen: number) {
  const scene = authoredSettings(s), last = seen.get(scene)
  if (last?.terrain === terrain && last.screen === screen) return last.key
  const key = [screen, siteKey(scene, terrain), ...openingShot(scene, terrain, screen).vp.elements.map((v) => v.toFixed(3)), ...pictureKeys.map((key) => scene[key])].join()
  seen.set(scene, { terrain, screen, key })
  return key
}

/** Whether the open pool can show the mirror image of a point, away from the foam. */
export function mirrored({ camera: { position: eye } }: Shot, { ground, water, wades, splash: { front } }: Land, x: number, y: number, z: number) {
  const t = (eye.y - water) / (eye.y - water + Math.max(.01, y - water)), wx = eye.x + (x - eye.x) * t, wz = eye.z + (z - eye.z) * t
  return wades > 0 && ground(wx, wz) < water - .03 && Math.hypot(wx - outlet.x, wz - front) > 2.5
}

/** How long a slice of a search may take, in milliseconds. */
const slice = 2
type Steps<T> = Generator<T | undefined, T>
const idle = (work: () => void) => window.requestIdleCallback ? window.requestIdleCallback(work, { timeout: 60 }) : window.setTimeout(work, 12)
const stop = (id: number) => { if (window.cancelIdleCallback) window.cancelIdleCallback(id); else clearTimeout(id) }

interface Found<T> { value: T, done: boolean }
/** The last answers for each land. A window that opens again has them at once. */
const lands = new WeakMap<Terrain, Map<string, Found<unknown>>>()
/** Looks for the places of a scene in short slices between the pictures, and
 * never while a hand holds something. */
export class Survey<T> {
  private run: {
    key: string, terrain: Terrain, steps: Steps<T>
    first?: Promise<void>, resume?: () => void
  } | undefined
  private waiting = 0
  constructor(private readonly told: () => void, private readonly busy: () => boolean) {}

  /** What was found for this key, or nothing yet. A search may answer in parts. */
  read(key: string, terrain: Terrain, steps: () => Steps<T>): T | undefined {
    const known = lands.get(terrain)?.get(key) as Found<T> | undefined
    if (known?.done) this.stop()
    else if (this.run?.key !== key || this.run.terrain !== terrain) {
      this.stop()
      this.run = { key, terrain, steps: steps() }
      this.waiting = idle(this.work)
    }
    return known?.value
  }
  /** A jump can use the first places, long before all the groups arrive.
   * Release it too if the window closes or another scene replaces this search. */
  untilFirst() {
    const run = this.run
    if (!run || lands.get(run.terrain)?.has(run.key)) return
    run.first ??= new Promise<void>((resume) => { run.resume = resume })
    return run.first
  }
  stop() {
    stop(this.waiting)
    this.run?.resume?.()
    this.run = undefined
  }
  private keep(value: T, done: boolean) {
    const { key, terrain } = this.run!, found = lands.get(terrain) ?? new Map<string, Found<unknown>>()
    // A slider passes many keys. The last few are enough.
    if (found.size > 8 && !found.has(key)) found.delete(found.keys().next().value!)
    lands.set(terrain, found.set(key, { value, done }))
  }
  private readonly work = () => {
    const end = performance.now() + slice
    while (this.run && !this.busy() && performance.now() < end) {
      const { done = false, value } = this.run.steps.next()
      if (value === undefined) continue
      this.keep(value, done)
      this.run.resume?.()
      if (done) this.run = undefined
      this.told()
    }
    if (this.run) this.waiting = idle(this.work)
  }
}
/** All of a search at once, for whoever can wait. */
export function finish<T>(steps: Steps<T>): T {
  for (;;) {
    const { done, value } = steps.next()
    if (done) return value
  }
}

/** What a look is about to bring to a scene without any, as soon as there are places. */
export interface Coming { readonly ids: readonly string[], readonly look: Partial<Settings>, readonly scene: string }
/** Whether that scene is still here and still has the look. A pinned setting never followed it. */
export const awaited = ({ look, scene }: Coming, s: Settings, here: string, pins: readonly string[] = []) =>
  scene === here && Object.entries(look).every(([key, value]) => pins.includes(key) || s[key as keyof Settings] === value)

/** The first group of a look's own that fits the scene, or the first there is. On an
 * upright phone only its very first counts: one large deer rather than a small group. */
export function groupFor({ groups, done = true }: Offer<never>, ids: readonly string[] = [], screen = 1) {
  // The first choice is final as soon as it arrives. Give it the whole search
  // before settling for a different arrangement.
  if (!done) return groups.find((group) => group.id === ids[0])
  const choices = screen < 1 ? ids.slice(0, 1) : ids
  return choices.map((id) => groups.find((group) => group.id === id)).find(Boolean) ?? groups[0]
}

/** A partial survey can settle the first choice early. A new scene, Undo or
 * a manual edit while the survey ran supersedes the pending arrangement. */
export function pendingGroup<T>(coming: Coming, s: Settings, here: string, pins: readonly string[] | undefined,
  occupied: string, offer: Offer<T> | undefined, screen = 1) {
  if (occupied || !awaited(coming, s, here, pins)) return 'cancel'
  if (!offer) return 'wait'
  return groupFor(offer, coming.ids, screen) ?? (offer.done ? 'empty' : 'wait')
}
