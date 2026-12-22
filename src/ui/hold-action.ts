import { noChange } from 'lit'
import { AsyncDirective, directive, type ElementPart } from 'lit/async-directive.js'

/**
 * Leave taps and assistive clicks to the native button. A hold owns only
 * its own pointer sequence, even when releasing over the newly opened editor.
 */
class HoldAction extends AsyncDirective {
  private button?: HTMLButtonElement
  private listeners: AbortController | undefined
  private open?: () => void
  private press: undefined | { id: number; x: number; y: number }
  private timer?: number
  private consumed = false

  render(_open: () => void) {
    return noChange
  }

  override update(part: ElementPart, [open]: [() => void]) {
    if (!(part.element instanceof HTMLButtonElement)) throw new TypeError('holdAction needs a button')
    this.open = open
    this.button = part.element
    if (!this.listeners && this.isConnected) this.connect(part.element)
    return noChange
  }

  private connect(button: HTMLButtonElement) {
    this.listeners = new AbortController()
    const { signal } = this.listeners
    button.addEventListener('pointerdown', this.start, { signal })
    button.addEventListener('pointermove', this.move, { signal })
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      button.addEventListener(name, this.end, { signal })
    button.addEventListener('contextmenu', this.context, { signal })
    button.addEventListener('keydown', this.key, { signal })
    button.addEventListener('click', this.click, { capture: true, signal })
    window.addEventListener('blur', this.cancel, { signal })
  }

  private start = (e: PointerEvent) => {
    if (!e.isPrimary || e.button !== 0) return
    this.finish()
    this.consumed = false
    const button = e.currentTarget as HTMLButtonElement
    button.setPointerCapture(e.pointerId)
    this.press = { id: e.pointerId, x: e.clientX, y: e.clientY }
    button.setAttribute('data-holding', '')
    this.timer = window.setTimeout(this.activate, 440)
  }

  private move = (e: PointerEvent) => {
    const p = this.press
    if (p?.id === e.pointerId && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 12) this.cancel()
  }

  private end = (e: PointerEvent) => {
    if (e.pointerId !== this.press?.id) return
    if (e.type === 'pointerup') this.finish()
    else this.cancel()
  }

  private finish() {
    if (!this.press) return
    window.clearTimeout(this.timer)
    this.press = undefined
    this.button?.removeAttribute('data-holding')
  }

  private cancel = () => {
    if (this.press) this.consumed = true
    this.finish()
  }

  private activate = () => {
    this.cancel()
    if (this.isConnected && !this.button?.disabled) this.open?.()
  }

  private key = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && this.press) {
      this.cancel()
    } else if (e.key === 'ArrowDown' || (e.key === 'Enter' && e.shiftKey)) {
      if (!e.repeat) this.activate()
    } else return
    e.preventDefault()
    e.stopPropagation()
  }

  private context = (e: MouseEvent) => {
    e.preventDefault()
    // A native touch callout may arrive before or after the timer fires.
    if (e instanceof PointerEvent && e.pointerType === 'touch') return
    if (!this.press) this.activate()
  }

  private click = (e: MouseEvent) => {
    if (!this.consumed || e.detail === 0) return
    this.consumed = false
    e.preventDefault()
    e.stopImmediatePropagation()
  }

  protected override disconnected() {
    this.cancel()
    this.listeners?.abort()
    this.listeners = undefined
  }

  protected override reconnected() {
    if (this.button) this.connect(this.button)
  }
}

export const holdAction = directive(HoldAction)
