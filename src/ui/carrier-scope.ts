import { html, LitElement, svg } from 'lit'
import { carrierDepth, type Carrier } from '../sim/carrier'
import type { MeterReader } from '../sim/mixer'
import { optics, sector } from './carrier-optics'
import { position } from './carrier-tuning'
import { VisibleMeter } from './visible-meter'
import styles from './styles/carrier-scope.css'

const beatPeriod = (hz: number) => !hz ? 'Unison' : hz > 1 ? `${Math.round(1000 / hz)} ms` : `${Number((1 / hz).toFixed(2))} s`
const db = (peak: number) => Math.max(-60, Math.min(6, 20 * Math.log10(peak)))

const ticks = Array.from({ length: 12 }, (_, i) => svg`<path transform=${`rotate(${51.6 - 103.2 * i / 11})`}
  d=${i === 10 ? 'M114 0h7' : 'M114 0h3'}/>`)

function meter(side: number, peak: number) {
  const level = db(peak)
  const ear = side < 0 ? 'Left' : 'Right'
  return svg`<g transform=${`scale(${side} 1)`} role="meter" aria-label=${`${ear} dry peak`}
      aria-valuemin="-60" aria-valuemax="6" aria-valuenow=${level.toFixed(1)}
      aria-valuetext=${level <= -60 ? 'Silent' : `${level.toFixed(1)} dBFS`}>
    <g stroke="currentColor" opacity=".7">${ticks}</g>
    <path class="rail" d="M68 86A110 110 0 0 0 68 -86"/>
    <path class="peak" d="M68 86A110 110 0 0 0 68 -86"
      pathLength="66" stroke-dasharray=${`${level + 60} 66`} />
  </g>`
}

const scopeTip = 'The petals follow Pitch and Glide. Spread separates them. Overtone adds inner loops. Beat rotation is limited to two cycles per second. The arcs measure left and right dry peaks before Master.'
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
  private pitch = 0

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
    const { audioCarrierOffset: offset, audioCarrierHz: target, audioCarrierGlide: glide } = this.pair
    // Echo the source's pitch smoothing on visible edits. Reopening the
    // window starts at the current target, without simulating a new attack.
    this.pitch = dt && glide ? target + (this.pitch - target) * Math.exp(-dt * 4.6 / glide) : target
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
    const sweep = peaks ? centre + amount * Math.sin(this.sweep * 2 * Math.PI) : 1
    const radius = .89 + Math.log2(sweep) * .065
    const blend = s.audioCarrierBlend / 100
    const angle = (position(peaks ? this.pitch : hz) - .5) * sector * .88
    const turn = (peaks ? this.beat : Math.sqrt(offset / 32) * .78) * sector
    const energy = peaks ? (db(Math.max(...peaks)) + 60) / 66 : 0
    const state = this.status || (this.motion.matches ? 'Reduced motion'
      : !peaks ? 'Preview' : Math.max(...peaks) < .001 ? 'Dry below −60 dB' : 'Dry · dBFS')
    return html`
      <div class="pair" data-tip=${pairTip}>
        <span class="first">Tone I<b>${hz.toFixed(1)} <i>Hz</i></b></span>
        <span>Beat<b>${beatPeriod(offset)}</b></span>
        <span class="second">Tone II<b>${(hz + offset).toFixed(1)} <i>Hz</i></b></span>
      </div>
      <svg viewBox="-128 -116 256 232" role="group" aria-label="Two-tone preview and dry peaks"
        aria-description=${scopeTip} data-tip=${scopeTip}>
        ${optics}
        ${[-1, 1].map((side, i) => svg`
          <g class=${i ? 'second' : 'first'}>
            <g class="flower" stroke=${i ? 'url(#flame)' : 'url(#prism)'}
              transform=${`translate(${side * s.audioCarrierWidth * .105} 0) scale(${radius}) rotate(${angle + (i ? sector / 2 + turn : 0)})`}>
              <use href="#flower"/>
              <use class="harmonics" href="#overtone" opacity=${blend}
                transform=${`rotate(${sector / 2}) scale(${.48 + blend * .32})`}/>
            </g>
            ${meter(side, peaks?.[i] ?? 0)}
          </g>`)}
        <circle r="23" fill="#130926" stroke="none" opacity=".75"/>
        <use href="#corona" transform=${`rotate(${angle - turn})`}/>
        <circle r=${29 + energy * 16} fill="url(#heart)" stroke="none"/>
        <path class="star" d="M0 -13Q1 -1 15 0Q1 1 0 13Q-1 1 -15 0Q-1-1 0 -13"/>
      </svg>
      <div class="status">
        <span class="first">L ${peaks ? db(peaks[0]).toFixed(1) : ''}</span>
        <b>${state}</b>
        <span class="second">${peaks ? db(peaks[1]).toFixed(1) : ''} R</span>
      </div>
    `
  }
}
customElements.define('carrier-scope', CarrierScope)
