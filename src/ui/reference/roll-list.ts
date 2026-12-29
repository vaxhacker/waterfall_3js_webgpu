import { emit } from '@waterfallsim/studio/ui/events'

/** Keys shared by the lists that lie on their side: a row of columns, a line
 * of dates. Left and right move the bar and Enter opens what it is on. */
export function rollKey(host: Element, event: KeyboardEvent, ids: readonly string[], chosen: string) {
  const at = ids.indexOf(chosen)
  const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1, PageUp: -6, PageDown: 6 }[event.key]
  const to = event.key === 'Home' ? 0 : event.key === 'End' ? ids.length - 1 : step === undefined ? undefined : at < 0 ? 0 : at + step
  if (to === undefined && event.key !== 'Enter') return
  event.preventDefault()
  event.stopPropagation()
  const id = to === undefined ? chosen : ids[Math.min(ids.length - 1, Math.max(0, to))]
  if (!id) return
  if (to === undefined) emit(host, 'open', id)
  else if (id !== chosen) emit(host, 'choose', id)
}

/** Bring one item of a row into view without moving the page around it. */
export function rollTo(strip: HTMLElement, item: HTMLElement | null) {
  if (!item) return
  const spare = 24
  const [left, right] = [item.offsetLeft - spare, item.offsetLeft + item.offsetWidth + spare]
  if (left < strip.scrollLeft) strip.scrollLeft = left
  else if (right > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = right - strip.clientWidth
}
