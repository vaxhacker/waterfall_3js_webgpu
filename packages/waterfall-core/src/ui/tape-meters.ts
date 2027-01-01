import { cassettePicture } from '@waterfallsim/studio/ui/cassette-picture'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { html, LitElement, svg } from 'lit'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'
import type { TapeId } from '@waterfallsim/studio/scene/tape-design'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { needleScale } from '@waterfallsim/studio/ui/needle-gauge'
import styles from './styles/tape-meters.css'

const scale = needleScale({
  width: 220, height: 105, pivot: 127, radius: 96, signed: true,
  marks: [-30, -20, -15, -10, -7, -5, -3, 0, 2, 4, 6], warning: [0, 6],
  // Fourth root of power stretches the quiet end. Upright at about −3.98 VU.
  angle: value => -.92 + 1.84 * ((10 ** ((value - 6) / 40) - .126) / .874),
})
// Power is amplitude squared. 10 log₁₀(power) = 20 log₁₀(RMS).
// At the original setting of −18 dB, power 10^−1.8 reads 0 VU.
const db = (power: number, reference: number) => power > 0 && Number.isFinite(power)
  ? Math.max(-30, Math.min(6, -reference + 10 * Math.log10(power))) : -30

// The scale expands the last few dB. Read both channels and the printed
// ruler against these same 24 thresholds. A silent input lights no segments.
const thresholds = [-30, -26, -23, -20, -18, -16, -14, -12, -10, -9, -8, -7,
  -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4.5, 6]
const numerals = [-30, -20, -10, -5, 0, 3, 6]
const signed = (n: number) => (n > 0 ? '+' : '') + n
const ruler = html`<div class="ruler" aria-hidden="true">
  ${thresholds.map(n => html`<span ?data-hot=${n > 0}>${numerals.includes(n) ? signed(n) : ''}</span>`)}
</div>`

// Seven narrow phosphor strokes make one digit. Cache the symbols so
// fast meter updates only exchange the changed digits.
const strokes = ['M1 0H7', 'M8 1V6', 'M8 8V13', 'M7 14H1', 'M0 13V8', 'M0 6V1', 'M1 7H7']
const glyphs = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg']
const digits = glyphs.map(glyph => svg`<path d=${strokes.filter((_, i) => glyph.includes('abcdefg'.charAt(i))).join('')}/>`)
function display(value: number) {
  const silent = value <= -30
  const tenths = Math.round(Math.abs(value) * 10)
  const bars = silent ? svg`<path d="M11 7H17 M22 7H28 M36 7H42"/>`
    : svg`<path d=${value < 0 ? 'M0 7H6' : 'M0 7H6 M3 4V10'}/>
      <g transform="translate(10)">${tenths >= 100 ? digits[Math.floor(tenths/100)] : ''}</g>
      <g transform="translate(21)">${digits[Math.floor(tenths/10)%10]}</g>
      <path d="M31 14h2"/><g transform="translate(35)">${digits[tenths%10]}</g>`
  return html`<svg viewBox="-1 -1 46 16" class="digits" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5">${bars}</svg>`
}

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
    input: { state: true }, needles: { state: true }, stock: {type:Number}, pack: {type:Number}, eq: {type:Number},
  }
  static override styles = [...foundation, styles]
  declare reference: number
  declare lane: TapeId
  declare pre: number
  declare post: number
  declare speed: number
  declare stock: number
  declare pack: number
  declare eq: number
  declare running: boolean
  declare status: string
  declare reader?: FallsAudio['tapeMeter']
  declare private input: boolean
  declare private needles: boolean
  private readonly meter = new VisibleMeter(this,42,()=>this.running && !this.status && !!this.reader)

  private face(ear: string, power: number, peak: number) {
    const value = db(power, this.reference ?? -18)
    const label = ear + ' tape ' + (this.input ? 'input' : 'output')
    const reading = value > -30 ? (value > 0 ? '+' : '') + value.toFixed(1) : '−∞'
    if (!this.needles) {
      // The deck reports averaged power on both taps and a decaying sample
      // peak only on output. The separate red lamp always means full scale.
      const count = value <= -30 ? 0 : thresholds.findLastIndex(t => value >= t) + 1
      return html`<div class="channel" role="meter" aria-label=${label} aria-valuemin="-30" aria-valuemax="6"
        aria-valuenow=${value.toFixed(1)} aria-valuetext=${reading + ' VU' + (peak >= 1 ? ', full scale peak' : '')}
        data-tip="Average power. The red peak lamp lights at full scale on output.">
        ${display(value)}<b>${ear[0]}</b>
        <div class="segments" aria-hidden="true">${thresholds.map((n,i) =>
          html`<i ?data-lit=${i < count} ?data-hot=${n > 0}></i>`)}</div>
        <i class="peak" ?data-lit=${peak >= 1}></i>
      </div>`
    }
    return html`<needle-gauge class="face" .scale=${scale} .value=${value} .label=${label}
      .text=${reading + ' VU'} .lamp=${peak >= 1} caption="VU" .detail=${ear.toUpperCase()}
      data-tip="Average power at the tape head. Zero equals ${this.reference ?? -18} dBFS RMS. The red lamp indicates a peak at full scale."></needle-gauge>`
  }

  protected override render() {
    const m = this.meter.shown && this.running && !this.status ? this.reader?.(this.lane) : undefined
    const live = m?.state === 'active'
    const message = this.status || (!this.running ? 'Audio off'
      : m?.state === 'loading' ? 'Starting'
      : m?.state === 'unavailable' ? 'AudioWorklet unavailable · dry'
      : !m ? 'Waiting for signal'
      : 'Pitch ' + (m.cents > 0 ? '+' : '') + m.cents.toFixed(1) + ' ct')
    const compact = this.stock >= 0
    return html`<div class="metering" ?data-compact=${compact} ?data-on=${live} style=${'--cycle:' + 16 / this.speed + 's'}>
      ${compact ? html`<div class="door">${cassettePicture(this.stock, m?.winding ?? this.pack, this.speed, this.eq)}</div>`
        : html`${reel('l')}${valve('PRE', this.pre)}`}
      <div class="glass-pair" ?data-fl=${!this.needles}>
        ${this.needles ? '' : html`<div class="register" aria-hidden="true"><span>${this.input ? 'INPUT' : 'OUTPUT'}</span>
          <span>LEVEL · VU</span><span>${this.input ? '' : 'PEAK'}</span></div>`}
        ${this.face('Left', (this.input ? m?.inputL : m?.outputL) ?? 0, this.input ? 0 : m?.peakL ?? 0)}
        ${this.needles ? '' : ruler}
        ${this.face('Right', (this.input ? m?.inputR : m?.outputR) ?? 0, this.input ? 0 : m?.peakR ?? 0)}
      </div>
      ${compact ? '' : html`${valve('POST', this.post)}${reel('r')}`}
    </div>
    <div class="scale">
      <button type="button" aria-pressed=${!!this.input} aria-label="Meter tape input"
        aria-description="Switch the meters between the tape input and output before the return fader."
        @click=${() => { this.input = !this.input }}>${this.input ? 'VU · In' : 'VU · Out'}</button>
      <button type="button" aria-label="Use needle meters" aria-pressed=${!!this.needles}
        aria-description="Switch between segmented and needle meters. This changes only the display."
        @click=${() => { this.needles = !this.needles }}>Needles</button>
      <span>0 VU = ${this.reference ?? -18} dBFS RMS</span>
      <output>${message}</output>
    </div>`
  }
}
customElements.define('tape-meters', TapeMeters)
