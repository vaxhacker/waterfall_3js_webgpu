import { html, LitElement } from 'lit'
import styles from '../styles/value-list.css'

export interface Reading {
  label: string
  value: string
}

/** Live results as a plain dialog shows them: a name and a sunken box. */
export class ValueList extends LitElement {
  static override styles = styles
  static override properties = { readings: { attribute: false } }
  declare readings: readonly Reading[]

  constructor() {
    super()
    this.readings = []
  }
  protected override render() {
    return html`<dl>${this.readings.map(({ label, value }) => html`<div><dt>${label}</dt><dd>${value}</dd></div>`)}</dl>`
  }
}
customElements.define('value-list', ValueList)
