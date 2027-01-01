import { html } from 'lit'
import { categoryHue, type Achievement } from '@waterfallsim/studio/achievements/catalog'
import { achievementProgress } from '@waterfallsim/studio/achievements/progress'
import { appGlyph } from '@waterfallsim/studio/ui/app-directory'
import '@waterfallsim/studio/ui/pixel-icon'
import { ToastStack } from '@waterfallsim/studio/ui/toast-stack'
import styles from './styles/achievement-toasts.css'

/** Only the tab that earned an achievement announces it. A reset or a
 * change of preference in any tab also drops notices waiting offscreen. */
export class AchievementToasts extends ToastStack {
  static override styles = [...ToastStack.styles, styles]
  private readonly progress = achievementProgress()
  private round = this.progress.round

  override connectedCallback() {
    super.connectedCallback()
    this.progress.addEventListener('unlock', this.announce)
    this.progress.addEventListener('change', this.sync)
    this.sync()
  }
  override disconnectedCallback() {
    this.progress.removeEventListener('unlock', this.announce)
    this.progress.removeEventListener('change', this.sync)
    super.disconnectedCallback()
  }
  private readonly sync = () => {
    if (!this.progress.toasts || this.round !== this.progress.round) this.clear()
    this.round = this.progress.round
  }
  private readonly announce = (event: Event) => {
    this.sync()
    if (!this.progress.toasts) return
    for (const item of (event as CustomEvent<readonly Achievement[]>).detail) {
      const title = item.secret ? 'Secret achievement unlocked' : 'Achievement unlocked'
      this.show({
        id: item.id,
        openLabel: `${title}. Open ${item.title}`,
        content: html`<pixel-icon .art=${appGlyph(item.art)} .hue=${categoryHue(item.category)}></pixel-icon>
          <span><small>${title} · ${item.level}</small><strong>${item.title}</strong></span>`,
      })
    }
  }
}
customElements.define('achievement-toasts', AchievementToasts)
