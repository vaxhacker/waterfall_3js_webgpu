import { html, LitElement } from 'lit'
import { amplitudeDb } from '@waterfallsim/sdk/audio/decibels'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { signalMeter, signalPercent } from '@waterfallsim/studio/ui/signal-meter'
import '@waterfallsim/studio/ui/level-gauge'
import '@waterfallsim/studio/ui/chain-lane'
import { detectorDefaults, type Sidechain } from '@waterfallsim/studio/scene/sidechain'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { emit, SettingsPanel } from '@waterfallsim/studio/ui/fields'
import { matchesRecipe } from '@waterfallsim/studio/ui/preset-picker'
import '@waterfallsim/studio/ui/preset-picker'
import tools from './styles/input-tools.css'
import styles from './styles/input-response.css'

export class InputResponse extends SettingsPanel {
  static override properties = {
    chain: { attribute: false }, version: { type: Number }, base: { attribute: false }, state: { attribute: false },
  }
  static override styles = [...super.styles, tools, styles]
  declare chain: Sidechain
  declare version: number
  declare base: Settings
  declare state: { mix: number }

  private fields(...keys: Parameter[]) {
    return html`<div class="pair">${this.sliders(...keys)}</div>`
  }
  protected override render() {
    const s = this.settings
    const sustain = 47 - (39 * s.chainSustain) / 100
    // From x = 8 to 232 there are 224 units. Attack, decay and release get 22
    // each, sustain gets 55, and the remaining 103 split in proportion to the
    // three times. Doubling all three leaves the drawing unchanged.
    const scale = 103 / (s.chainAttack + s.chainDecay + s.chainRelease)
    const attack = 30 + s.chainAttack * scale
    const decay = attack + 22 + s.chainDecay * scale
    const release = decay + 55
    // Order the cutoffs before capping both at half the sample rate. Dialling 18
    // kHz and 300 Hz at 32 kHz gives a displayed passband of 300 Hz to 16 kHz.
    const nyquist = (this.chain?.sampleRate ?? 48000) / 2
    const low = Math.min(s.chainLow, s.chainHigh, nyquist)
    const high = Math.min(Math.max(s.chainLow, s.chainHigh), nyquist)
    return html`<section>
      <div class="line"><strong>Input sensitivity</strong>
        <button ?disabled=${matchesRecipe(this.base, detectorDefaults)}
          @click=${() => emit(this, 'input-edit', { name: 'Reset detector', patch: detectorDefaults })}
          aria-description="Reset sensitivity, depth, cuts and envelope. Keep EQ, compressor, source and targets.">Reset detector</button>
      </div>
      <small>The detector measures the signal after the input chain. Trim adjusts its sensitivity. Noise floor ignores quiet sounds. Depth scales movement in the Matrix. Glue reads the envelope before depth.</small>
      ${this.fields('chainGain', 'chainGate', 'chainDepth', 'chainCurve')}
    </section>
    <section>
      <div class="line"><strong>Envelope</strong>
        <button aria-label="Threshold ADSR" aria-description="Switch between following loudness and blending in the threshold envelope." aria-pressed=${this.base.chainAdsr > 0}
          @click=${() => {
            if (this.base.chainAdsr) this.state.mix = this.base.chainAdsr
            this.tune({ chainAdsr: this.base.chainAdsr ? 0 : this.state.mix })
          }}>Threshold ADSR · ${this.base.chainAdsr ? 'On' : 'Off'}</button>
      </div>
      <small>${s.chainAdsr ? 'Opens at ' + Math.max(s.chainGate, s.chainThreshold) + ' dB. ' +
        (s.chainAdsr < 100 ? 'Loudness can move before the trigger.' : 'Only the gate controls movement. Level curve is idle.')
        : 'Follow loudness. Attack, hold and release stay active. Raise ADSR mix to add a triggered envelope.'}</small>
      ${this.fields('chainAttack', 'chainHold', 'chainRelease', 'chainAdsr')}
      <div class="pair">
        <svg class="envelope" viewBox="0 0 240 65" role="img"
          aria-label=${`Attack ${s.chainAttack} ms, decay ${s.chainDecay} ms, sustain ${s.chainSustain}%, release ${s.chainRelease} ms`}>
          <path stroke="#ffffff30" d="M8 47H232" />
          <path d=${`M8 47 L${attack} 8 L${decay} ${sustain} H${release} L232 47`} stroke="#fa91bc" stroke-width="2" fill="#fa91bc20" />
          <text x=${(8 + attack) / 2} y="60">A</text><text x=${(attack + decay) / 2} y="60">D</text>
          <text x=${(decay + release) / 2} y="60">S</text><text x=${(release + 232) / 2} y="60">R</text>
        </svg>
        <small>The higher of the floor and trigger opens the gate. Hysteresis lets the signal dip before closing.</small>
      </div>
      ${this.fields('chainThreshold', 'chainHysteresis', 'chainDecay', 'chainSustain')}
    </section>
    <section>
      <strong>Frequency and dynamics</strong>
      <small>${this.chain?.mode === 'Water' ? 'Water bypasses both frequency cuts.' : `Effective band ${low}–${high} Hz after Input EQ and compression.`}
        The full input uses 43 ms in manual mode. Music window affects the bands and the full input in automatic mode.</small>
      ${this.fields('chainLow', 'chainHigh', 'chainAdapt', 'chainMemory', 'chainWindow', 'chainPeak', 'chainTransient')}
    </section>`
  }
}
customElements.define('input-response', InputResponse)

