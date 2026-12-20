import { beginCopy } from './clipboard'
import { LitElement, html, nothing, type PropertyValues } from 'lit'
import { playSite, presetURL, tourURL } from '../sim/share'
import type { Tour } from '../sim/tours'
import { foundation } from './foundation'
import { icon } from './icons'
import styles from './styles/link-button.css'

/** Use short catalog links when possible. An edited tour travels in the
 * fragment, so a recipient never needs access to the author's local data. */
export class LibraryLink extends LitElement {
  static override properties = {
    item: { attribute: false },
    result: { state: true },
    fallback: { state: true },
  }
  static override styles = [...foundation, styles]
  declare item: number | Tour
  declare private result: string
  declare private fallback: string
  private timer?: number
  private clear = () => {
    window.clearTimeout(this.timer)
    this.result = ''
    this.fallback = ''
  }
  override disconnectedCallback() {
    this.clear()
    super.disconnectedCallback()
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('item')) this.clear()
  }
  private async copy() {
    this.clear()
    const current = beginCopy()
    const item = this.item
    const base = location.protocol === 'file:' ? playSite : location.href
    let url = ''
    try {
      url = typeof item === 'number' ? presetURL(item, base) : await tourURL(item, base)
      if (!current() || !this.isConnected || item !== this.item) return
      await navigator.clipboard.writeText(url)
      if (!this.isConnected || item !== this.item) return
      this.result = 'Link copied'
    } catch {
      if (!this.isConnected || item !== this.item) return
      if (url) {
        this.fallback = url
        await this.updateComplete
        this.renderRoot.querySelector('input')?.select()
        return
      }
      this.result = 'Check tour settings or save the tour as JSON.'
    }
    this.timer = window.setTimeout(this.clear, 2400)
  }
  protected override render() {
    const name = typeof this.item === 'number' ? 'preset' : 'tour'
    return html`<button
        type="button"
        aria-label=${`Copy ${name} link`}
        title=${`Copy a direct link to this ${name}`}
        @click=${this.copy}
      >
        ${icon(this.result === 'Link copied' ? 'check' : 'link', 16)}
      </button>
      ${this.result || this.fallback ? html`<output role="status">${this.fallback ? html`<input aria-label="Share link" readonly .value=${this.fallback} @blur=${this.clear} @click=${(e: Event) => (e.target as HTMLInputElement).select()} />` : this.result}</output>` : nothing}`
  }
}
customElements.define('library-link', LibraryLink)
