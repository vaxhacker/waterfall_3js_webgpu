import { html, nothing } from 'lit'
import { compressorRecipes } from '../../../simulation/modulation/sidechain/input-compressor'
import { detectorDefaults, type Sidechain } from '../../../simulation/modulation/sidechain/sidechain'
import type { Parameter, Settings } from '../../../simulation/settings/settings'
import { emit, SettingsPanel } from '../../settings/fields'
import { matchesRecipe } from '../../settings/preset-picker'
import '../../settings/preset-picker'
import '../../effects/equalizer/equalizer'
import tools from './input-tools.css'
import styles from './input-processing.css'

export class ProcessState {
  mix = 100
  water = 100
}

export type ProcessView = 'Detector' | 'Input EQ' | 'Compressor'
export class InputProcessing extends SettingsPanel {
  static override properties = {
    chain: { attribute: false }, version: { type: Number }, base: { attribute: false }, state: { attribute: false }, view: {},
  }
  static override styles = [...super.styles, tools, styles]
  declare chain: Sidechain
  declare version: number
  declare base: Settings
  declare state: ProcessState
  declare view: ProcessView

  private fields(...keys: Parameter[]) {
    return html`<div class="pair">${this.sliders(...keys)}</div>`
  }
  private detector() {
    const s = this.settings
    const sustain = 47 - (39 * s.chainSustain) / 100
    const scale = 103 / (s.chainAttack + s.chainDecay + s.chainRelease)
    const attack = 30 + s.chainAttack * scale
    const decay = attack + 22 + s.chainDecay * scale
    const release = decay + 55
    const nyquist = (this.chain?.sampleRate ?? 48000) / 2
    const low = Math.min(s.chainLow, s.chainHigh, nyquist)
    const high = Math.min(Math.max(s.chainLow, s.chainHigh), nyquist)
    return html`<section>
      <div class="line"><strong>Detector</strong>
        <button ?disabled=${matchesRecipe(this.base, detectorDefaults)}
          @click=${() => emit(this, 'input-edit', { name: 'Reset detector', patch: detectorDefaults })}
          aria-description="Reset sensitivity, depth, cuts and envelope. Keep EQ, compressor, source and targets.">Reset detector</button>
      </div>
      <small>Trim changes detector sensitivity. Signed depth scales input targets. Glue reads the positive envelope before depth.</small>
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
      <strong>Detector filters and sensitivity</strong>
      <small>${this.chain?.mode === 'Water' ? 'Water bypasses both frequency cuts.' : `Effective band ${low}–${high} Hz after Input EQ and compression.`}
        Manual Combined uses 43 ms. Music window affects bands and automatic Combined.</small>
      ${this.fields('chainLow', 'chainHigh', 'chainAdapt', 'chainMemory', 'chainWindow', 'chainPeak', 'chainTransient')}
    </section>`
  }
  private compressor() {
    const mode = this.chain?.mode
    return html`<strong>External input compressor</strong>
      <small>Mic, tab and file → Input EQ → compressor → detector cuts → envelope. Leaves playback and Glue settings alone.</small>
      ${mode === 'Water' || mode === 'Mix' ? html`<div class="note">${mode} bypasses this compressor. Settings are saved for external audio.</div>` : nothing}
      ${this.toggle('Compress external input', 'chainCompress', { text: true })}
      <preset-picker subject="Input compressor" .recipes=${compressorRecipes} .base=${{ chainCompress: true }}
        hint="Enables compression and replaces the six controls below." .settings=${this.base}></preset-picker>
      ${this.fields('chainCompThreshold', 'chainCompRatio', 'chainCompKnee', 'chainCompTrim', 'chainCompAttack', 'chainCompRelease')}`
  }
  protected override render() {
    if (this.view === 'Detector') return this.detector()
    if (this.view === 'Compressor') return this.compressor()
    if (this.view === 'Input EQ') return html`
      <small>${this.chain?.mode === 'Water' ? 'Water bypasses input EQ. ' : ''}
        Presets replace both curves. Isolating a band affects all live input targets and Glue keys. Escape releases it.</small>
      <eq-studio bus="chain" linked .settings=${this.settings} .pins=${this.pins}></eq-studio>`
  }
}
customElements.define('input-processing', InputProcessing)
