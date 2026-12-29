/**
 * Falls that boil in mid-air. The water froths below the lip, tears into
 * threads and turns to a bank of fog, so that part or all of it never lands.
 *
 * The transit of the falling water keeps the whole river, as files do. What is
 * still liquid at a point of the flight comes from here, and everything that
 * waits below reads it: waves, foam, wet rock, splash, dye and sound. The look
 * is in boil-falls.wgsl and boil-fog.wgsl.
 */
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { slides, type SlideWorld } from '@waterfallsim/studio/scene/rock-slide'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'
import type { Settings } from '@waterfallsim/studio/scene/settings'

/** The amount starts at zero, so a scene keeps its present look until it is raised. */
export const boilAway = defineDials({
  boilAway: [0, 'Boils away', 0, 1, .01, '×',
    'Let the falling water boil in mid-air. It froths, tears into threads and turns to a bank of fog. At 1 none of it lands.'],
  boilLevel: [.5, 'Boiled off by', .2, .95, .01, '',
    'Set how far down the last of the water turns to fog, from 0 at the lip to 1 at the pool. Needs Boils away.'],
  boilBank: [1, 'Fog bank size', .3, 2, .01, '×',
    'Set how far the fog billows out around the falls. Needs Boils away.'],
})
export const boilSettings = settingGroup({
  lock: 'Falls & river', dials: boilAway, words: 'alien evaporate vaporize flash steam sublimate mid-air',
})

/** A sound can be played without a scene, and then all of the water lands. */
type Boiling = Partial<Pick<Settings, 'boilAway' | 'freeze' | 'fallDirection'> & SlideWorld>
const smooth = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u) }

/** How much of the water boils away. Ice does not, nor does water that runs down rock or rises from the pool. */
export function boilAmount(s: Boiling) {
  const { boilAway = 0, freeze = 0, fallDirection = 1 } = s
  if (!boilAway || slides(s as SlideWorld)) return 0
  // The direction fade spans −0.25 to 0. At −0.125 the unfrozen part contributes
  // half its usual amount. At zero the factor is already 1.
  return boilAway * (1 - freeze / 100) * smooth(1 + 4 * fallDirection)
}
export const boils = (s: Boiling) => boilAmount(s) > 0

/** Where along the flight it starts to froth and where the last of it is gone, from 0 at the lip to 1. */
export function boilSpan(s: Pick<Settings, 'boilLevel'>) {
  // The control measures vertical distance and the sheet runs on flight time.
  // Since drop ∝ time², starting halfway to the cutoff in time puts the first
  // froth at one quarter of the selected drop.
  const gone = Math.sqrt(s.boilLevel)
  return [.5 * gone, gone] as const
}

/** The share of the water that is still liquid at this part of the flight. */
export function liquidShare(s: Boiling & Pick<Settings, 'boilLevel'>, flight: number) {
  const amount = boilAmount(s)
  if (!amount) return 1
  const [start, gone] = boilSpan(s)
  return 1 - amount * smooth((flight - start) / (gone - start))
}
/** The share of it that lands. */
export const landedShare = (s: Boiling) => 1 - boilAmount(s)

/** What is left of the foam along the banks. The pool laps there with the water
 * that lands and with its own current, as in pool.wgsl. */
export function lapShare(s: Boiling, flow: number, speed: number) {
  const lap = (landing: number) => Math.min(1, landing / 10 + .38 * Math.abs(speed))
  // Normalize after capping the two lap values. At flow 10 and speed 1, even a
  // completely evaporated fall leaves 38% from the current. A still, dry pool gets
  // a neutral multiplier to avoid 0/0.
  const whole = lap(flow)
  return whole > 0 ? lap(flow * landedShare(s)) / whole : 1
}
