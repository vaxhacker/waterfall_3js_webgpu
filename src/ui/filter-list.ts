import { html, LitElement, nothing } from 'lit'
import { emit } from './events'
import { foundation } from './foundation'
import { icon } from './icons'
import type { TagGroup } from './tag-filters'
import styles from './styles/filter-list.css'

/** Filters as one list of check boxes under headings. It takes what
 * TagFilters takes, for a face with a column to spare: nothing moves as
 * choices come and go.
 *
 * @fires toggle-tag the option's key
 */
export class FilterList extends LitElement {
  static override properties = {
    sections: { attribute: false },
    selected: { attribute: false },
    counts: { attribute: false },
  }
  static override styles = [...foundation, styles]
  declare sections: readonly TagGroup[]
  declare selected: ReadonlySet<string>
  /** How many each choice would show. */
  declare counts: ReadonlyMap<string, number>

  constructor() {
    super()
    this.sections = []
    this.selected = new Set()
    this.counts = new Map()
  }
  protected override render() {
    return this.sections.map(({ title, options }) => html`<section role="group" aria-label=${title}>
      <h4 aria-hidden="true">${title}</h4>${options.map(({ key, name }) => {
        const count = this.counts.get(key) ?? 0
        const chosen = this.selected.has(key)
        return html`<button type="button" data-key=${key} aria-pressed=${chosen} ?disabled=${!count && !chosen}
          aria-label=${`${name}, ${count}`} @click=${() => emit(this, 'toggle-tag', key)}>
          <i>${chosen ? icon('check', 13) : nothing}</i><span>${name}</span><small>${count}</small></button>`
      })}</section>`)
  }
}
customElements.define('filter-list', FilterList)
