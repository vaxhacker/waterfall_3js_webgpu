import type { LitElement, ReactiveController } from 'lit'
import { focusedKey } from '@waterfallsim/sdk/input/focus'

const controls = 'button, music-key, input, select, mixer-channel-name, music-route-menu'

/** One tab stop for a row of strips. Arrow keys move along the row and Enter
 * selects, so focus alone changes nothing. Down goes into a strip. Tab then
 * stays on its controls, and Up and Escape come back out. A pointer still
 * reaches every strip. */
export class StripFocus implements ReactiveController {
  /** The strip with the focus. */
  private at: HTMLElement | undefined
  /** The focus is on one of its controls. */
  private inside = false
  /** Down led there, so Up and Escape lead back. */
  private entered = false
  private readonly modes = new WeakMap<Element, 'all' | 'number' | 'none'>()

  constructor(
    host: LitElement,
    private readonly strips: () => readonly HTMLElement[],
  ) {
    host.addController(this)
  }
  /** A freshly rendered strip may have gained a route menu or a Program dial. */
  rendered(strip?: Element) {
    if (strip) this.modes.delete(strip)
  }
  hostUpdated() {
    // A move from one strip to another never leaves the host, so listen on the
    // row itself. The same listener is only ever added once.
    const strips = this.strips()
    const row = strips[0]?.parentElement
    row?.addEventListener('focusin', this.arrive)
    row?.addEventListener('focusout', this.leave)
    row?.addEventListener('pointerdown', this.press, true)
    row?.addEventListener('keydown', focusedKey(this.field), true)
    row?.addEventListener('keydown', focusedKey(this.key))
    if (this.at && !strips.includes(this.at)) this.settle()
    else this.sync(strips)
  }
  private settle(at?: HTMLElement, inside = false) {
    this.at = at
    this.inside = inside
    this.entered &&= inside
    this.sync()
  }
  private sync(strips = this.strips()) {
    // From outside, Tab always comes to the selected strip.
    const home = this.at ?? strips.find(strip => strip.hasAttribute('data-selected')) ?? strips[0]
    for (const strip of strips) {
      const mode = strip !== home ? 'none' : this.inside ? 'all' : 'number'
      if (this.modes.get(strip) === mode) continue
      this.modes.set(strip, mode)
      for (const control of strip.querySelectorAll(controls)) {
        const on = mode === 'all' || (mode === 'number' && control.matches('.number'))
        if (control.hasAttribute('tabindex') !== on) continue
        // Chrome blurs a field when the element around it loses its tabindex.
        // That one needs no tab stop until the focus moves on.
        if (on && this.holds(control)) {
          this.modes.delete(strip)
          continue
        }
        if (on) control.removeAttribute('tabindex')
        else control.setAttribute('tabindex', '-1')
      }
    }
  }
  /** The focus is in a field behind this element. */
  private holds(control: Element) {
    return control.localName.includes('-') && (control.getRootNode() as ShadowRoot).activeElement === control
  }
  private stripOf(target: EventTarget | null) {
    return target instanceof Element ? (target.closest<HTMLElement>('.strip') ?? undefined) : undefined
  }
  private number(strip?: HTMLElement) {
    return strip?.querySelector<HTMLElement>('.number')
  }

  private readonly arrive = ({ target }: FocusEvent) => {
    const strip = this.stripOf(target)
    if (strip) this.settle(strip, target !== this.number(strip))
  }
  private readonly leave = ({ relatedTarget }: FocusEvent) => {
    if (!this.stripOf(relatedTarget)) this.settle()
  }
  private readonly press = () => {
    this.entered = false
  }
  // A text field keeps its keys to itself. Up is of no use to it, and after
  // Enter or Escape it gives up the focus, which then belongs to the strip.
  private readonly field = (event: KeyboardEvent) => {
    const from = event.composedPath()[0]
    const strip = this.stripOf(event.target)
    if (!this.entered || !strip || !(from instanceof HTMLInputElement) || from.type !== 'text') return
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      this.number(strip)?.focus()
    } else if (event.key === 'Enter' || event.key === 'Escape')
      setTimeout(() => {
        const page = strip.ownerDocument
        if (!this.at && strip.isConnected && page.activeElement === page.body) this.number(strip)?.focus()
      })
  }
  private readonly key = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return
    const from = event.composedPath()[0]
    const strip = this.stripOf(event.target)
    if (!(from instanceof HTMLElement) || !strip) return
    const { target } = event
    // The number is a music-key. The event itself comes from the button inside it.
    if (target !== this.number(strip)) {
      // A slider and a list have their own use for Up. Escape would close the window.
      const back = event.key === 'Escape' || (event.key === 'ArrowUp' && !from.matches('input, select'))
      if (!this.entered || !back) return
      this.number(strip)?.focus()
    } else if (event.key === 'ArrowDown') {
      this.settle(strip, true)
      this.entered = true
      strip.querySelector<HTMLElement>(`:is(${controls}):not(.number)`)?.focus()
    } else {
      const numbers = this.strips().map(strip => this.number(strip))
      const at = numbers.indexOf(target as HTMLElement)
      const last = numbers.length - 1
      const next = new Map([
        ['ArrowLeft', Math.max(0, at - 1)],
        ['ArrowRight', Math.min(last, at + 1)],
        ['Home', 0],
        ['End', last],
      ]).get(event.key)
      if (next === undefined) return
      numbers[next]?.focus()
    }
    event.preventDefault()
    event.stopPropagation()
  }
}
