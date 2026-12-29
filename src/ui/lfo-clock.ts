import { controls, lfoDials, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { beatTime, studioBeats, studioValue } from '@waterfallsim/studio/ui/studio-options'

/** The scope and the pinned beat strip must hear the same oscillator.
 * The shared timing registry chooses LFO tempo for these four divisions,
 * leaves the free-running clock alone and uses score tempo on other devices. */
export function cycleMs(key: Parameter, s: Settings) {
  if (controls[key] !== lfoDials.division) return
  const scale = studioBeats(key)
  if (scale) return beatTime(key, scale, s)
}

/** The division can be unchanged when a tempo edit moves the clock. */
export function cycleChanged(key: Parameter, before: Settings, after: Settings) {
  return cycleMs(key, before) !== cycleMs(key, after)
}

export function cycleTime(ms: number) {
  return ms >= 10000 ? `${Number((ms / 1000).toFixed(2))} s` : `${Math.round(ms)} ms`
}

/** Each of the four voices has the same quarter-beat grid. The eight
 * octave detents are shortcuts. Automation can land between the steps. */
export function cycleName(beats: number) {
  return studioValue('divisionA', beats) ?? `${Number(beats.toFixed(3))} beats`
}
