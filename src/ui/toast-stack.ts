import { html, LitElement, type TemplateResult } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { emit } from './events'
import { foundation } from './foundation'
import { PointerLight } from './pointer-light'
import { action } from './shared'
import styles from './styles/toast-stack.css'

export interface Toast {
  readonly id: string
  readonly content: TemplateResult
}
const shown = 3

/** Short notices that leave by themselves. A few show at a time and the rest
 * wait their turn. Resting the pointer or the keyboard on one keeps all of
 * them. It knows nothing about what a notice says.
 *
 * @fires open-toast the id of a pressed notice, which also closes it
 */
export class ToastStack extends LitElement {
  static override properties = {
    held: { type: Boolean, reflect: true },
    label: {},
    waiting: { state: true },
  }
  static override styles = [...foundation, styles]
  /** Hides the notices and keeps them for later. */
  declare held: boolean
  declare label: string
  declare private waiting: readonly Toast[]

  constructor() {
    super()
    new PointerLight(this)
    this.held = false
    this.label = 'Notices'
    this.waiting = []
  }
  /** Add a notice. One with the same id replaces the old one. */
  show(toast: Toast) {
    this.waiting = [...this.waiting.filter(({ id }) => id !== toast.id), toast]
  }
  clear() {
    this.waiting = []
  }
  private leave(id: string) {
    this.waiting = this.waiting.filter((toast) => toast.id !== id)
  }
  protected override render() {
    // The style sheet times each notice, so hover and focus can pause it.
    // The live region is always there. Screen readers miss one that arrives
    // together with its text.
    return html`<div role="status" aria-label=${this.label}>${this.held ? '' : repeat(this.waiting.slice(0, shown), ({ id }) => id, ({ id, content }) => html`
      <section class="glass">
        <button type="button" class="open" @click=${() => { this.leave(id); emit(this, 'open-toast', id) }}>${content}</button>
        ${action('close', 'Dismiss', () => this.leave(id), 14)}
        <i aria-hidden="true" @animationend=${() => this.leave(id)}></i>
      </section>`)}</div>`
  }
}
customElements.define('toast-stack', ToastStack)
