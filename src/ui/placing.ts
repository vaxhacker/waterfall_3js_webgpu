import { Magnet } from '../placement/session'
import type { Land } from '../gpu/deer-sites'
import type { Place } from './chosen'
import { apart, slide, type Offer, type Site } from './sites'

/** What stands on the ground of a scene, a deer or a tree. `slot` is its
 * place in the list of the scene. */
export interface Standing extends Place { readonly slot: number, readonly y: number }

/** Where one comes to stand when a hand pulls it. */
export interface Move extends Place {
  /** A pull to another mark starts a new allowance there. */
  readonly site?: Site
  /** The new list, as text. */
  readonly text: string
  /** Why it stays behind the hand. */
  readonly why?: string
}
/** One of them in the hand. Every movement counts from where it was when the
 * hand took it, so it cannot drift. */
export interface Held extends Place {
  readonly home: Site
  /** Degrees. 0 faces the viewer, 90 faces right. */
  readonly heading: number
  accepts(hand: Place, unit?: number): boolean
  to(hand: Place, transfer?: boolean, unit?: number): Move
  /** The new list, or nothing where it has no room to turn. */
  face(heading: number): string | undefined
  /** The text from before. */
  readonly before: string
}

/** So far from its place one can be moved by hand, in meters. */
const leash = 1.2
const within = (place: Place, home: Place) => apart(place, home) <= leash + 1e-6
const centimetres = ({ x, z }: Place) => ({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 })
/** Whoever is this near to a place has it. */
const has = .8
/** The place that something has already counts as nearer, so nothing flickers between two. */
const stays = .84

/** What a scene has on its ground, as a hand moves it. It changes nothing
 * itself: every change is the new text for the setting that holds the list. */
export abstract class Placing<Wish extends Place, Thing extends Standing> {
  protected constructor(
    /** One for each place in the list, with gaps. */
    readonly slots: readonly (Wish | null)[],
    /** Where they really stand, in the order they were placed. */
    readonly all: readonly Thing[],
    protected readonly land: Land,
    /** The list as text. */
    private readonly text: string,
  ) {}
  get count() { return this.all.length }
  get full() { return this.count >= this.slots.length }
  /** Height of the pool, at the top of its floods. */
  get water() { return this.land.water }
  at(slot: number) { return this.all.find((thing) => thing.slot === slot) }
  /** This one, or the first there is. -1 without any. */
  chosen(slot: number) { return this.at(slot) ? slot : this.all[0]?.slot ?? -1 }
  /** Which way one faces, in degrees. */
  heading(slot: number) {
    const wish = this.slots[slot]
    return wish ? this.headingOf(wish) : 0
  }

  protected abstract headingOf(wish: Wish): number
  protected abstract turned(wish: Wish, heading: number): Wish
  /** The direction and height that can be kept in the scene. */
  protected abstract saved(wish: Wish): Wish
  protected settled(wish: Wish, thing: Thing): Wish { return { ...wish, ...centimetres(thing) } }
  /** A solver with several routes can try another before giving up. */
  protected abstract stand(wish: Wish, slot: number, others: readonly Thing[], reach: number, accept?: (thing: Thing) => boolean): Thing | undefined
  /** Other ways for it to stand as nearly the same, the nearest first. */
  protected ways(wish: Wish): readonly Wish[] { return [wish] }
  /** The same one as it would be on another place: with its direction there, or smaller. */
  protected abstract suited(wish: Wish, site: Site): readonly Wish[]
  protected abstract write(slots: readonly (Wish | null)[]): string
  /** What water does to it: "Too deep here". */
  protected abstract readonly wet: string
  protected get floor() { return this.water - .3 * this.land.wades }

