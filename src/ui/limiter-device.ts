import { LitElement, html } from 'lit'
import { limiter, limiterPresets } from '../sim/limiter-design'
import type { FallsAudio } from '../sim/sound'
import { foundation } from './foundation'
import { OutputDevice } from './output-device'
import { VisibleMeter } from './visible-meter'
import styles from './styles/limiter-device.css'
import gauge from './styles/limiter-gauge.css'

const floor = -48, top = 18
const percent = (value: number) => 100 * (value - floor) / (top - floor)
const marks = [-48, -36, -24, -12, 0, 12]

// Meter refresh is isolated from the editor. No new data is requested
// while this display is out of view, stopped or bypassed.
class LimiterGauge extends LitElement {
  static override properties = {
    audio: { attribute: false }, enabled: { type: Boolean }, ceiling: { type: Number },
  }
  static override styles = [...foundation, gauge]
  declare audio?: FallsAudio
  declare enabled: boolean
  declare ceiling: number

  constructor() {
    super()
    new VisibleMeter(this, 48, () => this.enabled && !!this.audio)
  }
  private peak(name: string, label: string, level = 0) {
    const db = Math.min(top, Math.max(floor, 20 * Math.log10(level)))
    const text = db <= floor ? '−∞' : db.toFixed(1)
    return html`<div class="row">
      <span>${name}</span>
      <div role="meter" aria-label=${label} aria-valuemin=${floor} aria-valuemax=${top}
        aria-valuenow=${db.toFixed(1)} aria-valuetext=${`${text} dBFS`}
        class="bar" style=${`--value:${percent(db)}%`}><i></i></div>
      <span>${text}</span>
    </div>`
  }
  protected override render() {
    const meter = this.enabled ? this.audio?.limiter : undefined
    const active = meter?.state === 'active'
    const status = !this.enabled ? 'Bypassed' : !meter ? 'Playback stopped'
      : meter.state === 'loading' ? 'Starting'
      : meter.state === 'unavailable' ? 'AudioWorklet unavailable · bypassed'
      : meter.input < 0.00001 ? 'No input' : 'Stereo linked'
    const reduction = active ? meter.reduction : 0
    return html`
      <div class="reduction">
        <div>
          <span>Gain reduction</span>
          <strong>${reduction.toFixed(1)} <small>dB</small></strong>
        </div>
        <span>${status}</span>
      </div>
      <div role="meter" aria-label="Limiter gain reduction" aria-valuemin="0" aria-valuemax="60"
        aria-valuenow=${Math.min(60, reduction).toFixed(1)} aria-valuetext=${`${reduction.toFixed(1)} dB`}
        data-tip="Peak attenuation in both channels. The first few dB occupy more of the scale."
        class="bar amount" style=${`--value:${100 * Math.log1p(Math.min(60, reduction)) / Math.log(61)}%`}></div>
      <div class="peaks" style=${`--ceiling:${percent(this.ceiling)}%`}
        data-tip="Input after gain, then each output channel in dBFS. The amber line marks the ceiling.">
        <div class="row scale">
          <span>dBFS</span>
          <div>${marks.map(v => html`<b style=${`left:${percent(v)}%`}>${v > 0 ? `+${v}` : v}</b>`)}</div>
        </div>
        ${this.peak('Input', 'Limiter driven input', meter?.input)}
        ${this.peak('L out', 'Limiter left output', meter?.left)}
        ${this.peak('R out', 'Limiter right output', meter?.right)}
      </div>
    `
  }
}
customElements.define('limiter-gauge', LimiterGauge)

export class LimiterDevice extends OutputDevice {
  static override styles = [...super.styles, styles]
  protected override render() {
    const s = this.settings
    const on = s.audioLimiterBypass < 0.5
    return html`
      <device-strip label="Limiter" subject="Master limiter" field="audioLimiterBypass"
        .enabled=${on} .hint=${limiter.advice.audioLimiterBypass}
        .settings=${this.base ?? s} .recipes=${limiterPresets}
        @power-change=${(e: CustomEvent<boolean>) => this.tune({ audioLimiterBypass: +!e.detail })}>
        <div slot="modulation">${this.routing('audioLimiterBypass', 'Limiter bypass')}</div>
        <small class="scope">Linked sample peaks after Glue. The fixed output guard stays on during bypass.</small>
      </device-strip>
      <section class="chassis" aria-label="Master stereo limiter">
        <limiter-gauge class="screen" .enabled=${on} .audio=${this.running ? this.audio : undefined}
          .ceiling=${s.audioLimiterCeiling}></limiter-gauge>
        <div class="bank">
          ${this.dial('audioLimiterGain', 'Input gain')}
          ${this.dial('audioLimiterCeiling', 'Ceiling')}
          ${this.dial('audioLimiterRelease', 'Release')}
        </div>
      </section>
    `
  }
}
customElements.define('limiter-device', LimiterDevice)
