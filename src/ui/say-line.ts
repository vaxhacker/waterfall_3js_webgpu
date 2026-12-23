import { html, LitElement, nothing } from 'lit'
import { emit } from './events'
import styles from './styles/say-line.css'

export interface LineAction { id: string; label: string }

/** One line of words with the buttons that go with them. Screen readers hear
 * the words when they change. Anything else in the element stands between the two.
 * @fires line-act with the id of a button */
export class SayLine extends LitElement {
  static override styles = styles
  static override properties = { text: {}, note: {}, actions: { attribute: false }, quiet: { type: Boolean, reflect: true } }
  declare text: string
  /** A smaller second line. */
  declare note?: string | undefined
  declare actions: readonly LineAction[]
  /** Plain words beside a control, instead of a title. */
  declare quiet: boolean
  constructor() {
    super()
    this.text = ''
    this.actions = []
    this.quiet = false
  }
  protected override render() {
    return html`<output role="status">${this.text}${this.note ? html`<small>${this.note}</small>` : nothing}</output><slot></slot>
      ${this.actions.map(({ id, label }) => html`<button type="button" data-act=${id} @click=${() => emit(this, 'line-act', id)}>${label}</button>`)}`
  }
}
customElements.define('say-line', SayLine)
