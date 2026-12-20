import { LitElement, html, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import type { FieldReader } from '../sim/field-monitor'
import type { MeterReader } from '../sim/mixer'
import { VisibleMeter } from './visible-meter'
import './stereo-meter'
import styles from './styles/field-screen.css'

const sourceTip = 'Flowing water by Fg2, August 2008. The source display follows the recorded loop before Field level, swell or mixer processing.'
const dryTip = 'Recording strip after inserts, pan and dry gain. The number holds the loudest peak in either ear. Sends and Master are separate.'

// A landscape marks the idle display. Only a decoded loop gets a trace.
const valley = html`<svg class="valley" viewBox="0 0 440 102" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <circle cx="232" cy="29" r="18" fill="#ffac62"/>
  <path d="M0 28L53 18L94 36L152 8L211 45L252 21L290 36L329 6L440 34V102H0Z" fill="#173238"/>
  <g fill="none" stroke="currentColor" stroke-width="1">
    ${Array.from({ length: 15 }, (_, i) => svg`<path opacity=${.22 + i * .021}
      d=${`M0 ${27+i*5}Q48 ${-5+i*6} 83 ${31+i*4}T170 ${52+i*2}Q222 67 290 ${47+i*2}T378 ${17+i*5}L445 ${35+i*5}`}/>`)}
  </g>
  <path d="M236 57Q194 62 230 66C297 73 132 80 210 88Q262 94 271 102H211C80 74 280 77 219 66Q194 61 236 57" fill="currentColor"/>
</svg>`

function waveform(peaks: Float32Array) {
  const width = peaks.length / 2
  const y = (i: number) => Math.round(50 - 50 * (peaks[i] ?? 0))
  let path = 'M0 50'
  for (let i = 0; i < width; i++) path += `L${i} ${y(i * 2 + 1)}`
  for (let i = width - 1; i >= 0; i--) path += `L${i} ${y(i * 2)}`
  return html`<svg class="trace" viewBox=${`0 0 ${width} 100`} preserveAspectRatio="none" aria-hidden="true">
    <path fill="currentColor" d=${`${path}Z`}/>
  </svg>`
}

/** The source clock is local to the display. Animated meters never
 * invalidate the editor, move the knob or change an in-progress edit. */
class FieldScreen extends LitElement {
  static override properties = { readField: { attribute: false }, meterLevels: { attribute: false } }
  static override styles = styles
  declare readField?: FieldReader
  declare meterLevels?: MeterReader
  private readonly meter = new VisibleMeter(this, 50, () => !!this.readField)

  protected override render() {
    const reading = this.meter.shown ? this.readField?.() : undefined
    const loop = reading?.state === 'loop' ? reading : undefined
    const loading = reading?.state === 'loading'
    const noise = loading || reading?.state === 'fallback'
    return html`<section>
      <div class="source" role="group" aria-label="Water loop" aria-description=${sourceTip} data-tip=${sourceTip}>
        <div>
          <strong>${noise ? 'Filtered noise' : 'Flowing water'}</strong>
          <span>${loading ? 'Loading recording' : noise ? 'Recording unavailable' : 'Fg2 · Aug 2008'}</span>
        </div>
        ${loop ? html`<div class="position">
          <strong>${loop.position.toFixed(1)}<small> / ${loop.duration.toFixed(1)} s</small></strong>
          <span>Loop</span>
        </div>` : !noise ? html`<div class="format">Stereo WAV<span>32 kHz · 16 bit</span></div>` : ''}
      </div>
      <div class="wave" data-tip=${sourceTip}>
        ${loop ? html`${guard([loop.peaks], () => waveform(loop.peaks))}
          <i style=${`transform:translateX(${100 * loop.position / loop.duration}%)`}></i>` : valley}
      </div>
      <div class="peaks" role="group" aria-label="Dry peaks" aria-description=${dryTip} data-tip=${dryTip}>
        <div class="legend">Dry peaks</div>
        <div class="ears" aria-hidden="true"><span>L</span><span>R</span></div>
        <stereo-meter graduated bus="Field" label="Recording dry" .reader=${this.meterLevels}></stereo-meter>
      </div>
    </section>`
  }
}
customElements.define('field-screen', FieldScreen)
