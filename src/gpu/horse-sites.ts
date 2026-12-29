import { occupied } from '@waterfallsim/studio/placement/scene'
import { cm, distance } from '@waterfallsim/studio/placement/world'
import { readHorses, type PlacedHorse } from '@waterfallsim/studio/scene/placed-horses'
import { authoredSettings, type Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { landOf, siteKey, type Land } from '@waterfallsim/studio/graphics/deer-sites'

export interface Horse extends PlacedHorse {
  slot: number
  y: number
}

const pastures = new WeakMap<Terrain, { key: string; land: Land }>()
export function pasture(settings: Settings, terrain: Terrain) {
  const s = authoredSettings(settings)
  const key = [
    siteKey(s, terrain),
    s.opening,
    s.xmasTrees,
    s.xmasKind,
    s.xmasWidth,
    s.deer,
    s.deerSize,
    s.deerKind,
  ].join()
  const last = pastures.get(terrain)
  if (last?.key === key) return last.land
  const base = landOf(s, terrain)
  const taken = occupied(s, terrain)
  const land = {
    ...base,
    clear: (x: number, z: number, near: number) =>
      base.clear(x, z, near) && taken.every(o => Math.hypot(x - o.x, z - o.z) >= near + o.radius),
  }
  pastures.set(terrain, { key, land })
  return land
}

// Both the map and the renderer fit the same four feet. Try the exact
// centimetre first, then nearby steps in rings when the terrain changes.
export function standHorse(
  land: Land,
  wish: PlacedHorse,
  slot: number,
  others: readonly Horse[],
  reach: number,
  accept?: (h: Horse) => boolean,
) {
  const { ground, splash, water } = land
  const angle = (wish.heading * Math.PI) / 180,
    sin = Math.sin(angle),
    cos = Math.cos(angle)
  function tryAt(x: number, z: number) {
    if (Math.abs(x) > 6.65 || z < -3 || z > 6.45) return
    if (x > splash.left - 0.8 && x < splash.right + 0.8 && z < splash.front + 1) return
    const y = ground(x, z)
    if (y < water || y > water + 3 || others.some(o => distance(o, { x, z }) < 1.94)) return
    let low = y,
      high = y
    for (const f of [-0.56, 0.52]) {
      for (const side of [-0.17, 0.17]) {
        const foot = ground(x + f * sin - side * cos, z + f * cos + side * sin)
        low = Math.min(low, foot)
        high = Math.max(high, foot)
      }
    }
    if (low < water - 0.03 || high - low > 0.28 || !land.clear(x, z, 0.87)) return
    const nose = ground(x + sin * 1.07, z + cos * 1.07)
    if (wish.stance === 'Grazing' && (nose < water || Math.abs(nose - y) > 0.19)) return
    const horse = { ...wish, x, y, z, slot }
    if (!accept || accept(horse)) return horse
    return
  }
  const exact = tryAt(wish.x, wish.z)
  if (exact) return exact
  for (let step = 1; step * 0.1 <= reach + 0.001; step++) {
    const n = step * 6
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n
      const found = tryAt(cm(wish.x + Math.cos(a) * step * 0.1), cm(wish.z + Math.sin(a) * step * 0.1))
      if (found) return found
    }
  }
  return
}

const cache = new WeakMap<Land, { text: string; all: Horse[] }>()
export function horsesOn(land: Land, text: string) {
  const last = cache.get(land)
  if (last?.text === text) return last.all
  const all: Horse[] = []
  for (const [slot, wish] of readHorses(text).entries()) {
    if (!wish) continue
    const horse = standHorse(land, wish, slot, all, 1.2)
    if (horse) all.push(horse)
  }
  cache.set(land, { text, all })
  return all
}
