import { html, LitElement, nothing } from 'lit'
import { remoteLink, type LinkState } from '../remote/link'
import tools from '../remote/tools.json' with { type: 'json' }
import { foundation } from './foundation'
import './key-switch'
import './link-button'
import styles from './styles/remote-control.css'

const titles = new Map(tools.map(({ name, title }) => [name, title]))
const lamp: Record<LinkState, string> = { off: '', looking: '#ffb347', blocked: '#ff5f52', on: '#6dff9b' }
const download = new URL('waterfall-mcp.mjs', document.baseURI).href
// With systemd the key itself starts the helper. Elsewhere it runs in a terminal.
const onDemand = /Linux/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent)
const steps = [
  ['Get the helper', `curl -O ${download}`],
  onDemand ? ['Let the key start it', 'node waterfall-mcp.mjs --install'] : ['Start it', 'node waterfall-mcp.mjs'],
  ['Tell Claude Code, once', 'claude mcp add --transport http --scope user waterfallsim http://127.0.0.1:3255/mcp'],
] as const

/** The key that lets an MCP client work the simulator, and what it did. */
export class RemoteControl extends LitElement {
  static override styles = [...foundation, styles]
  private readonly link = remoteLink()
  private readonly refresh = () => this.requestUpdate()

  override connectedCallback() {
    super.connectedCallback()
    this.link.addEventListener('change', this.refresh)
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.link.removeEventListener('change', this.refresh)
    super.disconnectedCallback()
  }
  private words(): readonly [string, string] {
    switch (this.link.state) {
      case 'on': return ['On', 'MCP clients on this computer can control this tab. Turn the key back to stop them.']
      case 'looking': return ['Looking for the helper', 'It connects as soon as the helper runs. If the browser asks to reach this device, allow it.']
      case 'blocked': return ['Blocked by the browser', 'Allow local network access for this site in the browser’s site settings.']
      default: return ['Off', this.link.reason || 'Turn the key to let an MCP client such as Claude Code control this tab.']
    }
  }
  protected override render() {
    const { state, turned, entries } = this.link
    const [title, detail] = this.words()
    return html`<section class="lock">
        <key-switch label="MCP control" .on=${turned} .hue=${lamp[state]}
          @key-turn=${(e: CustomEvent<boolean>) => this.link.turn(e.detail)}></key-switch>
        <div role="status"><h3>${title}</h3><p>${detail}</p></div>
      </section>
      ${state === 'on' ? nothing : html`<ol>${steps.map(([label, command]) => html`<li>
        <span>${label}</span><code>${command}</code>
        <copy-value .item=${command} label=${`Copy: ${label}`}></copy-value></li>`)}</ol>`}
      ${entries.length ? html`<ul aria-label="Recent actions">${entries.map(({ tool, detail, failed }) => html`<li ?data-failed=${failed}>
        <b>${titles.get(tool) ?? tool}</b><span title=${detail}>${detail}</span></li>`)}</ul>`
        : state === 'on' ? html`<p class="empty">Nothing has been asked yet.</p>` : nothing}`
  }
}
customElements.define('remote-control', RemoteControl)
