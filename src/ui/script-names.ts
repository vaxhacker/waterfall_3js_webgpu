import { sourceText, type Value } from '@waterfallsim/studio/ui/script-data'
import { controls, preset, type Parameter } from '@waterfallsim/studio/scene/settings'
import { choices, isChoice, isSwitch, isText } from '@waterfallsim/studio/ui/catalog'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { numberEditor } from '@waterfallsim/studio/ui/number-editors'
import { literalValue } from '@waterfallsim/studio/ui/parameter-help'
import { known } from '@waterfallsim/studio/ui/setting-finder'

/** What settings are called at the prompt, and how their values read there. */

/** Accept older hyphenated names in string arguments. Code uses the actual keys. */
const plain = (name: string) => name.replaceAll('-', '').toLowerCase()
let named: ReadonlyMap<string, Field> | undefined
/** Boulders, deer, repeating pushes and the words of a reading are set in their own windows. */
export const usable = (key: string): key is Field => known(key) && !isText(key)
const fields = () => named ??= new Map(Object.keys(preset(0)).filter(usable).map((key) => [plain(key), key]))
export const allFields = (): readonly Field[] => [...fields().values()]
export const fieldNamed = (name: string) => fields().get(plain(name))
export const isNumber = (key: Field): key is Parameter => Object.hasOwn(controls, key)
// Test the smaller complement. Checking the entire Field union against
// every numeric insert address takes hundreds of millions of comparisons.
export const isNonNumeric = (key: Field): key is Exclude<Field, Parameter> => !isNumber(key)
/** Whether a slider knows only 0 and 1. No count or amount is that small. */
export const hasTwoStops = (key: Field) => {
  if (isNonNumeric(key)) return false
  const [, low, high, step] = controls[key]
  return low === 0 && high === 1 && step === 1
}
/** Share the panel's distinction between a switch and two named choices.
 * Keep the boolean values for Ping-pong and Infinity loop even
 * though both controls are now presented as menus. */
export const isToggle = (key: Field): boolean => isSwitch(key) || key === 'audioReturnEchoPingPong' ||
  key === 'audioInfinityLoop' || (!isNonNumeric(key) && numberEditor(key).kind === 'switch')
// A setting row also draws a menu for an index into a list of names.
export const isSelect = (key: Field): boolean => isChoice(key) || (!isNonNumeric(key) && numberEditor(key).kind === 'indexed')
/** On its way between 0 and 1 a slider changes over in the middle. */
export const isOn = (value: unknown) => value === true || (typeof value === 'number' && value >= .5)
const rounded = (value: unknown) => typeof value === 'number' ? Number(value.toPrecision(6)) : value
/** The value as people read it, with its unit. */
export const valueWords = (key: Field, value: unknown) => literalValue(key, isToggle(key) ? isOn(value) : rounded(value))
export const reading = (key: Field, value: unknown) => `${key} ${valueWords(key, value)}`
/** Convert two-stop controls to their logical values. */
export function asValue(key: Field, value: unknown): Value {
  if (isToggle(key)) return isOn(value)
  return typeof value === 'number' || typeof value === 'string' ? value : null
}
/** The call that gives a setting this value, such as flow(18). */
export const settingCall = (key: Field, value: unknown) => `${key}(${sourceText(asValue(key, value))})`
/** What a setting accepts, for the hint at the prompt and for a refusal. */
export function accepts(key: Field) {
  if (isToggle(key)) return 'true or false'
  if (!isNonNumeric(key)) return `${controls[key][1]} to ${literalValue(key, controls[key][2])}`
  if (isChoice(key)) {
    const all = choices[key][1].map((name) => `"${name}"`)
    return all.slice(0, 4).join(', ') + (all.length > 4 ? ` and ${all.length - 4} more` : '')
  }
  return 'true or false'
}
