import { html, LitElement, svg } from 'lit'
import { controls, type Parameter } from '../sim/settings'
import { valueScale } from '../sim/value-scale'
import './drawn-slider'
import './precise-value'
import styles from './styles/surge-bar.css'

type SurgeKey = 'surgeSize' | 'surgeRate'
const scaleOf = (key: Parameter) => valueScale(...(controls[key].slice(1, 4) as [number, number, number]), 'log')
const scales = { surgeSize: scaleOf('surgeSize'), surgeRate: scaleOf('surgeRate') }
const wide = 164, tall = 16
/** The smallest surge takes a third of the line. */
const least = .33

const drawings = {
  /** One surge, as wide as they come. Either end follows the hand. */
  surgeSize: {
    draw: (_: number, position: number) => {
      const width = wide * (least + (1 - least) * position)
      return svg`<path d="M0 8h${wide}" class="line"/><rect x=${(wide - width) / 2} width=${width} height=${tall}/>`
    },
    at: (across: number) => (2 * Math.abs(across - .5) - least) / (1 - least),
  },
  /** One stroke for every surge. They crowd together as the pace goes up. */
  surgeRate: {
    draw: (rate: number) => {
      const step = 14.36 / rate, width = Math.min(6, .45 * step)
      return svg`<path d=${Array.from({ length: Math.floor((wide - width) / step + 1.001) }, (_, i) => `M${(i * step).toFixed(2)} 0h${width}v${tall}h${-width}z`).join('')}/>`
    },
    at: (across: number) => across,
  },
}

/** The size or the pace of the surges, drawn as what it means. */
export class SurgeBar extends LitElement {
  static override styles = styles
  static override properties = { param: {}, label: {}, value: { type: Number } }
  declare param: SurgeKey
  declare label: string
  declare value: number

  protected override render() {
    const { param, label, value } = this, scale = scales[param], { draw, at } = drawings[param], text = value.toFixed(2)
    return html`<p>${label} <precise-value .param=${param} .label=${label} .value=${value} .text=${text}></precise-value></p>
      <drawn-slider .param=${param} .label=${label} .value=${value} .text=${text} .scale=${scale} .at=${at}>
        <svg viewBox="0 0 ${wide} ${tall}" preserveAspectRatio="none" aria-hidden="true">${draw(value, scale.to(value))}</svg>
      </drawn-slider>`
  }
}
customElements.define('surge-bar', SurgeBar)
