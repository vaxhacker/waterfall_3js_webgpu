import { LitElement, html } from 'lit'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { needleScale } from '@waterfallsim/studio/ui/needle-gauge'
import '@waterfallsim/studio/ui/peak-bank'
import styles from './styles/limiter-gauge.css'

// An off-scale pivot keeps the needle on a shallow arc. The logarithmic
// scale reserves more travel for the first few dB of attenuation.
function dial(max: number, red: number, divisions: [number, number, ...number[]]) {
  return needleScale({
    width: 240, height: 84, pivot: 195, radius: 170,
    marks: divisions, warning: [max, red],
    angle: db => .64 * (1 - 2 * Math.log1p(db) / Math.log1p(max)),
  })
}
const scale = dial(24, 12, [24, 17, 12, 9, 6, 4, 3, 2, 1, 0])

// No interval runs when the limiter is folded, bypassed or stopped.
class LimiterGauge extends LitElement {
  static override properties = {
    audio: { attribute: false }, enabled: { type: Boolean }, ceiling: { type: Number }, factor: { type: Number },
    pre: { type: Boolean }, studio: { type: Boolean },
  }
  static override styles = [...foundation, styles]
  declare audio?: Pick<FallsAudio, 'limiter'>
  declare enabled: boolean
  declare ceiling: number
  declare factor: number
  declare pre: boolean
  declare studio: boolean
  constructor() {
    super()
    new VisibleMeter(this, 48, () => this.enabled && !!this.audio)
  }

  protected override render() {
    const meter = this.enabled ? this.audio?.limiter : undefined
    const active = meter?.state === 'active'
    const status = !this.enabled ? 'Bypassed' : !meter ? 'Playback stopped'
      : meter.state === 'loading' ? 'Starting'
      : meter.state === 'unavailable' ? 'AudioWorklet unavailable · bypassed'
      : meter.input < 0.00001 ? 'No input' : this.studio ? 'L/R transient catch' : 'Stereo linked'
    const levels = active ? meter : undefined
    const factor = levels?.meterFactor ?? this.factor
    const unit = factor > 1 ? 'dBTP' : 'dBFS'
    const peaks = factor > 1 ? factor + '× interpolated peaks in dBTP' : 'sample peaks in dBFS'
    const reduction = levels?.reduction ?? 0
    const amount = reduction.toFixed(1) + ' dB'
    const detail = !this.studio || !levels ? 'Total peak reduction. The number includes cuts beyond 24 dB.'
      : `Leveler ${levels.levelDb.toFixed(1)} · Main ${levels.mainDb.toFixed(1)} · Catch L/R ${levels.catchLDb.toFixed(1)}/${levels.catchRDb.toFixed(1)} · TP cut ${levels.correctionDb.toFixed(1)} dB`
    return html`
      <needle-gauge class="window" ?data-enabled=${this.enabled && meter?.state !== 'unavailable'}
        .scale=${scale} .value=${reduction} label="Limiter gain reduction"
        .text=${amount} caption="GAIN REDUCTION" readout .detail=${amount} data-tip=${detail}></needle-gauge>
      <div class="status" role="status" ?data-live=${active && meter.input >= .00001}>${status}</div>
      <peak-bank .unit=${unit} .marker=${this.ceiling}
        data-tip=${`Input and stereo output ${peaks}. Amber marks the ceiling.`}
        .channels=${[
          { name: this.pre ? 'PRE' : 'IN', label: this.pre ? 'Limiter before gain' : 'Limiter driven input', level: levels?.input },
          { name: 'L', label: 'Limiter left output', level: levels?.left },
          { name: 'R', label: 'Limiter right output', level: levels?.right },
        ]}></peak-bank>
    `
  }
}
customElements.define('limiter-gauge', LimiterGauge)
