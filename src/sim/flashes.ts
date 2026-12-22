import type { Crossfader } from './crossfader'
import { macroKeys } from './macro-dials'
import { macros } from './macros'
import { channels, presetView, type Parameter, type Settings } from './settings'
import { cueView, sceneIndex, type Tour } from './tours'

const sidechain = 1 << channels.length

/** Macros move by themselves only when something is routed to them. */
const macroTargets = (s: Settings, key: Parameter) =>
  macroKeys.flatMap((macro, i) => (s.routes[macro] ? (macros(s)[i]?.targets.filter(target => target.key === key) ?? []) : []))

/** Whether the scene can show lightning while nobody touches a control.
 * Counts what its mappings allow, not what they do at this moment. */
function canFlash(s: Settings) {
  if (s.lightning > 0) return true
  if (macroTargets(s, 'lightning').some(({ low, home, high }) => Math.max(low, home, high) > 0)) return true
  const mask = s.routes.lightning ?? 0
  return [...channels, undefined].some((channel, i) => {
    const bit = 1 << i
    if (!(mask & bit) || s.routeAmounts.lightning?.[bit] === 0) return false
    const range = s.routeRanges.lightning?.[bit]
    if (range) return Math.max(range.min, range.max) > 0
    if (bit === sidechain || !channel) return true
    // An oscillator at zero depth is silent unless something raises that too.
    const depth = `depth${channel}` as const
    return s[depth] !== 0 || !!s.routes[depth] || macroTargets(s, depth).length > 0
  })
}

/** Lightning in the scene, or on either side of its A/B mix. */
export const sceneFlashes = (settings: Settings, mix?: Crossfader) =>
  canFlash(settings) || (!!mix && (canFlash(mix.slot('A').settings) || canFlash(mix.slot('B').settings)))

export const tourFlashes = (tour: Tour) =>
  tour.cues.some(cue => canFlash(cueView(cue) ?? presetView(sceneIndex(cue.scene))))
