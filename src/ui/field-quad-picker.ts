import { html, LitElement, nothing } from 'lit'
import type { FieldSource } from '../sim/field-monitor'
import { quadLayout, quadSeconds, type QuadInfo } from '../sim/field-quad'
import { emit } from './events'
import styles from './styles/field-quad-picker.css'

/** Files stay in this panel and its player's memory. A scene link can carry
 * the mic positions and loop controls, never a file name or a file handle. */
class FieldQuadPicker extends LitElement {
  static override styles = styles
  static override properties = {
    source: { attribute: false }, name: {}, running: { type: Boolean },
    take: { state: true }, offset: { state: true }, reading: { state: true }, error: { state: true },
  }
  declare source?: FieldSource
  declare name: string
  declare running: boolean
  private declare take: { file: File; info: QuadInfo } | undefined
  private declare offset: number
  private declare reading: boolean
  private declare error: string
  private ticket = 0

  private clear() {
    this.ticket++
    this.take = undefined
    this.reading = false
    this.offset = 0
    this.error = ''
  }

  override disconnectedCallback() {
    this.clear()
    super.disconnectedCallback()
  }

  private async choose(e: Event) {
    const picker = e.currentTarget as HTMLInputElement
    const file = picker.files?.[0]
    if (!file) return
    picker.value = ''
    this.clear()
    const request = this.ticket
    this.reading = true
    try {
      const info = await quadLayout(file)
      if (request === this.ticket) this.take = { info, file }
    } catch (err) {
      if (request === this.ticket) this.error = err instanceof Error ? err.message : 'Unable to read this WAV.'
    } finally {
      if (request === this.ticket) this.reading = false
    }
  }

  private async load() {
    const request = this.ticket
    if (!this.take || !this.source || this.reading) return
    this.reading = true
    this.error = ''
    try {
      await this.source.load(this.take.file, this.offset)
      if (request === this.ticket) this.clear()
    } catch (err) {
      if (request === this.ticket) this.error = err instanceof Error ? err.message : 'Unable to play this file.'
    } finally {
      if (request === this.ticket) this.reading = false
    }
  }

  protected override render() {
    const take = this.take
    const end = take ? Math.min(take.info.duration, this.offset + quadSeconds) : 0
    return html`<input type="file" hidden accept=".wav,audio/wav,audio/x-wav" @change=${this.choose}/>
      <button type="button" ?disabled=${this.reading}
        @click=${() => this.renderRoot.querySelector('input')?.click()}
        title="Open a local four-channel WAV in front left, front right, rear left, rear right order">
        ${this.reading ? 'Reading…' : 'Open quad WAV'}</button>
      ${this.name ? html`<button type="button" ?disabled=${this.reading} @click=${() => {
        this.clear()
        this.source?.restore()
      }}>Eject</button>` : nothing}
      ${take ? html`<section>
        <strong>${take.file.name}</strong> · ${(take.info.rate / 1000).toFixed(1)} kHz · ${take.info.bits}-bit · ${Math.floor(take.info.duration)} s
        <p>Use discrete front L/R, rear L/R only. Ambisonic A/B formats need decoding first.
          The file stays on this device for this playback session.</p>
        <div>
          <label>Start <input type="number" min="0" max=${Math.floor(take.info.duration - 2)} step="1"
            ?disabled=${this.reading} .value=${String(this.offset)}
            @change=${(e: Event) => {
              const field = e.target as HTMLInputElement
              this.offset = Math.max(0, Math.min(Math.floor(take.info.duration - 2), Math.round(field.valueAsNumber || 0)))
              field.value = String(this.offset)
            }}> s</label>
          ${this.running && this.source ? html`<button type="button" ?disabled=${this.reading}
            @click=${this.load}>Use ${this.offset}–${Math.floor(end)} s</button>`
            : html`<button type="button" @click=${() => emit(this, 'play-field', undefined)}>Start audio</button>`}
          <button type="button" ?disabled=${this.reading} @click=${this.clear}>Cancel</button>
        </div>
      </section>` : nothing}
      ${this.error ? html`<section role="alert">${this.error} <button @click=${this.clear}>Dismiss</button></section>` : nothing}`
  }
}
customElements.define('field-quad-picker', FieldQuadPicker)
