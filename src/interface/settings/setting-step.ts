import { controls, type Parameter } from '../../simulation/settings/settings'

/** Move from the stored value by a distance, to the control's own step. A
 * small move leaves a typed value between two steps alone. */
export function travel(key: Parameter, start: number, distance: number) {
  const [, min, max, step] = controls[key]
  if (Math.abs(distance) < step / 2) return start
  const digits = String(step).split('.')[1]?.length ?? 0
  const value = min + Math.round((start + distance - min) / step) * step
  return Number(Math.min(max, Math.max(min, value)).toFixed(digits))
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
  const way = Number(event.key === 'ArrowRight' || event.key === 'ArrowUp') - Number(event.key === 'ArrowLeft' || event.key === 'ArrowDown')
  if (way) return travel(key, value, way * step * (event.shiftKey ? 10 : 1))
  if (event.key === 'PageUp' || event.key === 'PageDown') return travel(key, value, (event.key === 'PageUp' ? 1 : -1) * (max - min) / 10)
  return event.key === 'Home' ? min : event.key === 'End' ? max : undefined
}
