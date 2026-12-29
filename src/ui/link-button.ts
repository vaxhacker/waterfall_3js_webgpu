import { beginCopy } from '@waterfallsim/studio/ui/clipboard'
import { LitElement, html, nothing, type PropertyValues } from 'lit'
import { playSite, presetURL, tourURL } from '@waterfallsim/studio/scene/share'
import type { Tour } from '@waterfallsim/studio/scene/tours'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import styles from './styles/link-button.css'

/** A single copy gesture for short text, catalog links and async tour links.
 * If the clipboard refuses access, offer the original value for manual copy. */
export class CopyValue extends LitElement {
  static override properties = {
    item: { attribute: false },
    label: {},
    result: { state: true },
    fallback: { state: true },
  }
  static override styles = [...foundation, styles]
  declare item: string | number | Tour
  declare label?: string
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
    const active = () => current() && this.isConnected && this.item === item
    let text = ''
    try {
      if (typeof item === 'string') text = item
      else {
        const base = location.protocol === 'file:' ? playSite : location.href
        text = typeof item === 'number' ? presetURL(item, base) : await tourURL(item, base)
      }
      if (!active() || !text) return
      await navigator.clipboard.writeText(text)
      if (!active()) return
      this.result = typeof item === 'string' ? 'Copied' : 'Link copied'
    } catch {
      if (!active()) return
      if (text) {
        this.fallback = text
        await this.updateComplete
        this.renderRoot.querySelector('input')?.select()
        return
      }
      this.result = 'Check tour settings or save the tour as JSON.'
    }
    this.timer = window.setTimeout(this.clear, 2400)
  }
  protected override render() {
    const plain = typeof this.item === 'string'
    const name = typeof this.item === 'number' ? 'preset' : 'tour'
    const label = plain ? (this.label ?? 'Copy text') : `Copy ${name} link`
    return html`<button
        type="button"
        aria-label=${label}
        title=${plain ? label : `Copy a direct link to this ${name}`}
        @click=${this.copy}
      >
        ${icon(this.result === 'Link copied' || this.result === 'Copied' ? 'check' : plain ? 'copy' : 'link', plain ? 14 : 16)}
      </button>
      ${this.result || this.fallback ? html`<output role="status">${this.fallback ? html`<input aria-label=${plain ? 'Text to copy' : 'Share link'} readonly .value=${this.fallback} @blur=${this.clear} @click=${(e: Event) => (e.target as HTMLInputElement).select()} />` : this.result}</output>` : nothing}`
  }
}
customElements.define('copy-value', CopyValue)
export class LibraryLink extends CopyValue {}
customElements.define('library-link', LibraryLink)
