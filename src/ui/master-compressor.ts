import { css, html, LitElement, nothing, svg } from 'lit'
import { glue, gluePresets, type GlueDesign } from '../sim/glue-design'
import { detectorLanes, firstSceneLane, sensorLabel } from '../sim/scene-signals'
import type { Sidechain } from '../sim/sidechain'
import type { FallsAudio } from '../sim/sound'
import { SettingsPanel, emit } from './fields'
import { foundation } from './foundation'
import './recipes'
import './settings-details'

// Place ticks along the dial and the needle tip on the same elliptical arc.
const pivot = 84
function point(db: number, offset = 0) {
  const a = 1.18 * (1 - (2 * Math.log1p(Math.min(36, db))) / Math.log(37))
  return [118 + (96 + offset) * Math.sin(a), pivot - (53 + offset) * Math.cos(a)] as const
}
const scale = (from: number, to: number) => `M${point(from)} A96 53 0 0 1 ${point(to)}`
const marks = [0, 1, 2, 4, 8, 12, 20, 36].map((db) => {
  const [x, y] = point(db, 13)
  return svg`
    <path d=${`M${point(db)} L${point(db, -6)}`}/>
    <text x=${x} y=${y + 3}>${db}</text>
  `
})

// A compressed scale keeps the first two decibels legible alongside the
// large reductions of a ducking test. Update only this small meter.
class GlueGauge extends LitElement {
  static override properties = { audio: { attribute: false }, enabled: { type: Boolean } }
  declare audio?: FallsAudio
  declare enabled: boolean
  private timer = 0
  static override styles = [
    ...foundation,
    css`
      :host { display: grid; gap: 3px; font-variant-numeric: tabular-nums; }
      svg {
        width: 100%;
        max-height: 110px;
        color: var(--ui-text);
        border-radius: var(--ui-radius);
        background: linear-gradient(180deg, #0004, #0001);
      }
      path { stroke: currentColor; fill: none; stroke-width: 1.2; }
      text { text-anchor: middle; fill: currentColor; font-size: 10px; }
      .needle { stroke: var(--aqua); stroke-width: 2.3; stroke-linecap: round; }
      circle { fill: var(--aqua); }
      .deep { stroke: #fa91bc; stroke-width: 3; }
      output { display: flex; gap: 3px; justify-content: space-between; flex-wrap: wrap; }
      b { color: var(--aqua); }
      small { font-size: var(--ui-detail); }
    `,
  ]

  override connectedCallback() {
    super.connectedCallback()
    this.start()
  }
  protected override updated() {
    this.start()
  }
  private start() {
    if (this.enabled && this.audio && this.isConnected) {
      if (!this.timer) this.timer = window.setInterval(() => this.requestUpdate(), 66)
    } else this.stop()
  }
  private stop() {
    clearInterval(this.timer)
    this.timer = 0
  }
  override disconnectedCallback() {
    this.stop()
    super.disconnectedCallback()
  }

  protected override render() {
    const meter = this.enabled ? this.audio?.glue : undefined
    const gr = meter?.reduction ?? 0
    const db = gr.toFixed(1)
    const input = meter?.input ? Math.round(20 * Math.log10(meter.input)) : '−∞'
    const state = !this.enabled ? 'Bypassed'
      : !meter ? 'Playback stopped'
      : meter.state === 'loading' ? 'Starting'
      : meter.state === 'unavailable' ? 'AudioWorklet unavailable · dry'
      : meter.state === 'waiting' ? 'Waiting for input · dry'
      : `Key ${input} dB · Match +${meter.match.toFixed(1)} dB`
    return html`<svg viewBox="0 0 236 92" role="meter" aria-label="Bus gain reduction"
      aria-valuemin="0" aria-valuemax="36" aria-valuenow=${db} aria-valuetext=${db + ' dB'}
      data-tip="Gain reduction before makeup and dry blend. Small changes move the needle farther.">
      <path d=${scale(36, 0)} opacity=".67" />
      <path class="deep" d=${scale(36, 12)} />
      ${marks}
      <path d=${`M118 ${pivot} L${point(gr, -3)}`} class="needle" />
      <circle cx="118" cy=${pivot} r="4" />
    </svg>
    <output><b>${db} dB reduction</b><small>${state}</small></output>`
  }
}
customElements.define('glue-gauge', GlueGauge)

