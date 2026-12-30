import { hardwareChoice } from '@waterfallsim/studio/scene/hardware'
import { authoredSettings } from '@waterfallsim/studio/scene/authored-settings'
import { logarithmicDial } from '@waterfallsim/sdk/parameters/dials'
import { legacyControlKey } from '@waterfallsim/studio/scene/legacy-controls'
import { retiredSetting } from '@waterfallsim/studio/scene/legacy'
import { assignable } from '@waterfallsim/studio/scene/destinations'
import { readLibrary } from '@waterfallsim/studio/scene/macro-library'
import { readMacroLook } from '@waterfallsim/studio/scene/macro-look'
import {
  bankMoves,
  isMacro,
  routedDial,
  useMacroBanks,
  macroKeys,
  primaryMacroCount,
  macroScales,
  type MacroScale,
  type MacroKey,
  type MacroTarget,
  type SceneMacro,
} from '@waterfallsim/studio/scene/macro-dials'
import { mixerBuses, mixKey } from '@waterfallsim/studio/scene/mixer'
import { macroRecipes } from '@waterfallsim/studio/scene/macro-recipes'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'

export const maxMacroTargets = 16
export const macroLabelLimit = 28

export function canMap(key: string): key is Parameter {
  return Object.hasOwn(controls, key) && !isMacro(key) && assignable(key as Parameter)
}

// Saved mappings can reference retired controls. Keep them readable without
// advertising them as a destination in the live editor.
export function availableTarget(key: string): key is Parameter {
  return canMap(key) && !legacyControlKey(key)
}

// An indexed endpoint can also become the saved value at the pivot.
export const indexedTarget = (key: string) =>
  hardwareChoice(key) || key.endsWith('GlueSource') || key.endsWith('GlueModel')

// A level deliberately set to silence stays there until the player raises
// it. Keep custom fade-ins working when silence belongs to the mapping.
const floors = new Map<Parameter, number>([
  ['audioTapeALevel', -60],
  ['audioTapeBLevel', -60],
])
for (const { id, sources } of mixerBuses) {
  for (const source of sources) floors.set(source, 0)
  for (const dial of ['Dry', 'TapeA', 'TapeB'] as const) floors.set(mixKey(id, dial), -60)
}

function parked(target: MacroTarget, value: number) {
  const floor = floors.get(target.key)
  return floor !== undefined && value === floor && target.low > floor && target.high > floor
}

function bounded(key: Parameter, value: number) {
  const [, min, max, step] = controls[key]
  return Math.min(max, Math.max(min, step === 1 ? Math.round(value) : value))
}

export function makeTarget(
  base: Settings,
  owner: MacroKey,
  key: Parameter,
  span = 0.32,
  curve = 1,
): MacroTarget {
  return rangedTarget(key, base[key], base[owner], span, curve)
}

export function rangedTarget(key: Parameter, home: number, at: number, span = 0.32, curve = 1): MacroTarget {
  const [, min, max] = controls[key]
  const edge = (offset: number) =>
    bounded(key, logarithmicDial(key) ? home * (max / min) ** offset : home + (max - min) * offset)
  return { key, low: at === 0 ? home : edge(-span), high: at === 100 ? home : edge(span), home, at, curve }
}

const automatic = new WeakMap<Settings, readonly SceneMacro[]>()
export function macros(s: Settings): readonly SceneMacro[] {
  if (s.macroMap.length) return s.macroMap
  let map = automatic.get(s)
  if (!map) {
    map = macroRecipes(s).map(([label, ...links], i) => ({
      label,
      ...(i >= primaryMacroCount ? { section: 'Music' } : {}),
      targets: links.map(([key, span, curve]) => makeTarget(s, macroKeys[i]!, key, span, curve)),
    }))
    automatic.set(s, map)
  }
  return map
}

// An absent map belongs to a partial patch. Only an explicit empty map
// on a scene asks the factory for its assignments.
const routedFactory = (s: Settings) => s.macroMap?.length === 0 && macroKeys.some(key => s.routes?.[key])

/** Resolve only banks that actually have an incoming signal. An automatic
 * bank stays implicit in the original preset and in the saved tour. */
