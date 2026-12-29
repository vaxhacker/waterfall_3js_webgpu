import { accentTitle } from '@waterfallsim/studio/ui/accent-title'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { channelIndicator } from '@waterfallsim/studio/ui/channel-indicator'
import { channelStatus } from '@waterfallsim/studio/ui/channel-status'
import { html, type PropertyDeclarations, type PropertyValues } from 'lit'
import { noSignal, type MeterReader } from '@waterfallsim/studio/scene/mixer'
import { fireSound } from '@waterfallsim/studio/scene/fire-sound'
import { FireHistory } from '@waterfallsim/studio/ui/fire-history'
import { badge, panes } from '@waterfallsim/studio/ui/fire-glass'
import { LayerFaders } from '@waterfallsim/studio/ui/layer-faders'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import '@waterfallsim/studio/ui/stereo-meter'
import styles from './styles/fire-studio.css'

const panelTitle = accentTitle(appTitles.fire, /([A-Z][a-z]+)$/, part => html`<em>${part}</em>`)

const meterTip = 'Dry FireSound peaks after effects, pan and dry gain. Sends and Master are separate.'
const trailTip = 'Three seconds of dry peaks. Left is above the line and right is below. Gaps can be silence or missed readings.'
const levels = ['audioFlame', 'audioTimber', 'audioEmbers'] as const
const strokes = Array.from({ length: 15 }, (_, i) => `M${(i - 7) * 20} 4v12`).join('')
const ticks = Array.from({ length: 11 }, (_, i) => html`<i style=${`bottom:${i * 10}%`}></i>`)

/** The three panes are the FireSound strip’s source faders. They never light a
 * scene fire, open an audio context or start a second event clock. */
export class FireStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties: PropertyDeclarations = { meterLevels: { attribute: false } }
  declare meterLevels?: MeterReader

  private readonly faders = new LayerFaders(this, this.gestures)
  private readonly history = new FireHistory()
  private readonly peaks: MeterReader = id => {
    const reading = this.meterLevels?.(id) ?? noSignal
    this.history.sample(reading)
    return reading
  }

  override disconnectedCallback() {
    this.history.clear()
    super.disconnectedCallback()
  }

  protected override updated(changed: PropertyValues<this>) {
    if (changed.has('running') || changed.has('meterLevels')) this.history.clear()
  }

  private status() {
    const s = this.settings
    const status = channelStatus(s, this.running, 'Fire', levels.some(key => s[key]) ? '' : 'Raise a layer', 'FireSound strip', this.outputs)
    if (status) return status
    return this.meterLevels ? '' : 'Meter unavailable'
  }

  private layer(key: keyof typeof panes) {
    const [label, min, max, , unit] = fireSound.controls[key]
    const value = this.faders.value(key)
    const heat = (value - min) / (max - min)
    const tip = `${fireSound.advice[key]} Drag up on the glass to raise the level. Home silences this layer. Escape cancels a drag.`
    return html`<div class="layer">
      <label for=${key} data-tip=${tip}>${label}</label>
      <div class="glass-pane" style=${`--heat:${heat}`}>
        <svg viewBox="0 0 132 160" aria-hidden="true">${panes[key]}</svg>
        <div class="scale" aria-hidden="true">${ticks}<span class="index"></span></div>
        ${this.faders.draw(key, tip)}
      </div>
      ${this.rangeReading(key, label, value, n => Math.round(n) + unit)}
      ${this.routing(key)}
    </div>`
  }

  protected override render() {
    const s = this.settings
    const status = this.status()
    return html`<section class="case" aria-label="Fire sounds">
      <header>
        <h2>${badge}${panelTitle}</h2>
        <preset-picker .scene=${this.scene} instant compact subject="Fire sounds" .bank=${appBanks.fire} .settings=${this.own}></preset-picker>
      </header>
      <div class="body">
        <div class="layers" role="group" aria-label="Fire layers">
          <span class="gesture">↕ Drag the glass to mix</span>
          ${levels.map(key => this.layer(key))}
        </div>
        <div class="side pace">
          ${this.dial('audioFireRate', fireSound.controls.audioFireRate[0])}
          <svg viewBox="0 0 100 20" aria-hidden="true">
            <path d="M0 10H100"/>
            <path d=${strokes} transform=${`translate(50 0) scale(${1 / s.audioFireRate} 1)`} vector-effect="non-scaling-stroke"/>
          </svg>
          <span data-tip="Closer marks mean faster flutter and more frequent pops and sparks. The intervals vary.">All three layers</span>
        </div>
        <div class="side spread">
          ${this.dial('audioFireWidth', fireSound.controls.audioFireWidth[0])}
          <svg viewBox="0 0 100 20" aria-hidden="true">
            <path d="M1 10H99M1 6v8M99 6v8"/>
            <path d=${`M${50 - s.audioFireWidth * .45} 6h${s.audioFireWidth * .9}v8H${50 - s.audioFireWidth * .45}Z`} fill="currentColor"/>
            <path d="M50 1v18"/>
          </svg>
          <span>${s.audioTimber || s.audioEmbers ? 'Pops and sparks' : 'Add pops or sparks'}</span>
        </div>
      </div>
      <footer>
        <div class="guide">
          ${channelIndicator(s, 'Fire', status)}
        </div>
        <div class="peaks" role="group" aria-label="${appTitles.fire} dry peaks" aria-description=${meterTip} data-tip=${meterTip}>
          <b>Dry</b>
          <div class="trail" data-tip=${trailTip}>${this.history.view}</div>
          <span class="ears" aria-hidden="true">L<br/>R</span>
          <stereo-meter graduated bus="Fire" label="FireSound dry" .reader=${this.running && this.meterLevels ? this.peaks : undefined}></stereo-meter>
        </div>
      </footer>
    </section>`
  }
}
customElements.define('fire-studio', FireStudio)
