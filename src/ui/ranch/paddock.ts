import type { Land } from '@waterfallsim/studio/graphics/deer-sites'
import { horsesOn, pasture, standHorse, type Horse } from '@waterfallsim/studio/graphics/horse-sites'
import { readHorses, writeHorses, type PlacedHorse } from '@waterfallsim/studio/scene/placed-horses'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { Placing } from '@waterfallsim/studio/ui/placing'
import { inside, open, openingShot, screenOf, screens, type Shot } from '@waterfallsim/studio/ui/herd-view'
import { apart, placesKey, type Offer, type Site } from '@waterfallsim/studio/ui/sites'

const marks = new WeakMap<Land, { key: string, offer: Offer<Horse> }>()

/** Keep the same landmarks for a whole drag, including its live scene edits. */
function marksOn(land: Land, key: string, shot: () => Shot) {
  const last = marks.get(land)
  if (last?.key === key) return last.offer
  const camera = shot()
  const candidates: Site[] = []
  for (let ix = -13; ix <= 13; ix++) for (let iz = -5; iz <= 12; iz++) {
    const x = ix / 2, z = iz / 2
    const heading = x < 0 ? 67.5 : 292.5
    const wish: PlacedHorse = { x, z, heading, coat: 'Bay', stance: 'Standing' }
    const horse = standHorse(land, wish, 0, [], 0)
    if (!horse) continue
    // Prefer places the opening camera can see. A narrow view can still
    // show the other bank on the map and in the herd picture.
    const framed = [-.9, .9].every(dx => inside(camera, [x + dx, horse.y + .15, z]) &&
      inside(camera, [x + dx, horse.y + 1.55, z]))
    const visible = framed && open(camera, [x, horse.y + 1, z], land)
    const count = (visible ? 100 : 45) - 7 * Math.hypot(Math.abs(x) - 3, z - 2.5) - 7 * (horse.y - land.water)
    candidates.push({ x, z, heading, count, y: horse.y, name: x < 0 ? 'Left bank' : 'Right bank' })
  }
  const sites: Site[] = []
  for (const site of candidates.sort((a, b) => b.count - a.count)) {
    if (sites.every(other => apart(site, other) >= 2.05)) sites.push({ ...site, name: `${site.name} · ${sites.length + 1}` })
    if (sites.length === 12) break
  }
  const offer = { sites, groups: [], done: true, aside: false, flaw: () => undefined }
  marks.set(land, { key, offer })
  return offer
}

class Paddock extends Placing<PlacedHorse, Horse> {
  protected override readonly wet = 'Horses need dry ground'
  constructor(land: Land, text: string, readonly offer: Offer<Horse>) {
    super(readHorses(text), horsesOn(land, text), land, text)
  }
  protected override headingOf(h: PlacedHorse) { return h.heading }
  protected override turned(h: PlacedHorse, heading: number) { return { ...h, heading } }
  protected override saved(h: PlacedHorse) { return readHorses(writeHorses([h]))[0]! }
  protected override stand(wish: PlacedHorse, slot: number, others: readonly Horse[], reach: number, accept?: (horse: Horse) => boolean) {
    return standHorse(this.land, wish, slot, others, reach, accept)
  }
  protected override suited(h: PlacedHorse, { heading }: Site) { return [{ ...h, heading }] }
  protected override write(slots: readonly (PlacedHorse | null)[]) { return writeHorses(slots) }
}

const cache = new WeakMap<Land, { text: string, paddock: Paddock }>()
export function paddockOf(s: Settings, terrain: Terrain) {
  const land = pasture(s, terrain)
  const last = cache.get(land)
  const screen = globalThis.innerHeight ? screenOf(innerWidth, innerHeight) : screens.computer
  const offer = marksOn(land, placesKey(s, terrain, screen), () => openingShot(s, terrain, screen))
  if (last?.text === s.horses && last.paddock.offer === offer) return last.paddock
  const paddock = new Paddock(land, s.horses, offer)
  cache.set(land, { text: s.horses, paddock })
  return paddock
}
