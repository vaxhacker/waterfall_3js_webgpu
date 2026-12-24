import { herdOf, landOf, settle, siteKey, type Deer } from '../gpu/deer-sites'
import { deerRange, readDeer, writeDeer, type PlacedDeer, type PlacedHerd } from '../sim/placed-deer'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import type { Place } from './chosen'
import { Placing } from './placing'

/** What a deer is, without where. */
export type DeerWish = Pick<PlacedDeer, 'role' | 'stance'>
/** Where the first deer of a scene goes, on the right bank. */
const firstPlace = { x: 3.1, z: 2.6, heading: 0 }

/** The deer of a scene and their ground. */
export class Herding extends Placing<PlacedDeer, Deer> {
  constructor(private readonly s: Settings, terrain: Terrain) {
    super(readDeer(s.deer), herdOf(s, terrain), landOf(s, terrain), s.deer, deerRange)
  }
  get herd() { return this.all }
  protected override headingOf({ heading }: PlacedDeer) { return heading }
  protected override turned(deer: PlacedDeer, heading: number) { return { ...deer, heading } }
  protected override settle(wish: PlacedDeer, slot: number, others: readonly Deer[]) { return settle(this.s, this.land, wish, slot, others) }
  protected override write(herd: PlacedHerd) { return writeDeer(herd) }

  /** Another deer, at a place or beside the chosen one. */
  add(wish: DeerWish, beside = -1, place?: Place) {
    const slot = this.free, near = this.at(beside)
    if (slot < 0) return
    // It looks across the pool, or another way than its neighbour.
    const spot = place ? { ...place, heading: Math.atan2(-.7 - place.x, 4 - place.z) * 180 / Math.PI }
      : near ? { x: near.x + 1.5 * Math.sign(near.x || 1), z: near.z + .6, heading: near.heading * 180 / Math.PI + 40 } : firstPlace
    const deer = this.stand(slot, { ...wish, ...spot, heading: (spot.heading + 360) % 360 })
    return deer === undefined ? undefined : { slot, deer }
  }
}

let last: { key: string, terrain: Terrain, herding: Herding } | undefined
/** The map, the window around it and the ring in the scene all ask for the same one. */
export function herdingOf(s: Settings, terrain: Terrain) {
  const key = [s.deer, s.deerKind, s.deerSize, s.opening, siteKey(s, terrain)].join()
  if (last?.key !== key || last.terrain !== terrain) last = { key, terrain, herding: new Herding(s, terrain) }
  return last.herding
}
