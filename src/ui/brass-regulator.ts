import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, nothing } from 'lit'
import { controls, defaults } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import '@waterfallsim/studio/ui/precise-value'
import type { PreciseValue } from '@waterfallsim/studio/ui/precise-value'
import { SettingHandle } from '@waterfallsim/studio/ui/setting-handle'
import { regulatorArt, type RegulatorForm } from '@waterfallsim/studio/ui/regulator-art'
import { reading, travel } from '@waterfallsim/studio/ui/setting-step'
import focus from './styles/focus.css'
import styles from './styles/brass-regulator.css'

/** One setting as a drawn brass part with its value below it.
 *
 * Drag the part or the value, use the keys, or click the value to type.
 * `tune` carries every change. `pick-setting` carries the setting when it is
 * taken in hand, or nothing when a click on the part lets it go again. */
export class BrassRegulator extends SettingHandle {
  static override properties = {
    label: {}, form: {}, hue: {}, active: { type: Boolean, reflect: true }, bare: { type: Boolean, reflect: true },
  }
  static override styles = [focus, styles, ...super.styles]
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
  protected override readonly start = (event: PointerEvent, press = this.press) => {
    const { value } = this, [, min, max] = controls[this.param]
    this.pull(event, (dx, dy) => {
      const across = (this.form === 'slide' || this.form === 'fan') && Math.abs(dx) > Math.abs(dy)
      return travel(this.param, value, (across ? dx : -dy) * (max - min) / 150)
    }, undefined, press)
  }
  /** The value can be dragged as well. A press on it opens it for typing. */
  private readonly figure = (event: PointerEvent) => {
    // Typing keeps the pointer for its own text selection.
    if (event.composedPath().some(node => node instanceof HTMLInputElement)) return
    this.start(event, () => {
      emit(this, 'pick-setting', this.param)
      void this.renderRoot.querySelector<PreciseValue>('precise-value')?.edit()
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
      <div class="value" data-setting=${this.bare ? this.param : nothing} @pointerdown=${this.figure} @pointermove=${drag.move} @pointerup=${this.release}
        @pointercancel=${drag.cancel} @keydown=${inputDispatcher.focused(this.keys)} @focusin=${this.beforeStep}
        @focusout=${() => { if (!drag.active) this.hands.end(this.param) }}>
        ${this.bare ? html`<b>${this.label}</b>` : ''}
        <precise-value .scene=${this.scene} .param=${this.param} .value=${this.value} .text=${text} .label=${name}></precise-value>
      </div>
      <span id="how" hidden>Drag or use the arrow keys. Hold Shift to drag finely. Double-click to reset.</span>`
  }
}
customElements.define('brass-regulator', BrassRegulator)
