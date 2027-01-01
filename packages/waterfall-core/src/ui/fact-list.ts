import { html, LitElement, nothing } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { glyph } from '@waterfallsim/studio/ui/console-glyphs'
import part from './styles/console-part.css'
import styles from './styles/fact-list.css'

export interface Fact {
  id: string
  name: string
  value: string
  help?: string | undefined
  /** Whether there is something before and after to go to. Leave both out
   * for a plain reading. */
  before?: boolean
  after?: boolean
}

/** Named live readings in a column or in pairs. A fact with something
 * before or after it gets two keys that fire `step` with its id and way. */
export class FactList extends LitElement {
  static override properties = { facts: { attribute: false }, label: {} }
  static override styles = [part, styles]
  declare facts: readonly Fact[]
  declare label: string
  constructor() {
    super()
    this.facts = []
    this.label = ''
  }
  private go(fact: Fact, way: -1 | 1, open?: boolean) {
    return html`<button type="button" class="lit" ?disabled=${!open} aria-label=${`${way < 0 ? 'Previous' : 'Next'} ${fact.name.toLowerCase()}`}
      @click=${() => emit(this, 'step', { id: fact.id, way })}>${glyph(way < 0 ? 'previous' : 'next')}</button>`
  }
  protected override render() {
    return html`<dl aria-label=${this.label}>${this.facts.map(fact => html`<div data-fact=${fact.id} data-tip=${fact.help ?? nothing}>
      <dt>${fact.name}</dt><dd>${fact.value}</dd>
      ${fact.before === undefined ? nothing : html`<p>${this.go(fact, -1, fact.before)}${this.go(fact, 1, fact.after)}</p>`}</div>`)}</dl>`
  }
}
customElements.define('fact-list', FactList)
