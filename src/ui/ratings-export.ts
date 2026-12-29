import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing } from 'lit'
import { sceneCatalog } from '@waterfallsim/studio/scene/scene-search'
import { ratingsJSON } from '@waterfallsim/studio/scene/star-ratings'
import { appCatalog } from '@waterfallsim/studio/ui/app-directory'
import { beginCopy } from '@waterfallsim/studio/ui/clipboard'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import { version } from '@waterfallsim/studio/ui/release'
import { appRatings, sceneRatings } from '@waterfallsim/studio/ui/ratings-store'
import styles from './styles/ratings-export.css'

const today = () => {
  const now = new Date()
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(part => String(part).padStart(2, '0')).join('-')
}

/** Copies the stars of all scenes and all apps as JSON, wherever it stands.
 * If the clipboard refuses, the text opens selected instead. */
export class RatingsExport extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = { copied: { state: true }, fallback: { state: true } }
  declare private copied: boolean
  declare private fallback: string
  private releases: (() => void)[] = []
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
    const changed = () => {
      // The text someone is copying by hand stays.
      if (!this.fallback) this.clear()
    }
    this.releases = [sceneRatings.watch(changed), appRatings.watch(changed)]
  }
  override disconnectedCallback() {
    for (const release of this.releases) release()
    this.clear()
    super.disconnectedCallback()
  }
  private async copy() {
    this.clear()
    const latest = beginCopy()
    const text = ratingsJSON(
      { ratings: sceneRatings.all(), criteria: sceneRatings.criteria, catalog: sceneCatalog().map(({ name, group }) => ({ name, group })) },
      { ratings: appRatings.all(), criteria: appRatings.criteria, catalog: appCatalog },
      version ?? 'local build', today())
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
    return html`<button type="button" part="button" @click=${this.copy}
        title="Copy all your ratings of scenes and apps as JSON, ready to paste">${icon(this.copied ? 'check' : 'copy', 14)}${this.copied ? 'Copied' : 'Export ratings'}</button>
      <output role="status">${this.copied ? 'Ratings copied' : nothing}</output>
      <dialog aria-label="Your ratings as JSON" @close=${this.clear} @keydown=${inputDispatcher.focused((e: KeyboardEvent) => e.stopPropagation())}>
        <p>The browser refused to copy. Copy this text yourself.</p>
        <textarea readonly aria-label="Ratings as JSON" rows="14" .value=${this.fallback}></textarea>
        <form method="dialog"><button>Close</button></form>
      </dialog>`
  }
}
customElements.define('ratings-export', RatingsExport)
