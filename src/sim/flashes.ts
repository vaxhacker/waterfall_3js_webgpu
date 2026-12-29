import { opposite, type Crossfader, type Side } from '@waterfallsim/studio/scene/crossfader'
import { macroKeys } from '@waterfallsim/studio/scene/macro-dials'
import { macros } from '@waterfallsim/studio/scene/macros'
import { channels, presetView, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import type { SlideOptions, Transition } from '@waterfallsim/studio/scene/slides'
import { cueView, sceneIndex, type Tour } from '@waterfallsim/studio/scene/tours'

const sidechain = 1 << channels.length

/** Macros move by themselves only when something is routed to them. */
const macroTargets = (s: Settings, key: Parameter) =>
  macroKeys.flatMap((macro, i) => (s.routes[macro] ? (macros(s)[i]?.targets.filter(target => target.key === key) ?? []) : []))

type Differs = (key: Parameter, value: number) => boolean
const against = (partner: Settings): Differs => (key, value) => partner[key] !== value

/** Whether the scene can show lightning while nobody touches a control.
 * Counts what its mappings allow, not what they do at this moment. A morph
 * keeps the mappings and moves the dials toward those of its partner. */
function canFlash(s: Settings, differs: Differs = () => false) {
  if (s.lightning > 0) return true
  if (macroTargets(s, 'lightning').some(({ low, home, high }) => Math.max(low, home, high) > 0)) return true
  const { source, targets } = s.octopus
  if (targets.some(({ key, low, home, high }) => key === 'lightning' && Math.max(low, home, high) > 0)
    && (s.octopus.mix || macroTargets(s, source).length || activeRoute(s, source, differs))) return true
  return activeRoute(s, 'lightning', differs)
}

// An absolute mapping to zero can still move a nonzero input through a
// reversed arm. Compare to the saved setting, including for signed inputs.
function activeRoute(s: Settings, key: Parameter, differs: Differs) {
  const mask = s.routes[key] ?? 0
  return [...channels, undefined].some((channel, i) => {
    const bit = 1 << i
    if (!(mask & bit) || s.routeAmounts[key]?.[bit] === 0) return false
    const range = s.routeRanges[key]?.[bit]
    // A constant range can sit exactly on the saved input. As the input
    // blends toward a different value, the arm pivots there and the same
    // absolute range pulls it away from that new pivot.
    if (range) return range.min !== s[key] || range.max !== s[key] || (key !== 'lightning' && differs(key, s[key]))
    if (bit === sidechain || !channel) return true
    // An oscillator at zero depth is silent unless something raises that too.
    const depth = `depth${channel}` as const
    return s[depth] !== 0 || differs(depth, 0) || !!s.routes[depth] || macroTargets(s, depth).length > 0
  })
}

const morphs = (mode: Transition) => mode.endsWith('morph')

/** Whether a morph from one scene to another shows lightning: that of either,
 * or what the second adds to the first on the way. */
export const morphFlashes = (from: Settings, to: Settings) => canFlash(to) || canFlash(from, against(to))

/** Lightning in the scene, or on either side of its A/B mix. */
export function sceneFlashes(settings: Settings, mix?: Crossfader) {
  return canFlash(settings) || (!!mix && (sideFlashes(mix, 'A') || sideFlashes(mix, 'B')))
}

/** One side of an A/B mix, with what the other can add to it. */
export function sideFlashes(mix: Crossfader, side: Side) {
  return canFlash(mix.slot(side).settings, morphs(mix.mode) ? against(mix.slot(opposite(side)).settings) : undefined)
}

/** A transition that washes the screen in light and lets go again at once. */
export const washes = ({ mode, cutFlash = 0, fadeLight = 0, out, in: enter }: SlideOptions) =>
  mode === 'Cut' ? cutFlash > 0 : mode === 'Fade' && fadeLight > 20 && out + enter < 1

/** Whether anything in a tour flashes: lightning at a stop or on the way to
 * the next, and flashes in the transitions themselves. The last stop has a
 * transition only when the tour loops. Next can pass over stops, so a stop
 * may morph into any later one. */
export function tourFlashes({ cues, loop }: Pick<Tour, 'cues' | 'loop'>): boolean {
  if (cues.some((cue, i) => (loop || i < cues.length - 1) && washes(cue))) return true
  const views = cues.map(cue => cueView(cue) ?? presetView(sceneIndex(cue.scene)))
  // Reachable destinations only accumulate as we walk backwards. Check
  // each requested dial once per destination, even on a long run of the
  // same mapping. All previously checked values match the first one or
  // the tour would already have returned true.
  const ahead: Settings[] = []
  const checked = new Map<Parameter, number>()
  const differs: Differs = (key, value) => {
    if (!ahead.length) return false
    if (ahead[0]![key] !== value) return true
    for (let i = checked.get(key) ?? 1; i < ahead.length; i++)
      if (ahead[i]![key] !== value) return true
    checked.set(key, ahead.length)
    return false
  }
  const reach = (i: number) => {
    if (morphs(cues.at(i - 1)!.mode)) ahead.push(views[i]!)
  }
  if (loop) for (const i of views.keys()) reach(i)
  for (let i = views.length - 1; i >= 0; i--) {
    if (canFlash(views[i]!, differs)) return true
    if (!loop && i) reach(i)
  }
  return false
}
