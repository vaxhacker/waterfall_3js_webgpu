import { html, LitElement } from 'lit'
import { controls } from '../sim/settings'
import { valueScale, type ValueScale } from '../sim/value-scale'
import './drawn-slider'
import './precise-value'
import styles from './styles/surge-bar.css'
import { surgeDrawings, tall, wide, type SurgeKey } from './surge-drawings'

const scales = new Map<SurgeKey, ValueScale>()
function scaleOf(key: SurgeKey) {
  const [, min, max, step] = controls[key], known = scales.get(key)
  const scale = known ?? valueScale(min, max, step, surgeDrawings[key].log ? 'log' : 'linear')
  scales.set(key, scale)
  return scale
}

/** One setting of the surges, drawn as what it means. Give it a number to show
 * where the falls make something else of the setting. */
export class SurgeBar extends LitElement {
  static override styles = styles
  static override properties = { param: {}, value: { type: Number }, shown: { type: Number } }
  declare param: SurgeKey
  declare value: number
  declare shown?: number | undefined

  protected override render() {
    const { param, value, shown = value } = this, scale = scaleOf(param), { label, draw, at = (across: number) => across } = surgeDrawings[param]
    const text = shown.toFixed(2), name = controls[param][0]
    return html`<p>${label} <precise-value .param=${param} .label=${name} .value=${value} .text=${text}></precise-value></p>
      <drawn-slider .param=${param} .label=${name} .value=${value} .text=${text} .scale=${scale} .at=${at}>
        <svg viewBox="0 0 ${wide} ${tall}" preserveAspectRatio="none" aria-hidden="true">${draw(value, scale.to(value), shown)}</svg>
      </drawn-slider>`
  }
}
customElements.define('surge-bar', SurgeBar)
