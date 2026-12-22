import { html, LitElement } from 'lit'
import { emit } from '../events'
import styles from '../styles/history-buttons.css'
import './tool-key'

/** Back and Forward. Each names the page it leads to in the status bar. */
export class HistoryButtons extends LitElement {
  static override styles = styles
  static override properties = { back: {}, forward: {} }
  /** Titles of the pages behind and ahead, empty when there is none. */
  declare back: string
  declare forward: string

  constructor() {
    super()
    this.back = this.forward = ''
  }
  protected override render() {
    return html`<div role="group" aria-label="History">
      <tool-key icon="back" label="Back" hint=${this.back ? `Goes back to ${this.back}` : 'There is nothing to go back to'} ?disabled=${!this.back} @click=${() => this.back && emit(this, 'travel', -1)}></tool-key>
      <tool-key icon="forward" label="Forward" hint=${this.forward ? `Goes forward to ${this.forward}` : 'There is nothing to go forward to'} ?disabled=${!this.forward} @click=${() => this.forward && emit(this, 'travel', 1)}></tool-key>
    </div>`
  }
}
customElements.define('history-buttons', HistoryButtons)