/** Observe the live follower only. An isolated source test belongs to
 * the audio window and cannot move the matrix or this readout. */
class ResponseMeter extends LitElement {
  static override properties = {
    chain: { attribute: false }, settings: { attribute: false }, version: { type: Number }, paused: { type: Boolean },
  }
  static override styles = [...foundation, styles]
  declare chain?: Sidechain
  declare settings: Settings
  declare version: number
  declare paused: boolean
  private release: (() => void) | undefined

  constructor() {
    super()
    new VisibleMeter(this, 50, () => !!this.chain?.mode, () => {
      this.release ??= this.chain?.watchLanes()
      this.requestUpdate()
    }, () => {
      this.release?.()
      this.release = undefined
    })
  }
  protected override render() {
    const c = this.chain, s = this.settings
    if (!c?.mode) return html`<small>Connect audio in Input or choose Water in Water pickup. Use Matrix to map the response to a control.</small>`
    const floor = s.chainAdsr ? Math.max(s.chainGate, s.chainThreshold) : s.chainGate
    const level = c.input > 1e-6 ? amplitudeDb(c.input) : -120
    const text = level <= -120 ? '−∞ dB' : `${Math.round(level)} dB`
    const reason = this.paused ? 'Paused' : c.suspended ? 'Suspended' : level < s.chainGate ? 'Below floor'
      : level < floor && !c.level ? 'Below trigger' : !s.chainDepth ? 'Depth zero' : s.chainAdsr ? c.stage : 'Follow'
    return html`<div class="monitor">
      <div class="reading">Detector
        <level-gauge min="-90" max="0" .value=${level} .text=${text} .marker=${floor} label="Detector input in dB"></level-gauge>
        <b>${text}</b>
      </div>
      <div class="reading">Envelope ${signalMeter('Sidechain level', c.level)}<b>${signalPercent(c.level)}</b></div>
      <small>${reason} · ${s.chainAdsr ? 'Trigger' : 'Floor'} ${floor} dB · Motion ${(c.level * s.chainDepth).toFixed(1)}%</small>
      <chain-meters .chain=${{ mode: c.mode, lanes: c.lanes, pickup: c.pickup }} .adsr=${!!s.chainAdsr}></chain-meters>
    </div>`
  }
}
customElements.define('response-meter', ResponseMeter)
