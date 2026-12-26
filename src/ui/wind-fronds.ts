import { html, LitElement } from 'lit'
import { Detent } from '../placement/feel'
import { emit } from './events'
import { windShape } from './palm-shapes'
import { PressDrag, snap } from './press-drag'
import styles from './styles/wind-fronds.css'

const count = 9
const fronds = Array.from({ length: count }, (_, i) => i / (count - 1))
/** Each wind, where it begins to blow like that, and the frond that shows it. */
const winds = [['Still', 0, 1], ['Trade wind', 10, 3], ['Gusts', 45, 6], ['Storm', 80, 9]] as const
let shapes: readonly string[] | undefined

/** One frond in more and more wind, from still air to a storm. The one that
 * bends like the palms do now is lit. Press or drag to set the wind. The
 * window has a slider with the same value for the keyboard. */
export class WindFronds extends LitElement {
  static override styles = styles
  static override properties = { wind: { type: Number }, set: { type: Number } }
  /** What blows now, after automation. */
  declare wind: number
  /** The value a drag starts from. */
  declare set: number
  private readonly pull = new PressDrag()

  private readonly grab = (event: PointerEvent) => {
    const feet = [...this.renderRoot.querySelectorAll('svg')].map(frond => { const { x, width } = frond.getBoundingClientRect(); return x + width / 2 })
    const left = feet[0]!, right = feet.at(-1)!, start = this.set, from = event.clientX
    const stops = new Detent()
    const change = (value: number, restore = false) => {
      const wind = restore ? value : snap(stops.track(value, 12.5, 1.6), 0, 100, 1)
      if (wind !== this.set) emit(this, 'tune', { palmWind: wind })
    }
    const at = (x: number) => (x - left) / (right - left) * 100
    this.pull.start(event, { axis: 'x', press: () => change(at(from)), move: across => change(at(from + across)), undo: () => change(start, true) })
  }
  protected override render() {
    const { wind, pull } = this, lit = Math.round(wind / 100 * (count - 1))
    shapes ??= fronds.map((power, i) => windShape(power, i + 3))
    return html`<div class="row" aria-hidden="true" @pointerdown=${this.grab} @pointermove=${pull.move} @pointerup=${pull.end} @pointercancel=${pull.cancel} @lostpointercapture=${pull.cancel}>
        ${shapes.map((path, i) => html`<svg viewBox="-.5 -100 1 100" ?data-lit=${i === lit}><path d=${path}/></svg>`)}
      </div>
      <div class="names" aria-hidden="true">${winds.map(([name, from, frond], i) =>
        html`<span style=${`--at:${frond}`} ?data-now=${wind >= from && wind < (winds[i + 1]?.[1] ?? 101)}>${name}</span>`)}</div>`
  }
}
customElements.define('wind-fronds', WindFronds)
