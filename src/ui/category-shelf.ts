import { html, LitElement } from 'lit'
import { emit } from './events'
import { foundation } from './foundation'
import './progress'
import styles from './styles/category-shelf.css'

export interface CategoryTally {
  readonly name: string
  readonly done: number
  readonly total: number
}

/** How far along each category is. Selecting one filters by it.
 *
 * @fires toggle-category the category's name
 */
export class CategoryShelf extends LitElement {
  static override properties = {
    label: {},
    tallies: { attribute: false },
    selected: { attribute: false },
  }
  static override styles = [...foundation, styles]
  declare label: string
  declare tallies: readonly CategoryTally[]
  declare selected: ReadonlySet<string>

  constructor() {
    super()
    this.label = 'Categories'
    this.tallies = []
    this.selected = new Set()
  }
  protected override render() {
    return html`<div role="group" aria-label=${this.label}>${this.tallies.map(({ name, done, total }) => html`
      <button type="button" aria-pressed=${this.selected.has(name)} ?data-complete=${done === total}
        aria-label=${`${name}, ${done} of ${total}`} @click=${() => emit(this, 'toggle-category', name)}>
        <span>${name}</span><small>${done}/${total}</small>
        <flow-progress aria-hidden="true" .label=${name} .max=${total} .value=${done}></flow-progress>
      </button>`)}</div>`
  }
}
customElements.define('category-shelf', CategoryShelf)
