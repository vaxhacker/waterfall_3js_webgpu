import { amplitudeDb } from '@waterfallsim/sdk/audio/decibels'
import { html, LitElement } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import styles from './styles/field-pickup.css'

const quad = ['Front left', 'Front right', 'Rear left', 'Rear right']
const stereo = ['Left', 'Right']

/** Input weights describe the selected stand even in bypass. The meter
 * is a separate pre-room peak supplied by the host's existing reader. */
export class FieldPickup extends LitElement {
  static override styles = styles
  static override properties = {
    interactive: { type: Boolean }, stand: { type: Number }, weights: { attribute: false }, level: { attribute: false }, state: { type: String },
  }
  declare interactive: boolean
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
        <b>${this.interactive ? 'Focus' : 'Pickup'}</b>
        <div class="directions">
          ${labels.map((name, i) => {
            const weight = this.weights?.[i] ?? 0
            const size = Math.round(100 * Math.min(1, weight / 1.2))
            const bar = html`<span role="img" aria-label="${name} pickup weight ${weight.toFixed(3)}">
              ${this.interactive ? name : labels === quad ? ['FL','FR','RL','RR'][i] : ['L','R'][i]}<i style="--fill:${size}%"></i>
            </span>`
            return this.interactive ? html`<button type="button" aria-label="Focus ${name.toLowerCase()}"
              aria-description="Try one Long shotgun aimed ${name.toLowerCase()}. Restore brings back your setup."
              title="Try one Long shotgun aimed ${name.toLowerCase()}" @click=${() => emit(this, 'focus-input', i)}>${bar}</button>` : bar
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
