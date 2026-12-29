import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing, svg } from 'lit'
import { mushrooms } from '@waterfallsim/studio/scene/life'
import { advice } from '@waterfallsim/studio/ui/advice'
import { emit } from '@waterfallsim/studio/ui/events'
import { type MushroomKind, shroomDrawings } from '@waterfallsim/studio/ui/shroom-shapes'
import styles from './styles/shroom-row.css'

const choices = [...mushrooms.filter(kind => kind !== 'Mixed grove'), 'Mixed grove'] as const
const steps: Partial<Record<string, number>> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }

/** The kinds of mushroom in a row, printed in the inks of a black light poster.
 * @fires choose with a kind of mushroom */
export class ShroomRow extends LitElement {
  static override styles = styles
  static override properties = { kind: {} }
  declare kind: MushroomKind

  private readonly keys = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const buttons = [...this.renderRoot.querySelectorAll('button')]
    const step = steps[event.key], count = choices.length
    const columns = event.key === 'ArrowUp' || event.key === 'ArrowDown'
      ? buttons.findIndex(button => button.offsetTop !== buttons[0]?.offsetTop) : 1
    const next = step && (choices.indexOf(this.kind) + step * Math.max(1, columns) + count) % count
    const to = event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : next
    if (to === undefined) return
    event.preventDefault()
    event.stopPropagation()
    const choice = choices[to]
    if (choice === undefined) return
    emit(this, 'choose', choice)
    buttons[to]?.focus({ preventScroll: true })
  }
  protected override render() {
    return html`<div role="radiogroup" aria-label="Kind of mushroom" @keydown=${inputDispatcher.focused(this.keys)}>${choices.map((name) => html`<button type="button"
      role="radio" aria-checked=${name === this.kind} tabindex=${name === this.kind ? 0 : -1} ?data-entry=${name === this.kind} aria-label=${name}
      aria-description=${name === this.kind ? advice.mushroom : nothing} @click=${() => emit(this, 'choose', name)}>
      <svg viewBox="-52 -118 104 120" preserveAspectRatio="xMidYMax" aria-hidden="true">${shroomDrawings(name).map(({ cap, stem, detail, x, size, kind }) =>
        svg`<g data-kind=${kind} transform="translate(${x} 0) scale(${size})"><path class="stem" d=${stem}/><path class="cap" d=${cap}/>
          ${detail ? svg`<path class="detail" d=${detail}/>` : nothing}</g>`)}</svg>
      <span>${name}</span></button>`)}</div>`
  }
}
customElements.define('shroom-row', ShroomRow)
