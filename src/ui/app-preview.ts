import { html, LitElement, type TemplateResult } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { instruments, type InstrumentId } from './instrument-catalog'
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
    if (!screen || !device?.offsetHeight) return
    const k = Math.min(screen.clientWidth / device.offsetWidth, screen.clientHeight / device.offsetHeight)
    device.style.transform = `translate(-50%, -50%) scale(${k})`
  }
  protected override render() {
    return html`<div class="screen" inert>
      <div class="device">${keyed(this.app, this.preview(this.app))}</div>
    </div>
    <strong>${instruments[this.app].title}</strong>`
  }
}
customElements.define('app-preview', AppPreview)
