import { html, LitElement, nothing, svg } from 'lit'
import { mushrooms } from '../../../simulation/objects/life'
import { advice } from '../../settings/advice'
import { emit } from '../../controls/events'
import { type MushroomKind, shroomDrawings } from './shroom-shapes'
import styles from './shroom-row.css'

const steps: Partial<Record<string, number>> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }

/** The kinds of mushroom in a row, printed in the inks of a black light poster.
 * @fires choose with a kind of mushroom */
export class ShroomRow extends LitElement {
  static override styles = styles
  static override properties = { kind: {} }
  declare kind: MushroomKind

  private readonly keys = (event: KeyboardEvent) => {
    const step = steps[event.key], count = mushrooms.length
    const to = event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : step && (mushrooms.indexOf(this.kind) + step + count) % count
    if (to === undefined) return
    event.preventDefault()
    event.stopPropagation()
    emit(this, 'choose', mushrooms[to]!)
    this.renderRoot.querySelectorAll('button')[to]?.focus({ preventScroll: true })
  }
  protected override render() {
    return html`<div role="radiogroup" aria-label="Kind of mushroom" @keydown=${this.keys}>${mushrooms.map((name) => html`<button type="button"
      role="radio" aria-checked=${name === this.kind} tabindex=${name === this.kind ? 0 : -1} ?data-entry=${name === this.kind} aria-label=${name}
      aria-description=${name === this.kind ? advice.mushroom : nothing} @click=${() => emit(this, 'choose', name)}>
      <svg viewBox="-52 -118 104 120" preserveAspectRatio="xMidYMax" aria-hidden="true">${shroomDrawings(name).map(({ cap, stem, x, size, kind }) =>
        svg`<g data-kind=${kind} transform="translate(${x} 0) scale(${size})"><path class="stem" d=${stem}/><path class="cap" d=${cap}/></g>`)}</svg>
      <span>${name}</span></button>`)}</div>`
  }
}
customElements.define('shroom-row', ShroomRow)
