import { rewired, sceneChanges } from '../sim/scene-changes'
import { controls, type Settings } from '../sim/settings'
import type { Field } from './fields'
import { displayValue } from './parameter-help'
import type { SettingChange } from './setting-row'
import { byPlace } from './setting-tree'

const steps = controls as Readonly<Record<string, readonly unknown[]>>

/** A value as its slider shows it, or in full when rounding would hide the
 * difference it is there to explain. */
function words(key: Field, value: unknown, other: unknown) {
  if (typeof value !== 'number' || typeof other !== 'number') return displayValue(key, value)
  const digits = String(steps[key]?.[3] ?? '').split('.')[1]?.length ?? 0
  const short = Number(value.toFixed(digits))
  return displayValue(key, short === Number(other.toFixed(digits)) ? Number(value.toPrecision(7)) : short)
}

/** What changed between two versions of a scene, in words and in the order
 * of the settings tree. */
export function describeChanges(from: Settings, to: Settings): ReadonlyMap<Field, SettingChange> {
  return new Map(byPlace(sceneChanges(from, to)).map((key) => [key, {
    was: words(key, from[key], to[key]), now: words(key, to[key], from[key]), rewired: rewired(from, to, key),
  }]))
}
