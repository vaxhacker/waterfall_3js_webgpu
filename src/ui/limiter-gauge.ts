import { LitElement, html, svg } from 'lit'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import styles from './styles/limiter-gauge.css'

const floor = -48, top = 18
const percent = (value: number) => 100 * (value - floor) / (top - floor)
const marks = [-48, -36, -24, -12, 0, 12]

// An off-scale pivot keeps the needle on a shallow arc. The logarithmic
// scale reserves more travel for the first few dB of attenuation.
function point(db: number, radius = 170) {
  // The dial runs from log(1 + 0) to log(1 + 60). Its angular midpoint solves
  // log(1 + d) = log(61)/2, or d = √61 − 1 ≈ 6.81 dB of reduction.
  const angle = .64 * (1 - 2 * Math.log1p(db) / Math.log(61))
  return [120 + radius * Math.sin(angle), 195 - radius * Math.cos(angle)] as const
}
const divisions = [60, 36, 20, 12, 8, 5, 3, 2, 1, 0]
const face = svg`
  <path class="arc" d=${`M${point(60)} A170 170 0 0 1 ${point(0)}`}/>
  <path class="heavy" d=${`M${point(60)} A170 170 0 0 1 ${point(12)}`}/>
  ${divisions.map((db, i) => {
    const [x, y] = point(db, 183)
    const next = divisions[i + 1]
    const half = next === undefined ? '' : `M${point((db + next) / 2)}L${point((db + next) / 2,166)}`
    return svg`<g class=${db >= 12 ? 'red' : 'black'}>
      <path d=${`M${point(db,172)}L${point(db,163)}${half}`}/>
      <text x=${x} y=${y+4}>${db}</text>
    </g>`
  })}
`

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
    const raw = 20 * Math.log10(level)
    const db = Math.min(top, Math.max(floor, raw))
    const text = level > 0 ? raw.toFixed(1) : '−∞'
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
    const levels = active ? meter : undefined
    const reduction = levels?.reduction ?? 0
    const reading = Math.min(60, reduction)
    return html`
      <div class="window" ?data-enabled=${this.enabled && meter?.state !== 'unavailable'}>
        <svg viewBox="0 0 240 84" role="meter" aria-label="Limiter gain reduction"
          aria-valuemin="0" aria-valuemax="60" aria-valuenow=${reading.toFixed(1)}
          aria-valuetext=${`${reduction.toFixed(1)} dB`}
          data-tip="Peak attenuation in both channels. The first few dB occupy more of the scale.">
          ${face}
          <path class="needle" d=${`M120 195 L${point(reading,174)}`}/>
          <text x="120" y="48" class="caption">GAIN REDUCTION</text>
          <rect x="80" y="55" width="80" height="24" rx="3"/>
          <text x="120" y="72" class="amount">${reduction.toFixed(1)} dB</text>
        </svg>
      </div>
      <div class="status" role="status" ?data-live=${active && meter.input >= .00001}>${status}</div>
      <div class="peaks" style=${`--ceiling:${percent(this.ceiling)}%`}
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
