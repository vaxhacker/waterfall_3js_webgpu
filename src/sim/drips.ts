import { beadNoise } from '@waterfallsim/studio/scene/liquid-forms'
import type { Settings } from '@waterfallsim/studio/scene/settings'

// How water leaves a wet surface from below. A bead fills, sags into a pear,
// then falls on a neck that thins to nothing. What was in the neck becomes one
// or two small drops, and the stump above it springs back and fills again.
// With more water the neck grows into a string.
//
// Measured on a dripping tap, where a drop is 2.5 mm. Drops of any other size
// move at the pace that gravity gives their size, so all of them look like
// water seen from closer or from farther away. The shapes are in gpu/drips.wgsl.

export const maxDripPlaces = 32

const step = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** Simultaneous outlets. With no spread, each form feeds one stream. */
export function dripPlaces(s: Settings) {
  return Math.min(maxDripPlaces, Math.max(1, s.orbDripSpread > 0 ? Math.round(s.orbDripSites) : 1, Math.round(s.orbCount)))
}

/** Drop number `event` lets go when the drip clock reads this. Drops that vary
 * in size also come at uneven times. */
export function dripMoment(s: Settings, event: number) {
  const uneven = Math.min(0.8, 1.7 * s.orbDripVar)
  return event + uneven * (beadNoise(s.orbSeed + 7, event) - 0.5)
}

/** 0 for water and metal, 1 for honey and lava, which draw out long thick
 * threads, fall away slowly and shed no small drops. */
export function dripThickness(s: Settings) {
  return step(1.3, 3.6, Math.log10(1 + s.viscosity))
}

/** Pace of a drop of this size, in radians per second, against a dripping tap. */
export function dripPace(s: Settings, radius: number) {
  const pull = (s.tension * s.orbTension * 1000) / (72 * s.density)
  return 3.07 * Math.sqrt((s.gravity * Math.min(2.5, Math.max(0.4, pull))) / radius)
}

export interface HangingDrop {
  /** Of the drop itself. */
  radius: number
  /** From the wet surface down to its centre. */
  reach: number
  /** Speed at which it is falling away. */
  speed: number
  /** 0 while it hangs, 1 when it lets go. */
  gone: number
  /** How far the drop and the wet surface run into each other. */
  fillet: number
  /** Where the neck widens into the surface: radius and length. */
  foot: number
  flare: number
  /** Radius of the neck at both ends. */
  top: number
  end: number
  /** Small drops forming in the neck: how far down, and radius. */
  beads: [number, number, number, number]
}

/** Drop number `event` under a form of this radius, at a reading of the drip
 * clock up to its own moment. */
export function hangingDrop(s: Settings, event: number, phase: number, parent: number): HangingDrop {
  const places = dripPlaces(s), rate = s.orbDrip, vary = s.orbDripVar, seed = s.orbSeed
  const end = dripMoment(s, event), life = Math.max(1e-3, (end - dripMoment(s, event - places)) / rate)
  const left = Math.min(life, Math.max(0, (end - phase) / rate)), since = life - left, share = since / life
  // Each place gets its own share of the water. On a sphere most of it goes to
  // the bottom.
  const place = (event - 1) % places, forms = Math.round(s.orbCount)
  const most = place < forms || place % forms < Math.round(s.orbRibbons) ? 1 : 0.68
  const fed = s.orbDripRadius * most * (1 + vary * (0.5 - 1.3 * beadNoise(seed + 6, place)))
  const usual = Math.min(parent * 0.32, fed)
  const full = Math.min(parent * 0.32, fed * (1 + 0.6 * (2 * beadNoise(seed + 1, event) - 1) * vary))
  const thick = dripThickness(s), g = s.gravity * (1 - 0.8 * thick)
  const pace = Math.sqrt(usual / s.gravity)
  // A place that lets go every few moments never quite closes its neck.
  const string = 1 - step(1.5, 6, places / rate / pace)
  const stretch = s.orbDripLength * (1 + 1.6 * string + 1.2 * thick)
  let length = full * stretch * (1 + 0.8 * vary * (2 * beadNoise(seed + 2, event) - 1))
  let falling = (Math.sqrt(s.orbDripKick ** 2 + 2 * g * length) - s.orbDripKick) / g
  if (falling > 0.8 * life) {
    falling = 0.8 * life
    length = falling * (s.orbDripKick + 0.5 * g * falling)
  }
  const seconds = Math.max(0, falling - left), gone = falling > 0 ? seconds / falling : 1 - left / life
  const beads: HangingDrop['beads'] = [0.5, 0, 0.75, 0]
  let kept = 1
  // Short threads retract into the main drop. Give satellites a gradual
  // onset, and deduct their final volume from the parent exactly once.
  const satellite = 1 - step(.12, .5, thick)
  if (satellite) {
    const swell = step(0.5, 1, gone)
    for (const [j, least, chance] of [[0, 1, 0.12], [1, 2.4, 0.4]] as const) {
      const odds = beadNoise(seed + 3 + j, event), size = beadNoise(seed + 11 + j, event)
      if (vary > 0 && odds < chance) continue
      const fraction = satellite * step(least, least + .6, length / full)
      const r = full * fraction * (j ? 0.12 + 0.12 * size : 0.2 + 0.15 * size)
      if (r < .001) continue
      kept -= (r / full) ** 3
      beads[2 * j] = (j ? 0.7 : 0.38) + 0.14 * vary * (2 * odds - 1)
      beads[2 * j + 1] = r * swell
    }
  }
  // The stump left by the drop before springs back, faster than it fills. What
  // was in it is the start of this drop.
  const slack = pace * (1.1 + 2 * string + 3 * thick), back = Math.exp(-since / slack), taken = 1 - Math.exp(-since / pace)
  const radius = full * Math.max(0.01, Math.cbrt(kept * lerp(0.2 * taken, 1, share)))
  const stump = (0.12 + 0.42 * string) * usual * stretch + 0.5 * usual
  const bounce = back * (0.7 + 0.3 * Math.cos(dripPace(s, usual) * 0.8 * since))
  // A fast supply feeds a continuous core while individual bulbs separate.
  const neck = .72 * radius, rope = usual * (.52 * string + .22 * thick), parting = step(0, .4, gone)
  // Inertial pinch-off scales as time remaining to the 2/3 power, viscous
  // pinch-off linearly. Blend the two limits (Li & Sprittles, JFM 2016).
  const leftFraction = 1 - gone
  const pinch = lerp(Math.cbrt(leftFraction ** 2), leftFraction, thick)
  const cone = 0.22 * usual * (stretch + 1) + 0.25 * usual
  const reach = radius * (1.15 * step(0, 1, share) - 0.1) + stump * bounce + s.orbDripKick * seconds + 0.5 * g * seconds * seconds
  return {
    radius,
    reach,
    speed: s.orbDripKick + g * seconds,
    gone,
    fillet: usual * lerp(lerp(0.34, 0.8, share), 0.34, step(0, 0.8, gone)),
    foot: usual * 0.42 * Math.max(back, parting) * step(0.2, 1, reach / usual),
    flare: lerp(0.4 * usual, cone, Math.max(back, parting)),
    top: lerp(lerp(rope, neck, step(0, 0.3, share)), rope, Math.sqrt(gone)),
    end: neck * pinch / Math.sqrt(1 + (0.6 * (length * gone * gone)) / Math.max(1e-4, full)),
    beads,
  }
}
