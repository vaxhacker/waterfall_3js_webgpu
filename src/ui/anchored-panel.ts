import { LitElement } from 'lit'
import { focusWindow } from './events'

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** A small panel beside the toolbar button that opened it. Escape, a press
 * elsewhere or a new window size closes it. Renders one `.panel` with
 * `popover="manual"`: a browser's own light dismissal would treat releasing
 * the hold that opened it as a click elsewhere. */
export abstract class AnchoredPanel extends LitElement {
  private anchor?: HTMLElement
  private listeners: AbortController | undefined

  private get panel() {
    return this.renderRoot.querySelector<HTMLElement>('.panel')
  }
  /** What takes the keyboard when the panel opens. */
  protected abstract get entry(): HTMLElement | null | undefined
  get opened() {
    return !!this.listeners
  }

  /** Gives the signal that ends when the panel closes, or nothing if it was open. */
  open(anchor: HTMLElement): AbortSignal | undefined {
    if (this.opened || !this.panel) return
    this.anchor = anchor
    anchor.setAttribute('aria-expanded', 'true')
    this.listeners = new AbortController()
    const { signal } = this.listeners
    window.addEventListener('pointerdown', this.press, { signal, capture: true })
    window.addEventListener('keydown', this.key, { signal, capture: true })
    window.addEventListener('resize', this.close, { signal })
    this.panel.showPopover()
    this.place(anchor)
    if (this.entry) focusWindow(this.entry)
    return signal
  }

  /** For a button that only opens the panel, and closes it again. */
  toggle(anchor: HTMLElement) {
    if (this.opened) this.close()
    else this.open(anchor)
  }

  readonly close = () => {
    if (!this.listeners) return
    this.listeners.abort()
    this.listeners = undefined
    const focused = !!this.shadowRoot?.activeElement
    this.panel?.hidePopover()
    this.anchor?.setAttribute('aria-expanded', 'false')
    if (focused) this.anchor?.focus({ preventScroll: true })
  }

  private place(anchor: HTMLElement) {
    const panel = this.panel
    if (!panel) return
    const button = anchor.getBoundingClientRect(), { offsetWidth: width, offsetHeight: height } = panel
    const below = button.bottom + 8
    const top = below + height <= innerHeight - 8 ? below : button.top - height - 8
    panel.style.left = `${clamp(button.left + (button.width - width) / 2, 8, Math.max(8, innerWidth - width - 8))}px`
    panel.style.top = `${clamp(top, 8, Math.max(8, innerHeight - height - 8))}px`
  }

  private press = (e: PointerEvent) => {
    const path = e.composedPath()
    if (!path.includes(this) && !(this.anchor && path.includes(this.anchor))) this.close()
  }
  private key = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return
    e.preventDefault()
    e.stopPropagation()
    this.close()
  }

  override disconnectedCallback() {
    this.close()
    super.disconnectedCallback()
  }
}
