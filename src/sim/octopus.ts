import { availableTarget, rangedTarget, readTarget, targetValue } from './macros'
import type { Held } from './drivers'
import type { MacroTarget } from './macro-dials'
import { emptyOctopus, type Octopus } from './octopus-design'
import { isPictureLane, pictureTarget } from './scene-detectors'
import { modulationClocks } from './setting-options'
import type { Parameter, Settings } from './settings'
import { settingScale } from './value-scale'

export const octopusLimit = 8

// An arm never drives an upstream clock. Otherwise a clock driving the
// input could immediately change its own rate and depend on the frame rate.
export const octopusSource = (key: string): key is Parameter => availableTarget(key)
export const octopusTarget = (key: string, source: Parameter): key is Parameter =>
  key !== source && key !== 'octopusInput' && !modulationClocks.has(key) && availableTarget(key)

export function readOctopus(value: unknown): Octopus {
  if (!value || typeof value !== 'object' || !('source' in value) || !('targets' in value))
    throw Error('Invalid Octopus assignments')
  const { source, targets } = value
  if (typeof source !== 'string' || !octopusSource(source) || !Array.isArray(targets) || targets.length > octopusLimit)
    throw Error('Invalid Octopus input or arm count')
  if (source === emptyOctopus.source && !targets.length) return emptyOctopus
  const used = new Set<string>()
  return { source, targets: targets.map(item => {
    const target = readTarget(item, used)
    if (!octopusTarget(target.key, source)) throw Error('Invalid Octopus destination')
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
  if (!next) return { octopus }
  return { octopus, [key]: targetValue(next, position(s, source), false) }
}

/** One edit, one history entry. An explicit child edit always wins, even
 * in a multi-setting recipe. A scene restore supplies its own assignments. */
export function editOctopus(base: Settings, next: Settings, patch: Partial<Settings>, held?: ReadonlyMap<Parameter, Held>) {
  const { source, targets } = base.octopus
  if (!targets.length || patch.octopus) return next
  const moving = base[source] !== next[source]
  const at = position(next, source)
  let arms: MacroTarget[] | undefined
  for (const [i, t] of targets.entries()) {
    // A second hand can move the source while this child is held. Its
    // saved pivot must never become the live value captured on press.
    if (moving && held?.has(t.key) && patch[t.key] === undefined) next[t.key] = base[t.key]
    if (patch[t.key] !== undefined || next[t.key] !== base[t.key] || (moving && held?.has(t.key))) {
      if (targetValue(t, at, false) !== next[t.key]) {
        arms ??= targets.slice()
        arms[i] = anchor(t, at, next[t.key])
      }
    } else if (moving) next[t.key] = targetValue(t, at, false)
  }
  if (arms) next.octopus = { source, targets: arms }
  return next
}

// A picture sensor may move a visual or water effect. A linked control
// cannot turn that sensor into a note or score source indirectly.
export function pictureBlocked(s: Settings, key: Parameter) {
  const { source } = s.octopus
  return !!((s.routes[source] ?? 0) & 16) && isPictureLane(s.chainLanes[source] ?? 0) && !pictureTarget(key)
}

/** Work only in the transient frame. Sample the source once, apply all
 * arms in parallel and then respect each destination's own LFOs. */
export function playOctopus(base: Settings, frame: Settings, linked: Set<Parameter>) {
  const { source, targets } = base.octopus
  if (!targets.length || frame[source] === base[source]) return
  const at = position(frame, source)
  for (const t of targets) {
    if (pictureBlocked(base, t.key)) continue
    frame[t.key] = targetValue(t, at, false)
    linked.add(t.key)
  }
}
