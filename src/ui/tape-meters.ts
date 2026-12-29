import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { html, LitElement, svg } from 'lit'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'
import type { TapeId } from '@waterfallsim/studio/scene/tape-design'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import styles from './styles/tape-meters.css'

// Calibrate a pair of moving-coil faces from the kernel's smoothed power.
// The scale is expanded at low levels to make a quiet return readable.
function tip(value: number, radius = 96) {
  // 10^((value−6)/40) is a square root in amplitude, or a fourth root in power. It
  // spans about .126 to 1 from −30 to +6. Removing .126 and dividing by the
  // remaining .874 maps it onto the arc. The upright needle is about −3.98 VU.
  const arc = -0.92 + 1.84 * ((10 ** ((value - 6) / 40) - 0.126) / 0.874)
  return [110 + radius * Math.sin(arc), 127 - radius * Math.cos(arc)] as const
}
const arc = (from: number, to: number) => `M${tip(from)} A96 96 0 0 1 ${tip(to)}`
const marks = [-30, -20, -15, -10, -7, -5, -3, 0, 2, 4, 6].map((n) => {
  const [x, y] = tip(n, 108)
  return svg`<g class=${n >= 0 ? 'red' : ''}>
    <path d=${`M${tip(n)}L${tip(n, 87)}`} />
    <text x=${x} y=${y + 3}>${n > 0 ? '+' + n : n}</text>
  </g>`
})
const ticks = Array.from({ length: 27 }, (_, j) => `M${tip(j - 20)}L${tip(j - 20, 92)}`).join('')
// Power is amplitude squared. 10 log₁₀(power) = 20 log₁₀(RMS).
// At the original setting of −18 dB, power 10^−1.8 reads 0 VU.
const db = (power: number, reference: number) => Math.max(-30, Math.min(6, -reference + 10 * Math.log10(power)))

// Each flange is machined from a single disk with three windows. The
// concentric wraps stay under it. Motion follows IPS only while listening.
const holes = [0, 120, 240].map((angle) => svg`<path
  transform=${'rotate(' + angle + ')'} d="M-26 -39Q-31 -34 -26 -29L-14 -16Q0 -20 14 -16L26 -29Q31 -34 26 -39Q0 -55 -26 -39Z"/>`)
const wraps = Array.from({ length: 10 }, (_, i) => svg`<circle r=${21 + i * 1.86}/>`)
function reel(side: 'l' | 'r') {
  return html`<svg viewBox="-60 -60 120 120" class="reel ${side}" aria-hidden="true">
    <defs>
      <mask id=${side}>
        <circle r="57" fill="white"/>
        <g fill="black">${holes}</g>
      </mask>
      <linearGradient id=${'machined-' + side} x1=".1" y1="0" x2=".8" y2="1">
        <stop stop-color="#d4d6ce"/><stop offset=".4" stop-color="#666f75"/>
        <stop offset=".53" stop-color="#aeb9b9"/><stop offset="1" stop-color="#343b3f"/>
      </linearGradient>
    </defs>
    <circle r="58" fill="#111518" stroke="#feedc244"/>
    <circle r=${side === 'l' ? 45 : 39} fill="#472f25" stroke="#84503b"/>
    <g stroke="#bd906230" stroke-width=".6" fill="none">${wraps}</g>
    <g class="spin">
      <circle r="57" fill=${'url(#machined-' + side + ')'} mask=${'url(#' + side + ')'}/>
      <g stroke="#0e171b77" stroke-width="1.25" fill="none">${holes}<circle r="53"/><circle r="19"/></g>
      <circle r="49" fill="none" stroke="#ffffff33"/>
      <circle r="55" fill="none" stroke="#ffffff63"/>
      <circle r="15" fill="#1b2026" stroke="#c2c4bd" stroke-width="2"/>
      <path stroke="#b6b9b8" stroke-width="5" d="M0 -12V0L10 6M0 0L-10 6"/>
      <circle r="4" fill="#191e1c"/>
    </g>
  </svg>`
}

