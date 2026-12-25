/** The mushroom picker uses small versions of the same photographs as the
 * window. The selected kind is the one tab stop in the group. */
import { html, LitElement, nothing } from 'lit'
import { advice } from './advice'
import { emit } from './events'
import { commonName, fieldPhotos, type MushroomKind, specimens, specimensFor } from './shroom-photos'
import styles from './styles/shroom-row.css'

const kinds: readonly MushroomKind[] = [...specimens, 'Mixed grove']
const steps: Partial<Record<string, number>> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }

/** @fires choose with a kind of mushroom */
export class ShroomRow extends LitElement {
  static override styles = styles
  static override properties = { kind: {}, album: { type: Boolean } }
  declare kind: MushroomKind
  declare album: boolean

  private get choices(): readonly MushroomKind[] { return this.album ? specimens : kinds }

  private readonly keys = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const buttons = [...this.renderRoot.querySelectorAll('button')]
    const step = steps[event.key], count = this.choices.length
    // On a phone the second row is directly below the first.
    const columns = event.key === 'ArrowUp' || event.key === 'ArrowDown'
      ? buttons.findIndex(button => button.offsetTop !== buttons[0]?.offsetTop) : 1
    const next = step && (this.choices.indexOf(this.kind) + step * Math.max(1, columns) + count) % count
    const to = event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : next
    if (to === undefined) return
    event.preventDefault()
    event.stopPropagation()
    const choice = this.choices[to]
    if (choice === undefined) return
    emit(this, 'choose', choice)
    buttons[to]?.focus({ preventScroll: true })
  }

  protected override render() {
    return html`<div role="radiogroup" aria-label=${this.album ? 'Photographs' : 'Kind of mushroom'} @keydown=${this.keys}>${this.choices.map((name) => {
      const label = this.album && name !== 'Mixed grove' ? commonName(name) : name
      return html`<button type="button"
      role="radio" aria-checked=${name === this.kind} tabindex=${name === this.kind ? 0 : -1} ?data-entry=${name === this.kind} aria-label=${label}
      aria-description=${!this.album && name === this.kind ? advice.mushroom : nothing} @click=${() => emit(this, 'choose', name)}>
      <span class="frames">${specimensFor(name).map((kind) => {
        const photo = fieldPhotos[kind]
        return html`<img src=${photo.small} style=${`object-position: ${photo.position}`} alt="" draggable="false">`
      })}</span>
      <span class="label">${label}</span></button>`
    })}</div>`
  }
}
customElements.define('shroom-row', ShroomRow)
