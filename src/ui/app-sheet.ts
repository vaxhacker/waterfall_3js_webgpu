import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { appIcon } from './app-activity'
import { appDirectory, type AppId } from './app-directory'
import './app-preview'
import type { AppPreviewRenderer } from './app-preview'
import { emit } from './events'
import { foundation } from './foundation'
import { idle } from './spare-moments'
import styles from './styles/app-sheet.css'

/** Its article is half a megabyte to load for one small picture. */
const iconOnly: AppId = 'encascada'

/** Small faces of everything in a folder. Their names are there at once, and
 * the faces arrive one by one in spare moments, so a full folder never holds up the scene. */
export class AppSheet extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = { ids: { attribute: false }, preview: { attribute: false }, ready: { state: true } }
  declare ids: readonly AppId[]
  declare preview?: AppPreviewRenderer
  declare private ready: number
  private wait = 0
  /** Counts the folders shown, so a late spare moment cannot fill the next one. */
  private round = 0

  constructor() {
    super()
    this.ids = []
    this.ready = 0
  }
  override disconnectedCallback() {
    clearTimeout(this.wait)
    this.round++
    super.disconnectedCallback()
  }
  protected override willUpdate(changes: PropertyValues) {
    if (!changes.has('ids')) return
    clearTimeout(this.wait)
    const round = ++this.round
    this.ready = 0
    // A pointer on its way through the folders builds nothing.
    this.wait = window.setTimeout(() => this.more(round), 260)
  }
  private more(round: number) {
    idle(() => {
      if (round !== this.round || this.ready >= this.ids.length) return
      this.ready++
      void this.updateComplete.then(() => this.more(round))
    })
  }
  protected override render() {
    const count = this.ids.length
    const columns = count <= 4 ? 2 : count <= 9 ? 3 : count <= 16 ? 4 : 5
    return html`<div class="sheet" style=${`--columns:${columns};--lines:${Math.ceil(count / columns)}`}>
      ${repeat(this.ids, (id) => id, (id, i) => html`<div class="tile" data-tile=${id} @click=${(e: Event) => {
        e.stopPropagation()
        emit(this, 'open-app', id)
      }}>
        <div class="face">${appIcon(id, 26)}${i < this.ready && this.preview && id !== iconOnly
          ? html`<app-preview fills passive aria-hidden="true" .app=${id} .preview=${this.preview}></app-preview>` : nothing}</div>
        <span>${appDirectory[id].title}</span>
      </div>`)}
    </div>`
  }
}
customElements.define('app-sheet', AppSheet)
