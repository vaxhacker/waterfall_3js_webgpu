import { BoulderPile } from '@waterfallsim/studio/scene/boulder-pile'
import { boulderShapes, type BoulderShape } from '@waterfallsim/studio/scene/boulder-shapes'
import { readRocks, rockLimit, writeRocks, type RockMaterial } from '@waterfallsim/studio/scene/placed-rocks'
import { outline, type Drawn, type Picture, type Pose, type Ring } from '@waterfallsim/studio/ui/boulder-painter'
import { apart, laid, onShelf, shelfZ } from '@waterfallsim/studio/ui/boulder-poses'
import { survey, type Sight } from '@waterfallsim/studio/ui/boulder-sight'
import { clamp, ease, ledgeOf, screen, world, type BoulderLayout, type View } from '@waterfallsim/studio/ui/boulder-view'
import { MovingBoulder, type Pull } from '@waterfallsim/studio/ui/moving-boulder'

export interface Point { x: number; y: number }
/** One place for a boulder, with the others as they would stand then. */
interface Goal {
  pose: Pose; sight: Sight
  /** Where the hand has to be, in meters on the plane at depth 0. */
  aim: Point
}
/** A pointer from when it goes down until it lets go. */
interface Hand {
  /** The boulder it is on, or the kind it is on at the shelf. */
  piece: MovingBoulder | undefined
  shape: BoulderShape | undefined
  touch: boolean
  /** Whether that boulder was the chosen one already. */
  again: boolean
  /** The selection to restore if this drag is cancelled. */
  prior: MovingBoulder | undefined
  outside: boolean
  /** It has moved far enough to pick the boulder up. */
  carries: boolean
  /** The pointer now, where it went down, and its distance from the boulder's middle then. */
  now: Point; start: Point; grab: Point
  /** Where the boulder is held. */
  held: Point
  /** Every place there is to go to, and how many of them have been looked at so far. */
  goals: readonly Goal[] | undefined; scouted: number
  /** The place it is over, or -1. */
  place: number
  /** Off the falls. */
  off: boolean
  /** How long it has been nearer to another place, how fast it goes, how far
   * it has been from its start and how long ago that was. */
  wait: number; speed: number; moved: number; travel: number; age: number
}
export interface BenchHooks {
  /** The pile has changed, perhaps with a boulder still in the hand. */
  changed(): void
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
  private readonly pile = new BoulderPile<MovingBoulder>(rockLimit, apart)
  /** Boulders on their way back to the shelf. */
  private readonly leaving = new Set<MovingBoulder>()
  private rings: Ring[] = []
  private hand: Hand | undefined
  private quake = 0
  private marks = 0
  private free: Pose[] = []
  /** The last move with the keyboard, and the pile it led to. */
  private last: { piece: MovingBoulder; from: number; dx: number; dy: number; text: string } | undefined
  private readonly sprout = Object.fromEntries(boulderShapes.map(s => [s, { grow: 1, speed: 0 }])) as Record<BoulderShape, { grow: number; speed: number }>

  constructor(private layout: BoulderLayout, private readonly hooks: BenchHooks) {
    this.view = layout.falls
    this.ledge = ledgeOf(layout)
  }
  fit(layout: BoulderLayout) {
    const { hand, view: was } = this, { falls: view } = layout
    this.layout = layout
    this.view = view
    this.ledge = ledgeOf(layout)
    if (!hand) return
    // The hand stays where it is in the falls until the pointer moves again.
    const grown = view.scale / was.scale, same = (p: Point) => ({ x: view.across + (p.x - was.across) * grown, y: view.foot + (p.y - was.foot) * grown })
    hand.now = same(hand.now)
    hand.start = same(hand.start)
    hand.grab = { x: hand.grab.x * grown, y: hand.grab.y * grown }
  }