export function routedMacros(s: Settings) {
  return routedFactory(s) ? macros(s) : s.macroMap
}

/** Meshes must use the same assignments when a live arm crosses zero
 * and changes which subjects the factory would see in this frame. */
export function landscapeBank(s: Settings) {
  return routedFactory(s) ? macros(authoredSettings(s)) : s.macroMap
}
useMacroBanks(landscapeBank)

export const hasMacroRoute = (s: Settings, matches: (key: Parameter) => boolean, mask = 31) =>
  bankMoves(s, matches, mask, routedMacros)
export const automated = (s: Settings, key: Parameter) => routedDial(s, key, routedMacros)

export function macroLabel(s: Settings, key: MacroKey) {
  return macros(s)[macroKeys.indexOf(key)]?.label ?? controls[key][0]
}

/** Leave empty slots in the assignment editor. A performance control
 * needs at least one target, even in the middle of a custom bank. */
export function unassignedMacro(s: Settings, key: string) {
  return isMacro(key) && !macros(s)[macroKeys.indexOf(key)]?.targets.length
}

export function readTarget(item: unknown, used: Set<string>): MacroTarget {
  const invalid = () => Error('Invalid scene macro or Octopus target')
  function finite(v: unknown, min: number, max: number) {
    if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) throw invalid()
    return v
  }
  if (!item || typeof item !== 'object') throw invalid()
  const { key, low, high, at, home, curve, scale, steps } = item as Record<string, unknown>
  if (typeof key !== 'string' || !canMap(key) || used.has(key)) throw invalid()
  if (scale !== undefined && !macroScales.includes(scale as MacroScale)) throw invalid()
  if (steps !== undefined && !Number.isInteger(steps)) throw invalid()
  used.add(key)
  const [, min, max] = controls[key]
  // Older links can carry a fractional detector slot. A return to the
  // pivot must select a real lane, just like the rest of the travel.
  const pivot = finite(home, min, max)
  return {
    key,
    low: finite(low, min, max),
    high: finite(high, min, max),
    home: indexedTarget(key) ? Math.round(pivot) : pivot,
    at: finite(at, 0, 100),
    curve: finite(curve, 0.1, 5),
    ...(scale !== undefined ? { scale: scale as MacroScale } : {}),
    ...(steps !== undefined ? { steps: finite(steps, 2, 64) } : {}),
  }
}

export function readMacros(value: unknown): readonly SceneMacro[] {
  const invalid = () => Error('Invalid scene macro')
  if (!Array.isArray(value) || (value.length && (value.length < primaryMacroCount || value.length > macroKeys.length))) throw invalid()
  const used = new Set<string>()
  return value.map((slot: unknown) => {
    if (!slot || typeof slot !== 'object' || !('label' in slot) || !('targets' in slot)) throw invalid()
    const { label, targets } = slot
    const section = 'section' in slot ? slot.section : undefined
    if (section !== undefined && (typeof section !== 'string' || section.length > macroLabelLimit)) throw invalid()
    if (
      typeof label !== 'string' ||
      !label.trim() ||
      label.length > macroLabelLimit ||
      !Array.isArray(targets) ||
      targets.length > maxMacroTargets
    )
      throw invalid()
    return {
      label: label.trim(),
      ...(section?.trim() ? { section: section.trim() } : {}),
      targets: targets.flatMap((item: unknown) =>
        item && typeof item === 'object' && 'key' in item && retiredSetting(item.key)
          ? [] : [readTarget(item, used)]),
    }
  })
}

/** Interpolate either side of the captured value separately. This keeps
 * the exact authored value at home, even on a reversed or clipped range. */
