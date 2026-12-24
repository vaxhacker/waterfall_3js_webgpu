import { controls, preset, type Parameter } from '../sim/settings'
import { choices, isChoice, isText } from './catalog'
import type { Field } from './fields'
import { displayValue } from './parameter-help'
import { known } from './setting-finder'

/** What settings are called at the prompt, and how their values read there. */

/** rockHeight is rock-height at the prompt. Either works. */
export const lispName = (key: string) => key.replace(/([a-z\d])([A-Z])/g, '$1-$2').toLowerCase()
const plain = (name: string) => name.replaceAll('-', '').toLowerCase()
let named: ReadonlyMap<string, Field> | undefined
/** Boulders, deer, repeating pushes and the words of a reading are set in their own windows. */
export const usable = (key: string): key is Field => known(key) && !isText(key)
const fields = () => named ??= new Map(Object.keys(preset(0)).filter(usable).map((key) => [plain(key), key]))
export const allFields = (): readonly Field[] => [...fields().values()]
export const fieldNamed = (name: string) => fields().get(plain(name))
export const isNumber = (key: Field): key is Parameter => Object.hasOwn(controls, key)
const rounded = (value: unknown) => typeof value === 'number' ? Number(value.toPrecision(6)) : value
/** The value as people read it, with its unit. */
export const valueWords = (key: Field, value: unknown) => displayValue(key, rounded(value))
export const reading = (key: Field, value: unknown) => `${lispName(key)} ${valueWords(key, value)}`
/** What a setting accepts, for the hint at the prompt and for a refusal. */
export function accepts(key: Field) {
  if (isNumber(key)) return `${controls[key][1]} to ${displayValue(key, controls[key][2])}`
  if (isChoice(key)) {
    const all = choices[key][1].map((name) => `"${name}"`)
    return all.slice(0, 4).join(', ') + (all.length > 4 ? ` and ${all.length - 4} more` : '')
  }
  return 't or nil'
}
