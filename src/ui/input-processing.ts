import { html, nothing } from 'lit'
import { compressorRecipes } from '../sim/input-compressor'
import { waterfallPresets } from '../sim/environmental-design'
import { sensors } from '../sim/environmental-water'
import { detectorDefaults, impactPresets, type Sidechain } from '../sim/sidechain'
import { sceneMask, sceneSensors } from '../sim/scene-signals'
import type { Parameter, Settings } from '../sim/settings'
import { emit, SettingsPanel } from './fields'
import { consumers } from './input-routing'
import { matchesRecipe } from './preset-picker'
import './preset-picker'
import './chain-lane'
import './environmental'
import './equalizer'
import tools from './styles/input-tools.css'
import styles from './styles/input-processing.css'

export class ProcessState {
  mix = 100
  water = 100
  sensor = 'Followers and triggers'
}
const sections = ['Followers and triggers', 'Water pickup', 'Contacts']
const contacts = Object.entries(impactPresets).map(([name, patch]) => ({
  name, patch,
  description: `Changes contacts, radius and X/Z. Attack ${patch.chainAttack} ms · hold ${patch.chainHold} ms · release ${patch.chainRelease} ms · ADSR ${patch.chainAdsr}% · depth ${patch.chainDepth}%.`,
}))

export type ProcessView = 'Detector' | 'Input EQ' | 'Compressor' | 'Scene'
export class InputProcessing extends SettingsPanel {
  static override properties = {
    chain: { attribute: false }, version: { type: Number }, base: { attribute: false }, state: { attribute: false }, view: {},
    pending: { state: true },
  }
  static override styles = [...super.styles, tools, styles]
  declare chain: Sidechain
  declare version: number
  declare base: Settings
  declare state: ProcessState
  declare view: ProcessView
  declare private pending?: { name: string; description?: string }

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
  private pickup() {
    const base = this.base
    const active = this.chain?.mode === 'Water'
    return html`<div class="line">
      <button aria-label="Continuous waterfall" aria-pressed=${!!base.senseFalls}
        aria-description="Switch the saved waterfall pickup between impacts only and the previous continuous level."
        @click=${() => {
          if (base.senseFalls) this.state.water = base.senseFalls
          this.tune({ senseFalls: base.senseFalls ? 0 : this.state.water })
        }}>Continuous waterfall · ${base.senseFalls ? 'On' : 'Off'}</button>
      <small>${base.senseFalls ? 'Turn off to save impacts only.' : 'Impacts only. Turning on saves ' + this.state.water + '% pickup.'}</small>
    </div>
    <small>${active ? 'Water follows simulation energy in silence.' : 'Connect Water on Source to drive input targets.'}
      Crest, Impact and Spray scene signals share the source trims and reflections.</small>
    <preset-picker subject="Water pickup" .recipes=${waterfallPresets} .settings=${base}></preset-picker>
    ${(active && base.senseFalls) || (sceneMask(base) & 7) ? html`<environmental-meter></environmental-meter>` : nothing}
    ${this.fields('senseFalls', 'senseContacts', 'senseReflections')}
    <div class="line"><strong>Water sources</strong><button class="link" aria-description="Edit spatial audio for the waterfall and river in Mixer." @click=${() => emit(this, 'open-mixer', 'audioArea')}>Mixer · Area acoustics ↗</button></div>
    ${base.senseRiver && !base.riverEnabled ? html`<small>Upper river is silent. Enable the upstream river to move its meter.</small>` : nothing}
    ${this.fields(...sensors)}`
  }
  private contacts() {
    const scope = consumers(this.base).names
    return html`<small>Impacts from the whole scene or a selected area. Radius zero covers all positions.</small>
      <div class="note">Contact presets also change detector timing, ADSR mix and depth${scope.length ? ' for ' + scope.join(', ') : ''}.</div>
      <preset-picker subject="Impact" .recipes=${contacts} .settings=${this.base}
        @preset-preview=${(e: CustomEvent) => { this.pending = e.detail }}></preset-picker>
      ${this.pending ? html`<small>${this.pending.description}</small>` : nothing}
      ${this.fields('senseDrops', 'senseStone', 'senseSplash', 'senseObjects', 'senseRain', 'senseRadius', 'senseX', 'senseZ')}`
  }
  private scene() {
    const mask = sceneMask(this.settings)
    return html`<small>Scene levels and triggers work independently of the selected input. A positive trigger on Synth level also plays a note.</small>
      ${mask ? html`<scene-meters .mask=${mask} .chain=${this.chain}></scene-meters>
        ${sceneSensors.map(({ name, tip }, i) => mask & (1 << i) ? html`<small>${name} · ${tip}</small>` : nothing)}`
        : html`<small>Use Add target to choose a scene level or trigger. Meters start when a target or Glue key uses that sensor.</small>`}
      <button class="link" aria-description="Review scene signal connections before applying changes." @click=${() => emit(this, 'input-response', 'Water keys')}>Review Water keys, Storm echoes or Fire choir ↗</button>
      <strong>Scene followers</strong>
      ${this.fields('sceneDepth', 'sceneGain', 'sceneAttack', 'sceneRelease')}
      <strong>Scene triggers</strong>
      <small>Triggers fire when a sensor crosses its threshold, then fade. Each sensor has its own retrigger clock.</small>
      ${this.fields('sceneThreshold', 'sceneCooldown', 'sceneDecay')}`
  }
  protected override render() {
    if (this.view === 'Detector') return this.detector()
    if (this.view === 'Compressor') return this.compressor()
    if (this.view === 'Input EQ') return html`
      <small>${this.chain?.mode === 'Water' ? 'Water bypasses input EQ. ' : ''}
        Presets replace both curves. Isolating a band affects all live input targets and Glue keys. Escape releases it.</small>
      <eq-studio bus="chain" linked .settings=${this.settings} .pins=${this.pins}></eq-studio>`
    return html`<label>Scene signals
      <select aria-label="Scene signals" aria-description="Choose followers and triggers, waterfall sensitivity or contact settings." @change=${(e: Event) => {
        this.state.sensor = (e.currentTarget as HTMLSelectElement).value
        this.requestUpdate()
        emit(this, 'sensor-change', this.state.sensor)
      }}>
        ${sections.map(name => html`<option .selected=${this.state.sensor === name}>${name}</option>`)}
      </select>
    </label>
    ${this.state.sensor === 'Water pickup' ? this.pickup() : this.state.sensor === 'Contacts' ? this.contacts() : this.scene()}`
  }
}
customElements.define('input-processing', InputProcessing)
