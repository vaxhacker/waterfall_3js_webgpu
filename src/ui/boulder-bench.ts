import { BoulderPile } from '../sim/boulder-pile'
import { boulderShapes, type BoulderShape } from '../sim/boulder-shapes'
import { readRocks, rockLimit, writeRocks, type RockMaterial } from '../sim/placed-rocks'
import { places } from '../sim/rock-places'
import { outline, type Drawn, type Picture, type Pose, type Ring } from './boulder-painter'
import { apart, grips, onShelf, seated, shelfZ } from './boulder-poses'
import { clamp, ease, screen, stepBack, world, type BoulderLayout, type View } from './boulder-view'
import { MovingBoulder } from './moving-boulder'

export interface Point { x: number; y: number }
/** The boulder that is being moved. */
interface Hand {
  piece: MovingBoulder
  /** The pointer now, where it started, and its distance from the boulder's own grip. */
  now: Point; start: Point; grab: Point
  /** Where the boulder is held, once the first grip has eased off. */
  held: Point
  touch: boolean
  /** The place it is over, or -1. */
  place: number
  /** Off the falls, and whether it came from the shelf. */
  off: boolean; fresh: boolean
  /** How long it has been nearer to another place, and how fast it goes. */
  wait: number; speed: number; moved: number; travel: number
}
export interface BenchHooks {
  /** The pile has changed. `held` is true while the hand can still change it. */
  changed(held: boolean): void
  /** Something else to say: another boulder is chosen, or the hand is off the falls. */
  said(): void
  buzz(ms: number): void
}

/** Everything that moves in Boulder's window, without the page: the pile, the
 * hand, the jumps and the shelf. It takes points in pixels of the drawing and
 * hands back what to draw. */
export class BoulderBench {
  /** No springs, jumps or splashes. */
  calm = false
  chosen: MovingBoulder | undefined
  /** What the shelf is cut from, and so the next boulder. */
  material: RockMaterial = 'Slate'
  now = 3.2
  view: View
  ledge: readonly [number, number, number, number]
  /** How far the drawing has stepped back for the cliffs, 0 to 1. */
  private out = 0
  private readonly pile = new BoulderPile<MovingBoulder>(rockLimit, apart)
  /** Boulders on their way back to the shelf. */
  private readonly leaving = new Set<MovingBoulder>()
  private rings: Ring[] = []
  private hand: Hand | undefined
  private quake = 0
  private marks = 0
  private free: Pose[] = []
  private readonly sprout = Object.fromEntries(boulderShapes.map(s => [s, { grow: 1, speed: 0 }])) as Record<BoulderShape, { grow: number; speed: number }>

  constructor(private layout: BoulderLayout, private readonly hooks: BenchHooks) {
    ({ view: this.view, ledge: this.ledge } = stepBack(layout, 0))
  }
  fit(layout: BoulderLayout) {
    this.layout = layout;
    ({ view: this.view, ledge: this.ledge } = stepBack(layout, this.out))
  }

  get text() { return writeRocks(this.pile.at) }
  get count() { return this.pile.list.length }
  get holding() { return !!this.hand }
  /** Off the falls with a boulder that was in them. */
  get returning() { return !!this.hand?.off && !this.hand.fresh }
  get standing() { return this.pile.at.flatMap((boulder, place) => boulder ? [{ boulder, place }] : []) }
  place(boulder: MovingBoulder) { return this.pile.place(boulder) }

  private readonly still = () => this.calm
  /** Another scene, or a change from elsewhere: everything stands where it belongs. */
  load(text: string) {
    this.hand = undefined
    this.pile.drop()
    this.leaving.clear()
    this.chosen = undefined
    this.pile.at = readRocks(text).map((b, i) => {
      if (!b) return null
      const boulder = new MovingBoulder(b, seated(i, b), this.still)
      boulder.bound = i
      return boulder
    })
    this.hooks.said()
  }

