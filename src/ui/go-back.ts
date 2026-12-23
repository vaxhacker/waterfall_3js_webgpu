import { html, LitElement, nothing } from 'lit'
import { emit } from './events'
import { foundation } from './foundation'
import { action } from './shared'
import styles from './styles/go-back.css'

/** Stays until it is used or closed, so a way back never times out. */
export class GoBack extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = { opened: {}, further: { type: Boolean } }
  /** The name of what was opened, or nothing while there is no way back. */
  declare opened?: string
  /** Back leads to something else that was opened, not yet to one's own. */
  declare further: boolean

  protected override render() {
    return html`<div role="status">${this.opened === undefined ? nothing : html`<div class="glass">
      <span>Opened <b>${this.opened}</b></span>
      <button type="button" @click=${() => emit(this, 'go-back', null)}
        title=${this.further ? 'Back to what you had before this one' : nothing}>${this.further ? 'Back' : 'Back to mine'}</button>
      ${action('close', 'Keep the opened scene', () => emit(this, 'stay-here', null), 16)}
    </div>`}</div>`
  }
}
customElements.define('go-back', GoBack)
