import { controls, lfoDials, type Parameter } from '../sim/settings'

/** Move from the stored value by a distance, to the control's own step. A
 * small move leaves a typed value between two steps alone. */
export function travel(key: Parameter, start: number, distance: number) {
  const [, min, max, step] = controls[key]
  if (Math.abs(distance) < step / 2) return start
  const digits = String(step).split('.')[1]?.length ?? 0
  const value = min + Math.round((start + distance - min) / step) * step
  return Number(Math.min(max, Math.max(min, value)).toFixed(digits))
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
  const way = Number(event.key === 'ArrowRight' || event.key === 'ArrowUp') - Number(event.key === 'ArrowLeft' || event.key === 'ArrowDown')
  if (way) return travel(key, value, way * step * (event.shiftKey ? 10 : 1))
  if (event.key === 'PageUp' || event.key === 'PageDown') return travel(key, value, (event.key === 'PageUp' ? 1 : -1) * (max - min) / 10)
  return event.key === 'Home' ? min : event.key === 'End' ? max : undefined
}