  private seat(boulder: MovingBoulder, place: number): Pose {
    const pose = seated(place, boulder)
    // The short way round.
    return { ...pose, yaw: pose.yaw + 360 * Math.round((boulder.yaw - pose.yaw) / 360) }
  }
  private shelfAt(shape: BoulderShape, grow = 1) {
    const { first, step, ground } = this.layout
    return onShelf(this.view, shape, first + step * boulderShapes.indexOf(shape), ground, grow)
  }
  /** The point of a place that the hand aims at. */
  aim(place: number) {
    const [x, y] = grips[place]!
    return screen(this.view, x, y, -1 + places[place]!.out)
  }
  /** The front boulder under a point. */
  hit({ x, y }: Point, pad = 0) {
    return this.pile.list.sort((a, b) => b.at[2] - a.at[2]).find(b => {
      const { X, crown } = outline(b.shape, b.cut > .5, b.yaw), z = b.at[2]
      const left = screen(this.view, b.at[0] + b.by[0] * X[0], 0, z).x, right = screen(this.view, b.at[0] + b.by[0] * X[1], 0, z).x
      if (x < left - pad || x > right + pad) return false
      const u = clamp((x - left) / (right - left)) * 15, i = Math.min(14, Math.floor(u)), top = b.at[1] + b.by[1] * (crown[i]! + (crown[i + 1]! - crown[i]!) * (u - i))
      return y > screen(this.view, 0, top, z).y - pad && y < screen(this.view, 0, 0, z).y + 8
    })
  }

