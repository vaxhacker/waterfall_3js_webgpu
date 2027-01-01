import { html, LitElement, nothing } from 'lit'
import { searchTags } from '@waterfallsim/studio/scene/library-search'
import { appDirectory, type AppId } from '@waterfallsim/studio/ui/app-directory'
import { appNotes } from '@waterfallsim/studio/ui/app-notes'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { keywordButton } from '@waterfallsim/studio/ui/library-controls'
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
    const { use, lore, tags } = appNotes[this.app]
    const active = searchTags(this.query ?? '')
    return html`<h3>${appDirectory[this.app].title}</h3>
      <p>${use}</p>
      <p class="lore">${lore}</p>
      <div role="group" aria-label="App keywords">
        ${tags.map((label) => keywordButton(label, active, () => emit(this, 'keyword', label)))}
      </div>`
  }
}
customElements.define('app-caption', AppCaption)
