import type { Crossfader } from './crossfader'
import { macroKeys } from './macro-dials'
import { macros } from './macros'
import { channels, presetView, type Parameter, type Settings } from './settings'
import type { Transition } from './slides'
import { cueView, sceneIndex, type Tour } from './tours'

const sidechain = 1 << channels.length

/** Macros move by themselves only when something is routed to them. */
const macroTargets = (s: Settings, key: Parameter) =>
  macroKeys.flatMap((macro, i) => (s.routes[macro] ? (macros(s)[i]?.targets.filter(target => target.key === key) ?? []) : []))

type Depths = Partial<Record<`depth${(typeof channels)[number]}`, number>>

/** Whether the scene can show lightning while nobody touches a control.
 * Counts what its mappings allow, not what they do at this moment. A morph
 * keeps the mappings and moves the dials toward those of its partner. */
function canFlash(s: Settings, partner: Depths = {}) {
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
    return s[depth] !== 0 || !!partner[depth] || !!s.routes[depth] || macroTargets(s, depth).length > 0
  })
}

const morphs = (mode: Transition) => mode.endsWith('morph')

/** Lightning in the scene, or on either side of its A/B mix. */
export function sceneFlashes(settings: Settings, mix?: Crossfader) {
  if (canFlash(settings)) return true
  if (!mix) return false
  const a = mix.slot('A').settings, b = mix.slot('B').settings
  return morphs(mix.mode) ? canFlash(a, b) || canFlash(b, a) : canFlash(a) || canFlash(b)
}

/** Next can pass over stops, so a stop may morph into any later one. */
export function tourFlashes({ cues, loop }: Pick<Tour, 'cues' | 'loop'>) {
  const views = cues.map(cue => cueView(cue) ?? presetView(sceneIndex(cue.scene)))
  const ahead: Depths = {}
  const reach = (i: number) => {
    if (!morphs(cues.at(i - 1)!.mode)) return
    for (const channel of channels) ahead[`depth${channel}`] ||= views[i]![`depth${channel}`]
  }
  if (loop) for (const i of views.keys()) reach(i)
  for (let i = views.length - 1; i >= 0; i--) {
    if (canFlash(views[i]!, ahead)) return true
    if (i) reach(i)
  }
  return false
}