  // The hand.
  private take(piece: MovingBoulder, start: Point, grip: Point, touch: boolean, fresh: boolean) {
    const place = this.pile.place(piece), off = place < 0
    this.hand = {
      piece, start, now: start, held: start, grab: { x: start.x - grip.x, y: start.y - grip.y }, touch, fresh, place, off, wait: 0, speed: 0, moved: 0, travel: 0,
    }
    this.pile.lift(piece)
    this.choose(piece)
    piece.stay()
    this.hooks.buzz(6)
    if (!off) this.splash(piece, .5)
  }
  /** Picks up a boulder that stands in the falls. */
  lift(piece: MovingBoulder, start: Point, touch: boolean) {
    const place = this.pile.place(piece)
    if (place >= 0) this.take(piece, start, this.aim(place), touch, false)
  }
  /** Picks up a new one from the shelf. */
  fetch(shape: BoulderShape, start: Point, touch: boolean) {
    const piece = this.cut(shape), { X, Y } = outline(shape, false, piece.yaw), [x, y, z] = piece.at
    this.take(piece, start, screen(this.view, x + piece.by[0] * (X[0] + X[1]) / 2, y + piece.by[1] * (Y[0] + Y[1]) / 2, z), touch, true)
  }
  /** A new boulder, and another grows in its place on the shelf. */
  private cut(shape: BoulderShape) {
    this.sprout[shape] = { grow: this.calm ? 1 : 0, speed: 0 }
    return new MovingBoulder({ shape, material: this.material, turn: 0 }, this.shelfAt(shape), this.still)
  }
  move(to: Point) {
    const { hand } = this
    if (!hand) return
    hand.moved += Math.hypot(to.x - hand.now.x, to.y - hand.now.y)
    hand.now = to
    hand.travel = Math.max(hand.travel, Math.hypot(to.x - hand.start.x, to.y - hand.start.y))
  }
  private steer(hand: Hand, dt: number) {
    const k = ease(hand.travel / 80), { now, grab, touch } = hand
    // It slips into the middle of the hand, and on a touch screen above the finger.
    hand.held = { x: now.x - grab.x * (1 - k), y: now.y - grab.y * (1 - k) - (touch ? 12 * k : 0) }
    if (now.y > this.view.floor + (hand.off ? -4 : 12)) {
      if (hand.off && hand.place < 0) return
      this.pile.away()
      hand.off = true
      hand.place = -1
      this.settle()
      this.hooks.changed(true)
      return
    }
    // The place it is over counts as nearer, so that it never flickers between two.
    const far = (i: number) => {
      const at = this.aim(i)
      return Math.hypot(hand.held.x - at.x, hand.held.y - at.y) * (i === hand.place ? .84 : 1)
    }
    const to = places.map((_, i) => i).reduce((a, b) => far(b) < far(a) ? b : a)
    if (to === hand.place && !hand.off) {
      hand.wait = 0
      return
    }
    // A quick hand skips the places it only passes.
    hand.wait += dt
    if (hand.wait < (hand.off ? 0 : hand.speed > 900 ? .07 : .02)) return
    hand.wait = 0
    hand.off = false
    hand.place = to
    this.pile.over(to)
    this.hooks.buzz(5)
    this.settle()
    // The ones beside it feel it arrive.
    if (!this.calm) for (const q of this.pile.list) if (q !== hand.piece && !q.jumping) {
      const d = q.at[0] - seated(to, hand.piece).at[0]
      if (Math.abs(d) < 1.5) q.shove(Math.sign(d) * .32 / q.mass, -Math.sign(d) * .5)
    }
    this.hooks.changed(true)
  }
  /** Whoever has a new place to go to jumps there. */
  private settle() {
    for (const q of new Set([...this.pile.list, ...this.pile.hand?.before ?? []])) {
      if (!q || q === this.hand?.piece) continue
      const place = this.pile.place(q)
      if (place < 0) this.leaving.add(q)
      else this.leaving.delete(q)
      if (q.bound === place) continue
      q.bound = place
      q.leap(place < 0 ? this.shelfAt(q.shape) : this.seat(q, place))
    }
  }
  /** Lets go. With `back` everything returns to where it stood. */
  release(back = false) {
    const { hand } = this
    if (!hand) return
    this.hand = undefined
    const { piece } = hand
    if (back) this.pile.cancel()
    else this.pile.drop()
    const place = this.pile.place(piece)
    piece.bound = place
    if (place < 0) this.sendBack(piece)
    else if (back) piece.hop(1)
    else {
      piece.slam()
      this.hooks.buzz(12)
    }
    this.settle()
    for (const q of this.leaving) this.sendBack(q)
    this.hooks.changed(false)
  }
  private sendBack(piece: MovingBoulder) {
    if (piece.going !== 'shelf' && !piece.rising) piece.hop(1.6)
    piece.going = 'shelf'
    if (this.calm) this.leaving.delete(piece)
    else this.leaving.add(piece)
    if (this.chosen === piece) this.choose(undefined)
  }

  // Commands.
  choose(piece: MovingBoulder | undefined) {
    if (this.chosen === piece) return
    this.chosen = piece
    if (piece) this.material = piece.material
    this.hooks.said()
  }
  /** Puts a new boulder in the next best place. False when there is none. */
  add(shape: BoulderShape) {
    const place = this.pile.next()
    if (place === null) return false
    const piece = this.cut(shape)
    this.drop(piece, place)
    this.choose(piece)
    this.hooks.changed(false)
    return true
  }
  private drop(piece: MovingBoulder, place: number) {
    this.pile.at[place] = piece
    piece.bound = place
    piece.leap(this.seat(piece, place), 0)
    piece.thump = true
  }
  turn(piece = this.chosen) {
    if (!piece) return
    piece.turn = (piece.turn + 1) % 4
    piece.hop(1.5)
    this.hooks.changed(false)
  }
  /** Moves a boulder to the next place that way, and trades if one stands there. */
  nudge(piece: MovingBoulder, dx: number, dy: number) {
    const from = this.pile.place(piece)
    if (from < 0 || this.hand) return
    const a = this.aim(from)
    let to = -1, least = Infinity
    for (let i = 0; i < places.length; i++) if (i !== from) {
      const p = this.aim(i), x = p.x - a.x, y = p.y - a.y, d = Math.hypot(x, y), along = (x * dx + y * dy) / d, cost = d / along ** 1.5
      if (along <= .35 || cost >= least) continue
      least = cost
      to = i
    }
    if (to < 0) return
    this.pile.lift(piece)
    this.pile.over(to)
    this.settle()
    this.pile.drop()
    this.hooks.buzz(8)
    this.hooks.changed(false)
  }
  /** Cuts the chosen boulder from another stone, or all of them when none is chosen. */
  recut(material: RockMaterial) {
    this.material = material
    let changed = false
    for (const b of this.chosen ? [this.chosen] : this.pile.list) if (b.material !== material) {
      b.material = material
      b.hop(.7)
      changed = true
    }
    if (changed) this.hooks.changed(false)
    else this.hooks.said()
  }
  putBack(piece = this.chosen) {
    if (!piece || this.pile.place(piece) < 0) return
    this.pile.remove(piece)
    this.sendBack(piece)
    this.hooks.changed(false)
  }
  clear() {
    for (const b of this.pile.list) {
      this.pile.remove(b)
      this.sendBack(b)
    }
    this.hooks.changed(false)
  }
  /** A whole pile again, from the shelf. */
  bringBack(text: string) {
    for (const [i, b] of readRocks(text).entries()) if (b) this.drop(new MovingBoulder(b, this.shelfAt(b.shape), this.still), i)
    this.hooks.changed(false)
  }

