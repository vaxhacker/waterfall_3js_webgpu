/** The words below the preview in the Apps menu: what an app does, its lore
 * and its keywords. */
import { html, LitElement, nothing } from 'lit'
import { searchTags } from '../sim/library-search'
import { appDirectory, type AppId } from './app-directory'
import { emit } from './events'
import { foundation } from './foundation'
import { keywordButton } from './library-controls'
import styles from './styles/app-caption.css'

/** A caption always describes the displayed face, even while the next
 * candidate is waiting for the pointer to settle. */
export class AppCaption extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = { app: {}, query: {} }
  declare app?: AppId
  declare query?: string

  protected override render() {
    if (!this.app) return nothing
    const { title, use, lore, tags } = appDirectory[this.app]
    const active = searchTags(this.query ?? '')
    return html`<h3>${title}</h3>
      <p>${use}</p>
      <p class="lore">${lore}</p>
      <div role="group" aria-label="App keywords">
        ${tags.map((label) => keywordButton(label, active, () => emit(this, 'keyword', label)))}
      </div>`
  }
}
customElements.define('app-caption', AppCaption)
