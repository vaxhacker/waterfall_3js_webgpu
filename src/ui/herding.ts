import { groundUnder, herdOf, settle, type Deer } from '../gpu/deer-sites'
import { deerLimit, deerRange, readDeer, writeDeer, type PlacedDeer } from '../sim/placed-deer'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import type { Place } from './chosen-deer'

/** What a deer is, without where. */
export type DeerWish = Pick<PlacedDeer, 'role' | 'stance'>
/** Where the first deer of a scene goes, on the right bank. */
const firstPlace = { x: 3.1, z: 2.6, heading: 0 }
const inRange = (meters: number) => Math.min(deerRange, Math.max(-deerRange, meters))

/** One deer in the hand. Every movement counts from where it was when the
 * hand took it, so it cannot drift. */
export interface HeldDeer {
  readonly x: number
  readonly z: number
  /** Degrees. */
  readonly heading: number
  /** The new text, or nothing where no ground carries it. */
  to(x: number, z: number): string | undefined
  face(heading: number): string | undefined
  /** The text from before. */
  readonly before: string
}

/** The deer of a scene and their ground, as a hand moves them. It changes
 * nothing itself: every change is the new text for the setting `deer`. */
export class Herding {
  /** One for each place in the list, with gaps. */
  readonly slots: readonly (PlacedDeer | null)[]
  /** Where they really stand, in the order they were placed. */
  readonly herd: readonly Deer[]
  private readonly ground: Deer['ground']

  constructor(private readonly s: Settings, terrain: Terrain) {
    this.slots = readDeer(s.deer)
    this.herd = herdOf(s, terrain)
    this.ground = groundUnder(terrain)
  }
  get count() { return this.herd.length }
  get full() { return this.count >= deerLimit }
  at(slot: number) { return this.herd.find((deer) => deer.slot === slot) }
  /** This deer, or the first there is. -1 without any. */
  chosen(slot: number) { return this.at(slot) ? slot : this.herd[0]?.slot ?? -1 }

  /** The place of the hand, if this deer had to stand somewhere else. */
  missed(slot: number, hand: Place | undefined) {
    const deer = this.at(slot)
    return hand && deer && Math.hypot(hand.x - deer.x, hand.z - deer.z) > .15 ? hand : undefined
  }

  private write(slot: number, deer: PlacedDeer | null) {
    return writeDeer(this.slots.map((old, i) => i === slot ? deer : old))
  }
  private stand(slot: number, wish: PlacedDeer) {
    const place = settle(this.s, this.ground, wish, slot, this.herd.filter((deer) => deer.slot !== slot))
    return place && this.write(slot, { ...wish, x: place.x, z: place.z })
  }
  /** Changes a deer, or brings it to the nearest ground that carries it.
   * Nothing if there is no such ground. */
  change(slot: number, patch: Partial<PlacedDeer>) {
    const old = this.slots[slot], now = this.at(slot)
    return old ? this.stand(slot, { ...old, ...(now ? { x: now.x, z: now.z } : {}), ...patch }) : undefined
  }
  hold(slot: number): HeldDeer | undefined {
    const deer = this.slots[slot], now = this.at(slot)
    if (!deer || !now) return
    const { x, z } = now, { heading } = deer
    return {
      x, z, heading, before: this.s.deer,
      to: (x, z) => this.stand(slot, { ...deer, x: inRange(x), z: inRange(z) }),
      face: (heading) => this.stand(slot, { ...deer, x, z, heading: (heading % 360 + 360) % 360 }),
    }
  }
  /** Another deer, at a place or beside the chosen one. */
  add(wish: DeerWish, beside = -1, place?: Place) {
    // One that found no ground here gives up its place.
    const slot = this.slots.findIndex((_, i) => !this.at(i)), near = this.at(beside)
    if (slot < 0) return
    // It looks across the pool, or another way than its neighbour.
    const spot = place ? { ...place, heading: Math.atan2(-.7 - place.x, 4 - place.z) * 180 / Math.PI }
      : near ? { x: near.x + 1.5 * Math.sign(near.x || 1), z: near.z + .6, heading: near.heading * 180 / Math.PI + 40 } : firstPlace
    const deer = this.stand(slot, { ...wish, ...spot, heading: (spot.heading + 360) % 360 })
    return deer === undefined ? undefined : { slot, deer }
  }
  remove(slot: number) { return this.write(slot, null) }
}

let last: { key: string, terrain: Terrain, herding: Herding } | undefined
/** The map, the window around it and the ring in the scene all ask for the same one. */
export function herdingOf(s: Settings, terrain: Terrain) {
  const key = [s.deer, s.deerKind, s.deerSize, s.opening].join()
  if (last?.key !== key || last.terrain !== terrain) last = { key, terrain, herding: new Herding(s, terrain) }
  return last.herding
}