  private splash(b: MovingBoulder, force: number) {
    if (!this.calm) this.rings = [...this.rings, [b.at[0], b.at[2], clamp(force * b.mass, .15, 1.5), this.now] as const].slice(-4)
  }
  /** Where a boulder is headed, and how hard it is pulled there. */
  private course(b: MovingBoulder, dt: number): { to: Pose; pull: number; damp: number; lean?: number } {
    const { hand } = this, place = this.pile.place(b)
    if (hand?.piece === b) {
      const lean = clamp(-b.aside * .055, -.16, .16)
      if (hand.off) {
        // In the hand, off the falls: it hangs from the pointer.
        const s = this.shelfAt(b.shape), { X, Y } = outline(b.shape, false, s.yaw), z = shelfZ + .9, c = world(this.view, hand.held.x, hand.held.y, z)
        return { to: { ...s, at: [c.x - s.by[0] * (X[0] + X[1]) / 2, c.y - s.by[1] * (Y[0] + Y[1]) / 2, z] }, pull: 1500, damp: 1, lean }
      }
      // Over a place: held there as by a magnet, and drawn a little toward the hand.
      const p = this.seat(b, hand.place), a = this.aim(hand.place), dx = (hand.held.x - a.x) / this.view.scale, dy = (a.y - hand.held.y) / this.view.scale
      const d = Math.hypot(dx, dy), give = .16 + .40 * ease(d / .75), r = give * Math.min(1, .5 / Math.max(.001, d * give)), [x, y, z] = p.at
      return { to: { ...p, at: [x + dx * r, y + .13 + Math.max(-.02, dy * r * .55), z + .05] }, pull: 620, damp: .60, lean }
    }
    if (place < 0) {
      const to = this.shelfAt(b.shape)
      if (b.going === 'shelf') return { to, pull: 210, damp: .95 }
      // Pushed out by a full pile: it waits above the ledge.
      to.at[1] += .25
      return { to, pull: 210, damp: .8 }
    }
    const to = this.seat(b, place), [up, back] = b.bow(dt), [x, y, z] = to.at
    to.at = [x, y + up + (b.pressed ? .05 : 0), z + back]
    if (!b.air) return { to, pull: 250, damp: .62 }
    return { to, pull: b.thump ? 460 : 380, damp: b.thump ? .68 : .74, lean: clamp(-b.aside * .03, -.12, .12) }
  }
  private advance(b: MovingBoulder, dt: number) {
    const { to, pull, damp, lean } = this.course(b, dt), n = Math.max(1, Math.round(dt * 240))
    for (let i = 0; i < n; i++) b.step(to, dt / n, pull, damp, lean)
    const [x, y, z] = b.at
    if (this.leaving.has(b)) {
      if (b.going === 'shelf' && Math.hypot(x - to.at[0], y - to.at[1]) < .16 && b.rising <= .2) b.fade -= dt * 9
      if (b.fade <= 0) this.leaving.delete(b)
      return
    }
    if (!b.air || b.jumping || b.rising > 0 || b === this.hand?.piece) return
    if (Math.abs(y - to.at[1]) >= .03 || Math.hypot(x - to.at[0], z - to.at[2]) >= .12) return
    b.air = false
    this.splash(b, b.thump ? 1.15 : .55)
    if (!b.thump) return
    b.thump = false
    this.quake = clamp(b.mass, .6, 1.4)
    if (!this.calm) for (const q of this.pile.list) if (q !== b && Math.abs(q.at[0] - x) < 1.6) q.jolt(.35 / q.mass)
  }

