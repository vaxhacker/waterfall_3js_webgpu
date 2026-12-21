import { html, LitElement, type TemplateResult } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import type { InstrumentId } from './instrument-catalog'
import { VisibleMeter } from './visible-meter'
import previewStyles from './styles/app-preview.css'

export type AppPreviewRenderer = (id: InstrumentId) => TemplateResult

/** One passive instance of the real faceplate. Rendering is local to this
 * element so focus, scroll position and keyboard navigation stay untouched. */
export class AppPreview extends LitElement {
  static override styles = [previewStyles]
  static override properties = { app: {}, preview: { attribute: false } }
  declare app: InstrumentId
  declare preview: AppPreviewRenderer
  private readonly fit = new ResizeObserver(() => this.resize())
  constructor() {
    super()
    new VisibleMeter(this, 160, () => !!this.app && !!this.preview)
  }

  protected override updated() {
    const screen = this.renderRoot.querySelector<HTMLElement>('.screen')
    const device = this.renderRoot.querySelector<HTMLElement>('.device')
    if (screen && device) {
      this.fit.observe(screen)
      this.fit.observe(device)
    }
  }
  override disconnectedCallback() {
    this.fit.disconnect()
    super.disconnectedCallback()
  }
  override connectedCallback() {
    super.connectedCallback()
    if (this.hasUpdated) this.requestUpdate()
  }
  private resize() {
    const screen = this.renderRoot.querySelector<HTMLElement>('.screen')
    const device = this.renderRoot.querySelector<HTMLElement>('.device')
    if (!screen || !device?.offsetHeight || !screen.clientWidth || !screen.clientHeight) return
    // No letterbox. Use the same layout as an open instrument. Child
    // controls can change its height when the patch or font is ready.
    const scale = Math.min(screen.clientWidth / device.offsetWidth, screen.clientHeight / device.offsetHeight)
    device.style.setProperty('--fit', String(scale))
  }
  protected override render() {
    return html`<div class="screen" inert>
      <div class="device">${keyed(this.app, this.preview(this.app))}</div>
    </div>`
  }
}
customElements.define('app-preview', AppPreview)
