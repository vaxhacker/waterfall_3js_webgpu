import { herdOf, landOf, siteKey, standsAt, type Deer } from '@waterfallsim/studio/graphics/deer-sites'
import { readDeer, writeDeer, type PlacedDeer, type PlacedHerd } from '@waterfallsim/studio/scene/placed-deer'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { Placing } from '@waterfallsim/studio/ui/placing'
import type { Offer, Site } from '@waterfallsim/studio/ui/sites'

/** What a deer is, without where. */
export type DeerWish = Pick<PlacedDeer, 'role' | 'stance'>

/** The deer of a scene and their ground. */
export class Herding extends Placing<PlacedDeer, Deer> {
  protected override readonly wet = 'Too deep here'
  constructor(private readonly s: Settings, terrain: Terrain) {
    super(readDeer(s.deer), herdOf(s, terrain), landOf(s, terrain), s.deer)
  }
  get herd() { return this.all }
  /** Marks are scored for a standing buck. When a grazing doe is hidden,
   * try turning just the newcomer a little either way, then turn her around. */
  override add(wish: PlacedDeer, offer: Offer<Deer>, at?: Site) {
    const added = super.add(wish, offer, at)
    if (added || at || !this.count || this.full || wish.role !== 'female' || wish.stance !== 'Grazing') return added
    for (const turn of [15, -15, 180]) {
      const sites = offer.sites.map((site) => ({ ...site, heading: (site.heading + turn + 360) % 360 }))
      const turned = super.add(wish, { ...offer, sites })
      if (turned) return turned
    }
    return
  }
  protected override headingOf({ heading }: PlacedDeer) { return heading }
  protected override turned(deer: PlacedDeer, heading: number) { return { ...deer, heading } }
  protected override saved(wish: PlacedDeer) { return readDeer(writeDeer([wish]))[0]! }
  protected override settled(wish: PlacedDeer, deer: Deer) {
    const placed = super.settled(wish, deer)
    return deer.stance === 'Walking' ? { ...placed, heading: deer.heading * 180 / Math.PI } : placed
  }
  protected override stand(wish: PlacedDeer, slot: number, others: readonly Deer[], reach: number, accept?: (deer: Deer) => boolean) {
    return standsAt(this.s, this.land, wish, slot, others, reach, accept)
  }
  /** Whoever drinks or lies down may turn for it. */
  protected override ways(deer: PlacedDeer) {
    const free = deer.stance === 'Drinking' || deer.stance === 'Lying down'
    return (free ? [0, 25, -25, 50, -50, 80, -80, 110, -110] : [0]).map((turn) => ({ ...deer, heading: (deer.heading + turn + 360) % 360 }))
  }
  /** With no water in reach a thirsty deer stands there, and so does one without a level bed. */
  protected override suited(deer: PlacedDeer, { heading }: Site) {
    const there = { ...deer, heading }
    return deer.stance === 'Standing' || deer.stance === 'Walking' ? [there] : [there, { ...there, stance: 'Standing' as const }]
  }
  protected override write(herd: PlacedHerd) { return writeDeer(herd) }
}

let last: { key: string, terrain: Terrain, herding: Herding } | undefined
/** The map and the window around it both ask for the same one. */
export function herdingOf(s: Settings, terrain: Terrain) {
  const key = [s.deer, s.deerKind, s.deerSize, s.opening, siteKey(s, terrain)].join()
  if (last?.key !== key || last.terrain !== terrain) last = { key, terrain, herding: new Herding(s, terrain) }
  return last.herding
}
