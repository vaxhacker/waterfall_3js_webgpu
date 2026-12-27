/** Snap relative to the lower bound. Tiny movements leave typed values
 * between steps intact. */
export function moveBy(start: number, distance: number, min: number, max: number, step: number) {
  if (Math.abs(distance) < step / 2) return start
  const digits = String(step).split('.')[1]?.length ?? 0
  const value = min + Math.round((start + distance - min) / step) * step
  return Number(Math.min(max, Math.max(min, value)).toFixed(digits))
}

export function rangeKey(
  { key, shiftKey }: Pick<KeyboardEvent, 'key' | 'shiftKey'>,
  value: number, min: number, max: number, step: number,
) {
  const way = Number(key === 'ArrowRight' || key === 'ArrowUp') - Number(key === 'ArrowLeft' || key === 'ArrowDown')
  if (way) return moveBy(value, way * step * (shiftKey ? 10 : 1), min, max, step)
  if (key === 'PageUp' || key === 'PageDown')
    return moveBy(value, (key === 'PageUp' ? 1 : -1) * (max - min) / 10, min, max, step)
  return key === 'Home' ? min : key === 'End' ? max : undefined
}
