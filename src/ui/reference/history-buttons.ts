import { html, LitElement } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import styles from '../styles/history-buttons.css'
import '@waterfallsim/studio/ui/reference/tool-key'

/** Back and Forward. Each names the page it leads to in its tooltip. */
export class HistoryButtons extends LitElement {
  static override styles = styles
  static override properties = { back: {}, forward: {}, editing: { type: Boolean } }
  declare editing: boolean
  /** Titles of the pages behind and ahead, empty when there is none. */
  declare back: string
  declare forward: string

  constructor() {
    super()
    this.back = this.forward = ''
  }
  protected override render() {
    if (this.editing) return html`<div role="group" aria-label="History">
      <tool-key compact icon="undo" label="Undo" .hint=${this.back} ?disabled=${!this.back} @click=${() => this.back && emit(this, 'travel', -1)}></tool-key>
      <tool-key compact icon="redo" label="Redo" .hint=${this.forward} ?disabled=${!this.forward} @click=${() => this.forward && emit(this, 'travel', 1)}></tool-key>
    </div>`
    return html`<div role="group" aria-label="History">
      <tool-key compact icon="back" label="Back" hint=${this.back ? `Goes back to ${this.back}` : 'There is nothing to go back to'} ?disabled=${!this.back} @click=${() => this.back && emit(this, 'travel', -1)}></tool-key>
      <tool-key compact icon="forward" label="Forward" hint=${this.forward ? `Goes forward to ${this.forward}` : 'There is nothing to go forward to'} ?disabled=${!this.forward} @click=${() => this.forward && emit(this, 'travel', 1)}></tool-key>
    </div>`
  }
}
customElements.define('history-buttons', HistoryButtons)
