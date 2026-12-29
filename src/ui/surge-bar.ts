import { html, LitElement } from 'lit'
import { controls } from '@waterfallsim/studio/scene/settings'
import { valueScale, type ValueScale } from '@waterfallsim/studio/scene/value-scale'
import '@waterfallsim/studio/ui/drawn-slider'
import '@waterfallsim/studio/ui/precise-value'
import type { PreciseValue } from '@waterfallsim/studio/ui/precise-value'
import styles from './styles/surge-bar.css'
import { surgeDrawings, tall, wide, type DrawnKey } from '@waterfallsim/studio/ui/surge-drawings'
import { timeAt, type TimeSpan } from '@waterfallsim/studio/ui/time-span'

const scales = new Map<DrawnKey, ValueScale>()
function scaleOf(key: DrawnKey) {
  const [, min, max, step] = controls[key], { log, from = min } = surgeDrawings[key]
  const scale = scales.get(key) ?? valueScale(from, max, step, log ? 'log' : 'linear')
  scales.set(key, scale)
  return scale
}

/** One setting of the surges, drawn as what it means. The number beside it says
 * what the falls make of it: no more than `most`, or seconds in a `span`. */
export class SurgeBar extends LitElement {
  static override styles = styles
  static override properties = { param: {}, value: { type: Number }, most: { type: Number }, span: { attribute: false } }
  declare param: DrawnKey
  declare value: number
  declare most?: number | undefined
  declare span?: TimeSpan | undefined
  /** Enter on the slider types the number, which is beside it here. */
  private readonly press = ({ detail: place }: CustomEvent<object | undefined>) => {
    if (!place) void this.renderRoot.querySelector<PreciseValue>('precise-value')?.edit()
  }

  protected override render() {
    const { param, value, most = Infinity, span } = this, scale = scaleOf(param)
    const { label, draw, at = (across: number) => across, text: say = (number: number) => number.toFixed(2) } = surgeDrawings[param], name = controls[param][0]
    const shown = span ? timeAt(span, value) : Math.min(value, most)
    const text = say(shown)
    return html`<p>${label} <precise-value .param=${param} .label=${name} .value=${span ? value : shown} .text=${text} .span=${span}></precise-value></p>
      <drawn-slider .param=${param} .label=${name} .value=${value} .text=${text} .scale=${scale} .at=${at} @press=${this.press}>
        <svg viewBox="0 0 ${wide} ${tall}" preserveAspectRatio="none" aria-hidden="true">${draw(value, scale.to(value), shown)}</svg>
      </drawn-slider>`
  }
}
customElements.define('surge-bar', SurgeBar)
