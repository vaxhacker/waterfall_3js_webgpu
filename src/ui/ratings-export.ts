import { html, LitElement, nothing } from 'lit'
import { ratingsJSON } from '../sim/scene-ratings'
import { sceneCatalog } from '../sim/scene-search'
import { beginCopy } from './clipboard'
import { foundation } from './foundation'
import { icon } from './icons'
import { version } from './release'
import { sceneRatings, watchRatings } from './scene-ratings-store'
import styles from './styles/ratings-export.css'

const today = () => {
  const now = new Date()
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(part => String(part).padStart(2, '0')).join('-')
}

/** Copies the stars of all scenes as JSON. If the clipboard refuses, the text
 * opens selected instead. */
export class RatingsExport extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = { copied: { state: true }, fallback: { state: true } }
  declare private copied: boolean
  declare private fallback: string
  private release: (() => void) | undefined
  private timer = 0

  constructor() {
    super()
    this.copied = false
    this.fallback = ''
  }
  private readonly clear = () => {
    window.clearTimeout(this.timer)
    this.copied = false
    this.fallback = ''
  }
  override connectedCallback() {
    super.connectedCallback()
    this.release = watchRatings(() => {
      // The text someone is copying by hand stays.
      if (!this.fallback) this.clear()
    })
  }
  override disconnectedCallback() {
    this.release?.()
    this.clear()
    super.disconnectedCallback()
  }
  private async copy() {
    this.clear()
    const latest = beginCopy()
    const text = ratingsJSON(sceneRatings(), sceneCatalog(), version ?? 'local build', today())
    try {
      await navigator.clipboard.writeText(text)
      if (!latest() || !this.isConnected) return
      this.copied = true
      this.timer = window.setTimeout(this.clear, 2400)
    } catch {
      if (!latest() || !this.isConnected) return
      this.fallback = text
      await this.updateComplete
      this.renderRoot.querySelector('dialog')?.showModal()
      this.renderRoot.querySelector('textarea')?.select()
    }
  }
  protected override render() {
    return html`<button type="button" @click=${this.copy}
        title="Copy all your ratings as JSON, ready to paste">${icon(this.copied ? 'check' : 'copy', 14)}${this.copied ? 'Copied' : 'Export ratings'}</button>
      <output role="status">${this.copied ? 'Ratings copied' : nothing}</output>
      <dialog aria-label="Your ratings as JSON" @close=${this.clear} @keydown=${(e: KeyboardEvent) => e.stopPropagation()}>
        <p>The browser refused to copy. Copy this text yourself.</p>
        <textarea readonly aria-label="Ratings as JSON" rows="14" .value=${this.fallback}></textarea>
        <form method="dialog"><button>Close</button></form>
      </dialog>`
  }
}
customElements.define('ratings-export', RatingsExport)
