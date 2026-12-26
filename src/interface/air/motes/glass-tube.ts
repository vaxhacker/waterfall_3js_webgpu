import { html, LitElement, svg } from 'lit'
import { controls, type Parameter } from '../../../simulation/settings/settings'
import { brassDefs, dot, line, times } from './brass-art'
import { emit } from '../../controls/events'
import { PressDrag } from '../../controls/press-drag'
import { keyed, travel } from '../../settings/setting-step'
import focus from '../../controls/focus.css'
import styles from './glass-tube.css'

const foot = 99, bore = 80
/** Motes at fixed places in the gas, unlike in every tube. */
const noise = (n: number) => Math.abs(Math.sin(n * 449.133) * 9412.657) % 1
const cap = (y: number) => svg`<g transform=${`translate(0 ${y})`}>
  <rect x="25" y="1" width="34" height="11" rx="3" fill="url(#gold)" stroke="#100d0d"/>
  <rect x="24" y="2" width="36" height="3" rx="1" fill="url(#gold)" stroke="#4e321d" stroke-width=".7"/>
  <path d="M25 3h34M26 7h32M29 11h26" stroke="#ffe3a1" opacity=".48" stroke-width=".9"/>
  <path d="M26 5h32M26 9h32" stroke="#331813" opacity=".83" stroke-width="1.3"/>
  ${times(15, k => line(`M${27 + k * 2.12} 5.4v3.7`, '#1f0c0e80', 0.72))}</g>`
const collar = svg`<path d="M15 -4L24 0L15 4ZM69 -4L60 0L69 4Z" fill="#f1cf91" stroke="#542e1e" stroke-width=".8"/>
  <rect x="23" y="-3.5" width="38" height="7" rx="2.6" stroke="#291910" fill="url(#gold)"/>
  <path d="M24 -2.3H60M24 2.5H60" stroke="#ffeba7" stroke-width=".85"/><path d="M24 1.9H60" stroke="#623115" stroke-width="1.1"/>
  ${times(17, m => line(`M${25.5 + m * 2.05} -1.5v2.8`, '#3b2010', 0.6))}`
const shine = svg`<path d="M29 96V23Q29 16 33 15L32 79Z" fill="#fff" opacity=".36"/>
  <path d="M34 19V49M34 73V99M55 26V96" stroke="#eeeaff" stroke-width=".7" opacity=".38"/>
  <path d="M52 19Q55 26 53 40L52 94Z" fill="#fff" opacity=".33"/>`

/** An amount in a glass tube. The brass collar is what is set and the light
 * is what is there now, so the two can differ.
 *
 * Drag up and down for `tune`. A click asks for its controls with
 * `open-tube`. `curve` bends the scale: 2 gives the lower amounts of a very
 * long range more of the height, as a square law does. */
export class GlassTube extends LitElement {
  static override properties = {
    param: {}, value: { type: Number }, live: { type: Number }, label: {}, note: {}, hue: {}, curve: { type: Number }, open: { type: Boolean },
  }
  static override styles = [focus, styles]
  declare param: Parameter
  declare value: number
  /** What is there now, on the scale of the setting. */
  declare live: number
  declare label: string
  /** Why the light and the collar differ, for a screen reader. */
  declare note: string
  declare hue: string
  declare curve: number
  /** Its controls are showing. */
  declare open: boolean

