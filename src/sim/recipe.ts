import { audioDefaults } from './audio-design'
import { isInsert } from './insert-design'
import { isMacro } from './macro-dials'
import { editMasters } from './macros'
import { controls, defaults, draftFrame, palette, withLiquid, type Settings, type Parameter } from './settings'

/** A paused shot can keep its pixels during a strip or instrument edit.
 * With a route present a drum or grain pattern could be driving the image.
 * Only sound controls with an explicit owner can skip the draw. */
export function isolatedAudioEdit(s: Settings, patch: Partial<Settings>) {
  if (Object.keys(s.routes).length) return false
  const keys = Object.keys(patch)
  return keys.length > 0 && keys.every((key) => Object.hasOwn(audioDefaults, key) || isInsert(key))
}

/** The scene after one edit, as a view over the scene before it. Its own
 * fields are all that the edit changes, including the controls which follow a
 * selector or a macro, so a long recipe can assign them to a private copy. */
export function patchView(s: Settings, patch: Partial<Settings>): Settings {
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
  return editMasters(s, next, patch)
}

/** Shared by the live editor and the preset-reproduction check. Changes
 * submitted explicitly in a recipe always win over selector defaults. */
export function applyPatch(s: Settings, patch: Partial<Settings>): Settings {
  return { ...s, ...patchView(s, patch) }
}

export type EditableKey = {
  [K in keyof Settings]: Settings[K] extends number | string | boolean ? K : never
}[keyof Settings]
const selectors = ['theme', 'liquid', 'path'] as const
const editable = (Object.keys(defaults) as (keyof Settings)[]).filter(
  (key): key is EditableKey => typeof defaults[key] !== 'object' && key !== 'macroLook' && !selectors.some((id) => id === key),
)

// Recipe order matters. Choosing a material, theme or camera path can set
// other controls, so compute the rest against those newly selected values.
export function sceneRecipe(s: Settings): EditableKey[] {
  const fields: EditableKey[] = []
  let baseline = defaults
  for (const key of selectors) {
    if (s[key] === baseline[key]) continue
    fields.push(key)
    baseline = applyPatch(baseline, { [key]: s[key] })
  }
  for (const key of editable) {
    // A route can move an untouched macro. Writing its factory center
    // manually would bake a bank before the other dials are in place.
    if (s[key] !== baseline[key] || (!isMacro(key) && Object.hasOwn(controls, key) && s.routes[key as Parameter]))
      fields.push(key)
  }
  return fields
}

/** Slider steps define drag sensitivity. An exact typed value may lie
 * between drag positions, including the logarithmic viscosity steps. */
export function exactValue(key: Parameter, input: string) {
  const [, min, max, step] = controls[key]
  const value = Number(input)
  if (!input.trim() || !Number.isFinite(value) || value < min || value > max) return
  if (step === 1 && !Number.isInteger(value)) return
  return value
}
