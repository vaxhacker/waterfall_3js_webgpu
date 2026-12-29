import { amplitudeDb } from '@waterfallsim/sdk/audio/decibels'
import { html, LitElement } from 'lit'
import styles from './styles/field-pickup.css'

const quad = ['Front left', 'Front right', 'Rear left', 'Rear right']
const stereo = ['Left', 'Right']

/** Input weights describe the selected stand even in bypass. The meter
 * is a separate pre-room peak supplied by the host's existing reader. */
export class FieldPickup extends LitElement {
  static override styles = styles
  static override properties = {
    stand: { type: Number }, weights: { attribute: false }, level: { attribute: false }, state: { type: String },
  }
  declare stand: number
  declare weights: readonly number[]
  declare level: number
  declare state: string

  protected override render() {
    const labels = this.weights?.length === 4 ? quad : stereo
    const peak = !this.state && this.level > 0 ? amplitudeDb(this.level) : -Infinity
    const read = this.state || (peak === -Infinity ? '−∞ dBFS' : `${Math.round(peak)} dBFS`)
    const value = Math.max(-60, Math.min(0, peak))
    const description = 'Modeled sensitivity to each recorded direction at neutral trim. The level meter shows the actual mic signal before room effects.'
    return html`<section aria-label="Mic ${this.stand} pickup" title=${description}>
      <div class="pickup" role="group" aria-label="Modeled pickup" aria-description=${description}>
        <b>Pickup</b>
        <div class="directions">
          ${labels.map((name, i) => {
            const weight = this.weights?.[i] ?? 0
            const size = Math.round(100 * Math.min(1, weight / 1.2))
            return html`<span role="img" aria-label="${name} pickup weight ${weight.toFixed(3)}">
              ${labels === quad ? ['FL','FR','RL','RR'][i] : ['L','R'][i]}<i style="--fill:${size}%"></i>
            </span>`
          })}
        </div>
      </div>
      <div class="level" role="meter" aria-label="Mic ${this.stand} level before room" aria-valuemin="-60"
        aria-valuemax="0" aria-valuenow=${value} aria-valuetext=${read}>
        <b>Mic 0${this.stand}</b><i style="--fill:${(value + 60) * 100 / 60}%"></i><span>${read}</span>
      </div>
    </section>`
  }
}
customElements.define('field-pickup', FieldPickup)
