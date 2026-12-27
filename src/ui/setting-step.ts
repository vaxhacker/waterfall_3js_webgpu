import { controls, type Parameter } from '../sim/settings'

import { moveBy, rangeKey } from './controls/range-step'

/** Move from the stored value by a distance, to the control's own step. A
 * small move leaves a typed value between two steps alone. */
export function travel(key: Parameter, start: number, distance: number) {
  const [, min, max, step] = controls[key]
  return moveBy(start, distance, min, max, step)
}

/** The value in the control's own precision, with its unit. */
export function reading(key: Parameter, value: number) {
  const [, , , step, unit] = controls[key]
  const digits = String(step).split('.')[1]?.length ?? 0
  return value.toFixed(digits) + (unit && unit !== '%' && unit !== '×' && unit !== '°' ? ` ${unit}` : unit)
}

/** What a key does to a slider: a new value, or nothing for other keys. */
export function keyed(event: KeyboardEvent, key: Parameter, value: number) {
  const [, min, max, step] = controls[key]
  return rangeKey(event, value, min, max, step)
}
