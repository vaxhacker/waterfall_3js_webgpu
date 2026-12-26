import { html } from 'lit'
import { brassDefs, dot, line } from './brass-art'
import { controls } from '../sim/settings'
import { emit } from './events'
import { SettingHandle } from './setting-handle'
import { reading, travel } from './setting-step'
import focus from './styles/focus.css'
import styles from './styles/wind-vane.css'

/** An arrow for a wind and the setting that lets it through. The arrow and
 * the figure show the wind as it is felt. Dragging sideways moves `param`,
 * and a click sends `open-vane`. */
export class WindVane extends SettingHandle {
  static override properties = { param: {}, value: { type: Number }, wind: { type: Number } }
  static override styles = [focus, styles]
  /** Meters per second to the right. */
  declare wind: number
  protected override readonly press = () => { emit(this, 'open-vane', this.param) }
  protected override readonly start = (event: PointerEvent) => {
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
  protected override render() {
    const { wind } = this, [name] = controls[this.param], x = 52 + Math.max(-1, Math.min(1, wind / 4)) * 41
    return html`${this.handle({
      label: name, text: `${reading(this.param, this.value)}, ${wind.toFixed(2)} m/s felt`,
    }, html`
      <svg aria-hidden="true" viewBox="0 0 104 21"><defs>${brassDefs}</defs>
        <g transform=${`translate(52 9) scale(${wind < 0 ? -1 : 1} 1)`}>${line('M-39 0H41', '#ead3a1', 1.6)}
          <path d="M-44-5H-32L-26 0-32 5H-44L-39 0ZM29-5L45 0 29 5 33 0Z" fill="url(#ivory)"/>${line('M-37-4l4 4-4 4', '#745337')}
          ${dot(0, 0, 4.5, '#231626', '#edc689', 1.5)}${dot(0, 0, 2.5, 'url(#violet)')}</g>
        ${line('M10 19H94', '#e6ca9866')}${dot(x, 19, 2.3, '#ffe2ac')}</svg>
      <span>Wind <strong>${reading(this.param, this.value)}</strong> · ${Math.abs(wind).toFixed(2)} m/s</span>
    `)}<span id="how" hidden>Drag sideways, or use the arrow keys. Press for wind, eddies and seed.</span>`
  }
}
customElements.define('wind-vane', WindVane)
