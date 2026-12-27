import { html, nothing } from 'lit'
import { controls, defaults } from '../sim/settings'
import { emit } from './events'
import './precise-value'
import type { PreciseValue } from './precise-value'
import { SettingHandle } from './setting-handle'
import { regulatorArt, type RegulatorForm } from './regulator-art'
import { reading, travel } from './setting-step'
import focus from './styles/focus.css'
import styles from './styles/brass-regulator.css'

/** One setting as a drawn brass part with its value below it.
 *
 * Drag the part or the value, use the keys, or click the value to type.
 * `tune` carries every change. `pick-setting` carries the setting when it is
 * taken in hand, or nothing when a click on the part lets it go again. */
export class BrassRegulator extends SettingHandle {
  static override properties = {
    param: {}, value: { type: Number }, label: {}, form: {}, hue: {}, active: { type: Boolean, reflect: true }, bare: { type: Boolean, reflect: true },
  }
  static override styles = [focus, styles]
  declare label: string
  declare form: RegulatorForm
  declare hue: string
  declare active: boolean
  /** Only the value, for a setting whose part is drawn elsewhere. */
  declare bare: boolean

  constructor() {
    super()
    this.form = 'lens'
    this.hue = '#d4adff'
    this.active = this.bare = false
  }
  protected override readonly press = () => { emit(this, 'pick-setting', this.active ? undefined : this.param) }
  protected override readonly start = (event: PointerEvent) => this.pull(event, this.press)
  /** The value can be dragged as well. A press on it opens it for typing. */
  private readonly figure = (event: PointerEvent) => {
    // Typing keeps the pointer for its own text selection.
    if (event.composedPath().some(node => node instanceof HTMLInputElement)) return
    this.pull(event, () => {
      emit(this, 'pick-setting', this.param)
      void this.renderRoot.querySelector<PreciseValue>('precise-value')?.edit()
    })
  }
  private pull(event: PointerEvent, press: () => void) {
    const { value } = this, [, min, max] = controls[this.param]
    this.drag.start(event, {
      press,
      begin: () => { if (!this.active) emit(this, 'pick-setting', this.param) },
      move: (dx, dy) => {
        const across = (this.form === 'slide' || this.form === 'fan') && Math.abs(dx) > Math.abs(dy)
        this.set(travel(this.param, value, (across ? dx : -dy) * (max - min) / 150))
      },
      undo: () => this.set(value),
    })
  }
  protected override beforeStep() {
    if (!this.active) emit(this, 'pick-setting', this.param)
  }
  protected override render() {
    const [name, min, max] = controls[this.param], { drag } = this
    const text = reading(this.param, this.value)
    return html`${this.bare ? '' : this.handle({ label: name, text, reset: () => this.set(defaults[this.param]) }, html`
        <svg aria-hidden="true" viewBox="0 0 108 80">${regulatorArt(this.form, (this.value - min) / (max - min), this.hue, this.value)}</svg>
        <span>${this.label}</span>
      `)}
      <div class="value" data-setting=${this.bare ? this.param : nothing} @pointerdown=${this.figure} @pointermove=${drag.move} @pointerup=${drag.end}
        @pointercancel=${drag.cancel} @keydown=${drag.escape} @focusin=${() => { if (!this.active) emit(this, 'pick-setting', this.param) }}>
        ${this.bare ? html`<b>${this.label}</b>` : ''}
        <precise-value .param=${this.param} .value=${this.value} .text=${text} .label=${name}></precise-value>
      </div>
      <span id="how" hidden>Drag or use the arrow keys. Hold Shift to drag finely. Double-click to reset.</span>`
  }
}
customElements.define('brass-regulator', BrassRegulator)
