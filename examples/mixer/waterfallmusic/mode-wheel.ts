import { html, LitElement, nothing } from 'lit'
import styles from './mode-wheel.css'

/** A circular selector with two fine adjustment keys. Its owner supplies the
 * labels and values, and can also bind continuous pointer gestures to the host. */
export class MusicModeWheel extends LitElement {
  static override styles = styles
  static override properties = {
    modes: { attribute: false },
    compact: { attribute: false },
    selected: { type: Number },
    label: {},
    atMin: { type: Boolean },
    atMax: { type: Boolean },
  }
  declare modes: readonly string[]
  declare compact?: Readonly<Record<string, string>>
  declare selected: number
  declare label: string
  declare atMin: boolean
  declare atMax: boolean

  constructor() {
    super()
    this.modes = []
    this.selected = 0
    this.label = 'Value'
    this.atMin = this.atMax = false
  }

  private emit(name: 'mode-select' | 'mode-step', detail: number) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private timer = 0
  private repeated = false
  private stop = () => window.clearTimeout(this.timer)

  override disconnectedCallback() {
    this.stop()
    super.disconnectedCallback()
  }

  private adjustment(delta: number) {
    const plus = delta > 0
    const down = (event: PointerEvent) => {
      if (event.button !== 0) return
      const target = event.currentTarget as HTMLButtonElement
      this.stop()
      this.repeated = false
      target.setPointerCapture(event.pointerId)
      const label = this.label
      let delay = 165
      const repeat = () => {
        if (target.disabled || this.label !== label || !target.hasPointerCapture(event.pointerId)) return
        this.repeated = true
        this.emit('mode-step', delta)
        this.timer = window.setTimeout(repeat, delay)
        delay = Math.max(55, delay - 15)
      }
      this.timer = window.setTimeout(repeat, 450)
    }
    const up = (event: PointerEvent) => {
      this.stop()
      // A second finger may never receive a click while the first holds
      // a soft key. Count its release once, suppressing any follow-up click.
      if (event.pointerType === 'touch' && !event.isPrimary && !this.repeated) {
        this.repeated = true
        this.emit('mode-step', delta)
      }
    }
    return html`<button type="button" aria-label=${(plus ? 'Increase ' : 'Decrease ') + this.label}
      ?disabled=${plus ? this.atMax : this.atMin}
      @pointerdown=${down} @pointercancel=${this.stop} @pointerup=${up}
      @lostpointercapture=${this.stop} @blur=${this.stop}
      @click=${(event: MouseEvent) => {
        if (!event.detail || !this.repeated) this.emit('mode-step', delta)
      }}>${plus ? '+' : '−'}</button>`
  }

  protected override render() {
    return html`
      ${this.modes.map(
        (
          name,
          i,
        ) => html`<button type="button" class="mode" data-sector=${i} style=${'--angle:' + (i * 360) / this.modes.length + 'deg'}
          aria-label=${name} aria-pressed=${this.selected === i} @click=${() => this.emit('mode-select', i)}><span data-short=${this.compact?.[name] ?? nothing}>${name}</span></button>`,
      )}
      <div class="adjust">${this.adjustment(-1)}${this.adjustment(1)}</div>`
  }
}
if (!customElements.get('music-mode-wheel')) customElements.define('music-mode-wheel', MusicModeWheel)
