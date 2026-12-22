import { html, LitElement, nothing } from 'lit'
import { sizes, type Achievement } from '../achievements/catalog'
import { appGlyph } from './app-directory'
import { foundation } from './foundation'
import './achievement-medal'
import textMode from './styles/text-mode.css'
import styles from './styles/achievement-notice.css'

/** What a notice says about an achievement that was just unlocked. */
export class AchievementNotice extends LitElement {
  static override properties = { item: { attribute: false } }
  static override styles = [...foundation, textMode, styles]
  declare item: Achievement

  protected override render() {
    const { item } = this
    if (!item) return nothing
    return html`<achievement-medal .art=${appGlyph(item.art)} .size=${item.size}></achievement-medal>
      <span><small>${item.secret ? 'Secret achievement' : 'Achievement'} unlocked · ${sizes[item.size]} L</small>
        <strong>${item.title}</strong><span>${item.task}</span></span>`
  }
}
customElements.define('achievement-notice', AchievementNotice)
