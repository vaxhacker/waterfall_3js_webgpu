import { rangeKey } from '@waterfallsim/studio/ui/knob-response'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, LitElement, svg } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { RotaryDrag } from '@waterfallsim/studio/ui/rotary'
import face from './styles/dial-face.css'
import styles from './styles/panel-dial.css'

// A printed 0–10 scale covers the full travel, independent of the readout units.
const scale = html`<svg part="scale" aria-hidden="true" viewBox="-40 -40 80 80">
  <path d="M-19.3 23 A30 30 0 1 1 19.3 23" fill="none" stroke="currentColor"/>
  ${Array.from({ length: 11 }, (_, i) => {
    const angle = (i - 5) * 28
    return svg`<g transform="rotate(${angle})">
      <path d="M0 -30v-3" stroke="currentColor"/>
      <text y="2.7" text-anchor="middle" transform="translate(0 -36) rotate(${-angle})">${i}</text>
    </g>`
  })}
</svg>`

/** A controlled dial for numeric parameters, independent of settings and units.
 * @fires dial-input The new number, snapped by the native range.
 */
export class PanelDial extends LitElement {
  static override styles = [face, styles]
  static override properties = {
    label: {}, value: { type: Number }, min: { type: Number }, max: { type: Number }, step: { type: Number },
  }
  declare label: string
  declare value: number
  declare min: number
  declare max: number
  declare step: number
  private readonly drag = new RotaryDrag()

  constructor() {
    super()
    this.label = ''
    this.min = this.value = 0
    this.max = 100
    this.step = 1
  }
  override disconnectedCallback() {
    this.drag.end()
    super.disconnectedCallback()
  }
  protected override render() {
    const share = this.max > this.min ? (this.value - this.min) / (this.max - this.min) : 0
    return html`${scale}<div part="knob" class="dial-face" style=${'--angle:' + (share - .5) * 280 + 'deg'}></div>
      <input type="range" @keydown=${focusedKey(rangeKey)} aria-label=${this.label + ' dial'} min=${this.min} max=${this.max}
        step=${this.step} .value=${String(this.value)}
        @pointerdown=${(e: PointerEvent) => this.drag.start(e, this.value)}
        @pointermove=${(e: PointerEvent) => this.drag.move(e)}
        @lostpointercapture=${() => this.drag.end()}
        @wheel=${(e: WheelEvent) => this.drag.wheel(e)}
        @input=${(e: Event) => emit(this, 'dial-input', (e.currentTarget as HTMLInputElement).valueAsNumber)}>`
  }
}
customElements.define('panel-dial', PanelDial)

/** Pair a draggable dial with the shared exact entry and validation. A host
 * can tell a typed value from a turn of the dial with `enter`. */
export function dialField(
  label: string, value: number, min: number, max: number, tip: string, change: (n: number) => void, step = 1,
  enter = change,
) {
  return html`<div class="dial-field">
    <panel-dial .label=${label} .value=${value} .min=${min} .max=${max} .step=${step}
      title=${tip} @dial-input=${(e: CustomEvent<number>) => change(e.detail)}></panel-dial>
    ${numberField(label, value, min, max, tip, enter, step === 1)}
  </div>`
}
