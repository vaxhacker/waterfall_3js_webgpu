import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { appIcon } from './app-activity'
import { appDirectory, type AppId } from './app-directory'
import './app-preview'
import type { AppPreviewRenderer } from './app-preview'
import { emit } from './events'
import { foundation } from './foundation'
import styles from './styles/app-sheet.css'

/** Small faces of everything in a folder. Their names are there at once, and
 * the faces arrive one by one so a full folder never holds up the scene. */
export class AppSheet extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = { ids: { attribute: false }, preview: { attribute: false }, ready: { state: true } }
  declare ids: readonly AppId[]
  declare preview?: AppPreviewRenderer
  declare private ready: number
  private next = 0

  constructor() {
    super()
    this.ids = []
    this.ready = 0
  }
  override disconnectedCallback() {
    clearTimeout(this.next)
    super.disconnectedCallback()
  }
  protected override willUpdate(changes: PropertyValues) {
    if (!changes.has('ids')) return
    clearTimeout(this.next)
    this.ready = 0
    // A pointer on its way through the folders builds nothing.
    this.next = window.setTimeout(this.more, 260)
  }
  private more = () => {
    if (this.ready >= this.ids.length) return
    this.ready++
    this.next = window.setTimeout(this.more, 34)
  }
  protected override render() {
    const count = this.ids.length
    const columns = count <= 4 ? 2 : count <= 9 ? 3 : count <= 16 ? 4 : 5
    return html`<div class="sheet" style=${`--columns:${columns};--lines:${Math.ceil(count / columns)}`}>
      ${repeat(this.ids, (id) => id, (id, i) => html`<div class="tile" data-tile=${id} @click=${(e: Event) => {
        e.stopPropagation()
        emit(this, 'open-app', id)
      }}>
        <div class="face">${appIcon(id, 26)}${i < this.ready && this.preview
          ? html`<app-preview fills passive aria-hidden="true" .app=${id} .preview=${this.preview}></app-preview>` : nothing}</div>
        <span>${appDirectory[id].title}</span>
      </div>`)}
    </div>`
  }
}
customElements.define('app-sheet', AppSheet)