class MasterCompressor extends SettingsPanel {
  static override styles = [
    ...super.styles,
    css`
      :host { display: grid; gap: 9px; min-width: 0; }
      .row { display: flex; gap: 4px; align-items: center; flex-wrap: wrap; }
      strong { margin-right: auto; }
      .row button {
        flex: 1 1 auto;
        padding: 5px 7px;
        min-width: 0;
        min-height: 30px;
        font-size: var(--ui-detail);
        border: var(--ui-stroke);
      }
      .row button:is([aria-pressed=true], :hover) { color: var(--aqua); border-color: var(--aqua); }
      .row.actions button { flex-grow: 0; }
      .row.detector { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); }
      .detector button { grid-column: span 2; padding-inline: 2px; }
      .detector button:nth-child(-n+2) { grid-column: span 3; }
      .timing { display: grid; gap: 8px; }
    `,
  ]
  private audio?: FallsAudio
  private chain?: Sidechain
  private previous = 100
  private refresh = () => this.requestUpdate()

  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-audio', (a: FallsAudio) => { this.audio = a })
    emit(this, 'get-chain', (c: Sidechain) => { this.chain = c })
    this.chain?.addEventListener('status', this.refresh)
  }
  override disconnectedCallback() {
    this.chain?.removeEventListener('status', this.refresh)
    super.disconnectedCallback()
  }

  private bypass() {
    const wet = this.settings.audioGlueMix
    if (wet > 0) this.previous = wet
    this.tune({ audioGlueMix: wet ? 0 : this.previous })
  }

  private choices(key: keyof GlueDesign, values: readonly number[], labels?: readonly string[]) {
    const [name, , , , unit] = glue.controls[key]
    return html`<div class=${labels ? 'row detector' : 'row'} role="group" aria-label=${name}>
      ${values.map((v, i) => {
        const label = labels?.[i] ?? v + unit
        const hint = `Set ${name.toLowerCase()} to ${label}.`
        return html`<button type="button" aria-pressed=${this.settings[key] === v}
          aria-description=${hint} data-tip=${hint}
          @click=${() => this.tune({ [key]: v })}>${label}</button>`
      })}
    </div>`
  }

  protected override render() {
    const s = this.settings
    const mode = this.chain?.mode
    const names = mode === 'Water' ? ['Crest', 'Impact', 'Spray'] : ['Bass', 'Midrange', 'Treble']
    const sources = ['Self', 'Input', ...names]
    const key = detectorLanes[s.audioGlueSource]!
    const scene = key >= firstSceneLane
    const label = scene ? sensorLabel(key) : sources[s.audioGlueSource]
    const external = s.audioGlueSource !== 0
    const toggle = s.audioGlueMix ? 'Bypass' : 'Engage'
    const tip = 'Switch between the untouched master and the last blend. Match level compensates for lost power.'
    return html`
      <div class="row actions">
        <strong>Bus glue</strong>
        <button type="button" @click=${this.bypass} aria-label=${toggle + ' bus glue'}
          aria-description=${tip} data-tip=${tip}>${toggle}</button>
        <button type="button" @click=${() => { this.previous = 100; this.tune({ ...glue.defaults }) }}
          aria-label="Reset bus glue" data-tip="Restore the neutral bypass and original compressor settings.">Reset</button>
      </div>
      <glue-gauge .audio=${this.audio} .enabled=${!!s.audioGlueMix}></glue-gauge>
      <recipe-buttons grid subject="Bus glue" .recipes=${gluePresets} .settings=${s}></recipe-buttons>
      ${this.sliders('audioGlueMix', 'audioGlueThreshold')}
      ${this.choices('audioGlueRatio', [2, 4, 10])}
      ${this.slider('audioGlueRatio')}
      ${this.choices('audioGlueSource', [0, 1, 2, 3, 4], sources)}
      <chain-lane detector .lane=${key}
        @lane-change=${(e: CustomEvent<number>) => this.tune({ audioGlueSource: detectorLanes.indexOf(e.detail) })}></chain-lane>
      <small>${!external ? 'Self follows both channels before the safety limiter.'
        : scene ? label + ' · Scene keys work alongside a music input. Adjust Scene trim in Audio input & sidechain.'
        : !mode ? 'Choose an input in Audio input & sidechain. Only the envelope drives compression.'
        : mode === 'Mic' ? 'Microphone capture mutes playback. Use Tab or File for external ducking.'
        : mode === 'Mix' ? 'Mix listens before Bus glue so its own gain reduction stays out of the detector.'
        : mode === 'Water' && !s.senseFalls && s.audioGlueSource > 1 && s.audioGlueSource !== 3
          ? 'Choose Waterfall in Audio input & sidechain to activate Crest and Spray.'
          : mode + ' · Audio input & sidechain sets sensitivity and envelope. Depth only affects mapped routes.'}</small>
      <settings-details heading="Detector &amp; range">
        ${this.slider('audioGlueSource', 'Detector · ' + label)}
        ${this.sliders('audioGlueKnee', 'audioGlueRange', 'audioGlueHPF')}
        ${external ? html`<small>Low cut applies to Self. Use Audio input & sidechain to shape this key.</small>` : nothing}
      </settings-details>
      <settings-details heading="Attack &amp; release">
        <div class="timing">
          ${this.choices('audioGlueAttack', [0.1, 0.3, 1, 3, 10, 30])}
          ${this.slider('audioGlueAttack')}
          ${this.choices('audioGlueRelease', [100, 300, 600, 1200])}
          ${this.slider('audioGlueRelease')}
          ${this.choices('audioGlueAuto', [0, 100], ['Fixed release', 'Auto release'])}
          ${this.slider('audioGlueAuto')}
        </div>
      </settings-details>
      <settings-details heading="Makeup &amp; comparison">
        ${this.sliders('audioGlueMakeup', 'audioGlueMatch')}
        <small>For a level check, set makeup to zero and Match level to 100%. Allow a few seconds, then compare with Bypass.</small>
      </settings-details>
    `
  }
}
customElements.define('master-compressor', MasterCompressor)
