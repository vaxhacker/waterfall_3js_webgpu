import { channelIds, deviceKeys } from '../sim/insert-design'
import { sourceText, type Value } from '../sim/lisp'
import { controls, preset, type Parameter } from '../sim/settings'
import { choices, isChoice, isSwitch, isText } from './catalog'
import type { Field } from './fields'
import { literalValue } from './parameter-help'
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
/** These sliders choose between two things, such as Seconds and Beats. They stay
 * 0 or 1, because neither one is off. */
const eitherOr: ReadonlySet<Field> = new Set<Parameter>([
  'audioApolloGenesis', 'audioApolloScan', 'audioBrinEnter', 'audioNightBank', 'audioPadEnter',
  'audioPanFordSync', 'audioPanFordTail', 'audioReturnEchoMode', 'audioScriptureTiming',
  'vrMillForm', 'vrTowerForm', 'vrShipForm', 'vrStudyForm',
  ...([...channelIds, 'Master'] as const).flatMap((id) => {
    const keys = deviceKeys(id)
    return [keys.audioVentRoute, keys.audioWarmBands, keys.audioConverterClock, keys.audioConverterPosition]
  }),
  'resortReplace', // Fit to banks or replace the landscape. Both leave the pool on.
])
/** Whether a slider knows only 0 and 1. No count or amount is that small. */
export const hasTwoStops = (key: Field) => {
  if (!isNumber(key)) return false
  const [, low, high, step] = controls[key]
  return low === 0 && high === 1 && step === 1
}
/** Everything that is on or off. The app keeps some as such a slider. */
export const isToggle = (key: Field) => isSwitch(key) || (hasTwoStops(key) && !eitherOr.has(key))
/** On its way between 0 and 1 a slider changes over in the middle. */
export const isOn = (value: unknown) => value === true || (typeof value === 'number' && value >= .5)
const rounded = (value: unknown) => typeof value === 'number' ? Number(value.toPrecision(6)) : value
/** The value as people read it, with its unit. */
export const valueWords = (key: Field, value: unknown) => literalValue(key, isToggle(key) ? isOn(value) : rounded(value))
export const reading = (key: Field, value: unknown) => `${lispName(key)} ${valueWords(key, value)}`
/** What a setting is, as Lisp says it. 0 would be true there. */
export function asValue(key: Field, value: unknown): Value {
  if (isToggle(key)) return isOn(value) || null
  return typeof value === 'number' || typeof value === 'string' ? value : null
}
/** The call that gives a setting this value, such as (flow 18). */
export const settingCall = (key: Field, value: unknown) => `(${lispName(key)} ${sourceText(asValue(key, value))})`
/** What a setting accepts, for the hint at the prompt and for a refusal. */
export function accepts(key: Field) {
  if (isToggle(key)) return 't or nil'
  if (isNumber(key)) return `${controls[key][1]} to ${literalValue(key, controls[key][2])}`
  if (isChoice(key)) {
    const all = choices[key][1].map((name) => `"${name}"`)
    return all.slice(0, 4).join(', ') + (all.length > 4 ? ` and ${all.length - 4} more` : '')
  }
  return 't or nil'
}
