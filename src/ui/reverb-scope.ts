import { html, LitElement, nothing, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import type { AreaResponse } from '../sim/environmental-acoustics'
import { delayTimes } from '../sim/reverb'
import { rooms, type ReverbSettings } from '../sim/reverb-design'
import { profiles } from './reverb-profiles'
import { VisibleMeter } from './visible-meter'
import style from './styles/reverb-scope.css'

type Timing = ReverbSettings & { audioTempo: number }
const ms = (seconds: number) => `${Math.round(seconds * 1000)} ms`
const duration = (seconds: number) => seconds < 1 ? ms(seconds) : `${Number(seconds.toFixed(2))} s`

// One fixed silhouette per room. Size, delay and the scale only transform its
// coordinates. Clip a stretched recording at the memory cap in resize().
const silhouettes = profiles.map(({ db, seconds }) => ({
  seconds,
  bars: db.map((loss, i) => `M${i} 60V${loss}`).join(''),
  outline: `M0 60${db.map((loss) => `V${loss}h1`).join('')}V60`,
  bins: db.length,
}))

function preview(s: Timing, delay: number, area?: AreaResponse) {
  const index = Math.round(s.audioRoom)
  const ir = silhouettes[index]
  if (!ir) return html`<span>Impulse preview unavailable</span>`
  const stretch = ir.seconds * Math.round(s.audioSize) / 100
  // At 200% an 8 s response spans 16 s. Clipping that drawing at 12 s keeps a
  // feature originally at 4 s at the correct 8 s mark.
  const length = Math.min(stretch, Math.max(12, ir.seconds))
  const mix = s.audioArea / 100
  const taps = area?.taps.filter((tap) => tap.gain > 0) ?? []
  const tail = Math.max(s.audioTail, mix * (area?.decay ?? 0))
  const end = delay + Math.max(0.1, mix === 1 ? 0 : length, tail, ...taps.map((tap) => tap.delay))
  const scale = end <= 0.5 ? 0.01 : end <= 4 ? 0.05 : end <= 12 ? 0.25 : 1
  // Round a quarter of the end time up to a multiple of scale. A 3.1 s end lands
  // at x = 387.5 on four 100-unit divisions of .8 s each.
  const step = Math.ceil(end / (4 * scale)) * scale
  const x = (time: number) => 100 * time / step
  const start = x(delay)
  // A straight 60 dB drop corresponds to amplitude 10^(−3t/tail) after the delay.
  // Halfway down the guide the amplitude is about .0316 of the start.
  const guide = `M${start} 0L${x(delay + tail)} 60`
  const name = mix === 1 ? 'Scene' : rooms[index]?.name ?? 'Impulse'
  const readout = mix === 1
    ? area ? `${taps.length} paths` : 'waiting'
    : duration(length) + (length < stretch ? ' cap' : '')
  return html`
    <header>
      <span class="impulse">${mix === 1 ? 'Scene' : 'Impulse'} <b>${readout}</b></span>
      <span class="extension">Tail <b>${tail ? duration(tail) : 'Off'}</b></span>
    </header>
    <div class="plot">
      <svg viewBox="0 0 400 60" preserveAspectRatio="none" role="img"
        aria-label=${`Reverb preview · ${name}, ${readout}. Tail ${duration(tail)}.`}
        aria-description="Relative energy over time from the first pre-delay. Spikes mark scene reflections. The dashed guide falls by 60 dB over the nominal decay.">
        <defs>
          <clipPath id="window"><rect width=${x(delay + length)} height="60"/></clipPath>
          <linearGradient id="shade" class="impulse" x2="0" y2="1">
            <stop stop-color="currentColor" stop-opacity=".5"/>
            <stop offset="1" stop-color="currentColor" stop-opacity=".08"/>
          </linearGradient>
        </defs>
        ${mix < 1 ? svg`<g class="impulse" clip-path="url(#window)" opacity=${1 - mix * 0.75}>
          <g transform=${`translate(${start} 0) scale(${x(stretch) / ir.bins} 1)`}>
            <path class="bars" d=${ir.bars}/>
            <path class="outline" d=${ir.outline}/>
          </g>
        </g>` : nothing}
        ${taps.map((tap) => svg`<path class="reflection"
          d=${`M${x(delay + tap.delay)} 60V${Math.min(60, -20 * Math.log10(tap.gain))}`}/>`)}
        ${tail ? svg`<g class="extension">
          <path class="fill" d=${`${guide}H${start}Z`}/>
          <path class="guide" d=${guide}/>
        </g>` : nothing}
      </svg>
    </div>
    <div class="scale">
      ${[0, 1, 2, 3, 4].map((i) => html`<span>${Number((i * step).toFixed(2))}${i === 4 ? ' s' : ''}</span>`)}
    </div>
  `
}

/** Opening a settings preview never requests audio or decodes a file.
 * Only the scene path overlay follows the camera between settings edits. */
class ReverbScope extends LitElement {
  static override properties = {
    settings: { attribute: false },
    local: { type: Boolean },
    readArea: { attribute: false },
  }
  static override styles = style
  declare local?: boolean
  declare settings: Timing
  declare readArea?: (local?: Timing) => AreaResponse | undefined

  constructor() {
    super()
    new VisibleMeter(this, 120, () => this.settings.audioArea > 0 && !!this.readArea)
  }

  protected override render() {
    const s = this.settings
    const [left, right] = delayTimes(s)
    const start = Math.min(left, right)
    const area = s.audioArea ? this.readArea?.(this.local ? s : undefined) : undefined
    return html`
      ${guard([s.audioRoom, s.audioSize, start, s.audioTail, s.audioArea, area], () =>
        preview(s, start, area))}
      <footer>
        <span>Pre-delay</span>
        <span>L <b>${ms(left)}</b></span>
        <span>R <b>${ms(right)}</b></span>
      </footer>
    `
  }
}
customElements.define('reverb-scope', ReverbScope)
