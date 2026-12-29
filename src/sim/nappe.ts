import { airLoad } from '@waterfallsim/studio/scene/decompression'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { riverFlow } from '@waterfallsim/studio/scene/discharge'
import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { slideCourse, slidePath, slideSlow } from '@waterfallsim/studio/scene/slide-flow'
import { syrupDrag } from '@waterfallsim/studio/scene/syrup'

export const LIP = 6.4
/** The flight of the falls as they are drawn here. It shapes the sheet, the
 * landing and the spray, whatever height they suggest. */
export function fallTime(s: Settings) {
  return (Math.sqrt((2 * LIP) / s.gravity) * (1 + Math.log10(1 + s.viscosity) * .12) * syrupDrag(s)) / s.fluidity
}
/** Falls that suggest a greater height can take the time that goes with it, and
 * water on a rock slope takes longer too: this many times. */
const askedSlow = (s: Settings) => (s.realHeight / LIP) ** (.5 * s.realPace) * slideSlow(s)
export const askedTime = (s: Settings) => fallTime(s) * askedSlow(s)
/** Seconds of its own clock that heavy clumps, tongues and bright white water
 * need on their way down. In less they flicker. Low falls show them from close
 * by and high ones have larger clumps, so both need longer than falls of ten
 * metres. The true time from ten metres or more is always enough, and a thread
 * of water is too thin to flicker at any speed. Clumps and tongues come in
 * between the height of the lip and ten metres, see realTallness in
 * real-shape.wgsl, and other liquids have none of this. */
export function calmTime(s: Settings) {
  const tall = s.realHeight / 10, shown = Math.min(1, 1.55 * Math.log2(Math.max(1, s.realHeight / LIP)))
  const tongues = s.surgeKind === 'Tongues' ? shown * Math.min(1, 2 * s.realSurges) : 0
  const heavy = Math.min(1, Math.max(2 * s.realLight - .5, 2.5 * shown * s.realClumps))
  const wide = Math.min(1, Math.max(0, (s.lip - .1) / .25))
  return 1.47 * wide * shareOf(s, 'Water') * clockSpeed(s) * Math.max(heavy * tall ** (tall < 1 ? -.25 : .07), tongues * Math.max(tall, 1 / tall) ** .25)
}
/** The sheet keeps its curve, so only the clock of the falling water runs
 * slower: this many times. */
export const tallTime = (s: Settings) => Math.max(askedSlow(s), calmTime(s) / fallTime(s))
/** How long the water is really on its way down, in seconds of its own clock. */
export const airTime = (s: Settings) => fallTime(s) * tallTime(s)
/** Seconds of that clock in one second on screen, in either direction. What must
 * not follow each other too fast on screen needs so many more of them. Slow
 * motion counts as one, so there everything keeps its place in time. */
export const clockSpeed = (s: Settings) => Math.max(1, Math.abs(s.fallDirection) * s.timeScale)

export const nappe = defineDials({
  jetBulk: [1, 'Curtain depth', 0, 2.4, .01, '×',
    'Build actual depth behind the rolling lip and the falling water. The flow sets the core size. Zero flattens the cross-section.'],
  jetToe: [1, 'Impact fan', 0, 2.4, .01, '×',
    'Spread the last part of the falling water into uneven sheets and aerated fingers over the impact.'],
  jetSun: [1, 'Sunlit spray', 0, 3, .01, '×',
    'Catch the sun through droplets and mist. Brightest when looking toward the light through the falls.'],
  jetLaunch: [0, 'Critical flow', 0, 100, 1, '%',
    'Blend lip projection toward the launch speed of a rectangular critical flow. Narrower outlets project farther. Lip projection still trims the result.'],
  jetTransport: [.89, 'Pulse definition', 0, 1, .01, '',
    'Keep short surges distinct on their way to the pool. Zero diffuses a pulse into its neighbours.'],
  jetFeed: [.66, 'Sheet contraction', 0, 1, .01, '',
    'Use discharge and local speed to thin the liquid core as it accelerates. Water thickness trims the optical path.'],
  jetAir: [24, 'Air spread', 0, 90, 1, 'mm/m',
    'Grow the aerated layer on each side of the clear core per metre of fall. Viscosity and surface tension resist breakup.'],
  jetRibs: [.68, 'Lip channels', 0, 1.6, .01, '×',
    'Divide the feed into smooth fast and slow lanes where it clears the sill. Zero makes a level glass edge.'],
  jetFold: [.66, 'Crest relief', 0, 1.5, .01, '×',
    'Round the cross-section of the rolling lip. Stronger relief exposes distinct ridges in grazing light.'],
  jetTear: [.77, 'Frayed edges', 0, 1.5, .01, '×',
    'Pull out fine strands from the margins. Thinner, more aerated jets split first.'],
  jetGlint: [.73, 'Surface facets', 0, 1.5, .01, '×',
    'Light the measured slope of the sheet together with its smaller ripples. Best seen from the side.'],
  jetScatter: [.78, 'Backlit foam', 0, 2, .01, '×',
    'Catch directional light in pockets of entrained air. Turn toward the sun to see the bright edges.'],
  jetGranules: [.74, 'Bubble detail', 0, 1.8, .01, '×',
    'Resolve small clusters of bubbles inside the whitewater. Distant clusters blend to prevent sparkle.'],
  jetDrag: [1, 'Spray drag', 0, 3, .01, '×',
    'Air slows the smallest droplets first. At zero every rebound follows a free ballistic arc.'],
  jetTail: [.58, 'Spray trails', 0, 2, .01, '×',
    'Stretch falling and rebounding droplets along their path. The exposure is shortest at the top of each arc.'],
  jetVeil: [.81, 'Impact veil', 0, 2, .01, '×',
    'Split impact mist into rising, curling banks of vapour. Mist density controls the overall amount.'],
})

