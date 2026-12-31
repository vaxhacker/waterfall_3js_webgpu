import type { LitElement, ReactiveController } from 'lit'
import { focusedKey } from '@waterfallsim/sdk/input/focus'

const controls = 'button, input, select, mixer-channel-name, mixer-channel-monitor, music-route-menu'

/** One tab stop for a row of strips. Arrow keys move along the row and Enter
 * selects, so focus alone changes nothing. Only the selected strip keeps its
 * controls in the tab order. A pointer still reaches every strip. */
export class StripFocus implements ReactiveController {
  constructor(
    host: LitElement,
    private readonly strips: () => readonly HTMLElement[],
  ) {
    host.addController(this)
    host.addEventListener('keydown', focusedKey(this.key))
  }
  hostUpdated() {
    for (const strip of this.strips()) {
      const selected = strip.hasAttribute('data-selected')
      for (const control of strip.querySelectorAll(controls))
        if (control.hasAttribute('tabindex') === selected)
          if (selected) control.removeAttribute('tabindex')
          else control.setAttribute('tabindex', '-1')
    }
  }
  private readonly key = (event: KeyboardEvent) => {
    const from = event.composedPath()[0]
    if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return
    if (!(from instanceof HTMLElement) || !from.matches('.strip .number')) return
    const numbers = this.strips().map(strip => strip.querySelector<HTMLElement>('.number'))
    const at = numbers.indexOf(from)
    const last = numbers.length - 1
    const next = new Map([
      ['ArrowLeft', Math.max(0, at - 1)],
      ['ArrowRight', Math.min(last, at + 1)],
      ['Home', 0],
      ['End', last],
    ]).get(event.key)
    if (next === undefined) return
    event.preventDefault()
    event.stopPropagation()
    numbers[next]?.focus()
  }
}
