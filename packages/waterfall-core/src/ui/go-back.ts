import { html, LitElement, nothing } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { action } from '@waterfallsim/studio/ui/shared'
import styles from './styles/go-back.css'

/** Stays until it is used or closed, so a way back never times out. */
export class GoBack extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = { opened: {} }
  /** The name of what was opened, or nothing while there is no way back. */
  declare opened?: string

  protected override render() {
    return html`<div role="status">${this.opened === undefined ? nothing : html`<div class="glass">
      <span>Opened <b>${this.opened}</b></span>
      <slot></slot>
      <button type="button" @click=${() => emit(this, 'go-back', null)}>Back to mine</button>
      ${action('close', 'Keep the opened scene', () => emit(this, 'stay-here', null), 16)}
    </div>`}</div>`
  }
}
customElements.define('go-back', GoBack)
