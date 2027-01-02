import { html, LitElement, nothing, type PropertyValues, type TemplateResult } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import type { AppId } from '@waterfallsim/studio/ui/app-directory'
import { isToolApp } from '@waterfallsim/studio/ui/tool-catalog'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import previewStyles from './styles/app-preview.css'

export type AppPreviewRenderer<T extends string = AppId> = (id: T) => TemplateResult

/** One passive instance of the real faceplate. Rendering is local to this
 * element so focus, scroll position and keyboard navigation stay untouched. */
export class AppPreview<T extends string = AppId> extends LitElement {
  static override styles = [previewStyles]
  static override properties = { app: {}, preview: { attribute: false }, passive: { type: Boolean }, opens: { type: Boolean } }
  declare app: T
  declare preview: AppPreviewRenderer<T>
  declare passive?: boolean
  /** Clicks on the drawn face, and not beside it, reach the owner. */
  declare opens?: boolean
  private readonly fit = new ResizeObserver(() => this.resize())
  private readonly loading = new Set<HTMLImageElement>()
  constructor() {
    super()
    this.addEventListener('preview-image', event => {
      const image = (event as CustomEvent<HTMLImageElement>).detail
      this.loading.add(image)
      this.toggleAttribute('drawing', true)
      const done = () => {
        if (this.loading.delete(image) && !this.loading.size) this.removeAttribute('drawing')
      }
      void image.decode().then(done, done)
    })
    new VisibleMeter(this, 160, () => !this.passive && !!this.app && !!this.preview)
  }

  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('app')) {
      this.loading.clear()
      this.removeAttribute('drawing')
    }
  }
  protected override firstUpdated() {
    this.observeSize()
  }
  private observeSize() {
    // Only the content inside .device is keyed to the active app.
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
    if (this.hasUpdated) {
      this.observeSize()
      this.requestUpdate()
    }
  }
  private resize() {
    const screen = this.renderRoot.querySelector<HTMLElement>('.screen')
    const device = this.renderRoot.querySelector<HTMLElement>('.device')
    if (!screen || !device) return
    const { offsetWidth: width, offsetHeight: height } = device
    const { clientWidth, clientHeight } = screen
    if (!width || !height || !clientWidth || !clientHeight) return
    // No letterbox. Use the same layout as an open instrument. Child
    // controls can change its height when the patch or font is ready.
    const scale = Math.min(clientWidth / width, clientHeight / height)
    device.style.setProperty('--fit', String(scale))
    this.style.setProperty('--face-width', `${width * scale}px`)
    this.style.setProperty('--face-height', `${height * scale}px`)
  }
  protected override render() {
    return html`<div class="screen" inert>
      <div class="device" data-face=${this.app} ?compact=${isToolApp(this.app)}>${keyed(this.app, this.preview(this.app))}</div>
    </div>${this.opens ? html`<div class="hit"></div>` : nothing}`
  }
}
customElements.define('app-preview', AppPreview)
