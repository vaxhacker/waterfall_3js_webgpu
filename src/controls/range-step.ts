/** Snap relative to the lower bound. Tiny movements leave typed values
 * between steps intact. */
export function moveBy(start: number, distance: number, min: number, max: number, step: number) {
  if (Math.abs(distance) < step / 2) return start
  const digits = String(step).split('.')[1]?.length ?? 0
  const value = min + Math.round((start + distance - min) / step) * step
  return Number(Math.min(max, Math.max(min, value)).toFixed(digits))
}

/** How far the keys go, in the units of the value. Any that are left out go as far as on a native range. */
export interface KeySizes {
  readonly arrow?: number
  /** An arrow key with Shift. */
  readonly shift?: number
  readonly page?: number
}

/** Where a key takes a slider, or nothing for the other keys. */
export function rangeKey(
  { key, shiftKey }: Pick<KeyboardEvent, 'key' | 'shiftKey'>,
  value: number, min: number, max: number, step: number,
  { arrow = step, shift = step * 10, page = (max - min) / 10 }: KeySizes = {},
) {
  const way = Number(key === 'ArrowRight' || key === 'ArrowUp') - Number(key === 'ArrowLeft' || key === 'ArrowDown')
  if (way) return moveBy(value, way * (shiftKey ? shift : arrow), min, max, step)
  if (key === 'PageUp' || key === 'PageDown')
    return moveBy(value, (key === 'PageUp' ? 1 : -1) * page, min, max, step)
  return key === 'Home' ? min : key === 'End' ? max : undefined
}

/** rangeKey for a slider that draws itself. A key that moves it neither scrolls the page nor
 * reaches the shortcuts of the app. */
export function slideKey(
  event: KeyboardEvent, value: number, min: number, max: number, step: number, sizes?: KeySizes,
) {
  const next = rangeKey(event, value, min, max, step, sizes)
  if (next === undefined) return
  event.preventDefault()
  event.stopPropagation()
  return next
}
