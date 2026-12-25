import { html, LitElement } from 'lit'
import styles from './styles/finger-reading.css'

const paint = ['--desk-field-bg', '--desk-field-ink', '--desk-font', '--desk-corner', '--aqua'] as const
const steps = new Map([[.5, '½ speed'], [.25, '¼ speed'], [.1, '⅒ speed']])

/** The name and the number of the value under a finger, above the finger.
 * It wears the colors of the control. */
export class FingerReading extends LitElement {
  static override styles = styles
  static override properties = { name: {}, value: {}, speed: { type: Number } }
  declare name: string
  declare value: string
  declare speed: number
  private frame = 0
  private input: HTMLInputElement | undefined

  constructor() {
    super()
    this.name = this.value = ''
    this.speed = 1
  }
  /** Follow a finger that holds this slider at a point of the screen. */
  show(input: HTMLInputElement, x: number, y: number, speed: number) {
    if (this.input !== input) {
      this.input = input
      const look = getComputedStyle(input)
      for (const name of paint) this.style.setProperty(name, look.getPropertyValue(name))
      this.name = (input.ariaLabel || input.labels?.[0]?.textContent || '').trim()
      this.ariaHidden = 'true'
      this.popover = 'manual'
      document.body.append(this)
    }
    this.speed = speed
    cancelAnimationFrame(this.frame)
    // The control writes its new number first.
    this.frame = requestAnimationFrame(() => {
      this.value = input.ariaValueText || input.value
      void this.updateComplete.then(() => {
        if (this.input !== input || !this.isConnected) return
        if (!this.matches(':popover-open')) this.showPopover()
        const { offsetWidth: width, offsetHeight: height } = this, top = y - height - 44
        this.style.left = `${Math.max(8, Math.min(innerWidth - width - 8, x - width / 2))}px`
        // At the top of the screen there is only room beside the finger.
        this.style.top = `${Math.max(8, top)}px`
        if (top < 8) this.style.left = `${x > innerWidth / 2 ? Math.max(8, x - width - 48) : Math.min(innerWidth - width - 8, x + 48)}px`
      })
    })
  }
  hide() {
    cancelAnimationFrame(this.frame)
    this.input = undefined
    this.remove()
  }
  protected override render() {
    return html`<span>${this.name}</span><b>${this.value}</b>${this.speed < 1 ? html`<small>${steps.get(this.speed)}</small>` : ''}`
  }
}
customElements.define('finger-reading', FingerReading)
