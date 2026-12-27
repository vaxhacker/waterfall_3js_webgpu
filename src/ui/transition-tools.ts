import { LitElement, html, nothing } from 'lit'
import { emit } from './events'
import styles from './styles/transition-tools.css'

type TransitionTool = 'morph' | 'video'

/** The applied transition and the editor on screen can differ while browsing.
 * The owner handles the choice and can return focus to the invoking button. */
export class TransitionTools extends LitElement {
  static override styles = styles
  static override properties = { active: {}, open: {}, dialog: { type: Boolean } }
  declare dialog: boolean
  declare active?: TransitionTool
  declare open?: TransitionTool

  private button(tool: TransitionTool, label: string, name: string) {
    const current = this.active === tool
    return html`<button type="button" aria-current=${current} aria-expanded=${this.open === tool}
      aria-haspopup=${tool === 'video' && this.dialog ? 'dialog' : nothing}
      @click=${(e: Event) => emit(this, 'choose-' + tool, e.currentTarget)}>
      <strong>${label}</strong>
      <span>${current ? html`<b aria-hidden="true">✓</b>` : nothing}${name}</span>
    </button>`
  }
  protected override render() {
    return html`<div role="group" aria-label="Transition tools">
      ${this.button('morph', 'Morph', 'Morpheus')}
      ${this.button('video', 'Wipes & moves', 'Toaster')}
    </div>`
  }
}
customElements.define('transition-tools', TransitionTools)
