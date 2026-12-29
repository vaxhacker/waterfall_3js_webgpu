import { debrisForms, debrisMaterials, type DebrisForm } from '@waterfallsim/studio/scene/debris-design'
import { riverFlow } from '@waterfallsim/studio/scene/discharge'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export interface DebrisFeed {
  /** Fraction of the next piece already accrued and the last piece released. */
  fraction: number
  sequence: number
}

export function forwardFeed(s: Settings) {
  return s.freeze < 99 && s.fallDirection > 0 && riverFlow(s) > 0
}

/** Extra lift at a pool outlet. Wrapped worlds ignore the collision raster. */
export function outletLift(s: Settings, terrain: Terrain | undefined, x: number, z: number, level: number) {
  if (!terrain || s.space === 'Klein bottle' || s.space === 'Möbius strip') return 0
  const bed = terrain.at(x, z)
  return bed > 0 ? Math.max(0, bed - level) : 0
}

const year = (s: Settings, time: number) => time / s.seasonLength % 1

/** Releases per simulated minute. The seasonal feed follows the runoff
 * calendar even if the actual weather is being operated by hand. */
export function releaseRate(s: Settings, time: number) {
  if (s.debrisCycle === 'Steady') return s.debrisRate
  if (s.debrisCycle === 'Storm surge') {
    const surge = .5 + .5 * Math.cos(time * Math.PI / 10)
    return s.debrisRate * (.15 + 3.85 * surge ** 6)
  }
  const spring = Math.sin(year(s, time) * 2 * Math.PI)
  return s.debrisRate * (.12 + (spring > 0 ? 2.3 : 1.7) * spring ** 4)
}

/** Independent of the spray RNG. A switch of material never changes the
 * future order of the mixture. Leaves peak in autumn, wood in the thaw. */
export function nextPiece(s: Settings, time: number, sequence: number) {
  let form: DebrisForm
  if (s.debrisKind === 'Mixed') {
    const n = sequence - 1
    form = debrisForms[n % debrisForms.length]!
    if (s.debrisCycle === 'Seasonal' && n % 3 !== 0) {
      const season = year(s, time)
      if (season > .6 && season < .9) form = 'Leaves'
      if (season > .1 && season < .4) form = n % 2 ? 'Branches' : 'Logs'
    }
  } else form = s.debrisKind
  const material = debrisMaterials[form]
  const radius = Math.min(.6, s.debrisSize * material.size * (1 + s.debrisSpread / 100 * Math.cos(sequence * 1.7)))
  const second = s.debrisOutlet === 'A + B' && sequence % 2 === 0
  return { form, radius, x: second ? s.debrisBX : s.debrisAX, z: second ? s.debrisBZ : s.debrisAZ }
}

export interface DebrisMark {
  x: number
  z: number
  form: DebrisForm
}
