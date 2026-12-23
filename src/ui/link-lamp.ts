import { html, LitElement, nothing } from 'lit'
import { remoteLink, type LinkState } from '../remote/link'
import { emit } from './events'
import focus from './styles/focus.css'
import styles from './styles/link-lamp.css'

const words: Record<Exclude<LinkState, 'off'>, string> = {
  on: 'MCP control is on', looking: 'MCP is looking for its helper', blocked: 'The browser blocks MCP',
}

/** Shows at the orb that a program can control this tab, also while the MCP
 * window is closed. It blinks while a request runs. `lamp-press` asks for
 * the window with the key. */
export class LinkLamp extends LitElement {
  static override styles = [focus, styles]
  private readonly link = remoteLink()
  /** Lasts until a whole blink has played. Most requests end within a frame. */
  private working = false
  private readonly refresh = () => {
    if (this.link.busy) this.working = true
    if (this.link.state !== 'on') this.working = false
    this.requestUpdate()
  }
  override connectedCallback() {
    super.connectedCallback()
    this.link.addEventListener('change', this.refresh)
    this.refresh()
  }
  override disconnectedCallback() {
    this.link.removeEventListener('change', this.refresh)
    super.disconnectedCallback()
  }
  private readonly blinked = () => {
    if (this.link.busy) return
    this.working = false
    this.requestUpdate()
  }
  protected override render() {
    const { state } = this.link
    if (state === 'off') return nothing
    return html`<button type="button" data-state=${state} aria-label=${`${words[state]}. Open MCP.`} title=${`${words[state]} · Open MCP`}
      @click=${() => emit(this, 'lamp-press', null)}><i ?data-working=${this.working} @animationiteration=${this.blinked}></i></button>`
  }
}
customElements.define('link-lamp', LinkLamp)
