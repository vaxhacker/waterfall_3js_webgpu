import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { emit } from './events'
import { glyph, type Glyph } from './console-glyphs'
import './slide-switch'
import { times } from './round-parts'
import part from './styles/console-part.css'
import styles from './styles/choice-list.css'

export interface Choice {
  id: string
  label: string
  note?: string | undefined
  help?: string | undefined
  glyph?: Glyph | undefined
  /** A picture in place of the glyph. */
  art?: unknown
  /** Whether it is switched on. This stands a switch at the end of its row,
   * apart from the button that chooses it. */
  on?: boolean | undefined
  disabled?: boolean | undefined
}

/** Choices that open in place in a console, never over anything. `look`
 * is `list` for a column, `grid` for pictures with a name below, `tabs`
 * for a row of words and `nav` for the views of an instrument. A long list
 * turns its pages in the same space. Fires `choose` with the id, `page-change`
 * with the number of the page and `choice-switch` with the id and new state. */
export class ChoiceList extends LitElement {
  static override properties = {
    choices: { attribute: false }, selected: {}, label: {}, look: { reflect: true }, size: { type: Number }, wide: { type: Boolean, reflect: true }, page: { state: true },
  }
  static override styles = [part, styles]
  declare choices: readonly Choice[]
  declare selected?: string | undefined
  declare label: string
  declare look: 'list' | 'grid' | 'tabs' | 'nav'
  /** The most choices on one page. */
  declare size: number
  /** Room to spare: views in one row, notes at the far end of a line,
   * pictures of a grid as wide as their column. */
  declare wide?: boolean
  declare private page: number

  constructor() {
    super()
    this.choices = []
    this.label = ''
    this.look = 'list'
    this.size = Infinity
    this.page = 0
  }
  private get pages() { return Math.max(1, Math.ceil(this.choices.length / this.size)) }
  protected override willUpdate(changed: PropertyValues<this>) {
    // Open on the page of the current choice and stay there until it moves.
    const names = (list?: readonly Choice[]) => list?.map(({ id }) => id).join('\n')
    if (changed.has('selected') || changed.has('size') || changed.has('choices') && names(changed.get('choices')) !== names(this.choices)) {
      const at = this.choices.findIndex(({ id }) => id === this.selected)
      if (at >= 0) this.page = Math.floor(at / this.size)
    }
    this.page = Math.min(this.page, this.pages - 1)
  }
  private turn(by: number) {
    this.page = (this.page + by + this.pages) % this.pages
  }
  protected override updated(changed: PropertyValues) {
    if (changed.has('page')) emit(this, 'page-change', this.page)
  }
  /** Arrow keys walk through the choices without choosing. */
  private key(e: KeyboardEvent) {
    const move = +(e.key === 'ArrowRight' || e.key === 'ArrowDown') - +(e.key === 'ArrowLeft' || e.key === 'ArrowUp')
    if (!move || e.ctrlKey || e.altKey || e.metaKey) return
    const all = [...this.renderRoot.querySelectorAll<HTMLButtonElement>('button:enabled')]
    // From the switch of a row the walk goes on beside it.
    const held = this.shadowRoot?.activeElement, at = all.indexOf((held?.closest('.row')?.querySelector('button') ?? held) as HTMLButtonElement)
    all[(at + move + all.length) % all.length]?.focus({ preventScroll: true })
    e.preventDefault()
    e.stopPropagation()
  }
  protected override render() {
    const { pages, page } = this, first = Number.isFinite(this.size) ? page * this.size : 0, shown = this.choices.slice(first, first + this.size)
    return html`<div class="choices" role="group" aria-label=${this.label || nothing} @keydown=${this.key}>
        ${shown.map(choice => {
          const chosen = choice.id === this.selected, { id, label, on } = choice
          const pick = html`<button type="button" class="lit" data-id=${id} ?data-entry=${chosen} aria-pressed=${chosen} ?disabled=${choice.disabled}
            aria-description=${choice.help ?? nothing} data-tip=${choice.help ?? nothing} @click=${() => emit(this, 'choose', id)}>
            ${choice.art ? html`<div class="art">${choice.art}</div>` : choice.glyph ? glyph(choice.glyph) : nothing}<span>${label}${choice.note ? html`<small>${choice.note}</small>` : nothing}</span></button>`
          return on === undefined ? pick : html`<div class="row">${pick}<slide-switch off="" on="" data-switch=${id} .label=${`Show ${label}`} .checked=${on}
            @switch-change=${(e: CustomEvent<boolean>) => {
              e.stopPropagation()
              emit(this, 'choice-switch', { id, on: e.detail })
            }}></slide-switch></div>`
        })}
        ${/* A short last page keeps the pager in its place. */ pages > 1 ? times(this.size - shown.length, () => html`<i></i>`) : nothing}
      </div>
      ${pages > 1 ? html`<div class="pager" role="group" aria-label="Pages">
        <button type="button" class="lit" aria-label="Previous page" @click=${() => this.turn(-1)}>${glyph('previous')}</button>
        <output aria-live="off">${page + 1} of ${pages}</output>
        <button type="button" class="lit" aria-label="Next page" @click=${() => this.turn(1)}>${glyph('next')}</button>
      </div>` : nothing}`
  }
}
customElements.define('choice-list', ChoiceList)
