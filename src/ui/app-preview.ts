import { html, LitElement, type PropertyValues, type TemplateResult } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import type { AppId } from './app-directory'
import { isToolApp } from './tool-catalog'
import { VisibleMeter } from './visible-meter'
import previewStyles from './styles/app-preview.css'

export type AppPreviewRenderer<T extends string = AppId> = (id: T) => TemplateResult

/** The color of a face behind its controls: the first solid paint from the outside in. */
function faceColor(device: Element) {
  let node: Element | null | undefined = device
  for (let depth = 0; node && depth < 10; depth++) {
    const { backgroundColor, backgroundImage } = getComputedStyle(node)
    const paint = [backgroundColor, ...(backgroundImage.match(/rgba?\([^)]*\)/g) ?? [])].find((color) => /^rgb\(/.test(color))
    if (paint) return paint
    node = node.shadowRoot?.firstElementChild ?? node.firstElementChild
  }
  return ''
}

/** One passive instance of the real faceplate. Rendering is local to this
 * element so focus, scroll position and keyboard navigation stay untouched. */
export class AppPreview<T extends string = AppId> extends LitElement {
  static override styles = [previewStyles]
  static override properties = { app: {}, preview: { attribute: false }, passive: { type: Boolean }, fills: { type: Boolean, reflect: true }, glide: { type: Number } }
  declare app: T
  declare preview: AppPreviewRenderer<T>
  declare passive?: boolean
  /** Always as wide as its frame. A short face sits in the middle of its own
   * color and a tall one runs out below, where `glide` brings it into sight. */
  declare fills?: boolean
  /** 0 shows the top of a tall face and 1 the bottom. */
  declare glide?: number
  private readonly fit = new ResizeObserver(() => this.resize())
  constructor() {
    super()
    new VisibleMeter(this, 160, () => !this.passive && !!this.app && !!this.preview)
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
    if (!screen || !device?.offsetHeight || !screen.clientWidth || !screen.clientHeight) return
    // No letterbox. Use the same layout as an open instrument. Child
    // controls can change its height when the patch or font is ready.
    const across = screen.clientWidth / device.offsetWidth
    const scale = this.fills ? across : Math.min(across, screen.clientHeight / device.offsetHeight)
    device.style.setProperty('--fit', String(scale))
    if (!this.fills) return
    this.spare = screen.clientHeight - device.offsetHeight * scale
    device.toggleAttribute('gliding', false)
    this.shift()
    this.style.backgroundColor = faceColor(device)
  }
  private spare = 0
  private shift() {
    this.renderRoot.querySelector<HTMLElement>('.device')?.style
      .setProperty('--shift', `${this.spare > 0 ? this.spare / 2 : this.spare * (this.glide ?? 0)}px`)
  }
  protected override updated(changes: PropertyValues) {
    if (!changes.has('glide') || changes.has('app')) return
    this.renderRoot.querySelector('.device')?.toggleAttribute('gliding', true)
    this.shift()
  }
  protected override render() {
    return html`<div class="screen" inert>
      <div class="device" ?compact=${isToolApp(this.app)}>${keyed(this.app, this.preview(this.app))}</div>
    </div>`
  }
}
customElements.define('app-preview', AppPreview)
