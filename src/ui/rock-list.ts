import { html, LitElement } from 'lit'
import { rockLimit, type Rock } from '../sim/placed-rocks'
import { emit } from './events'
import './rock-picture'
import styles from './styles/rock-list.css'

/** The placed rocks in a row, for the keyboard and for one the water hides.
 * @fires rock-pick with the number of a rock
 * @fires rock-copy and rock-remove for the picked rock */
export class RockList extends LitElement {
  static override styles = styles
  static override properties = { rocks: { attribute: false }, pick: { type: Number } }
  declare rocks: readonly Rock[]
  declare pick: number
  constructor() {
    super()
    this.rocks = []
    this.pick = 0
  }
  protected override render() {
    const { rocks, pick } = this, rock = rocks[pick]
    return html`<div class="rocks" role="group" aria-label="Your rocks">
        ${rocks.map((r, i) => html`<button type="button" class="thumb" aria-pressed=${i === pick}
          aria-label=${`Rock ${i + 1}: ${r.shape}, ${r.material.toLowerCase()}`} @click=${() => emit(this, 'rock-pick', i)}>
          <b>${i + 1}</b><rock-picture .shape=${r.shape} .material=${r.material} .tilt=${r.tilt}></rock-picture></button>`)}
      </div>
      <p aria-live="polite">${rock ? html`<b>Rock ${pick + 1}</b> ${rock.shape}, ${rock.material.toLowerCase()}` : ''}</p>
      <div class="acts"><button type="button" class="act" ?disabled=${!rock || rocks.length >= rockLimit} @click=${() => emit(this, 'rock-copy', undefined)}>Copy</button>
      <button type="button" class="act" ?disabled=${!rock} @click=${() => emit(this, 'rock-remove', undefined)}>Remove</button></div>`
  }
}
customElements.define('rock-list', RockList)
