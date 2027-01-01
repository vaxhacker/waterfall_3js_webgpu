import { html, LitElement, nothing, type TemplateResult } from 'lit'
import styles from './styles/instrument-sides.css'
import { RouteView } from '@waterfallsim/studio/ui/used-routes'

/** A desk that hides unused modulation rows still shows all of them on the
 * routing side, because nobody opens that for another reason.
 * Switching faces is local view state. Leave the instrument mounted so
 * holding a note, switching pages or following a live meter keeps working. */
export class InstrumentSides extends LitElement {
  static override styles = styles
  static override properties = {
    titleText: {}, count: { type: Number }, open: { type: Boolean, reflect: true },
    rows: { attribute: false }, hasPins: { type: Boolean },
  }
  declare titleText: string
  declare count: number
  declare open: boolean
  declare hasPins: boolean
  declare rows: () => TemplateResult[]
  private readonly routeView = new RouteView(this)

  protected override render() {
    return html`<header part="header">
      <strong>${this.open ? this.titleText : this.count ? `${this.count} mapped` : ''}</strong>
      <span>${this.open ? this.hasPins ? 'Modulation & pins' : 'Modulation' : ''}</span>
      <button type="button" aria-expanded=${!!this.open} aria-controls="connections"
        @click=${() => { this.open = !this.open }}>${this.open ? 'Back to instrument' : 'Routing'}
        <svg aria-hidden="true" viewBox="0 0 18 18" width="16" height="16"><path d="M3 7V4h12v9H3m4-4-4 4 4 4"/></svg>
      </button>
    </header>
    <div ?hidden=${this.open}><slot></slot></div>
    <section id="connections" aria-label="Routing" ?hidden=${!this.open}
      style=${this.routeView.starts ? '--unused-routes:flex' : nothing}>
      ${this.open ? this.rows() : nothing}
    </section>`
  }
}
customElements.define('instrument-sides', InstrumentSides)
