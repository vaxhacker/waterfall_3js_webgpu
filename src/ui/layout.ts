/** How an app opens. Touch screens dock it beside the falls: a phone as one
 * sheet, a tablet as panels at the sides. Everything whose main pointer is a
 * mouse keeps its floating windows, a laptop with a touch screen as well. */
export type Layout = 'phone' | 'tablet' | 'desktop'

const finger = matchMedia('(pointer: coarse)')
// A tablet's window narrowed to a third of its screen is a phone, too.
const small = matchMedia('(width < 600px), (height < 480px)')

export const layout = (): Layout => !finger.matches ? 'desktop' : small.matches ? 'phone' : 'tablet'

/** Calls back when the layout is another one. */
export function onLayout(changed: () => void, signal: AbortSignal) {
  for (const query of [finger, small]) query.addEventListener('change', changed, { signal })
}