function valve(position: string, drive: number) {
  return html`<div class="valve" aria-hidden="true" style=${'--heat:' + (drive ? 0.47 + drive / 46 : 0.05)}>
    <span><i></i></span><b>${position}</b>
  </div>`
}

export class TapeMeters extends LitElement {
  static override properties = {
    reference: { type: Number }, lane: {}, speed: { type: Number }, pre: { type: Number }, post: { type: Number },
    reader: { attribute: false }, running: { type: Boolean }, status: {},
    input: { state: true },
  }
  static override styles = [...foundation, styles]
  declare reference: number
  declare lane: TapeId
  declare pre: number
  declare post: number
  declare speed: number
  declare running: boolean
  declare status: string
  declare reader?: FallsAudio['tapeMeter']
  declare private input: boolean
  private readonly meter = new VisibleMeter(this,42,()=>this.running && !this.status && !!this.reader)

  private face(ear: string, power: number, peak: number) {
    const value = db(power, this.reference ?? -18)
    const label = ear + ' tape ' + (this.input ? 'input' : 'output')
    const reading = value > -30 ? (value > 0 ? '+' : '') + value.toFixed(1) : '−∞'
    return html`<div class="face">
      <svg viewBox="0 0 220 105" role="meter" aria-label=${label}
        aria-valuemin="-30" aria-valuemax="6" aria-valuenow=${value.toFixed(1)} aria-valuetext=${reading + ' VU'}
        data-tip="Average power at the tape head. Zero equals ${this.reference ?? -18} dBFS RMS. The red lamp indicates a peak at full scale.">
        <path d=${arc(-30, 0)}/><path class="red" d=${arc(0, 6)} stroke-width="4"/>
        <path d=${ticks}/>${marks}
        <text class="unit" x="110" y="71">VU</text>
        <text class="ear" x="110" y="85">${ear.toUpperCase()}</text>
        <path class="needle" d=${'M110 127L' + tip(value, 99)}/>
        <circle cx="110" cy="121" r="26" fill="#211c1c"/>
        <circle class=${peak >= 1 ? 'hot' : 'lamp'} cx="202" cy="88" r="5"/>
      </svg>
    </div>`
  }

  protected override render() {
    const m = this.meter.shown && this.running && !this.status ? this.reader?.(this.lane) : undefined
    const live = m?.state === 'active'
    const message = this.status || (!this.running ? 'Audio off'
      : m?.state === 'loading' ? 'Starting'
      : m?.state === 'unavailable' ? 'AudioWorklet unavailable · dry'
      : !m ? 'Waiting for signal'
      : 'Pitch ' + (m.cents > 0 ? '+' : '') + m.cents.toFixed(1) + ' ct')
    return html`<div class="metering" ?data-on=${live} style=${'--cycle:' + 16 / this.speed + 's'}>
      ${reel('l')}${valve('PRE', this.pre)}
      <div class="glass-pair">
        ${this.face('Left', (this.input ? m?.inputL : m?.outputL) ?? 0, this.input ? 0 : m?.peakL ?? 0)}
        ${this.face('Right', (this.input ? m?.inputR : m?.outputR) ?? 0, this.input ? 0 : m?.peakR ?? 0)}
      </div>
      ${valve('POST', this.post)}${reel('r')}
    </div>
    <div class="scale">
      <button type="button" aria-pressed=${!!this.input} aria-label="Meter tape input"
        aria-description="Switch the needles between the tape input and output before the return fader."
        @click=${() => { this.input = !this.input }}>${this.input ? 'VU · In' : 'VU · Out'}</button>
      <span>0 VU = ${this.reference ?? -18} dBFS RMS</span>
      <output>${message}</output>
    </div>`
  }
}
customElements.define('tape-meters', TapeMeters)
