import { html, LitElement, nothing } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import styles from './styles/say-line.css'

export interface LineAction { id: string; label: string }

/** One line of words with the buttons that go with them. Screen readers hear
 * the words when they change.
 * @fires line-act with the id of a button */
export class SayLine extends LitElement {
  static override styles = styles
  static override properties = { text: {}, note: {}, actions: { attribute: false } }
  declare text: string
  /** A smaller second line. */
  declare note?: string | undefined
  declare actions: readonly LineAction[]
  constructor() {
    super()
    this.text = ''
    this.actions = []
  }
  protected override render() {
    return html`<output role="status">${this.text}${this.note ? html`<small>${this.note}</small>` : nothing}</output>
      ${this.actions.map(({ id, label }) => html`<button type="button" data-act=${id} @click=${() => emit(this, 'line-act', id)}>${label}</button>`)}`
  }
}
customElements.define('say-line', SayLine)
