import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { pcmCurves, type PcmSettings } from '@waterfallsim/studio/audio/pcm-master'
import type { AudioFormat } from '@waterfallsim/studio/scene/audio-export'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import controls from './styles/audio-file-controls.css'
import styles from './styles/audio-format-picker.css'

const formats = { float: 'Raw WAV', pcm: 'PCM WAV', mp3: 'MP3' }
const rates = [128, 192, 256, 320] as const
const curves = Object.keys(pcmCurves) as PcmSettings['curve'][]
type Format = AudioFormat['format']

/** Reusable for live captures and offline bounces. No encoder, take or player
 * is needed to select a format. Preserve each tab's settings between visits. */
export class AudioFormatPicker extends LitElement {
  static override styles = [...foundation, controls, styles]
  static override properties = { value: { attribute: false }, disabled: { type: Boolean } }
  declare value: AudioFormat
  declare disabled: boolean
  private pcm: PcmSettings = { bits: 24, curve: 'TPDF', depth: 1, autoBlack: true }
  private kbps: typeof rates[number] = 256

  constructor() {
    super()
    this.value = { format: 'float' }
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (!changed.has('value')) return
    if (this.value.format === 'pcm') this.pcm = this.value.settings
    if (this.value.format === 'mp3') this.kbps = this.value.kbps
  }
  private choose(format: Format) {
    if (this.disabled) return
    this.value = format === 'mp3' ? { format, kbps: this.kbps }
      : format === 'pcm' ? { format, settings: this.pcm } : { format }
    emit(this, 'format-change', this.value)
  }
  private setPcm(changes: Partial<PcmSettings>) {
    this.pcm = { ...this.pcm, ...changes }
    this.choose(this.value.format)
  }
  private options() {
    if (this.value.format === 'float') return html`<small>32-bit float · Original samples, including peaks above 0 dBFS.</small>`
    if (this.value.format === 'mp3') return html`
      <label class="inline">Bitrate
        <select @change=${(e: Event) => {
          this.kbps = Number((e.target as HTMLSelectElement).value) as typeof rates[number]
          this.choose(this.value.format)
        }}>
          ${rates.map(n => html`<option value=${n} .selected=${n === this.kbps}>${n} kbps</option>`)}
        </select>
      </label>
      <small>Higher bitrates retain more detail and use more space.</small>`
    const { bits, curve, depth, autoBlack } = this.pcm
    const shaped = curve !== 'None' && curve !== 'TPDF'
    return html`<div class="pcm">
      <label>Bit depth
        <select @change=${(e: Event) => this.setPcm({ bits: Number((e.target as HTMLSelectElement).value) as PcmSettings['bits'] })}>
          ${[24, 16, 20, 12].map(n => html`<option value=${n} .selected=${n === bits}>${n} bit${n % 8 ? ' · compare' : ''}</option>`)}
        </select>
      </label>
      <label>Dither
        <select @change=${(e: Event) => this.setPcm({ curve: (e.target as HTMLSelectElement).value as PcmSettings['curve'] })}>
          ${curves.map(c => html`<option value=${c} .selected=${c === curve}>${pcmCurves[c]}</option>`)}
        </select>
      </label>
      ${shaped ? html`<label>Shaping · ${Math.round(depth * 100)}%
        <input aria-label="Shaping" type="range" min="0" max="100" .value=${String(depth * 100)}
          @input=${(e: Event) => this.setPcm({ depth: (e.target as HTMLInputElement).valueAsNumber / 100 })}>
      </label>` : nothing}
      ${curve !== 'None' ? html`<label class="inline" data-tip="Mute dither after 20 ms of digital silence.">
        <input type="checkbox" .checked=${autoBlack}
          @change=${(e: Event) => this.setPcm({ autoBlack: (e.target as HTMLInputElement).checked })}>Auto black
      </label>` : nothing}
    </div>
    ${bits % 8 ? html`<small>Comparison mode raises the noise floor about 24 dB relative to ${bits + 4} bit.</small>` : nothing}`
  }

  protected override render() {
    return html`
      <fieldset ?disabled=${this.disabled}>
        <legend>File format</legend>
        <div class="formats">
          ${(Object.keys(formats) as Format[]).map(key => html`<button type="button"
            aria-pressed=${key === this.value.format} @click=${() => key !== this.value.format && this.choose(key)}>${formats[key]}</button>`)}
        </div>
        ${this.options()}
      </fieldset>
    `
  }
}
customElements.define('audio-format-picker', AudioFormatPicker)
