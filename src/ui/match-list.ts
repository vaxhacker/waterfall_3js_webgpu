import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import styles from './styles/match-list.css'

export interface Match {
  readonly text: string
  readonly note?: string
}

/** What fits the word being typed, in columns, or in one row for fingers.
 * It never takes the keyboard. The field that owns it moves `at`, and this
 * says the number of matches and the current one aloud.
 *
 * @fires match-pick the number of the match that was pressed
 */
export class MatchList extends LitElement {
  static override styles = styles
  static override properties = { items: { attribute: false }, at: { type: Number }, heading: {} }
  declare items: readonly Match[]
  /** The current match, or -1. */
  declare at: number
  /** What to know about all of them, such as that none is exact. */
  declare heading: string

  constructor() {
    super()
    this.items = []
    this.at = -1
    this.heading = ''
  }
  private get words() {
    const { items, at, heading } = this
    if (!items.length) return ''
    const current = items[at]
    if (current) return `${current.text}${current.note ? `, ${current.note}` : ''}, ${at + 1} of ${items.length}`
    return `${heading} ${items.length} ${items.length === 1 ? 'match' : 'matches'}`.trim()
  }
  protected override updated(changed: PropertyValues<this>) {
    if (this.at < 0 || !(changed.has('at') || changed.has('items'))) return
    // The prompt can wrap when the owner adds a hint for this match. Scroll
    // after it has rendered, using the selection still current at paint time.
    requestAnimationFrame(() => this.renderRoot.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }))
  }
  protected override render() {
    const { items, at, heading } = this
    // The status stays while there is nothing to say, or its first words go unheard.
    return html`<p class="said" role="status">${this.words}</p>
      ${items.length ? html`${heading ? html`<p aria-hidden="true">${heading}</p>` : nothing}
        <ul aria-label="Matches" @mousedown=${(e: Event) => e.preventDefault()}>${items.map(({ text, note }, i) => html`<li>
          <button type="button" tabindex="-1" aria-current=${i === at ? 'true' : nothing} @click=${() => emit(this, 'match-pick', i)}>
            <span>${text}</span>${note ? html`<small>${note}</small>` : nothing}</button></li>`)}</ul>` : nothing}`
  }
}
customElements.define('match-list', MatchList)
