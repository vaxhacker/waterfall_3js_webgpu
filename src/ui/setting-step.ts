import { controls, lfoDials, type Parameter } from '../sim/settings'

import { moveBy, rangeKey } from './controls/range-step'

/** Move from the stored value by a distance, to the control's own step. A
 * small move leaves a typed value between two steps alone. */
export function travel(key: Parameter, start: number, distance: number) {
  const [, min, max, step] = controls[key]
  return moveBy(start, distance, min, max, step)
}

// A dial's step is a movement increment. LFO rates such as D's 0.075 Hz
// and typed values can lie between two of those steps. The scope, the
// slider, the live badge and assistive technology should agree.
export function dialNumber(key: Parameter, value: number, digits = String(controls[key][3]).split('.')[1]?.length ?? 0) {
  const text = value.toFixed(digits)
  return controls[key] === lfoDials.rate && Number(text) !== value ? value.toFixed(3) : text
}

/** The value in the control's own precision, with its unit. */
export function reading(key: Parameter, value: number) {
  const unit = controls[key][4]
  return dialNumber(key, value) + (unit && unit !== '%' && unit !== '×' && unit !== '°' ? ` ${unit}` : unit)
}

/** What a key does to a slider: a new value, or nothing for other keys. */
export function keyed(event: KeyboardEvent, key: Parameter, value: number) {
  const [, min, max, step] = controls[key]
  return rangeKey(event, value, min, max, step)
}
