import { html, LitElement } from 'lit'
import { type Achievement, playtests } from '@waterfallsim/studio/achievements/catalog'
import type { AchievementProgress } from '@waterfallsim/studio/achievements/progress'
import { beginCopy } from '@waterfallsim/studio/ui/clipboard'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import dialog from './styles/dialog.css'
import styles from './styles/playtest-report.css'

/** Only the snapshot visible in the editor goes to the clipboard. Leave out
 * URLs, file and audio device names, scene contents and event history. */
export class PlaytestReport extends LitElement {
  static override styles = [...foundation, dialog, styles]
  static override properties = { heading: { state: true }, status: { state: true } }
  declare private heading: string
  declare private status: string

  private get field() {
    const field = this.renderRoot.querySelector('textarea')
    if (!field) throw new Error('Missing report text')
    return field
  }
  private get panel() {
    const panel = this.renderRoot.querySelector('dialog')
    if (!panel) throw new Error('Missing report dialog')
    return panel
  }
  open(progress: AchievementProgress, item?: Achievement) {
    this.heading = item ? 'Report a problem' : 'Playtest summary'
    this.status = ''
    const stats = { gpu: '', fps: 0 }
    emit(this, 'playtest-readout', stats)
    const version = document.querySelector<HTMLMetaElement>('meta[name=app-version]')?.content || 'development build'
    const device = /Android|iPhone|iPad|Windows|Macintosh|CrOS|Linux/i.exec(navigator.userAgent)?.[0] || 'Unknown device'
    const agent = navigator.userAgent
    const browser = /(?:Edg|Firefox|FxiOS|CriOS)\/\d+/.exec(agent)?.[0] ??
      /Chrome\/\d+|Version\/\d+(?=.*Safari)/.exec(agent)?.[0]?.replace('Version', 'Safari')
    const completed = playtests.filter(one => progress.unlockedAt(one))
    const lines = [`WaterfallSim · ${version}`, `${device} · ${browser || 'Unknown browser'} · ${innerWidth} × ${innerHeight}`,
      `GPU · ${stats.gpu || 'Unknown'}`, stats.fps ? `${stats.fps} FPS` : 'FPS unavailable']
    if (item) {
      const hidden = item.secret && !progress.unlockedAt(item)
      const { done, goal } = progress.steps(item)
      lines.push('', hidden ? 'Secret achievement' : `${item.title} · ${done}/${goal}`)
      if (!hidden) lines.push(item.task)
      lines.push('', 'What I tried — ', 'What I expected — ', 'What happened — ')
    } else {
      lines.push('', `${completed.length} of ${playtests.length} playtests complete`, ...completed.map(one => `✓ ${one.title}`))
    }
    const field = this.field
    field.value = lines.join('\n')
    // The dialog focuses the editor. Start a long checklist at the count
    // and device details, or a problem report at the first prompt.
    const caret = item ? field.value.indexOf('What I tried — ') + 'What I tried — '.length : 0
    field.setSelectionRange(caret, caret)
    this.panel.showModal()
    if (!item) field.scrollTop = 0
  }
  private readonly copy = async () => {
    const current = beginCopy()
    const text = this.field.value
    try {
      await navigator.clipboard.writeText(text)
      if (current() && this.panel.open && this.field.value === text) this.status = 'Copied'
    } catch {
      if (!current() || !this.panel.open || this.field.value !== text) return
      this.field.focus()
      this.field.select()
      this.status = 'Text selected. Use Copy on your device.'
    }
  }
  protected override render() {
    return html`<dialog aria-labelledby="heading" @close=${() => { this.field.value = '' }}>
      <h2 id="heading">${this.heading}</h2>
      <p>Review and edit before copying. Nothing is sent automatically.</p>
      <textarea aria-label="Report text" @input=${() => { this.status = '' }}></textarea>
      <footer><small role="status">${this.status}</small>
        <button type="button" @click=${() => this.panel.close()}>Close</button>
        <button type="button" @click=${this.copy}>Copy</button>
      </footer>
    </dialog>`
  }
}
customElements.define('playtest-report', PlaytestReport)
