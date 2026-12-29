import { LitElement, html, nothing } from 'lit'
import { copyImage } from '@waterfallsim/studio/ui/snapshot'
import { action } from '@waterfallsim/studio/ui/shared'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import dialogStyles from './styles/dialog.css'
import studioStyles from './styles/studio.css'
import imageStyles from './styles/image-preview.css'

/** Keep a real image available for native Copy Image and drag to chat when
 * the asynchronous clipboard API is absent or a browser refuses the write. */
export class ImagePreview extends LitElement {
  private file: File | undefined
  private url = ''
  private status = ''
  private get dialog() {
    return this.renderRoot.querySelector('dialog')!
  }
  get opened() {
    return !!this.renderRoot?.querySelector('dialog')?.open
  }
  async open(file: File) {
    this.clear()
    this.file = file
    this.url = URL.createObjectURL(file)
    this.status = 'Your browser blocked the copy.'
    this.requestUpdate()
    await this.updateComplete
    if (this.isConnected && this.file === file && !this.opened) this.dialog.showModal()
  }
  private clear() {
    if (this.url) URL.revokeObjectURL(this.url)
    this.file = undefined
    this.url = ''
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.clear()
    super.disconnectedCallback()
  }
  private async copy() {
    const file = this.file
    if (!file) return
    const success = await copyImage(file)
    if (file !== this.file || success === 'superseded') return
    this.status = success === 'copied' ? 'PNG copied · Paste in chat' : 'Copy access is still blocked.'
    this.requestUpdate()
  }
  protected override render() {
    return html`<dialog
      class="glass"
      aria-labelledby="preview-title"
      @close=${() => {
        if (!this.opened) this.clear()
      }}
    >
      <header>
        <h2 id="preview-title">Share PNG</h2>
        ${action('close', 'Close image preview', () => this.dialog.close())}
      </header>
      ${
        this.file
          ? html` <img src=${this.url} alt="Waterfall snapshot" draggable="true" />
              <p>Drag this image into chat, or right-click or hold it and choose Copy Image.</p>
              <footer>
                <a href=${this.url} download=${this.file.name}>Download PNG</a>
                <button class="primary" @click=${this.copy}>Try copying again</button>
              </footer>
              <output role="status">${this.status}</output>`
          : nothing
      }
    </dialog>`
  }
  static override styles = [...foundation, dialogStyles, studioStyles, imageStyles]
}
customElements.define('image-preview', ImagePreview)
