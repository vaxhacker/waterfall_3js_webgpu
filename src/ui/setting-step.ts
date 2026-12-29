import { controls, lfoDials, type Parameter } from '@waterfallsim/studio/scene/settings'

import { moveBy, rangeKey } from '@waterfallsim/studio/ui/controls/range-step'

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
  if (Number(text) === value) return text
  if (controls[key] === lfoDials.rate) return value.toFixed(3)
  // Keep short exact edits such as 12.75 on a 0.1-step slider visible.
  // Live calculations with long fractional tails retain the dial precision.
  return digits && Number(value.toFixed(digits + 2)) === value ? String(value) : text
}

// A synchronized rate knob has one detent per doubling. The exact
// editor and automation still work in beats, including dotted values.
export function clockRatio(beats: number) {
  if (beats === 1) return '1×'
  if (beats < 1 && Number.isInteger(1 / beats)) return '×' + 1 / beats
  return '÷' + Number(beats.toFixed(3))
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
