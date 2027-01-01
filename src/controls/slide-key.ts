/** How far the keys move a slider, in the units of its value. */
export interface SliderKeySteps {
  /** An arrow key. One, if left out. */
  readonly arrow?: number
  /** An arrow key with Shift. Ten arrows, if left out. */
  readonly shift?: number
  /** Page Up and Page Down. If left out, the page keeps these two keys. */
  readonly page?: number
}

/** Where a key takes a slider that draws itself, or nothing for the other keys. The key that
 * moves it neither scrolls the page nor reaches the shortcuts of the app.
 *
 * It adds to the value and stops at the ends. A stored value between two steps stays between
 * them, so that one press never changes more than its own distance. For a setting that has to
 * land on its steps, see rangeKey in ui/controls/range-step.ts. */
export function slideKey(
  event: KeyboardEvent, value: number, min: number, max: number,
  { arrow = 1, shift = arrow * 10, page }: SliderKeySteps = {},
): number | undefined {
  // Leave browser navigation and system shortcuts alone. Shift still scales the step.
  if (event.altKey || event.ctrlKey || event.metaKey) return
  const { key } = event
  const way = Number(key === 'ArrowRight' || key === 'ArrowUp') - Number(key === 'ArrowLeft' || key === 'ArrowDown')
  const turn = Number(key === 'PageUp') - Number(key === 'PageDown')
  let to: number
  if (way) to = value + way * (event.shiftKey ? shift : arrow)
  else if (turn && page) to = value + turn * page
  else if (key === 'Home') to = min
  else if (key === 'End') to = max
  else return
  event.preventDefault()
  event.stopPropagation()
  return Math.min(max, Math.max(min, to))
}