  get text() { return writeRocks(this.pile.at) }
  get count() { return this.pile.list.length }
  get holding() { return !!this.hand?.carries }
  /** A pointer is down on a boulder, whether it has picked it up yet or not. */
  get touched() { return !!this.hand?.piece }
  get cancelling() { return !!this.hand?.outside }
  /** Only replacing a rock by dragging a new one into a full pile. */
  get replacing() {
    const { hand, pile } = this
    if (hand?.shape && !hand.off && pile.hand?.before.every(Boolean)) return pile.hand.before[hand.place]?.shape
    return undefined
  }
  /** Off the falls with a boulder that was in them. */
  get returning() { return !!this.hand?.carries && this.hand.off && !this.hand.shape }
  /** Nothing moves, and nothing will until somebody touches it. */
  get resting() {
    return !this.hand && !this.leaving.size && !this.marks && !this.quake && Object.values(this.sprout).every(s => s.grow === 1)
      && this.standing.every(({ boulder, place }) => boulder.rests(this.seat(boulder, place)))
  }
  get standing() { return this.pile.at.flatMap((boulder, place) => boulder ? [{ boulder, place }] : []) }
  place(boulder: MovingBoulder) { return this.pile.place(boulder) }

  private readonly still = () => this.calm
  /** Another scene, or a change from elsewhere: everything stands where it belongs. */
  load(text: string) {
    this.hand = undefined
    this.pile.drop()
    this.leaving.clear()
    this.chosen = undefined
    const rocks = readRocks(text), { poses } = laid(rocks)
    this.pile.at = rocks.map((b, i) => {
      if (!b) return null
      const boulder = new MovingBoulder(b, poses[i]!, this.still)
      boulder.bound = i
      return boulder
    })
    this.hooks.said()
  }

  /** Where the boulder in a place stands in the pile as it is now. */
  seated(place: number) { return laid(this.pile.at).poses[place]! }
  private seat(boulder: MovingBoulder, place: number): Pose {
    const pose = this.seated(place)
    // The short way round.
    return { ...pose, yaw: pose.yaw + 360 * Math.round((boulder.yaw - pose.yaw) / 360) }
  }
  private shelfAt(shape: BoulderShape, grow = 1) {
    const { first, step, ground } = this.layout
    return onShelf(this.view, shape, first + step * boulderShapes.indexOf(shape), ground, grow)
  }
  /** Where a boulder would stand in each place, in the pile as it would be then. */
  private goals(piece: MovingBoulder): Goal[] {
    const goals = this.pile.at.map((_, place): Goal => {
      const { poses, sights } = laid(this.pile.with(piece, place)), sight = sights[place]!
      return { pose: poses[place]!, sight, aim: { ...sight } }
    })
    // Two of them can be almost the same spot. The hand still has to tell them apart.
    for (let n = 0; n < 40; n++) for (const [i, { aim: a }] of goals.entries()) for (const [j, { aim: b }] of goals.entries()) if (j < i) {
      const x = a.x - b.x || (i - j) * 1e-3, y = a.y - b.y, d = Math.hypot(x, y), push = (.31 - d) / 2 / d
      if (push <= 0) continue
      a.x += x * push
      a.y += y * push
      b.x -= x * push
      b.y -= y * push
    }
    return goals
  }
  private seen({ x, y }: Point): Point { return { x: this.view.across + x * this.view.scale, y: this.view.foot - y * this.view.scale } }
  /** The middle of what can be seen of the boulder in a place, and with one
   * in the hand, the point the hand has to be at to put it there. */
  aim(place: number) {
    const stands = laid(this.pile.at).sights[place]
    if (stands && !this.hand) return this.seen(stands)
    const piece = this.hand?.piece ?? new MovingBoulder({ shape: 'Round', material: 'Slate', turn: 0 }, this.shelfAt('Round'), this.still)
    return this.seen(this.goals(piece)[place]!.aim)
  }
  /** The boulder that is seen at a point, or else the nearest one at most `pad` pixels away. */
  hit({ x, y }: Point, pad = 0) {
    const { across, foot, scale } = this.view, { list } = this.pile, n = pad ? 3 : 0, wide = 2 * n + 1, step = (pad / 3 || 1) / scale
    const who = survey(list, { left: (x - across) / scale - n * step, low: (foot - y) / scale - n * step, step, wide, high: wide })
    const far = (i: number) => Math.hypot(i % wide - n, Math.floor(i / wide) - n)
    let best = -1
    for (const [i, b] of who.entries()) if (b >= 0 && far(i) < n + .5 && (best < 0 || far(i) < far(best))) best = i
    return best < 0 ? undefined : list[who[best]!]
  }

