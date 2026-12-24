import { html, LitElement, nothing } from 'lit'
import './app-caption'
import { appIcon } from './app-activity'
import { asciiFalls } from './ascii-falls'
import { appDirectory, folderApps } from './app-directory'
import type { AppLook } from './app-finder'
import type { AppPreviewRenderer } from './app-preview'
import './app-preview'
import './app-sheet'
import { emit } from './events'
import { foundation } from './foundation'
import styles from './styles/app-showcase.css'
import looks from './styles/app-menu-looks.css'

/** A frame that never changes size, with the app or folder under the cursor. */
export class AppShowcase extends LitElement {
  static override styles = [...foundation, styles, looks]
  static override properties = { look: { attribute: false }, preview: { attribute: false }, query: {}, glide: { state: true } }
  declare look?: AppLook
  declare preview?: AppPreviewRenderer
  declare query: string
  /** How far down a tall face the pointer has gone, from 0 to 1. */
  declare private glide: number
  constructor() {
    super()
    this.query = ''
    this.glide = 0
  }
  protected override willUpdate(changes: Map<PropertyKey, unknown>) {
    if (changes.has('look')) this.glide = 0
  }
  private move(e: PointerEvent) {
    if (!this.look || !('app' in this.look)) return
    const { top, height } = (e.currentTarget as Element).getBoundingClientRect()
    // The first and last sixth hold still, so both ends are easy to reach.
    this.glide = Math.min(1, Math.max(0, ((e.clientY - top) / height - 1 / 6) * 1.5))
  }
  protected override render() {
    const { look, preview } = this
    if (!preview) return nothing
    if (!look) return html`<h3 class="title"><span>Nothing found</span></h3><div class="frame">${asciiFalls}</div>
      <div class="about"><p>Try another word, or a #tag.</p></div>`
    const app = 'app' in look ? look.app : undefined
    const ids = 'app' in look ? [] : look.part?.ids ?? folderApps(look.folder)
    const title = 'app' in look ? appDirectory[look.app].title : [look.folder.label, look.part?.label].filter(Boolean).join(' › ')
    const parts = 'app' in look || look.part ? [] : look.folder.parts.map(({ label }) => label)
    const open = () => app && emit(this, 'open-app', app)
    return html`<h3 class="title">${appIcon(app ?? ('folder' in look ? look.folder.mark : 'interface'))}<span>${title}</span></h3>
      <div class="frame" ?data-app=${!!app} @mousedown=${(e: Event) => e.preventDefault()} @click=${open}
        @pointermove=${this.move} @pointerleave=${() => { this.glide = 0 }}>
        ${app ? html`<app-preview fills aria-hidden="true" .passive=${app === 'timeline'} .glide=${this.glide} .app=${app} .preview=${preview}></app-preview>`
          : html`<app-sheet .ids=${ids} .preview=${preview}></app-sheet>`}
      </div>
      <div class="about">
        ${app ? html`<app-caption .app=${app} .query=${this.query}></app-caption>
            <button type="button" class="open" @click=${open}>Open</button>`
          : html`<p>${ids.length} apps. Click one to open it.${parts.length > 1 ? html`<br><small>${parts.join(', ')}</small>` : nothing}</p>`}
      </div>`
  }
}
customElements.define('app-showcase', AppShowcase)
