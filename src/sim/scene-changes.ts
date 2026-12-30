import { sameBoards, sameVintageFX } from '@waterfallsim/studio/scene/vintage-effects'
import { legacyControlKey } from '@waterfallsim/studio/scene/legacy-controls'
import { macros } from '@waterfallsim/studio/scene/macros'
import type { MacroTarget } from '@waterfallsim/studio/scene/macro-dials'
import { applyPatch, type EditableKey } from '@waterfallsim/studio/scene/recipe'
import { linkMoves } from '@waterfallsim/studio/scene/river-link'
import { defaults, type Settings } from '@waterfallsim/studio/scene/settings'

// A route, its amount, range and lane are stored beside the setting they move.
const wiring = ['routes', 'routeAmounts', 'routeRanges', 'chainLanes'] as const
type Wiring = (typeof wiring)[number]
const all = Object.keys(defaults) as (keyof Settings)[]
const keys = all.filter((key): key is EditableKey => typeof defaults[key] !== 'object' && key !== 'macroLook' && !legacyControlKey(key))

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b)
const wire = (s: Settings, part: Wiring, key: string): unknown =>
  (s[part] as Readonly<Record<string, unknown>> | undefined)?.[key]
// The oscillators rewrite their clock to stay in phase. That is not an edit.
const kept = (key: keyof Settings) => key !== 'lfoClock'

/** Whether automation of one setting differs, even if its value does not. */
export function rewired(from: Settings, to: Settings, key: string, parts: readonly Wiring[] = wiring) {
  return parts.some((part) => from[part] !== to[part] && !same(wire(from, part, key), wire(to, part, key)))
}

/** Settings whose value or automation differs from the loaded scene. */
const known = new Set<string>(keys)
/** Pass `touched` if nothing else can differ. It saves looking at every setting. */
export function sceneChanges(from: Settings, to: Settings, touched?: readonly string[]): EditableKey[] {
  if (from === to) return []
  // Automation can change for a setting whose value stays.
  const among = touched && !wiring.some((part) => touched.includes(part))
    ? touched.filter((key): key is EditableKey => known.has(key)) : keys
  // Most edits leave the automation alone. Find that out once, not per setting.
  const parts = wiring.filter((part) => from[part] !== to[part])
  return among.filter((key) => from[key] !== to[key] || rewired(from, to, key, parts))
}

// A slider move can recenter a target (home and at). Compare the actual
// assignment controls, with the same defaults as targetValue.
function ranges(targets: readonly MacroTarget[]) {
  return targets.map(({ key, low, high, curve, scale, steps }) => [key, low, high, curve, scale ?? 'Auto', steps ?? 8])
}
function assignments(s: Settings) {
  return macros(s).map(({ label, section, targets }) => [
    label, section ?? '',
    ranges(targets),
  ])
}

function octopusChanged(from: Settings, to: Settings) {
  const before = from.octopus, after = to.octopus
  if (before === after) return false
  if (before.source !== after.source || !same(before.mix, after.mix) || !same(ranges(before.targets), ranges(after.targets))) return true
  // Moving a dial already has its own row. Once both dials are back,
  // a new pivot can still change the curve on the next sweep.
  return from[before.source] === to[before.source] && before.targets.some(({ key, at, home }, i) => {
    const next = after.targets[i]!
    return from[key] === to[key] && (at !== next.at || home !== next.home)
  })
}

/** Edits that belong to no single setting. Only a full reset undoes them. */
export function structureChanges(from: Settings, to: Settings) {
  const changed: string[] = []
  if (from.fallsOff !== to.fallsOff) changed.push('Falls source power')
  if (!same(from.stoppedVoices, to.stoppedVoices)) changed.push('instrument power')
  if (!same(from.constellation, to.constellation)) changed.push('the Waterfall devices')
  if (!same(from.px24, to.px24)) changed.push('the PX-24 pattern')
  if (!same(from.effectChains, to.effectChains)) changed.push('the order of mixer effects')
  if (!sameVintageFX(from.vintageFX, to.vintageFX)) changed.push('the vintage effect stages')
  if (!sameBoards(from.vintageEQ, to.vintageEQ)) changed.push('the vintage equalizers')
  if (from.macroMap !== to.macroMap && (from.macroMap.length || to.macroMap.length) &&
    !same(assignments(from), assignments(to))) changed.push('macro assignments')
  if (!same(from.explorerFolders, to.explorerFolders)) changed.push('Explorer folders')
  if (octopusChanged(from, to)) changed.push('Octopus assignments')
  if (!same(from.macroLibrary, to.macroLibrary)) changed.push('macro presets')
  if (!same(from.macroLook, to.macroLook)) changed.push('the look of the Macros panel')
  return changed
}

/** The link of the river moves these on the way to the scene, see unlinkRiver.
 * It leaves alone what the edit names. */
function nameLinkMoves(from: Settings, patch: Record<string, unknown>) {
  for (const key of linkMoves) patch[key] = from[key]
}

/** The edit that puts one setting back. Theme, material, camera path and the
 * macros move other settings too, so those return to the scene as well. */
export function resetSetting(from: Settings, to: Settings, key: EditableKey): Partial<Settings> {
  const patch: Record<string, unknown> = { [key]: from[key] }
  const back = applyPatch(to, { [key]: from[key] })
  const away = applyPatch(from, { [key]: to[key] })
  for (const other of keys)
    if (back[other] !== to[other] || away[other] !== from[other]) patch[other] = from[other]
  if (key === 'riverLinked' && (from.riverEnabled || to.riverEnabled)) nameLinkMoves(from, patch)
  for (const part of wiring) {
    const before = wire(from, part, key)
    if (same(before, wire(to, part, key))) continue
    const next: Record<string, unknown> = { ...to[part] }
    if (before === undefined) delete next[key]
    else next[key] = before
    patch[part] = next
  }
  return patch as Partial<Settings>
}

/** The edit that puts the whole scene back. */
export function resetScene(from: Settings, to: Settings): Partial<Settings> {
  const patch: Record<string, unknown> = {}
  if (from.riverLinked !== to.riverLinked) nameLinkMoves(from, patch)
  // Restoring a selector can move a setting that had not changed. Look at
  // the result and name those settings too, until nothing is left over.
  for (let next = to, stray = true; stray; next = applyPatch(to, patch as Partial<Settings>)) {
    stray = false
    for (const key of all) {
      if (!kept(key) || key in patch || same(next[key], from[key])) continue
      patch[key] = from[key]
      stray = true
    }
  }
  return patch as Partial<Settings>
}