  // The hand.
  /** A pointer goes down on a boulder, beside them, or on one of the shelf. */
  down(at: Point, touch: boolean, shape?: BoulderShape) {
    const piece = shape ? undefined : this.hit(at, touch ? 12 : 5)
    this.hand = {
      piece, shape, touch, prior: this.chosen, outside: false, again: !!piece && piece === this.chosen, carries: false, now: at, start: at, held: at, grab: { x: 0, y: 0 },
      goals: undefined, scouted: 0, place: piece ? this.pile.place(piece) : -1, off: !piece, wait: 0, speed: 0, moved: 0, travel: 0, age: 0,
    }
    if (!piece) return
    this.choose(piece)
    piece.pressed = true
  }
  move(to: Point) {
    const { hand } = this
    if (!hand) return
    hand.moved += Math.hypot(to.x - hand.now.x, to.y - hand.now.y)
    hand.now = to
    hand.travel = Math.max(hand.travel, Math.hypot(to.x - hand.start.x, to.y - hand.start.y))
    if (!hand.carries && hand.travel >= (hand.touch ? 8 : 4) && (hand.piece || hand.shape)) this.take(hand)
  }
  private take(hand: Hand) {
    const { shape, start } = hand, piece = hand.piece ?? this.cut(shape!)
    let grip: Point
    hand.piece = piece
    if (shape) {
      const { X, Y } = outline(shape, false, piece.yaw), [x, y, z] = piece.at
      grip = screen(this.view, x + piece.by[0] * (X[0] + X[1]) / 2, y + piece.by[1] * (Y[0] + Y[1]) / 2, z)
    } else grip = this.seen(laid(this.pile.at).sights[hand.place]!)
    hand.grab = { x: start.x - grip.x, y: start.y - grip.y }
    hand.carries = true
    this.pile.lift(piece)
    this.choose(piece)
    piece.pressed = false
    piece.stay()
    this.hooks.buzz(6)
    if (!shape) this.splash(piece, .5)
  }
  /** A new boulder, and another grows in its place on the shelf. */
  private cut(shape: BoulderShape) {
    this.sprout[shape] = { grow: this.calm ? 1 : 0, speed: 0 }
    return new MovingBoulder({ shape, material: this.material, turn: 0 }, this.shelfAt(shape), this.still)
  }
  /** A press that slipped a little is still a tap, and moves nothing yet. */
  private slipped(hand: Hand) { return hand.travel < (hand.touch ? 20 : 14) }
  /** Looks for places to go to, one in each frame, from when the pointer goes down. */
  private scout(hand: Hand, count: number) {
    const { piece } = hand
    if (!piece || hand.goals) return
    while (hand.scouted < rockLimit && count-- > 0) laid(this.pile.with(piece, hand.scouted++))
    if (hand.scouted === rockLimit) hand.goals = this.goals(piece)
  }
  /** Takes the boulder to where the hand is. The places to go to depend on
   * what stood where before, and not on the place it is over, so the pile
   * can't move them from under the hand. `last` is when it lets go. */
  private steer(hand: Hand, dt: number, last = false) {
    const k = ease(hand.travel / 80), { now, start, grab, touch, goals } = hand
    // It slips into the middle of the hand, and on a touch screen above the finger.
    hand.held = { x: now.x - grab.x * (1 - k), y: now.y - grab.y * (1 - k) - (touch ? (hand.off ? 30 : 12) * k : 0) }
    if (this.slipped(hand)) return
    // Only the picture and its ledge accept a drop. Passing across the
    // controls can never drop a stone or return one to the shelf.
    const outside = now.x < 0 || now.x > 2 * this.view.across || now.y < 0 || now.y > this.layout.names
    if (outside !== hand.outside) {
      hand.outside = outside
      this.hooks.said()
    }
    if (outside) return
    if (now.y > this.view.floor + (hand.off ? -4 : 12)) {
      if (hand.off) return
      this.pile.away()
      hand.off = true
      hand.place = -1
      this.settle()
      this.hooks.changed()
      return
    }
    if (!goals) return
    const from = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y), at = { x: now.x, y: now.y - (touch ? 12 * k : 0) }
    const aims = goals.map(goal => this.seen(goal.aim)), home = this.pile.hand?.home ?? -1
    // Back where it was picked up is back home too, unless another place is right there.
    const back = aims.some((aim, i) => i !== home && from(aim, start) < 6) ? Infinity : .7 * from(now, start)
    const far = aims.map((aim, i) => Math.min(from(at, aim), i === home ? back : Infinity))
    const to = far.indexOf(Math.min(...far))
    // The place it is over counts as nearer, so that it never flickers between
    // two, and more so when a finger rolls as it lets go.
    const stays = hand.off ? Infinity : last && hand.speed < 300 ? .6 * far[hand.place]! : .84 * far[hand.place]! - (touch ? 5 : 3)
    if (to === hand.place || far[to]! > stays) {
      hand.wait = 0
      return
    }
    // A quick hand skips the places it only passes.
    hand.wait += dt
    if (!last && hand.wait < (hand.off ? 0 : hand.speed > 900 ? .07 : .02)) return
    hand.wait = 0
    hand.off = false
    hand.place = to
    this.pile.over(to)
    this.hooks.buzz(5)
    this.settle()
    // The ones beside it that need not make room feel it arrive.
    if (!this.calm) for (const { boulder: q, place } of this.standing) if (q !== hand.piece && !q.jumping) {
      const d = q.at[0] - goals[to]!.pose.at[0], [x] = this.seated(place).at
      if (Math.abs(d) < 1.5 && Math.abs(x - q.at[0]) < .05) q.shove(Math.sign(d) * .35 / q.mass, -Math.sign(d) * .5)
    }
    this.hooks.changed()
  }
  /** Whoever has a new place to go to jumps there. The others make room, or close up. */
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
  /** The pointer lets go. Returns the kind that was tapped on the shelf. */
  up(): BoulderShape | undefined {
    const { hand } = this
    if (!hand) return
    const { piece, shape } = hand
    if (hand.carries && !(this.slipped(hand) && hand.age < .3)) {
      this.scout(hand, rockLimit)
      this.steer(hand, 0, true)
      this.release(hand.outside)
      return
    }
    this.hand = undefined
    this.pile.cancel()
    if (shape) {
      if (hand.carries) {
        this.sprout[shape] = { grow: 1, speed: 0 }
        this.choose(undefined)
      }
      return shape
    }
    if (piece) piece.pressed = false
    if (!piece) this.choose(undefined)
    else if (hand.again) this.turn(piece)
    else piece.hop(.9)
    return
  }
  /** The pointer is gone. A boulder in the hand returns to where it stood. */
  cancel() {
    const { hand } = this
    if (hand?.carries) return this.release(true)
    if (hand?.piece) hand.piece.pressed = false
    this.hand = undefined
  }
  private release(back = false) {
    const piece = this.hand!.piece!, prior = this.hand!.prior
    this.hand = undefined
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
    if (back) this.choose(prior)
    this.hooks.changed()
  }
  private sendBack(piece: MovingBoulder) {
    const jumps = piece.going !== 'shelf' && !piece.jumping
    piece.going = 'shelf'
    // In a quick jump over whatever stands before it.
    if (jumps) piece.leap(this.shelfAt(piece.shape), 0)
    if (this.calm) this.leaving.delete(piece)
    else this.leaving.add(piece)
    if (this.chosen === piece) this.choose(undefined)
  }

  // Commands. A boulder in the hand comes first.
  choose(piece: MovingBoulder | undefined) {
    if (this.chosen === piece) return
    this.chosen = piece
    if (piece) this.material = piece.material
    this.hooks.said()
  }
  /** Puts a new boulder in the next best place. False when there is none. */
  add(shape: BoulderShape) {
    if (this.hand) return true
    const [place = null] = this.pile.open
    if (place === null) return false
    const piece = this.cut(shape)
    this.pile.at[place] = piece
    this.fall(piece, place)
    this.choose(piece)
    this.hooks.changed()
    return true
  }
  /** From the shelf to its place, where it lands hard. */
  private fall(piece: MovingBoulder, place: number) {
    piece.bound = place
    piece.leap(this.seat(piece, place), 0)
    piece.thump = true
  }
  turn(piece = this.chosen) {
    if (!piece || this.hand) return
    piece.turn = (piece.turn + 1) % 4
    piece.hop(1.5)
    this.hooks.changed()
  }
  /** Moves a boulder to the next place that way, and trades if one stands
   * there. The way is what is seen to happen, whatever the others do. */
  nudge(piece: MovingBoulder, dx: number, dy: number) {
    const from = this.pile.place(piece)
    if (from < 0 || this.hand) return
    const goals = this.goals(piece), here = goals[from]!.sight, { last } = this
    // The other way again goes back, also where another place is nearer.
    let to = last?.text === this.text && last.piece === piece && last.dx === -dx && last.dy === -dy ? last.from : -1, least = to < 0 ? Infinity : 0
    for (const [i, { sight: p }] of goals.entries()) if (i !== from) {
      const x = p.x - here.x, y = here.y - p.y, d = Math.hypot(x, y), along = (x * dx + y * dy) / d, cost = d / along ** 1.5
      if (!(along > .35) || cost >= least) continue
      least = cost
      to = i
    }
    if (to < 0) return
    this.pile.lift(piece)
    this.pile.over(to)
    this.settle()
    this.pile.drop()
    this.last = { piece, from, dx, dy, text: this.text }
    this.hooks.buzz(8)
    this.hooks.changed()
  }
  /** Cuts the chosen boulder from another stone, or all of them when none is chosen. */
  recut(material: RockMaterial) {
    if (this.hand) return
    this.material = material
    let changed = false
    for (const b of this.chosen ? [this.chosen] : this.pile.list) if (b.material !== material) {
      b.material = material
      b.hop(.7)
      changed = true
    }
    if (changed) this.hooks.changed()
    else this.hooks.said()
  }
  putBack(piece = this.chosen) {
    if (!piece || this.hand || this.pile.place(piece) < 0) return
    this.pile.remove(piece)
    this.sendBack(piece)
    this.hooks.changed()
  }
  clear() {
    if (this.hand) return
    for (const b of this.pile.list) {
      this.pile.remove(b)
      this.sendBack(b)
    }
    this.hooks.changed()
  }
  /** A whole pile again, from the shelf. */
  bringBack(text: string) {
    if (this.hand) return
    this.pile.at = readRocks(text).map(b => b && new MovingBoulder(b, this.shelfAt(b.shape), this.still))
    for (const { boulder, place } of this.standing) this.fall(boulder, place)
    this.hooks.changed()
  }

  private splash(b: MovingBoulder, force: number) {
    if (!this.calm) this.rings = [...this.rings, [b.at[0], b.at[2], clamp(force * b.mass, .15, 1.5), this.now] as const].slice(-4)
  }
  /** Where a boulder is headed, and how it is pulled there. */
  private course(b: MovingBoulder, dt: number): Pull & { to: Pose } {
    const { hand } = this, place = this.pile.place(b)
    if (hand?.carries && hand.piece === b) {
      const lean = clamp(-b.aside * .05, -.14, .14)
      if (hand.off) {
        // In the hand, off the falls: it hangs from the pointer.
        const s = this.shelfAt(b.shape), { X, Y } = outline(b.shape, false, s.yaw), z = shelfZ + .9, c = world(this.view, hand.held.x, hand.held.y, z)
        return { to: { ...s, at: [c.x - s.by[0] * (X[0] + X[1]) / 2, c.y - s.by[1] * (Y[0] + Y[1]) / 2, z] }, pull: 1500, damp: 1, lean }
      }
      // Over a place: held there as by a magnet, and drawn a little toward the hand.
      const p = this.seat(b, hand.place), a = this.seen(laid(this.pile.at).sights[hand.place]!), dx = (hand.held.x - a.x) / this.view.scale, dy = (a.y - hand.held.y) / this.view.scale
      const d = Math.hypot(dx, dy), give = d && .22 * (1 - Math.exp(-d / .6)) / d, [x, y, z] = p.at
      return { to: { ...p, at: [x + dx * give, y + .13 + Math.max(-.02, dy * give * .55), z + .05] }, pull: 620, damp: .85, lean }
    }
    if (place < 0) {
      const to = this.shelfAt(b.shape), [up] = b.bow(dt)
      // Pushed out by a full pile, it waits above the ledge.
      to.at[1] += up + (b.going === 'shelf' ? 0 : .25)
      return { to, pull: 300, damp: .95 }
    }
    const to = this.seat(b, place), [up, back] = b.bow(dt), [x, y, z] = to.at
    to.at = [x, y + up + (b.pressed ? .05 : 0), z + back]
    if (b.jumping) return { to, pull: 380, damp: .8, lean: clamp(-b.aside * .03, -.12, .12) }
    // Weight: a stone that makes room starts slowly and stops at once, and a big one takes longer.
    return b.air ? { to, pull: b.thump ? 460 : 300, damp: .3, roll: b.thump ? 460 : 200 } : { to, pull: 250, damp: .3, roll: 60, lean: clamp(-b.aside * .035, -.09, .09) }
  }
  private advance(b: MovingBoulder, dt: number) {
    const { to, ...pull } = this.course(b, dt), n = Math.max(1, Math.round(dt * 240)), [x, , z] = b.at
    b.hit = 0
    for (let i = 0; i < n; i++) b.step(to, dt / n, pull)
    if (this.leaving.has(b)) {
      if (b.going === 'shelf' && !b.jumping && Math.hypot(b.at[0] - to.at[0], b.at[1] - to.at[1]) < .16 && b.rising <= .2) b.fade -= dt * 9
      if (b.fade <= 0) this.leaving.delete(b)
      return
    }
    // It has rolled against its neighbor.
    if (b.hit > .8 && !b.air) {
      this.splash(b, .16 * b.hit)
      if (!this.hand) this.quake = Math.max(this.quake, clamp(.2 * b.mass * b.hit, 0, .7))
    }
    if (!b.air || b.jumping || b.rising > 0 || b.at[1] !== to.at[1] || b === this.hand?.piece) return
    b.air = false
    this.splash(b, b.thump ? 1.15 : .55)
    const { thump } = b
    b.thump = false
    if (!thump || this.calm) return
    this.quake = clamp(b.mass, .6, 1.4)
    for (const q of this.pile.list) {
      const near = 1 - Math.hypot(q.at[0] - x, q.at[2] - z) / 1.8
      if (q !== b && !q.air && near > 0) q.jolt(.5 * near / q.mass)
    }
  }

  /** Moves everything on by `dt` seconds. */
  frame(dt: number) {
    if (!this.calm) this.now += dt
    const { hand } = this
    if (hand) {
      hand.age += dt
      this.scout(hand, 1)
      if (dt > 0) hand.speed += (hand.moved / dt - hand.speed) * (1 - Math.exp(-dt * 42))
      hand.moved = 0
      if (hand.carries) this.steer(hand, dt)
    }
    for (const b of this.everyone) this.advance(b, dt)
    for (const s of Object.values(this.sprout)) if (s.grow !== 1) {
      s.speed += (340 * (1 - s.grow) - 26 * s.speed) * dt
      s.grow += s.speed * dt
      if (Math.abs(1 - s.grow) < .002 && Math.abs(s.speed) < .02) s.grow = 1
    }
    this.marks = this.calm ? +this.holding : clamp(this.marks + (this.holding ? dt * 7 : -dt * 9))
    if (hand?.carries) this.free = (hand.goals ?? []).flatMap(({ pose }, i) => this.pile.at[i] || i === hand.place ? [] : [pose])
    this.quake = this.quake > .02 ? this.quake * Math.exp(-dt * 16) : 0
  }
  private get everyone() {
    return new Set([...this.pile.list, ...this.leaving, ...this.hand?.carries ? [this.hand.piece!] : []])
  }
  /** How far the ground shakes just now, in pixels. */
  get shake() { return this.quake && !this.calm ? Math.sin(this.now * 95) * this.quake * 1.8 : 0 }

  /** What to draw. An empty shelf is for scenes that take no boulders. */
  picture(empty = false): Omit<Picture, 'cliffs'> {
    // everyone starts with the standing pile, followed by pieces on their way out.
    const count = this.count
    const rocks = [...this.everyone].map((b, i): Drawn => {
      const dry = b.at[2] > 1.4
      return {
        ...(i < count ? { standing: i } : {}),
        shape: b.shape, material: b.material, at: b.at, by: b.by, yaw: b.yaw, cut: b.cut, lean: b.lean, fade: b.fade, dry, away: b.at[2] > .75,
        chosen: b === this.chosen ? 2.4 : 0, back: clamp(-.79 - b.at[2]), damp: dry ? .3 : .55,
      }
    })
    const shelf = empty ? [] : boulderShapes.map((shape): Drawn => {
      const { grow } = this.sprout[shape]
      return { ...this.shelfAt(shape, .001 + clamp(grow, 0, 1.08)), material: this.material, dry: true, damp: .3, fade: clamp(grow * 2) }
    })
    const ghosts = this.marks ? this.free.map((p): Drawn => ({ ...p, material: 'Slate', fade: this.marks })) : []
    return { rocks: [...rocks, ...shelf], rings: this.rings, ghosts, still: this.calm }
  }
}
