import { html, LitElement, nothing, type TemplateResult } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { action } from '@waterfallsim/studio/ui/shared'
import styles from './styles/toast-stack.css'

export interface Toast {
  readonly id: string
  readonly content: string | Node | TemplateResult
  /** Makes the content a button. Leave out for a message with no action. */
  readonly openLabel?: string
}

/** Add notices from ordinary DOM code or Lit. Set --toast-time to change
 * their lifetime. Hover or keyboard focus pauses the visible group.
 *
 * @fires open-toast the id of an activated notice, after dismissing it
 */
export class ToastStack extends LitElement {
  static override properties = {
    held: { type: Boolean },
    label: {},
    limit: { type: Number },
    waiting: { state: true },
  }
  static override styles = [...foundation, styles]
  /** Keep the queue out of sight until the host is ready. */
  declare held: boolean
  declare label: string
  declare limit: number
  declare private waiting: readonly Toast[]

  constructor() {
    super()
    this.held = false
    this.label = 'Notices'
    this.limit = 3
    this.waiting = []
  }

  /** Replacing an id keeps its place and gives it a fresh clock. */
  show(toast: Toast) {
    const next = [...this.waiting]
    const at = next.findIndex(({ id }) => id === toast.id)
    next[at < 0 ? next.length : at] = { ...toast }
    this.waiting = next
  }
  dismiss(id: string) {
    this.waiting = this.waiting.filter((toast) => toast.id !== id)
  }
  clear() {
    if (this.waiting.length) this.waiting = []
  }

  protected override render() {
    // Keep the live region mounted before its first announcement. Key by
    // entry so only a new or replaced notice starts an animation.
    return html`<div role="status" aria-label=${this.label} aria-atomic="false">
      ${this.held ? nothing : repeat(this.waiting.slice(0, this.limit), toast => toast, ({ id, content, openLabel }) => html`
        <section class="glass">
          ${openLabel ? html`<button type="button" class="open" aria-label=${openLabel}
            @click=${() => { this.dismiss(id); emit(this, 'open-toast', id) }}>${content}</button>`
            : html`<div class="message">${content}</div>`}
          ${action('close', 'Dismiss', () => this.dismiss(id), 14)}
          <i class="clock" aria-hidden="true" @animationend=${() => this.dismiss(id)}></i>
        </section>`)}
    </div>`
  }
}
customElements.define('toast-stack', ToastStack)

declare global {
  interface HTMLElementTagNameMap {
    'toast-stack': ToastStack
  }
}
