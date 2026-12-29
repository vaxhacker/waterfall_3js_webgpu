import { amplitudeDb } from '../audio/decibels'
import { LitElement, html } from 'lit'
import type { FallsAudio } from '../sim/sound'
import { foundation } from './foundation'
import { VisibleMeter } from './visible-meter'
import { needleScale } from './needle-gauge'
import './level-gauge'
import styles from './styles/limiter-gauge.css'

const floor = -48, top = 18
const percent = (value: number) => 100 * (value - floor) / (top - floor)
const marks = [-48, -36, -24, -12, 0, 12]

const scale = needleScale({
  width: 240, height: 84, pivot: 195, radius: 170,
  marks: [60, 36, 20, 12, 8, 5, 3, 2, 1, 0], warning: [60, 12],
  // Off-scale pivot, with half the sweep at √61 − 1 ≈ 6.81 dB.
  angle: db => .64 * (1 - 2 * Math.log1p(db) / Math.log(61)),
})

// No interval runs when the limiter is folded, bypassed or stopped.
class LimiterGauge extends LitElement {
  static override properties = {
    audio: { attribute: false }, enabled: { type: Boolean }, ceiling: { type: Number },
  }
  static override styles = [...foundation, styles]
  declare audio?: Pick<FallsAudio, 'limiter'>
  declare enabled: boolean
  declare ceiling: number

  constructor() {
    super()
    new VisibleMeter(this, 48, () => this.enabled && !!this.audio)
  }

  private peak(name: string, label: string, level = 0) {
    // The rails stop at −48 and +18 dBFS. An input of .001 and silence both draw
    // an empty bar, but their text still distinguishes −60 dBFS from −∞.
    const raw = amplitudeDb(level)
    const db = Math.min(top, Math.max(floor, raw))
    const text = level > 0 ? raw.toFixed(1) : '−∞'
    return html`<div class="row">
      <span aria-hidden="true">${name}</span>
      <level-gauge digits="1" class="bar" .label=${label} .min=${floor} .max=${top}
        .value=${db} .marker=${this.ceiling} .text=${text + ' dBFS'}></level-gauge>
      <span aria-hidden="true">${text}</span>
    </div>`
  }

  protected override render() {
    const meter = this.enabled ? this.audio?.limiter : undefined
    const active = meter?.state === 'active'
    const status = !this.enabled ? 'Bypassed' : !meter ? 'Playback stopped'
      : meter.state === 'loading' ? 'Starting'
      : meter.state === 'unavailable' ? 'AudioWorklet unavailable · bypassed'
      : meter.input < 0.00001 ? 'No input' : 'Stereo linked'
    const levels = active ? meter : undefined
    const reduction = levels?.reduction ?? 0
    const amount = reduction.toFixed(1) + ' dB'
    return html`
      <needle-gauge class="window" ?data-enabled=${this.enabled && meter?.state !== 'unavailable'}
        .scale=${scale} .value=${reduction} label="Limiter gain reduction" .text=${amount}
        caption="GAIN REDUCTION" readout .detail=${amount}
        data-tip="Peak attenuation in both channels. The first few dB occupy more of the scale."></needle-gauge>
      <div class="status" role="status" ?data-live=${active && meter.input >= .00001}>${status}</div>
      <div class="peaks"
        data-tip="Driven input and left and right sample peaks in dBFS. The amber lines mark the ceiling.">
        <div class="row scale" aria-hidden="true">
          <span>dBFS</span>
          <div>${marks.map(v => html`<b style=${`left:${percent(v)}%`}>${v > 0 ? `+${v}` : v}</b>`)}</div>
        </div>
        ${this.peak('IN', 'Limiter driven input', levels?.input)}
        ${this.peak('L', 'Limiter left output', levels?.left)}
        ${this.peak('R', 'Limiter right output', levels?.right)}
      </div>
    `
  }
}
customElements.define('limiter-gauge', LimiterGauge)
