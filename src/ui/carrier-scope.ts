import { html, LitElement, svg } from 'lit'
import { carrierDepth, type Carrier } from '../sim/carrier'
import type { MeterReader } from '../sim/mixer'
import { VisibleMeter } from './visible-meter'
import styles from './styles/carrier-scope.css'

// Seven nested loops echo the seven folds of the original scene. Keep the
// intricate paths fixed. Only the two group transforms move during playback.
const petals = Array.from({ length: 7 }, (_, i) => svg`<use href="#petal" transform=${`rotate(${i * 360 / 7})`} />`)
const loops = Array.from({ length: 12 }, (_, i) => {
  const w = 18 + i * 1.9
  const h = 96 - i * 4
  const k = 72 - i * 2
  return `M0 8 C-${w} -30 -${w} -${k} 0 -${h} C${w} -${k} ${w} -30 0 8Z`
}).join('')
const ticks = Array.from({ length: 120 }, (_, i) => {
  const angle = i * Math.PI / 60
  const x = Math.sin(angle), y = Math.cos(angle)
  const r = i % 10 === 0 ? 97 : 100
  return `M${x * r} ${y * r}L${x * 102} ${y * 102}`
}).join('')
const engraving = svg`
  <defs>
    <path id="petal" d=${loops}/>
    <g id="rose">${petals}</g>
    <radialGradient id="sun">
      <stop stop-color="#ffffde"/>
      <stop offset=".14" stop-color="#ffeeb4"/>
      <stop offset=".4" stop-color="#e1a060" stop-opacity=".52"/>
      <stop offset="1" stop-color="#cb6a37" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <g class="scale">
    <circle r="104"/><circle r="98" stroke-dasharray="1 4"/>
    <circle r="79" stroke-dasharray="2 4"/>
    <path d=${ticks}/>
    <path d="M-111 0H111M0 -107V107" opacity=".6"/>
    <path d="M0 -113l3 5-3 4-3-4ZM0 113l3-5-3-4-3 4Z" fill="currentColor"/>
  </g>`

const beatPeriod = (hz: number) => !hz ? 'Unison' : hz > 1 ? `${Math.round(1000 / hz)} ms` : `${Number((1 / hz).toFixed(2))} s`
const db = (peak: number) => Math.max(-60, Math.min(6, 20 * Math.log10(peak)))

function meter(side: number, peak: number) {
  const level = db(peak)
  const ear = side < 0 ? 'Left' : 'Right'
  return svg`<g transform=${`scale(${side} 1)`} role="meter" aria-label=${`${ear} dry peak`}
      aria-valuemin="-60" aria-valuemax="6" aria-valuenow=${level.toFixed(1)}
      aria-valuetext=${level <= -60 ? 'Silent' : `${level.toFixed(1)} dBFS`}>
    <path class="rail" d="M68 86A110 110 0 0 0 68 -86"/>
    <path class="peak" d="M68 86A110 110 0 0 0 68 -86"
      pathLength="66" stroke-dasharray=${`${level + 60} 66`} />
  </g>`
}

const scopeTip = 'The flowers preview the beat up to two cycles per second. Spread separates them. Overtone adds inner loops. The arcs measure dry left and right peaks before Master.'
const pairTip = 'Target frequencies before glide and sweep. The beat period is the time for the two tones to line up again. Lower Spread to hear their pulses together.'

/** Animation is a preview of the beat and sweep rates, never an audio
 * clock. Only the outer meters use measured samples from the Carrier bus. */
class CarrierScope extends LitElement {
  static override properties = {
    pair: { attribute: false }, status: {}, reader: { attribute: false },
  }
  static override styles = styles
  declare pair: Carrier
  declare status: string
  declare reader?: MeterReader
  private readonly motion = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly redraw = () => this.requestUpdate()
  private readonly meter = new VisibleMeter(this, 50, () => !this.status && !!this.reader && !this.motion.matches, () => this.tick())
  private peaks: ReturnType<MeterReader> | undefined
  private last = 0
  private beat = 0
  private sweep = 0

  override connectedCallback() {
    super.connectedCallback()
    this.motion.addEventListener('change', this.redraw)
  }

  override disconnectedCallback() {
    this.motion.removeEventListener('change', this.redraw)
    this.peaks = undefined
    super.disconnectedCallback()
  }

  // Only read the analyser on the meter's own timer. Modulation can
  // replace the panel settings much more often than its 20 Hz cadence.
  private tick() {
    const now = performance.now()
    const dt = this.last && now - this.last < 200 ? (now - this.last) / 1000 : 0
    this.last = now
    this.peaks = this.reader?.('Carrier')
    const offset = this.pair.audioCarrierOffset
    // Keep fast detunings legible without high-rate flashes.
    this.beat = offset ? (this.beat + dt * Math.min(2, offset)) % 1 : 0
    this.sweep = (this.sweep + dt / this.pair.audioCarrierCycle) % 1
    this.requestUpdate()
  }

  protected override render() {
    const s = this.pair
    const { audioCarrierHz: hz, audioCarrierOffset: offset } = s
    const peaks = this.meter.shown && !this.status && !this.motion.matches ? this.peaks : undefined
    const { centre, amount } = carrierDepth(s.audioCarrierSweep)
    const pitch = peaks ? centre + amount * Math.sin(this.sweep * 2 * Math.PI) : 1
    const radius = .8 + Math.log2(pitch) * .07
    const blend = s.audioCarrierBlend / 100
    const angle = Math.log2(hz / 55) * 360 / 7
    const turn = peaks ? this.beat * 360 / 7 : Math.sqrt(offset / 32) * 360 / 7
    const state = this.status || (this.motion.matches ? 'Reduced motion'
      : !peaks ? 'Preview' : Math.max(...peaks) < .001 ? 'Dry below −60 dB' : 'Dry peaks')
    return html`
      <div class="pair" data-tip=${pairTip}>
        <span class="first">Tone I<b>${hz.toFixed(1)} <i>Hz</i></b></span>
        <span>Beat<b>${beatPeriod(offset)}</b></span>
        <span class="second">Tone II<b>${(hz + offset).toFixed(1)} <i>Hz</i></b></span>
      </div>
      <svg viewBox="-128 -116 256 232" role="group" aria-label="Two-tone preview and dry peaks"
        aria-description=${scopeTip} data-tip=${scopeTip}>
        ${engraving}
        ${[-1, 1].map((side, i) => svg`
          <g class=${i ? 'second' : 'first'}>
            <g class="flower" transform=${`translate(${side * s.audioCarrierWidth * .17} 0) scale(${radius}) rotate(${angle + (i ? 180 / 7 + turn : 0)})`}>
              <use href="#rose"/>
              <use href="#rose" opacity=${blend} transform=${`rotate(${180 / 7}) scale(${.65 - blend * .24})`}/>
            </g>
            ${meter(side, peaks?.[i] ?? 0)}
          </g>`)}
        <circle r="20" fill="url(#sun)"/>
        <path class="star" d="M0 -18Q1 -1 15 0Q1 1 0 18Q-1 1 -15 0Q-1-1 0 -18"/>
      </svg>
      <div class="status"><span class="first">L</span><b>${state}</b><span class="second">R</span></div>
    `
  }
}
customElements.define('carrier-scope', CarrierScope)
