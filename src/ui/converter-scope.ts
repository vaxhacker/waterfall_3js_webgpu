import { amplitudeDb } from '@waterfallsim/sdk/audio/decibels'
import { html, LitElement, svg } from 'lit'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import '@waterfallsim/studio/ui/level-gauge'
import styles from './styles/converter-scope.css'

const grid = Array.from({ length: 21 }, (_, i) => 'M' + 24*i + ' 0v100').join('')
const ruler = [50, 200, 1000, 5000, 15000]
const frequency = (hz: number) => Math.min(1, Math.log10(hz / 20) / 3)

// A clearly labeled three-millisecond example when there is no audio.
// Show just the time and amplitude grids, independent of filter and mix.
function preview(rate: number, bits: number, mode: number) {
  const wave = (f: number) => 0.61 * Math.sin(4 * Math.PI * f) + 0.23 * Math.sin(10 * Math.PI * f)
  // At 44.1 kHz this window is 132.3 sample intervals wide. The 133rd hold starts
  // just before the right edge and fills the final .3 interval. Rounding count
  // would also move every earlier sample.
  const count = 0.003 * rate, scale = 2 ** (bits - 1), offset = mode === 2 ? 0.5 : 0
  let original = 'M0 50', held = 'M0 50', marks = ''
  for (let i = 1; i <= 160; i++) original += 'L' + i*3 + ' ' + (50 - 48 * wave(i/160)).toFixed(2)
  for (let i = 0; i < count; i++) {
    const sample = wave(i / count)
    // With four bits, scale is 8. A zero input draws 0 in the integer grid and
    // +1/16 in the half-step grid, halfway to the next integer level. The latter
    // has no code for exact silence.
    const step = Math.max(-scale, Math.min(scale - 1, Math.floor(sample * scale + 0.5 - offset)))
    const x = Math.round(480 * i / count)
    const y = (50 - 48 * (mode ? (step + offset) / scale : sample)).toFixed(2)
    held += 'H' + x + 'V' + y
    if (count <= 72) marks += 'M' + x + ' ' + y + 'v0.01'
  }
  return svg`<path class="original" d=${original}/>
    <path class="trace" d=${held + 'H480'}/><path class="dots" d=${marks}/>`
}

function line(bins: Float32Array) {
  let d = 'M0 100'
  for (let i = 0; i < bins.length; i++) d += 'L' + (4*i+2) + ' ' + Math.round(100 * (1 - bins[i]!))
  return d + 'L480 100'
}

class ConverterScope extends LitElement {
  static override properties = {
    track: {}, readAudio: { attribute: false }, enabled: { type: Boolean }, dry: { type: Boolean },
    rate: { type: Number }, bits: { type: Number }, quantizer: { type: Number },
  }
  static override styles = [...foundation, styles]
  declare track?: TrackId
  private get readingSource() {
    const audio = this.readAudio?.()
    return !this.track || this.track === 'Master' ? audio?.converter : audio?.insert(this.track)?.converter
  }
  declare readAudio?: () => Pick<FallsAudio, 'converter' | 'insert'> | undefined
  declare enabled: boolean
  declare dry: boolean
  declare rate: number
  declare bits: number
  declare quantizer: number
  private readonly input = new Float32Array(120)
  private readonly output = new Float32Array(120)
  // Never draw the previous processor's bins over the new deck's levels.
  private measured: FallsAudio['converter']
  private readonly interval = matchMedia('(prefers-reduced-motion: reduce)').matches ? 220 : 60
  private readonly meter = new VisibleMeter(this, this.interval, () => this.enabled && !this.dry && !!this.readAudio, () => {
    const source = this.readingSource
    this.measured = source?.spectrum?.(this.input, this.output) ? source : undefined
    this.requestUpdate()
  })

  private reading(label: string, value = 0) {
    const db = Math.max(-72, Math.min(18, amplitudeDb(value)))
    const text = db <= -72 ? '−∞' : db.toFixed(1)
    return html`<div class="level">
      <span aria-hidden="true">${label}</span>
      <level-gauge digits="1" min="-72" max="18" .label=${'Bitcrusher ' + label} .value=${db}
        .text=${text + ' dBFS'}></level-gauge>
      <b aria-hidden="true">${text}</b>
    </div>`
  }
  private spectrum() {
    // At 40 kHz the Nyquist frequency is exactly the 20 kHz right edge. Above that
    // rate the clipped log position leaves no hatched region in this view.
    const x = 480 * frequency(this.rate / 2)
    return svg`<rect x=${x} y="0" width=${480-x} height="100" fill="url(#hatch)"/>
      <path class="original" d=${line(this.input)} stroke-dasharray="2 4"/>
      <path class="trace" fill="url(#level)" d=${line(this.output)}/>
      ${x < 480 ? svg`<path class="edge" d=${'M' + x + ' 0v100'}/>` : ''}`
  }
  protected override render() {
    const meter = this.enabled && !this.dry ? this.readingSource : undefined
    const live = meter?.state === 'active' && this.measured === meter && this.meter.shown
    const clip = !!meter && meter.overload > 0.15
    const state = !this.enabled ? 'Bypassed' : this.dry ? 'Mix at zero' : !meter ? 'Playback stopped'
      : meter.state === 'loading' ? 'Starting'
      : meter.state === 'unavailable' ? 'Unavailable · dry'
      : meter.input < 1e-6 ? 'No input' : clip ? 'Input clipping' : 'Stereo'
    const half = Number((this.rate / 2000).toFixed(3))
    const description = live
      ? 'Input and output spectra from 20 Hz to 20 kHz. ' + (this.rate >= 40000
        ? 'Half the sampling rate is at or beyond the right edge.' : 'The amber line marks half the sampling rate.')
      : 'Clock and bit depth example over three milliseconds. The thin line is the original wave. Filter, noise, jitter and mix are excluded.'
    return html`
      <div class="heading">
        <span>${live ? 'Spectrum' : 'Step preview'}</span>
        <strong class=${clip ? 'clipping' : ''}>${state}</strong>
      </div>
      <div class="figure" data-tip=${description}>
        <svg role="img" aria-label=${description} viewBox="0 0 480 100" preserveAspectRatio="none">
          <defs>
            <linearGradient id="level" x1="0" x2="0" y1="0" y2="1">
              <stop stop-color="currentColor" stop-opacity=".4"/>
              <stop offset="1" stop-color="currentColor" stop-opacity=".035"/>
            </linearGradient>
            <pattern id="hatch" width="8" height="8" patternTransform="rotate(35)" patternUnits="userSpaceOnUse">
              <path d="M1 0v8" stroke="var(--gold)" opacity=".23"/>
            </pattern>
          </defs>
          <path class="grid" d=${grid + ' M0 25H480 M0 75H480'}/>
          <path class="mid" d="M0 50h480"/>
          ${live ? this.spectrum() : preview(this.rate, this.bits, this.quantizer)}
        </svg>
        <div class="ticks">
          ${live ? ruler.map(f => html`<span style=${'left:' + 100 * frequency(f) + '%'}>${f < 1000 ? f : f/1000 + 'k'}</span>`)
            : html`<span>0</span><span>1</span><span>2</span><span>3 ms</span>`}
        </div>
      </div>
      <div class="readout">
        <span data-tip="Half the sampling rate. Frequencies above this line can fold into the audible band.">
          Half rate <b>${half} kHz</b>
        </span>
        <span>dBFS</span>
      </div>
      <div class="levels">
        ${this.reading('Input', meter?.input)}
        ${this.reading('Output', meter?.output)}
      </div>
    `
  }
}
customElements.define('converter-scope', ConverterScope)