  constructor() {
    super()
    this.hue = '#c294ff'
    this.curve = 1
    this.live = 0
    this.note = ''
    this.open = false
  }
  private height(amount: number) {
    const [, min, max] = controls[this.param]
    return Math.min(1, Math.max(0, (amount - min) / (max - min))) ** (1 / this.curve)
  }
  private readonly drag = new PressDrag()
  private readonly press = () => { emit(this, 'open-tube', this.param) }
  private readonly start = (event: PointerEvent) => {
    const [, min, max] = controls[this.param], { value } = this
    // One height of the bore covers the range at any size on screen.
    const full = (this.renderRoot.querySelector('svg')?.getBoundingClientRect().height || 118) * bore / 118
    this.drag.start(event, {
      axis: 'y',
      press: this.press,
      move: (_, down) => {
        const to = Math.min(1, Math.max(0, this.height(value) - down / full)) ** this.curve
        this.set(travel(this.param, value, min + to * (max - min) - value))
      },
      undo: () => this.set(value),
    })
  }
  private readonly keyPress = (event: MouseEvent) => { if (!event.detail) this.press() }
  private set(value: number) {
    if (value !== this.value) emit(this, 'tune', { [this.param]: value })
  }
  private readonly keys = (event: KeyboardEvent) => {
    if (this.drag.escape(event)) return
    const value = keyed(event, this.param, this.value)
    if (value === undefined) return
    event.preventDefault()
    this.set(value)
  }
  private gas() {
    const { hue } = this, full = this.height(this.live), top = foot - bore * full, seed = this.param.length * 7 + this.param.charCodeAt(0)
    if (!full) return ''
    return svg`<ellipse rx="53" cx="42" cy=${(top + 104) / 2} ry=${34 + 33 * full} fill="url(#spill)"/>
      <rect x="28" y="13" width="28" height="93" rx="7" fill=${hue} opacity=".055"/>
      <rect x="29" width="26" y=${top - 13} height=${114 - top} fill="url(#beam)"/>
      <rect x="29" width="26" y=${top} height=${101 - top} fill="url(#core)"/>
      <g opacity=".7">${times(43, k => dot(31 + noise(k + seed) * 22, 101 - noise(k + 44 + seed) * 84, noise(k + 200 + seed) * 0.95 + 0.33, k % 3 ? hue : '#fff'))}</g>
      <g transform=${`translate(42 ${top})`}><ellipse rx="34" ry="20" fill="url(#spill)"/>
        <ellipse rx="12.5" ry="3" fill=${hue} opacity=".89"/><ellipse rx="10" ry="1.3" fill="#fffefc"/></g>
      <ellipse rx="14" ry="4.4" cx="42" cy="100" fill=${hue}/><ellipse rx="8.5" ry="2" cx="42" cy="101" fill="#fff"/>`
  }
  protected override render() {
    const [, min, max] = controls[this.param], { hue, drag } = this
    const ink = (offset: number, opacity: number, color = hue) => svg`<stop offset=${offset} stop-color=${color} stop-opacity=${opacity}/>`
    return html`<button type="button" role="slider" data-setting=${this.param} aria-label=${`${this.label} amount`} aria-orientation="vertical"
      aria-valuemin=${min} aria-valuemax=${max} aria-valuenow=${this.value} aria-expanded=${this.open} aria-describedby="how"
      aria-valuetext=${`${this.value} set, ${this.live} live${this.note ? `, ${this.note}` : ''}`}
      @pointerdown=${this.start} @pointermove=${drag.move} @pointerup=${drag.end} @pointercancel=${drag.cancel}
      @click=${this.keyPress} @keydown=${this.keys}>
      <svg aria-hidden="true" viewBox="0 0 84 118"><defs>${brassDefs}
        <linearGradient id="glass">
          <stop stop-color="#33293d"/><stop offset=".075" stop-color="#aba2be" stop-opacity=".44"/><stop offset=".14" stop-color="#050411" stop-opacity=".15"/>
          <stop offset=".21" stop-color="#c6bdce" stop-opacity=".2"/><stop offset=".4" stop-color="#100b1d" stop-opacity=".03"/><stop offset=".71" stop-color="#08010c" stop-opacity=".4"/>
          <stop offset=".85" stop-color="#93899c" stop-opacity=".04"/><stop offset=".97" stop-color="#b0a4b9" stop-opacity=".5"/><stop offset="1" stop-color="#0c081a"/>
        </linearGradient>
        <linearGradient id="core">${ink(0, 0)}${ink(0.24, 0.56)}${ink(0.45, 0.91)}${ink(0.52, 0.87, '#fff')}${ink(0.62, 0.96)}${ink(1, 0)}</linearGradient>
        <linearGradient id="beam" x2="0" y2="1">${ink(0, 0)}${ink(1, 0.65)}</linearGradient>
        <radialGradient id="spill">${ink(0, 0.66)}${ink(0.62, 0.18)}${ink(1, 0)}</radialGradient></defs>
        <ellipse cx="42" cy="111" rx="24" ry="6" fill="#09060e" stroke="#c4a58852"/><ellipse cx="42" cy="111" rx="21" ry="4" fill="#100811" stroke="#44303a"/>
        <rect x="24" y="3" width="36" height="111" rx="8" fill="#07050b" stroke="#4b3e4a" stroke-width="1.1"/>
        <rect x="27" y="8" width="30" height="103" fill="#100d16" rx="8" stroke="#07050b"/>
        <g class="scale">${times(17, k => line(`M21 ${19 + 5 * k}h-${k % 4 ? 3 : 7}M63 ${19 + 5 * k}h${k % 4 ? 3 : 7}`, k % 4 ? '#817575' : '#c3a779', k % 4 ? 0.75 : 1.1))}</g>
        ${this.gas()}
        <rect x="26" y="9" width="32" height="101" rx="10" stroke="#d6c8da59" stroke-width=".8" fill="url(#glass)"/>${shine}${cap(1)}${cap(104)}
        <g class="collar" transform=${`translate(0 ${foot - bore * this.height(this.value)})`}>${collar}</g></svg>
    </button><span id="how" hidden>Drag up or down, or use the arrow keys. Hold Shift to drag finely. Press to open its controls.</span>`
  }
}
customElements.define('glass-tube', GlassTube)
