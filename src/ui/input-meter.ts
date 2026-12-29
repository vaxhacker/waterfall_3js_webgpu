import { amplitudeDb } from '@waterfallsim/sdk/audio/decibels'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import type { Sidechain } from '@waterfallsim/studio/scene/sidechain'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import '@waterfallsim/studio/ui/level-gauge'
import styles from './styles/input-meter.css'

const scale = [-60, -48, -36, -24, -12, 0]
const db = (amplitude = 0) => amplitude > 1e-6 ? amplitudeDb(amplitude) : -120
const reading = (value: number) => value <= -120 ? '−∞' : value.toFixed(1)

/** The editor owns both taps. Passive launcher previews never sample a
 * source, advance a test, or release another window's meters. */
export class InputMeter extends LitElement {
  static override properties = {
    passive: { type: Boolean }, chain: { attribute: false }, settings: { attribute: false },
    session: { attribute: false }, folded: { type: Boolean },
  }
  static override styles = [...foundation, styles]
  declare passive: boolean
  declare chain: Sidechain
  declare settings: Settings
  declare session?: unknown
  declare folded: boolean
  private incoming = -120
  private processed = -120
  private peak = -120
  private outputPeak = -120

  constructor() {
    super()
    new VisibleMeter(this, 50,
      () => !this.folded && !this.passive && !!(this.chain?.test || (this.chain?.mode && this.chain.mode !== 'Water')),
      () => this.read(), () => this.chain?.releaseMeter())
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('session')) {
      this.incoming = this.processed = this.peak = this.outputPeak = -120
    }
  }
  private read() {
    const c = this.chain
    c.test?.sample(this.settings, performance.now() / 1000)
    const raw = c.incoming
    const after = c.processed
    this.incoming = db(raw?.rms)
    this.processed = db(after?.rms)
    this.peak = Math.max(this.peak, db(raw?.peak))
    this.outputPeak = Math.max(this.outputPeak, db(after?.peak))
    this.requestUpdate()
  }
  private row(label: string, value: number, peak: number, graduated = false) {
    return html`<div class="row">
      <span>${label}</span>
      <level-gauge min="-60" max="6" .value=${value} .marker=${peak < -60 ? undefined : peak} .marks=${graduated ? scale : undefined}
        .label=${`${label} level in dBFS`} .text=${`${reading(value)} dBFS`}></level-gauge>
      <b>${reading(value)}</b><b ?data-hot=${peak >= 0}>${reading(peak)}</b>
    </div>`
  }
  protected override render() {
    const c = this.chain
    if (!c) return nothing
    if (this.passive) return html`<small>Input levels appear in the active window.</small>`
    const mode = c.testing ?? c.mode
    if (mode === 'Water') return html`<small>Water is connected. The audio chain is bypassed.</small>`
    const reduction = (c.test ?? c).reduction
    const status = !mode ? 'Ready for audio' : c.suspended ? 'Input suspended'
      : this.peak >= 0 ? 'Input peak at full scale' : this.outputPeak >= 0 ? 'Chain peak at full scale'
      : this.incoming <= -100 ? 'No incoming signal' : c.test ? 'Silent test' : 'Receiving audio'
    return html`<div class="screen" aria-live="off">
      <div class="row heading">
        <span>dBFS</span><span>${status}</span><span>RMS</span>
        <button ?disabled=${!mode} aria-label="Reset peak hold" aria-description="Clear both peak readings."
          @click=${() => { this.peak = this.outputPeak = -120; this.requestUpdate() }}>Peak ↺</button>
      </div>
      ${this.row('Incoming', this.incoming, this.peak)}
      ${this.row('After chain', this.processed, this.outputPeak, true)}
      <div class="row reduction">
        <span>Reduction</span>
        <level-gauge max="30" .value=${reduction} label="Input gain reduction" digits="1" unit="dB"></level-gauge>
        <b>${mode === 'Mix' ? 'Bypassed' : !this.settings.chainCompress ? 'Off' : `${reduction.toFixed(1)} dB`}</b>
      </div>
    </div>`
  }
}
customElements.define('input-meter', InputMeter)
