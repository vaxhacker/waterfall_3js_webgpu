import { mushrooms } from '../sim/life'
import { controls, type Settings } from '../sim/settings'
import { type ShroomLook, type ShroomPage, type ShroomSlider, shroomPageFor, shroomSliders } from './shroomz-settings'

/** Snapshot the authored values only. No modulation routes, lighting or other scene settings. */
export function shroomSnapshot(s: Settings): ShroomLook {
  const look = { mushroom: s.mushroom } as ShroomLook
  for (const key of shroomSliders) look[key] = s[key]
  return look
}

export function sliderValue(key: ShroomSlider, value: number) {
  const [, low, high, step] = controls[key]
  return Math.min(high, Math.max(low, Number((Math.round(value / step) * step).toFixed(2))))
}

// Hues wrap, unlike the tilt and twist dials. Take the short arc through red.
function between(key: ShroomSlider, a: number, b: number, fraction: number) {
  if (a === b || fraction <= 0) return a
  if (fraction >= 1) return b
  const delta = b - a
  if (Math.abs(delta) > 180 && (key === 'capHue' || key === 'capAccent' || key === 'alienHue')) {
    const [, low, high] = controls[key]
    const n = a + (delta - 360 * Math.sign(delta)) * fraction
    return sliderValue(key, n < low ? n + 360 : n > high ? n - 360 : n)
  }
  return sliderValue(key, a + delta * fraction)
}

/** Always use the two original looks, even when the thumb changes direction.
 * Mushroom kind is categorical, so follow the nearer end of the track. */
export function blendShrooms(a: ShroomLook, b: ShroomLook, percent: number): ShroomLook {
  const look = { mushroom: percent < 50 ? a.mushroom : b.mushroom } as ShroomLook
  for (const key of shroomSliders) look[key] = between(key, a[key], b[key], percent / 100)
  return look
}

/** A few related choices give each grove its own character. A large crown
 * gets more room, each palette has a common hue, and the motions stay slow. */
export function shuffleShrooms(random = Math.random): ShroomLook {
  const pick = (lo: number, hi: number) => lo + (hi - lo) * random()
  const sign = () => random() < .5 ? -1 : 1
  const mushroom = mushrooms[Math.floor(random() * mushrooms.length)] ?? 'Prism'
  const width = pick(.7, 1.6), hue = pick(0, 360)
  const spiral = random() < .5, sweep = sign()
  const look: ShroomLook = {
    mushroom,
    fungi: pick(24, 54) / width, fungusSize: pick(.8, 1.38), capWidth: width, capHeight: pick(.65, 1.55),
    capCurl: pick(-45, 60), capTilt: pick(-24, 24), capLobes: pick(0, 80),
    stemHeight: pick(.9, 1.75), stemWidth: pick(.72, 1.55), stemFoot: pick(0, 75),
    stemBend: pick(-55, 55), stemTwist: pick(-65, 65), stemDye: pick(0, 90),
    capHue: hue - 180, capHueSpread: pick(6, 96), capSaturation: pick(.9, 1.65),
    capFleck: pick(.15, 1.45), capWave: pick(0, 1.5), gillCount: pick(12, 52),
    capRings: spiral ? pick(0, 38) : pick(58, 95), capStripes: spiral ? pick(55, 95) : pick(0, 35),
    capRepeats: pick(4, 12), capAccent: (hue + pick(35, 130)) % 360, capSpiral: sweep * pick(12, 102),
    alienHue: hue, bioGlow: pick(.16, 1.05), capGlow: pick(.18, 1.1),
    spores: pick(0, 40), tendrils: random() < .25 ? pick(3, 12) : 0,
    shroomSway: pick(12, 64), shroomBreath: pick(12, 68), shroomTempo: pick(.35, 1.1), shroomSync: pick(0, 100),
    capDrift: sweep * pick(.4, 2.6), capCycle: random() < .5 ? sign() * pick(.3, 1) : 0, glowTravel: sign() * pick(20, 75),
  }
  for (const key of shroomSliders) look[key] = sliderValue(key, look[key])
  return look
}

/** Stay on this species and this page. Move part way toward a new look. */
export function varyShrooms(s: ShroomLook, page: ShroomPage, random = Math.random) {
  const other = shuffleShrooms(random)
  const patch: Partial<ShroomLook> = {}
  for (const key of shroomSliders) {
    if (shroomPageFor(key) !== page) continue
    patch[key] = between(key, s[key], other[key], .2 + .35 * random())
  }
  return patch
}

export interface SavedShrooms { name: string, look: ShroomLook }
const storageKey = 'cascade.shroomz.looks.v1'
export const nameLimit = 32

/** A stored look is data, never an unrestricted patch to the scene. */
export function savedShrooms(): SavedShrooms[] {
  try {
    const rows: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    if (!Array.isArray(rows)) return []
    const saved: SavedShrooms[] = []
    for (const row of rows) {
      if (typeof row?.name !== 'string' || !row.name.trim() || row.name.length > nameLimit) continue
      const { name, look } = row
      if (!mushrooms.includes(look?.mushroom)) continue
      if (!shroomSliders.every(key => Number.isFinite(look[key]) && look[key] >= controls[key][1] && look[key] <= controls[key][2])) continue
      saved.push({ name, look: shroomSnapshot(look) })
    }
    return saved
  } catch { return [] }
}

export function storeShrooms(saved: SavedShrooms[]) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(saved))
    return true
  } catch { return false }
}
