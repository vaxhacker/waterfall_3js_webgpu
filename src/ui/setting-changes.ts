import { rewired, sceneChanges } from '../sim/scene-changes'
import { controls, type Parameter, type Settings } from '../sim/settings'
import type { Field } from './fields'
import { studioValue } from './studio-options'
import { displayValue } from './parameter-help'
import { dialNumber } from './setting-step'
import type { SettingChange } from './setting-row'
import { byPlace } from './setting-tree'

const steps = controls as Readonly<Record<string, readonly unknown[]>>

const digits = (key: Field) => String(steps[key]?.[3] ?? '').split('.')[1]?.length ?? 0

/** A value as its slider shows it, or in full when rounding would hide the
 * difference it is there to explain. */
function words(key: Field, value: unknown, other: unknown) {
  if (typeof value !== 'number' || typeof other !== 'number') return displayValue(key, value)
  const name = studioValue(key, value)
  if (name) return name
  const short = Number(value.toFixed(digits(key)))
  return displayValue(key, short === Number(other.toFixed(digits(key))) ? Number(value.toPrecision(7)) : short)
}

/** A value as its slider shows it, for places with room for just that. */
export const valueText = (key: Field, value: unknown) =>
  studioValue(key, value) ?? displayValue(key, typeof value === 'number' ? dialNumber(key as Parameter, value, digits(key)) : value)

/** What changed between two versions of a scene, in words and in the order
 * of the settings tree. `touched` can say which settings may differ. */
export function describeChanges(from: Settings, to: Settings, touched?: readonly string[]): ReadonlyMap<Field, SettingChange> {
  return new Map(byPlace(sceneChanges(from, to, touched)).map((key) => [key, {
    was: words(key, from[key], to[key]), now: words(key, to[key], from[key]), rewired: rewired(from, to, key),
  }]))
}
