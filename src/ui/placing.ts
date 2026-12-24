import type { Land } from '../gpu/deer-sites'
import type { Place } from './chosen'

/** What stands on the ground of a scene, a deer or a tree. `slot` is its
 * place in the list of the scene. */
export interface Standing extends Place { readonly slot: number, readonly y: number }

/** One of them in the hand. Every movement counts from where it was when the
 * hand took it, so it cannot drift. */
export interface Held extends Place {
  /** Degrees. 0 faces the viewer, 90 faces right. */
  readonly heading: number
  /** The new text, or nothing where no ground carries it. */
  to(x: number, z: number): string | undefined
  face(heading: number): string | undefined
  /** The text from before. */
  readonly before: string
}

/** What a scene has on its ground, as a hand moves it. It changes nothing
 * itself: every change is the new text for the setting that holds the list. */
export abstract class Placing<Wish extends Place, Thing extends Standing> {
  protected constructor(
    /** One for each place in the list, with gaps. */
    readonly slots: readonly (Wish | null)[],
    /** Where they really stand, in the order they were placed. */
    readonly all: readonly Thing[],
    protected readonly land: Land,
    /** The list as text, and how far from the middle one can stand, in meters. */
    private readonly text: string, private readonly range: number,
  ) {}
  get count() { return this.all.length }
  get full() { return this.count >= this.slots.length }
  /** Height of the ground. */
  get ground() { return this.land.ground }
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

  /** The place of the hand, if this one had to stand somewhere else. */
  missed(slot: number, hand: Place | undefined) {
    const thing = this.at(slot)
    return hand && thing && Math.hypot(hand.x - thing.x, hand.z - thing.z) > .15 ? hand : undefined
  }

  protected abstract headingOf(wish: Wish): number
  protected abstract turned(wish: Wish, heading: number): Wish
  /** The nearest ground that carries it. */
  protected abstract settle(wish: Wish, slot: number, others: readonly Thing[]): Place | undefined
  protected abstract write(slots: readonly (Wish | null)[]): string

  /** The first place in the list for another one, or -1. One that found no
   * ground here gives up its place. */
  protected get free() { return this.slots.findIndex((_, i) => !this.at(i)) }
  protected stand(slot: number, wish: Wish) {
    const place = this.settle(wish, slot, this.all.filter((thing) => thing.slot !== slot))
    return place && this.put(slot, { ...wish, x: place.x, z: place.z })
  }
  private put(slot: number, wish: Wish | null) { return this.write(this.slots.map((old, i) => i === slot ? wish : old)) }
  /** Changes one, or brings it to the nearest ground that carries it.
   * Nothing if there is no such ground. */
  change(slot: number, patch: Partial<Wish>) {
    const old = this.slots[slot], now = this.at(slot)
    return old ? this.stand(slot, { ...old, ...(now ? { x: now.x, z: now.z } : {}), ...patch }) : undefined
  }
  hold(slot: number): Held | undefined {
    const wish = this.slots[slot], now = this.at(slot)
    if (!wish || !now) return
    const { x, z } = now, near = (meters: number) => Math.min(this.range, Math.max(-this.range, meters))
    return {
      x, z, heading: this.headingOf(wish), before: this.text,
      to: (x, z) => this.stand(slot, { ...wish, x: near(x), z: near(z) }),
      face: (heading) => this.stand(slot, this.turned({ ...wish, x, z }, (heading % 360 + 360) % 360)),
    }
  }
  remove(slot: number) { return this.put(slot, null) }
}
