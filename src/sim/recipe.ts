import { once } from '@waterfallsim/studio/scene/once'
import type { Held } from '@waterfallsim/studio/scene/drivers'
import { audioDefaults } from '@waterfallsim/studio/scene/audio-design'
import { groupEdits } from '@waterfallsim/studio/scene/tape-groups'
import { isInsert } from '@waterfallsim/studio/scene/insert-design'
import { isMacro } from '@waterfallsim/studio/scene/macro-dials'
import { editOctopus } from '@waterfallsim/studio/scene/octopus'
import { editMasters } from '@waterfallsim/studio/scene/macros'
import { copyValues, draftFrame } from '@waterfallsim/studio/scene/frames'
import { controls, defaults, settingNames, palette, withLiquid, type Settings, type Parameter } from '@waterfallsim/studio/scene/settings'

function audioOnly(key: string) {
  return key === 'audioTekherLoop' || Object.hasOwn(audioDefaults, key) || isInsert(key)
}

/** A paused shot can keep its pixels during a strip or instrument edit.
 * A drum or grain pattern can drive the image through a visual destination.
 * The factory routes to the Falls mixer only change sound.
 * Only sound controls with an explicit owner can skip the draw. */
export function isolatedAudioEdit(s: Settings, patch: Partial<Settings>) {
  if (s.octopus?.mix || s.px24?.on || !Object.keys(s.routes).every(audioOnly)) return false
  // A source can change a visual setting. A different strip does not need
  // to redraw a paused scene just because a connection exists elsewhere.
  if (s.octopus?.targets.length) {
    const { source, targets } = s.octopus
    if (Object.hasOwn(patch, source)) return false
    // A sidechain can change an audio source indirectly, then reach the
    // picture through an arm even when every direct route stays in sound.
    if (s.routes[source] && targets.some(({ key }) => !audioOnly(key))) return false
  }
  const keys = Object.keys(patch)
  return keys.length > 0 && keys.every(audioOnly)
}

/** The scene after one edit, as a view over the scene before it. Its own
 * fields are all that the edit changes, including the controls which follow a
 * selector or a macro, so a long recipe can assign them to a private copy. */
export function patchView(s: Settings, patch: Partial<Settings>, held?: ReadonlyMap<Parameter, Held>): Settings {
  patch = groupEdits(s, patch)
  const material = patch.liquid
  const next = Object.assign(
    draftFrame(s),
    patch.path === 'Upstream' ? { frameRadius: 0 } : {},
    patch.theme ? palette(patch.theme) : {},
    material
      ? {
          ...withLiquid(material),
          temperature: material === 'Methane' ? -170 : 18,
          boilingPoint: material === 'Methane' ? -161.5 : 100,
        }
      : {},
    patch,
  )
  const edited = editOctopus(s, editMasters(s, next, patch), patch, held)
  // Raising a fader or recalling an audible sound starts the generators again.
  if (edited.stoppedVoices?.some(key => edited[key])) {
    const rest = edited.stoppedVoices.filter(key => !edited[key])
    edited.stoppedVoices = rest.length ? rest : null
  }
  if (edited.fallsOff && (edited.audioRoar || edited.audioSpray || edited.audioDrops)) edited.fallsOff = null
  return edited
}

/** Shared by the live editor and the preset-reproduction check. Changes
 * submitted explicitly in a recipe always win over selector defaults. */
/** A pad without a size divides by zero. A scene that holds the result
 * can't be opened again, so leave such numbers out. */
export function finitePatch<T extends object>(patch: T): T {
  const entries = Object.entries(patch), good = entries.filter(([, value]) => typeof value !== 'number' || Number.isFinite(value))
  return good.length === entries.length ? patch : Object.fromEntries(good) as T
}

export function applyPatch(s: Settings, patch: Partial<Settings>, held?: ReadonlyMap<Parameter, Held>): Settings {
  return Object.assign(copyValues(s), patchView(s, patch, held))
}

export type EditableKey = {
  [K in keyof Settings]: Settings[K] extends number | string | boolean ? K : never
}[keyof Settings]
/** Choosing one of these sets other settings as well. */
export const selectors = ['theme', 'liquid', 'path'] as const
const editable = once(() => settingNames.filter(
  (key): key is EditableKey => typeof defaults[key] !== 'object' && key !== 'macroLook' && !selectors.some((id) => id === key),
))

let last: { at: string; chosen: readonly EditableKey[]; baseline: Settings } | undefined
/** The defaults under a scene's theme, material and camera path. Each choice
 * copies every setting. A slider drag keeps all three, so keep the last. */
function startingPoint(s: Settings) {
  const at = selectors.map((key) => s[key]).join('|')
  if (last?.at === at) return last
  const chosen: EditableKey[] = []
  let baseline = defaults
  for (const key of selectors) {
    if (s[key] === baseline[key]) continue
    chosen.push(key)
    baseline = applyPatch(baseline, { [key]: s[key] })
  }
  last = { at, chosen, baseline }
  return last
}

// Recipe order matters. Choosing a material, theme or camera path can set
// other controls, so compute the rest against those newly selected values.
export function sceneRecipe(s: Settings): EditableKey[] {
  const { chosen, baseline } = startingPoint(s)
  const fields = [...chosen]
  // Few settings have a route, and looking thousands of times for one that is not there is slow.
  const routed = new Set<string>((Object.keys(s.routes) as Parameter[]).filter((key) => s.routes[key]))
  for (const key of editable()) {
    // A route can move an untouched macro. Writing its factory center
    // manually would bake a bank before the other dials are in place.
    if (s[key] !== baseline[key] || (routed.has(key) && !isMacro(key) && Object.hasOwn(controls, key)))
      fields.push(key)
  }
  return fields
}

/** Slider steps define drag sensitivity. An exact typed value may lie
 * between drag positions, including the logarithmic viscosity steps. */
export function exactValue(key: Parameter, input: string) {
  const [, min, max, step] = controls[key]
  // Much of the world types a decimal comma. Refuse 1,500, which could mean either.
  const value = Number(input.trim().replace(/^(-?0?),|^(-?\d+),(?!\d{3}$)/, '$1$2.'))
  if (!input.trim() || !Number.isFinite(value) || value < min || value > max) return
  if (step === 1 && !Number.isInteger(value)) return
  return value
}