export function targetValue(target: MacroTarget, position: number, preserveSilence = true) {
  const { key, low, high, at, home, curve } = target
  if (position === at || (preserveSilence && parked(target, home))) return home
  // Return the authored endpoints exactly. Subtracting and re-adding home
  // can lose precision, especially on reversed or logarithmic controls.
  if (position <= 0) return bounded(key, low)
  if (position >= 100) return bounded(key, high)
  const left = position < at
  const limit = left ? low : high
  const t = (left ? 1 - position / at : (position - at) / (100 - at)) ** curve
  const scale = target.scale ?? 'Auto'
  let u = t
  if (scale === 'S curve') u = t * t * (3 - 2 * t)
  if (scale === 'Stairs') {
    const n = target.steps ?? 8
    u = Math.round(t * n) / n
  }
  const logarithmic = scale === 'Log' || (scale === 'Auto' && logarithmicDial(key))
  let value = home + (limit - home) * u
  if (logarithmic) {
    if (home * limit > 0) value = home * (limit / home) ** u
    else {
      // Signed ranges and zero need a finite, continuous extension.
      const unit = controls[key][3]
      const a = Math.asinh(home / unit),
        b = Math.asinh(limit / unit)
      value = unit * Math.sinh(a + (b - a) * u)
    }
  }
  return bounded(key, value)
}

// Changing a child slider should never cause a jump on the next master
// movement. Keep both ends and make the hand edit the new pivot.
function anchored(s: Settings, key: MacroKey, target: MacroTarget): MacroTarget {
  const at = s[key],
    home = s[target.key]
  if (home === targetValue(target, at)) return target
  if (parked(target, home)) return { ...target, home, at }
  return { ...target, home, at, low: at === 0 ? home : target.low, high: at === 100 ? home : target.high }
}

export function editMasters(base: Settings, next: Settings, patch: Partial<Settings>) {
  if (!base.macroMap || patch.macroMap !== undefined) return next
  const moving = macroKeys.some((key) => patch[key] !== undefined)
  if (!moving && !base.macroMap.length) return next
  const map = macros(base)
  let changed = !base.macroMap.length
  const updated = map.map((slot, i) => {
    const key = macroKeys[i]!
    const moved = next[key] !== base[key]
    let edited = false
    const targets = slot.targets.map((target) => {
      const manual = base[target.key] !== next[target.key] || patch[target.key] !== undefined
      const pivot = anchored(manual ? next : base, key, target)
      if (moved && !manual) next[target.key] = targetValue(pivot, next[key])
      if (pivot !== target) changed = edited = true
      return pivot
    })
    return edited ? { ...slot, targets } : slot
  })
  if (changed) next.macroMap = updated
  return next
}

/** Keep a modulated master relative to the active A/B scene. Ordinary
 * routes on its children still add to (or replace) this moving base. */
export function writeMaster(base: Settings, out: Settings, key: MacroKey, targets: readonly MacroTarget[]) {
  for (const target of targets) {
    const pivot = anchored(base, key, target)
    out[target.key] = targetValue(pivot, out[key])
  }
}

/** Store a small, per-preset rack without duplicating the whole scene.
 * Remember positions and the exact current child values in the pivots. */
export function packMacros(s: Settings) {
  return JSON.stringify({
    map: macros(s).map((slot, i) => ({
      ...slot,
      targets: slot.targets.map((t) => anchored(s, macroKeys[i]!, t)),
    })),
    positions: macros(s).map((_, i) => s[macroKeys[i]!]),
    library: s.macroLibrary.takes.length ? s.macroLibrary : undefined,
    // Automatic is a choice too. Written down, it can be brought back.
    look: s.macroLook ?? null,
  })
}

export function unpackMacros(text: string): Partial<Settings> {
  const value: unknown = JSON.parse(text)
  if (!value || typeof value !== 'object' || !('map' in value) || !('positions' in value))
    throw Error('Invalid macro bank')
  const macroMap = readMacros(value.map)
  const positions = value.positions
  if (!macroMap.length || !Array.isArray(positions) || positions.length !== macroMap.length)
    throw Error('Incomplete macro bank')
  const patch: Partial<Settings> = {
    macroMap,
    macroLibrary:readLibrary('library' in value ? value.library : undefined),
  }
  // An older bank says nothing about the look, and leaves the panel as it is.
  if ('look' in value) patch.macroLook = readMacroLook(value.look)
  macroMap.forEach((slot, i) => {
    const key = macroKeys[i]!
    const position: unknown = positions[i]
    if (typeof position !== 'number' || !Number.isFinite(position) || position < 0 || position > 100)
      throw Error('Invalid macro position')
    patch[key] = position
    for (const target of slot.targets) patch[target.key] = targetValue(target, position)
  })
  return patch
}
