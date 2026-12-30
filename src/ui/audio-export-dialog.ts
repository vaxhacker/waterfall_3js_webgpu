import { html, LitElement, nothing } from 'lit'
import type { PcmSource } from '@waterfallsim/studio/scene/pcm-source'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { action } from '@waterfallsim/studio/ui/shared'
import '@waterfallsim/studio/ui/audio-export'
import dialogStyles from './styles/dialog.css'
import styles from './styles/audio-export-dialog.css'

/** The shell, never a scene or rack device, owns the lifetime of a take. */
export class AudioExportDialog extends LitElement {
  static override styles = [...foundation, dialogStyles, styles]
  static override properties = { source: { attribute: false }, wake: { attribute: false }, paused: { type: Boolean } }
  declare source: PcmSource | undefined
  declare wake: (() => Promise<void>) | undefined
  declare paused?: boolean
  private starting = false
  private get dialog() { return this.renderRoot.querySelector('dialog')! }
  get opened() { return !!this.renderRoot?.querySelector('dialog[open]') }
  show() {
    if (this.opened) return
    this.dialog.showModal()
    this.requestUpdate()
  }
  private async start() {
    if (!this.wake || this.starting || (!this.paused && this.source?.running)) return
    this.starting = true
    this.requestUpdate()
    try { await this.wake() }
    finally {
      this.starting = false
      this.requestUpdate()
    }
  }
  protected override render() {
    const actionLabel = this.paused
      ? this.source?.running ? 'Resume playback' : 'Resume playback and start audio'
      : 'Start audio'
    return html`<dialog class="glass" aria-label="Export audio" @close=${() => this.requestUpdate()}>
      <header>
        <strong>Export audio</strong>${action('close', 'Close audio export', () => this.dialog.close())}
      </header>
      ${this.opened ? html`
        ${!this.paused && this.source?.running ? nothing : this.wake
          ? html`<button class="wake" ?disabled=${this.starting} @click=${this.start}>${this.starting ? 'Starting…' : actionLabel}</button>`
          : html`<p>Choose a file and press Play, then open Export audio.</p>`}
        <audio-export .source=${this.source} .paused=${this.paused} label="Stereo master" fileStem="master"
          description="Records after the Master effects and limiter, before speaker protection and monitor volume."></audio-export>
      ` : nothing}
    </dialog>`
  }
}
customElements.define('audio-export-dialog', AudioExportDialog)
