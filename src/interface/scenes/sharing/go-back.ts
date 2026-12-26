import { html, LitElement, nothing } from 'lit'
import { emit } from '../../controls/events'
import { foundation } from '../../controls/foundation'
import { action } from '../../shell/shared'
import styles from './go-back.css'

/** Stays until it is used or closed, so a way back never times out. */
export class GoBack extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = { opened: {} }
  /** The name of what was opened, or nothing while there is no way back. */
  declare opened?: string

  protected override render() {
    return html`<div role="status">${this.opened === undefined ? nothing : html`<div class="glass">
      <span>Opened <b>${this.opened}</b></span>
      <button type="button" @click=${() => emit(this, 'go-back', null)}>Back to mine</button>
      ${action('close', 'Keep the opened scene', () => emit(this, 'stay-here', null), 16)}
    </div>`}</div>`
  }
}
customElements.define('go-back', GoBack)