export const hydraulicRecipes = {
  'Clear lip': { jetBulk:.94, jetToe:.48, jetSun:.83, jetLaunch: 24, jetFeed: .83, jetAir: 7, jetRibs:.27, jetFold:.47, jetTear:.29, jetGlint:1.03, jetVeil:.29 },
  'Lace': { jetBulk:.54, jetToe:1.42, jetSun:1.1, jetLaunch: 40, jetFeed: 1, jetAir: 34, jetRibs:1.26, jetFold:.98, jetTear:1.31, jetTail:.33 },
  'Flood': { jetBulk:1.38, jetToe:1.36, jetSun:1.25, jetLaunch: 58, jetFeed: .94, jetAir: 54, jetRibs:.86, jetGlint:.37, jetScatter:1.17, jetVeil:1.54, jetGranules:1.22 },
  'Strobe': { jetTransport: 1, jetDrag: 1.72, jetTail:0, jetGranules:1.36, jetGlint:1.25, jetTear:1.02 },
}

function outlet(s: Settings) {
  const shape = s.fallStrength / 100
  // Projected width of the main slot, including the two flared ends.
  const extra = s.waterfallShape === 'Horseshoe' ? 7.4 * (Math.sin(1.365) - .875 + .55)
    : s.waterfallShape === 'Victoria' ? 3.1 : 0
  return 3.9 * s.lip + extra * shape
}

/** At a rectangular critical section, q = h v and v² = g h.
 * Blend the resulting horizontal throw into the hand-authored trajectory.
 * Limit extreme low-gravity and treacle settings to the visible basin. */
export function jetReach(s: Settings, feed=riverFlow(s)) {
  if (!s.jetLaunch) return s.reach
  const critical = Math.cbrt((s.gravity * feed) / outlet(s))
  const ratio = critical * fallTime(s) / (1.48 + .75 * Math.sqrt(feed / 10.5))
  return s.reach * (1 + (Math.max(.22,Math.min(2.6,ratio))-1) * s.jetLaunch / 100)
}

function spread(s: Settings) {
  // A wetting-length Ohnesorge number and a relative surface tension
  // suppress fine breakup. These factors are artistic calibration, not a
  // universal correlation for mud, non-Newtonian liquids or freezing.
  const oh = s.viscosity * .001 / Math.sqrt(.01 * s.density * Math.max(1e-6,s.tension * .001))
  return .001 * airLoad(s) * s.jetAir * Math.min(2.2, Math.sqrt(72 / Math.max(1,s.tension))) / (1 + 1.8*oh)
}

/** A section at normalized flight time u. Conservation describes the
 * unbroken water alone. The entrained outer envelope adds no water.
 * See the paired optical approximation in cataract.wgsl. */
export function jetSection(s: Settings, u: number, feed=riverFlow(s)) {
  const width = outlet(s)
  const unitFlow = feed / width
  const distance = jetReach(s,feed) * (1-.48*Math.sqrt(s.freeze/100)) * (1.48+.75*Math.sqrt(feed/10.5))
  // Horizontal speed is distance / flight time. The drop grows as LIP * u², so vertical
  // speed is 2 * LIP * u / flight time. Dividing discharge per metre of lip by the
  // combined speed gives the liquid thickness before air is added.
  const speed = Math.hypot(distance,2*LIP*u) / fallTime(s)
  const depth = unitFlow / speed
  const air = 2 * spread(s) * LIP * u * u
  const voidFraction = feed ? air / (depth + air) : 0
  return {
    width, unitFlow, distance, speed, depth, voidFraction,
    reynolds: s.density * unitFlow / (.001*s.viscosity),
    weber: s.density * speed * unitFlow / (.001*Math.max(.001,s.tension)),
  }
}

/** A rock slope is solved for plain water on Earth. Its speed follows gravity
 * and thickness as that of a free fall does. */
const slopePace = (s: Settings) => Math.sqrt(2 * LIP / 9.81) / fallTime(s)
/** How fast the water of a rock slope arrives at the pool, all of it together. */
export const slopeSpeed = (s: Settings) => slopePace(s) * slideCourse(s).speed
/** One strand of that water, as slidePath has it, with its distance out from the lip. */
export function slopeSection(s: Settings) {
  const path = slidePath(s), pace = slopePace(s)
  return (across: number, t: number) => {
    const section = path(across, t)
    return { ...section, out: section.z + 3.26, speed: pace * section.speed }
  }
}

export function nappeUniforms(s: Settings) {
  return [
    outlet(s), LIP, spread(s), s.jetFeed,
    s.jetRibs,s.jetFold,s.jetTear,s.jetGlint,
    s.jetScatter,s.jetGranules,s.jetDrag*airLoad(s),s.jetTail,
    s.jetVeil, s.jetBulk, s.jetToe, s.jetSun,
  ]
}
