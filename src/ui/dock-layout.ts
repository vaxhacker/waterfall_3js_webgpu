import type { Bounds } from '@waterfallsim/studio/ui/window-regions'

/** Freeze the other edges at pickup. A burst of pointer samples must not
 * measure the window stack again between paints. */
export function neighbors(panel: HTMLElement, barsOnly = false): Bounds[] {
  const root = panel.getRootNode()
  if (!(root instanceof ShadowRoot)) return []
  const bars = '.top > .preset, .top > .utilities, .info > .readouts, .app-dock, .dock, .corner'
  const fixed = bars + ', .top [data-orb], .top > .mobile-help, .top > .brand'
  const panels = root.querySelectorAll(barsOnly ? fixed : fixed + ', studio-window, desktop-window')
  return [...panels].filter(other => other !== panel).map(other => other.getBoundingClientRect())
    .filter(box => box.width && box.height)
}

/** Only adjacent faces attract. A distant toolbar on the other side of
 * the screen cannot pull an unrelated window out of the user's hand. */
export function magneticPosition(x: number, y: number, width: number, height: number,
  viewWidth: number, viewHeight: number, others: readonly Bounds[]) {
  const gap = 8
  const reach = 13
  let dx = reach, dy = reach
  const across = (target: number) => { if (Math.abs(target - x) < Math.abs(dx)) dx = target - x }
  const down = (target: number) => { if (Math.abs(target - y) < Math.abs(dy)) dy = target - y }
  across(gap)
  across(viewWidth - width - gap)
  down(gap)
  down(viewHeight - height - gap)
  for (const box of others) {
    if (x < box.right && x + width > box.left) {
      down(box.bottom + gap)
      down(box.top - height - gap)
    }
    if (y < box.bottom && y + height > box.top) {
      across(box.right + gap)
      across(box.left - width - gap)
    }
  }
  return { x: dx === reach ? x : x + dx, y: dy === reach ? y : y + dy }
}

/** A second dock may need its own row. Try the requested spot first, then
 * the nearest free space alongside or just inside the other toolbars. */
export function clearDock(x: number, y: number, width: number, height: number,
  viewWidth: number, viewHeight: number, bars: readonly Bounds[]) {
  const free = (left: number, top: number) => bars.every(box =>
    left >= box.right + 4 || left + width <= box.left - 4 ||
    top >= box.bottom + 4 || top + height <= box.top - 4)
  if (free(x, y)) return { x, y }
  let best = { x, y }, distance = Infinity
  const tryAt = (left: number, top: number, inset = 16) => {
    if (left !== x && (left < inset || left + width > viewWidth - inset)) return
    if (top !== y && (top < inset || top + height > viewHeight - inset)) return
    const next = (left - x) ** 2 + (top - y) ** 2
    if (next < distance && free(left, top)) {
      best = { x: left, y: top }
      distance = next
    }
  }
  for (const box of bars) {
    tryAt(x, box.bottom + 18)
    tryAt(x, box.top - height - 18)
    tryAt(box.right + 18, y)
    tryAt(box.left - width - 18, y)
  }
  // On a short screen a side rail may need both a tighter gap and
  // a small shift past an orb. Only search corners if no row was free.
  if (distance === Infinity) {
    const xs = [x], ys = [y]
    for (const box of bars) {
      xs.push(box.right + 8, box.left - width - 8)
      ys.push(box.bottom + 8, box.top - height - 8)
    }
    for (const left of xs) for (const top of ys) tryAt(left, top, 8)
  }
  return best
}
