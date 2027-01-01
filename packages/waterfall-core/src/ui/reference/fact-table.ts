import { html, LitElement } from 'lit'
import styles from '../styles/fact-table.css'

export interface Fact {
  label: string
  value: string
  note?: string
}

/** The figures about one thing, with the small print under each. */
export class FactTable extends LitElement {
  static override styles = styles
  static override properties = { label: {}, facts: { attribute: false } }
  declare label: string
  declare facts: readonly Fact[]

  constructor() {
    super()
    this.label = ''
    this.facts = []
  }
  protected override render() {
    return html`<table>
      <caption>${this.label}</caption>
      <tbody>${this.facts.map(({ label, value, note }) => html`<tr>
        <th scope="row">${label}</th>
        <td>${value}${note ? html`<small>${note}</small>` : ''}</td>
      </tr>`)}</tbody>
    </table>`
  }
}
customElements.define('fact-table', FactTable)