  private others(slot: number) { return this.all.filter((thing) => thing.slot !== slot) }
  private put(changes: ReadonlyMap<number, Wish | null>) { return this.write(this.slots.map((old, i) => changes.has(i) ? changes.get(i)! : old)) }
  /** Puts one on a good place. Whoever is there already takes the old place of this one. */
  private send(slot: number, site: Site, offer: Offer<Thing>, home?: Site): Move | undefined {
    const wish = this.slots[slot]
    const thing = this.at(slot), there = this.all.find((other) => other.slot !== slot && apart(other, site) < has)
    if (!wish) return
    const free = this.others(slot).filter((other) => other !== there), spot = this.settle(wish, slot, site, free, offer)
    if (!spot) return
    const changes = new Map([[slot, spot.wish]])
    if (there) {
      const back = home ?? (thing && this.home(thing, offer)), own = this.slots[there.slot]
      const swapped = back && own && this.settle(own, there.slot, back, [...free, spot.thing], offer)
      if (!swapped) return
      changes.set(there.slot, swapped.wish)
    }
    return { x: spot.thing.x, z: spot.thing.z, text: this.put(changes), site }
  }
  /** Check the saved position itself. Rounding a good foothold can put it
   * across a ledge, where the scene would move it again. */
  private fit(wish: Wish, slot: number, others: readonly Thing[], reach: number, accept: (thing: Thing) => boolean) {
    const saved = this.saved(wish), first = this.stand(saved, slot, others, reach, accept)
    if (!first) return
    const placed = this.settled(saved, first)
    const thing = apart(first, placed) < 1e-6 ? first : this.stand(placed, slot, others, 0, accept)
    if (thing && accept(thing)) return { thing, wish: this.settled(placed, thing) }
    return
  }
  private settle(wish: Wish, slot: number, site: Site, others: readonly Thing[], offer: Offer<Thing>) {
    for (const [index, one] of this.suited(wish, site).entries()) for (const reach of [0, .6]) {
      const spot = this.fit({ ...one, x: site.x, z: site.z }, slot, others, reach, (thing) => within(thing, site) && !offer.flaw(thing))
      if (spot) return { ...spot, fallback: index > 0 }
    }
    return
  }
  /** The place one belongs to, or the spot where it stands, if that is none. */
  private home(thing: Thing, { sites }: Pick<Offer<Thing>, 'sites'>): Site {
    const near = [...sites].sort((a, b) => apart(a, thing) - apart(b, thing))[0]
    return near && within(thing, near) ? near : { x: thing.x, y: thing.y, z: thing.z, count: 0, name: '', heading: this.heading(thing.slot) }
  }
  /** The places where nobody stands and one more, or this one, could. */
  free(slot: number, offer: Offer<Thing>) {
    const wish = this.slots[slot], others = this.others(slot)
    return offer.sites.filter((site) => !this.all.some((thing) => apart(thing, site) < has) && (!wish || this.settle(wish, slot, site, others, offer)))
  }

  /** Another one on the best place that is free, or on this one. */
  add(wish: Wish, offer: Offer<Thing>, at?: Site) {
    const slot = this.slots.findIndex((_, i) => !this.at(i))
    if (slot < 0) return
    // Try every free place for the requested pose before changing it.
    let fallback: Wish | undefined
    for (const site of at ? [at] : offer.sites) {
      if (this.all.some((thing) => apart(thing, site) < has)) continue
      const spot = this.settle(wish, slot, site, this.all, offer)
      if (!spot) continue
      if (!spot.fallback) return { slot, text: this.put(new Map([[slot, spot.wish]])) }
      fallback ??= spot.wish
    }
    if (fallback) return { slot, text: this.put(new Map([[slot, fallback]])) }
    return
  }
  /** Sends one to a good place. */
  go(slot: number, site: Site, offer: Offer<Thing>) { return this.send(slot, site, offer)?.text }
  /** The nearest reachable place in this direction. A failed swap must
   * not strand the keyboard on the same occupied mark. */
  beside(slot: number, across: number, down: number, offer: Offer<Thing>, home?: Site) {
    const thing = this.at(slot), far = Math.hypot(across, down)
    if (!thing) return
    const ways = offer.sites.map((site) => {
      const dx = site.x - thing.x, dz = site.z - thing.z, away = Math.hypot(dx, dz)
      return { site, away, straight: (dx * across + dz * down) / (far * away) }
    })
    const ahead = ways.filter(({ away, straight }) => away > has && straight > .5)
    for (const { site } of ahead.sort((a, b) => a.away / a.straight - b.away / b.straight)) {
      const move = this.send(slot, site, offer, home)
      if (move) return move
    }
    return
  }
  /** Changes one where it stands. Nothing if its ground does not bear that. */
  change(slot: number, patch: Partial<Wish>, offer?: Pick<Offer<Thing>, 'sites' | 'flaw'>) {
    const old = this.slots[slot], now = this.at(slot)
    if (!old || !now) return
    const others = this.others(slot), home = offer ? this.home(now, offer) : now
    for (const reach of [0, leash]) for (const wish of this.ways({ ...old, x: now.x, z: now.z, ...patch })) {
      const spot = this.fit(wish, slot, others, reach, (thing) => within(thing, home) && !offer?.flaw(thing, 'space'))
      if (spot) return this.put(new Map([[slot, spot.wish]]))
    }
    return
  }
  remove(slot: number) { return this.put(new Map([[slot, null]])) }

