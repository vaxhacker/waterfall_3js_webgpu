import { html, LitElement } from 'lit'
import { brassDefs, dot, line } from './brass-art'
import { controls, type Parameter } from '../../../simulation/settings/settings'
import { emit } from '../../controls/events'
import { PressDrag } from '../../controls/press-drag'
import { keyed, reading, travel } from '../../settings/setting-step'
import focus from '../../controls/focus.css'
import styles from './wind-vane.css'

/** An arrow for a wind and the setting that lets it through. The arrow and
 * the figure show the wind as it is felt. Dragging sideways moves `param`,
 * and a click sends `open-vane`. */
export class WindVane extends LitElement {
  static override properties = { param: {}, value: { type: Number }, wind: { type: Number } }
  static override styles = [focus, styles]
  declare param: Parameter
  declare value: number
  /** Meters per second to the right. */
  declare wind: number
  private readonly drag = new PressDrag()
  private readonly press = () => { emit(this, 'open-vane', this.param) }
  private readonly start = (event: PointerEvent) => {
    const [, min, max] = controls[this.param], { value } = this
    // Pull the arrowhead the way it points for more.
    const way = this.wind < 0 ? -1 : 1
    this.drag.start(event, {
      axis: 'x',
      press: this.press,
      move: across => this.set(travel(this.param, value, way * across * (max - min) / 170)),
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
  protected override render() {
    const { drag, wind } = this, [name, min, max] = controls[this.param], x = 52 + Math.max(-1, Math.min(1, wind / 4)) * 41
    return html`<button type="button" role="slider" aria-label=${name} aria-valuemin=${min} aria-valuemax=${max} aria-valuenow=${this.value}
      aria-valuetext=${`${reading(this.param, this.value)}, ${wind.toFixed(2)} m/s felt`} aria-describedby="how"
      @pointerdown=${this.start} @pointermove=${drag.move} @pointerup=${drag.end} @pointercancel=${drag.cancel}
      @click=${this.keyPress} @keydown=${this.keys}>
      <svg aria-hidden="true" viewBox="0 0 104 21"><defs>${brassDefs}</defs>
        <g transform=${`translate(52 9) scale(${wind < 0 ? -1 : 1} 1)`}>${line('M-39 0H41', '#ead3a1', 1.6)}
          <path d="M-44-5H-32L-26 0-32 5H-44L-39 0ZM29-5L45 0 29 5 33 0Z" fill="url(#ivory)"/>${line('M-37-4l4 4-4 4', '#745337')}
          ${dot(0, 0, 4.5, '#231626', '#edc689', 1.5)}${dot(0, 0, 2.5, 'url(#violet)')}</g>
        ${line('M10 19H94', '#e6ca9866')}${dot(x, 19, 2.3, '#ffe2ac')}</svg>
      <span>Wind <strong>${reading(this.param, this.value)}</strong> · ${Math.abs(wind).toFixed(2)} m/s</span>
    </button><span id="how" hidden>Drag sideways, or use the arrow keys. Press for wind, eddies and seed.</span>`
  }
}
customElements.define('wind-vane', WindVane)