  /** Moves everything on by `dt` seconds. `back` is whether the cliffs are being looked at. */
  frame(dt: number, back: boolean) {
    if (!this.calm) this.now += dt
    const out = this.calm ? +back : clamp(this.out + (back ? dt : -dt) / .36)
    if (out !== this.out) {
      this.out = out;
      ({ view: this.view, ledge: this.ledge } = stepBack(this.layout, out))
    }
    const { hand } = this
    if (hand) {
      hand.speed += (hand.moved / Math.max(dt, .001) - hand.speed) * .5
      hand.moved = 0
      this.steer(hand, dt)
    }
    for (const b of this.everyone) this.advance(b, dt)
    for (const s of Object.values(this.sprout)) if (s.grow !== 1) {
      s.speed += (340 * (1 - s.grow) - 26 * s.speed) * dt
      s.grow += s.speed * dt
      if (Math.abs(1 - s.grow) < .002 && Math.abs(s.speed) < .02) s.grow = 1
    }
    this.marks = this.calm ? +!!hand : clamp(this.marks + (hand ? dt * 7 : -dt * 9))
    if (hand) this.free = places.flatMap((_, i) => this.pile.at[i] || i === hand.place ? [] : [seated(i, hand.piece)])
    this.quake *= Math.exp(-dt * 16)
  }
  private get everyone() {
    return new Set([...this.pile.list, ...this.leaving, ...this.hand ? [this.hand.piece] : []])
  }
  /** How far the ground shakes just now, in pixels. */
  get shake() { return this.quake > .02 && !this.calm ? Math.sin(this.now * 95) * this.quake * 1.8 : 0 }

  /** What to draw. An empty shelf is for scenes that take no boulders. */
  picture(empty = false): Omit<Picture, 'cliffs'> {
    const { out } = this
    const rocks = [...this.everyone].map((b): Drawn => {
      const dry = b.at[2] > 1.4, place = this.pile.place(b)
      return {
        shape: b.shape, material: b.material, at: b.at, by: b.by, yaw: b.yaw, cut: b.cut, lean: b.lean, fade: b.fade, dry, away: b.at[2] > .75,
        chosen: b === this.chosen ? 2.4 : 0, back: clamp((.30 - (places[place]?.out ?? .4)) / .75), damp: dry ? .3 : .55,
      }
    })
    const shelf = out > .98 || empty ? [] : boulderShapes.map((shape): Drawn => {
      const grow = this.sprout[shape].grow * (1 - .5 * ease(out))
      return { ...this.shelfAt(shape, .001 + clamp(grow, 0, 1.08)), material: this.material, dry: true, damp: .3, fade: clamp(grow * 2) * clamp(1 - out * 1.6) }
    })
    const ghosts = this.marks ? this.free.map((p): Drawn => ({ ...p, material: 'Slate', fade: this.marks })) : []
    return { rocks: [...rocks, ...shelf], rings: this.rings, ghosts, still: this.calm }
  }
}