  hold(slot: number, offer: Offer<Thing>, origin?: Site, marker: (site: Site) => Place = site => site): Held | undefined {
    const wish = this.slots[slot], now = this.at(slot)
    if (!wish || !now) return
    const { x, z } = now, others = this.others(slot), home = origin && within(now, origin) ? origin : this.home(now, offer), shown = !offer.flaw(now)
    // The herd, terrain and start are fixed for this gesture. Solve each
    // destination once, even if a hand hovers on the boundary for seconds.
    const destinations = new Map<Site, Move | undefined>()
    const fits = (thing: Thing) => within(thing, home) && !offer.flaw(thing, shown ? undefined : 'space')
    const destination = (site: Site) => {
      if (!destinations.has(site)) destinations.set(site, this.send(slot, site, offer, home))
      return destinations.get(site)
    }
    // Free marks at the edge are inset to make them tappable. Capture
    // where each mark is drawn, but settle at its real ground coordinates.
    type Target = Place & { site: Site }
    const magnet = new Magnet<Target>()
    const targets: Target[] = []
    for (const site of offer.sites) {
      // After a local adjustment even the home mark can be visibly free.
      const empty = !this.all.some(thing => apart(thing, site) < has)
      if (empty || apart(site, home) > .01) {
        const { x, z } = empty ? marker(site) : site
        targets.push({ x, z, site })
      }
    }
    const capture = (unit: number) => Math.max(.45, 17 / unit)
    const closer = (target: Target, hand: Place) => {
      const start = apart(now, hand)
      const lead = apart(target.site, home) > .01 ? Math.min(start, apart(home, hand)) : start
      return apart(target, hand) < stays * lead
    }
    const reachable = (target: Target, hand: Place, radius: number) =>
      apart(target, hand) < radius && closer(target, hand) && !!destination(target.site)
    return {
      accepts: (hand, unit = 32) => {
        const point = centimetres(hand)
        if (targets.some(target => reachable(target, hand, capture(unit)))) return true
        if (!within(point, home)) return false
        const thing = this.stand({ ...wish, ...point }, slot, others, 0, fits)
        return !!thing && fits(thing)
      },
      x, z, home, heading: this.headingOf(wish), before: this.text,
      to: (hand, transfer = true, unit = 32) => {
        // Check both sides of a swap before letting a mark latch. A nearer
        // blocked mark can share its capture area with a valid one on phones.
        const radius = transfer ? capture(unit) : 0
        const choices = targets.filter(target => reachable(target, hand, radius))
        const picked = magnet.pick(hand, choices, radius, 'markers')
        const sent = picked && closer(picked, hand) && destination(picked.site)
        if (sent) return apart(sent, hand) > .5 ? { ...sent, why: this.why(sent, hand, slot, offer) } : sent
        // A walker may have to turn to find a path. Keep the direction of
        // the last accepted step along with its rounded coordinates.
        let last: Thing | undefined
        const spot = centimetres(slide(now, hand, (place) => {
          const saved = centimetres(place)
          const thing = within(saved, home) && this.stand({ ...wish, ...saved }, slot, others, 0, fits)
          if (!thing || !fits(thing)) return false
          last = thing
          return true
        }))
        const text = last && apart(spot, now) >= .005 ? this.put(new Map([[slot, this.settled(wish, last)]])) : this.text
        return apart(spot, hand) > .3 ? { ...spot, text, why: this.why(spot, hand, slot, offer) } : { ...spot, text }
      },
      face: (heading) => {
        const next = { ...this.turned(wish, (heading % 360 + 360) % 360), x, z }
        const spot = this.fit(next, slot, others, .12, (thing) => within(thing, home) && !offer.flaw(thing, 'space'))
        if (spot) return this.put(new Map([[slot, spot.wish]]))
        return
      },
    }
  }
  /** What keeps one from going on toward the hand, in a few words: what is under the hand, or else what is in the way. */
  private why(from: Place, hand: Place, slot: number, { flaw }: Offer<Thing>) {
    const far = apart(from, hand), { ground, splash, clear } = this.land, wish = this.slots[slot], others = this.others(slot)
    const ahead = (meters: number) => ({ x: from.x + (hand.x - from.x) * meters / far, z: from.z + (hand.z - from.z) * meters / far }), next = ahead(Math.min(far, .35))
    for (const { x, z } of [hand, next]) {
      if (x > splash.left - .5 && x < splash.right + .5 && z < splash.front + .8) return 'The falls come down here'
      if (ground(x, z) < this.floor) return this.wet
    }
    if (others.some((other) => apart(other, next) < 1.3 * has)) return 'Too close together'
    if (!clear(next.x, next.z, .3)) return 'No room here'
    const thing = wish && this.stand({ ...wish, ...ahead(.12) }, slot, others, 0)
    return thing ? flaw(thing) ?? 'No farther from its place' : 'Too steep here'
  }
}
