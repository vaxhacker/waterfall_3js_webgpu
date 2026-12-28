import { legacyConverterKey } from './converter-design'
import { availableTarget, canMap, rangedTarget, readTarget, targetValue } from './macros'
import type { Held } from './drivers'
import type { MacroTarget } from './macro-dials'
import { emptyOctopus, type Octopus } from './octopus-design'
import { target as patternTarget } from './px24'
import { isPictureLane, pictureTarget } from './scene-detectors'
import { modulationClocks } from './setting-options'
import type { Parameter, Settings } from './settings'
import { settingScale } from './value-scale'

export const octopusLimit = 8

// The listener's volume spans both decks. Neither end of a scene's
// routing can take it over. Existing macro banks have their own reader.
export const octopusSource = (key: string): key is Parameter => key !== 'audioLevel' && availableTarget(key)
// An arm never drives an upstream clock. Otherwise a clock driving the
// input could immediately change its own rate and depend on the frame rate.
export const octopusTarget = (key: string, source: Parameter): key is Parameter =>
  key !== source && key !== 'octopusInput' && !modulationClocks.has(key) && octopusSource(key)

export function readOctopus(value: unknown): Octopus {
  if (!value || typeof value !== 'object' || !('source' in value) || !('targets' in value))
    throw Error('Invalid Octopus assignments')
  const { source, targets } = value
  // Keep old connections readable without offering the removed filter in the picker.
  if (typeof source !== 'string' || !(octopusSource(source) || (legacyConverterKey(source) && canMap(source))) || !Array.isArray(targets) || targets.length > octopusLimit)
    throw Error('Invalid Octopus input or arm count')
  if (source === emptyOctopus.source && !targets.length) return emptyOctopus
  const used = new Set<string>()
  return { source, targets: Array.from(targets, item => {
    const target = readTarget(item, used)
    if (!octopusTarget(target.key, source) && !(legacyConverterKey(target.key) && target.key !== source)) throw Error('Invalid Octopus destination')
    return target
  }) }
}

const position = (s: Settings, key: Parameter) => 100 * settingScale(key).to(s[key])
const anchor = (t: MacroTarget, at: number, home: number): MacroTarget => ({
  ...t, at, home, low: at === 0 ? home : t.low, high: at === 100 ? home : t.high,
})

/** Attaching an arm or choosing a different input leaves the scene exactly
 * where it was. A hand adjustment makes that position the new pivot. */
export function setSource(s: Settings, source: Parameter): Partial<Settings> {
  const { targets } = s.octopus
  if (!octopusSource(source) || targets.some(t => t.key === source) || source === s.octopus.source) return {}
  const at = position(s, source)
  return { octopus: { source, targets: targets.map(t => anchor(t, at, s[t.key])) } }
}

export function addArm(s: Settings, key: Parameter): Partial<Settings> {
  const { source, targets } = s.octopus
  if (!octopusTarget(key, source) || targets.length >= octopusLimit || targets.some(t => t.key === key)) return {}
  const target = rangedTarget(key, s[key], position(s, source))
  return { octopus: { source, targets: [...targets, target] } }
}

export function editArm(s: Settings, key: Parameter, next: MacroTarget | null): Partial<Settings> {
  const { source, targets } = s.octopus
  if (!targets.some(t => t.key === key) || (next && next.key !== key)) return {}
  const octopus = readOctopus({ source, targets: targets.flatMap(t => t.key !== key ? [t] : next ? [next] : []) })
  const target = octopus.targets.find(t => t.key === key)
  return target ? { octopus, [key]: targetValue(target, position(s, source), false) } : { octopus }
}

/** One edit, one history entry. An explicit child edit always wins, even
 * in a multi-setting recipe. A scene restore supplies its own assignments. */
export function editOctopus(base: Settings, next: Settings, patch: Partial<Settings>, held?: ReadonlyMap<Parameter, Held>) {
  // A saved scene omits the default assignments. Editing it before restore
  // must not add an empty bank or change the other saved fields.
  const { source, targets } = base.octopus ?? emptyOctopus
  if (!targets.length || patch.octopus) return next
  // A macro or a selector can also move the input. Spare it before the
  // arms see that motion, leaving the live reading with the hand.
  if (held?.has(source) && patch[source] === undefined) next[source] = base[source]
  const moving = base[source] !== next[source]
  const from = position(base, source)
  const at = moving ? position(next, source) : from
  let arms: MacroTarget[] | undefined
  for (const [i, t] of targets.entries()) {
    // A second hand can move the source while this child is held. Its
    // saved pivot must never become the live value captured on press.
    const named = patch[t.key] !== undefined
    const inHand = held?.has(t.key)
    if (inHand && !named) next[t.key] = base[t.key]
    if (!moving && !named && next[t.key] === base[t.key]) continue
    // When a macro moves both the input and a child, the input fans out
    // last, just as in playback. A value named in the patch still wins.
    const follows = moving && !inHand && !named
    const pivot = follows ? relativeTo(t, from, base[t.key]) : relativeTo(t, at, next[t.key])
    if (follows) next[t.key] = targetValue(pivot, at, false)
    if (pivot !== t) {
      arms ??= targets.slice()
      arms[i] = pivot
    }
  }
  if (arms) next.octopus = { source, targets: arms }
  return next
}

// A/B and morphs interpolate dials independently of the assignments
// retained by each deck. Start at that deck's current values, so a tiny
// motion cannot snap an arm back to the scene where it was attached.
function relativeTo(target: MacroTarget, at: number, home: number) {
  return targetValue(target, at, false) === home ? target : anchor(target, at, home)
}

// A picture sensor may move a visual or water effect. A linked control
// cannot turn that sensor into a note or score source indirectly.
export function readsPicture(s: Settings, key: Parameter) {
  return !!((s.routes?.[key] ?? 0) & 16) && isPictureLane(s.chainLanes?.[key] ?? 0)
}
export function pictureBlocked(s: Settings, key: Parameter) {
  return readsPicture(s, s.octopus.source) && !pictureTarget(key)
}

/** Work only in the transient frame. Sample the source once, apply all
 * arms in parallel and then respect each destination's own LFOs. */
export function playOctopus(
  base: Settings,
  frame: Settings,
  targets: readonly MacroTarget[] = base.octopus.targets,
  beforePicture?: number,
  sequenced?: number,
) {
  const { source } = base.octopus
  if (!targets.length || (frame[source] === base[source] && beforePicture === undefined && sequenced === undefined)) return
  const from = position(base, source)
  const at = position(frame, source)
  // The route can change while a hand holds the input. Only the sample
  // itself knows whether it contains a picture and what came before it.
  const safe = beforePicture !== undefined ? 100 * settingScale(source).to(beforePicture)
    : readsPicture(base, source) ? from : at
  // A PX-24 lane can take over the input for its own destinations.
  // Notes, pitches and scores still hear the ordinary input.
  const pattern = sequenced === undefined ? undefined : 100 * settingScale(source).to(sequenced)
  for (const target of targets) {
    const value = pattern !== undefined && patternTarget(target.key) ? pattern
      : safe !== at && !pictureTarget(target.key) ? safe : at
    if (value === from) continue
    frame[target.key] = targetValue(relativeTo(target, from, base[target.key]), value, false)
  }
}
