import { html, LitElement, type PropertyValues } from 'lit'
import { rockMaterialNames, type RockMaterial } from '../sim/placed-rocks'
import { emit } from './events'
import styles from './styles/stone-chips.css'

const steps: Partial<Record<string, number>> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }

/** The twelve stones, each a square cut from it.
 * @fires stone-pick with the name of a stone */
export class StoneChips extends LitElement {
  static override styles = styles
  static override properties = { value: {}, pictures: { attribute: false } }
  /** The stone that is lit, or none when several are in use. */
  declare value?: RockMaterial | undefined
  /** A picture of each, drawn by the falls. */
  declare pictures?: ReadonlyMap<RockMaterial, HTMLCanvasElement> | undefined

  private readonly keys = (event: KeyboardEvent) => {
    const step = steps[event.key], count = rockMaterialNames.length, at = rockMaterialNames.indexOf((event.target as HTMLElement).dataset.stone as RockMaterial)
    const to = event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : step && (at + step + count) % count
    if (to === undefined) return
    event.preventDefault()
    event.stopPropagation()
    emit(this, 'stone-pick', rockMaterialNames[to]!)
    this.renderRoot.querySelectorAll('button')[to]?.focus({ preventScroll: true })
  }
  private readonly wheel = (event: WheelEvent) => { this.scrollLeft += event.deltaY }

  override connectedCallback() {
    super.connectedCallback()
    this.addEventListener('wheel', this.wheel, { passive: true })
  }
  protected override render() {
    return html`<div role="radiogroup" aria-label="Stone" @keydown=${this.keys}>${rockMaterialNames.map((name, i) => html`<button type="button"
      role="radio" data-stone=${name} title=${name} aria-label=${name} aria-checked=${name === this.value}
      tabindex=${name === this.value || !this.value && !i ? 0 : -1} @click=${() => emit(this, 'stone-pick', name)}>${this.pictures?.get(name)}</button>`)}</div>`
  }
  protected override updated(changed: PropertyValues<this>) {
    if (!changed.has('value') || this.scrollWidth <= this.clientWidth) return
    // On a phone the row is longer than the window: bring the lit one to the middle.
    const chip = this.renderRoot.querySelector<HTMLElement>('[aria-checked=true]')
    if (chip) this.scrollTo({ left: chip.offsetLeft + (chip.offsetWidth - this.clientWidth) / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
}
customElements.define('stone-chips', StoneChips)
