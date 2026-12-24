import { opposite, type Crossfader, type Side } from './crossfader'
import { flickeringScenes } from './flickering-scenes'
import { macroKeys } from './macro-dials'
import { macros } from './macros'
import { channels, presets, presetView, type Parameter, type Settings } from './settings'
import type { SlideOptions, Transition } from './slides'
import { cueView, sceneIndex, tours, type Tour } from './tours'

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

/** Whether a morph from one scene to another shows lightning: that of either,
 * or what the second adds to the first on the way. */
export const morphFlashes = (from: Settings, to: Settings) => canFlash(to) || canFlash(from, to)

/** Lightning in the scene, or on either side of its A/B mix. */
export function sceneFlashes(settings: Settings, mix?: Crossfader) {
  return canFlash(settings) || (!!mix && (sideFlashes(mix, 'A') || sideFlashes(mix, 'B')))
}

/** A scene of the library: its lightning, or a flicker that was measured. */
export const libraryFlashes = (index: number) =>
  flickeringScenes.has(presets[index]?.name ?? '') || sceneFlashes(presetView(index))

/** One side of an A/B mix, with what the other can add to it. */
export function sideFlashes(mix: Crossfader, side: Side) {
  return canFlash(mix.slot(side).settings, morphs(mix.mode) ? mix.slot(opposite(side)).settings : undefined)
}

/** A transition that washes the screen in light and lets go again at once. */
export const washes = ({ mode, cutFlash = 0, fadeLight = 0, out, in: enter }: SlideOptions) =>
  mode === 'Cut' ? cutFlash > 0 : mode === 'Fade' && fadeLight > 20 && out + enter < 1

/** Whether anything in a tour flashes: lightning at a stop or on the way to
 * the next, and flashes in the transitions themselves. The last stop has a
 * transition only when the tour loops. Next can pass over stops, so a stop
 * may morph into any later one. A built-in tour that follows counts as well. */
export function tourFlashes({ cues, loop, after }: Pick<Tour, 'cues' | 'loop' | 'after'>): boolean {
  const next = after?.saved ? undefined : tours.find(({ name }) => name === after?.tour)
  if (next && tourFlashes(next)) return true
  if (cues.some((cue, i) => (loop || i < cues.length - 1) && washes(cue))) return true
  if (cues.some(({ scene, settings }) => !settings && flickeringScenes.has(scene))) return true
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
