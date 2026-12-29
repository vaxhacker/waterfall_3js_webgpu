import { html, LitElement, svg } from 'lit'
import type { StripUnit, StripReading } from '@waterfallsim/studio/scene/strip-worklet'
import { peakDb, VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'

const width = 540
const x = (hz: number) => Math.log10(hz / 20) * width / 3
const marks = [20, 100, 500, 2000, 10000, 20000]
function line(bins: Float32Array) {
  let path = 'M0 111'
  for (let i = 0; i < bins.length; i++) path += 'L' + (i * 3 + 1) + ' ' + Math.round(110 - 106 * bins[i]!)
  return path
}

// The scope has its own repaint cycle. Asking for a trace never starts an
// audio session, touches the settings or updates the editor's dial tree.
class UndertowScope extends LitElement {
  static override properties = {
    active: { type: Boolean }, edges: { attribute: false }, read: { attribute: false }, levels: { attribute: false },
  }
  declare active: boolean
  declare edges: readonly number[]
  declare levels: readonly number[]
  declare read: () => { unit: StripUnit; reading: StripReading } | undefined
  private readonly input = new Float32Array(180)
  private readonly output = new Float32Array(180)
  private readonly meter = new VisibleMeter(this, matchMedia('(prefers-reduced-motion: reduce)').matches ? 200 : 60,
    () => this.active)

  protected override render() {
    const tap = this.active && this.meter.shown ? this.read() : undefined
    const values = tap?.reading.values
    const live = tap?.unit.spectrum(this.output, this.input)
    return html`<svg viewBox="0 0 540 144" width="100%" style="display:block" role="img"
      aria-label="Input and output spectrum, crossover frequencies and four band levels">
      <g stroke="#ffd4b71e">
        ${marks.map(hz => svg`<path d=${'M' + x(hz) + ' 0v113'}/>`)}
        ${[20, 50, 80, 110].map(y => svg`<path d=${'M0 ' + y + 'h540'}/>`)}
      </g>
      ${live ? svg`<path d=${line(this.input)} fill="none" stroke="#ffb395" stroke-width="1.7"/>
        <path d=${line(this.output) + 'L540 111Z'} fill="#f327212a" stroke="#ff4139" stroke-width="2"/>` : null}
      ${this.levels.map((db, i) => {
        const start = x(this.edges[i]!), end = x(this.edges[i + 1]!)
        if (start >= end) return null
        const y = 47 - Math.max(-30, db) * 2
        const hot = values ? 1 + (peakDb(values[i]) + 60) / 10 : 2
        return svg`<path d=${'M' + start + ' 0v113'} stroke="#ff786e" stroke-dasharray="2 5"/>
          <path d=${'M' + start + ' ' + y + 'H' + end} stroke="#ff3028"
            stroke-width=${hot} opacity=${db <= -60 ? .15 : .5 + .5 * (values?.[i + 4] ?? 1)}/>`
      })}
      <g fill="#ffb5a7" font-family="monospace" font-size="16">
        ${marks.map((hz, i) => svg`<text x=${x(hz)} y="136" text-anchor=${!i ? 'start' : i === 5 ? 'end' : 'middle'}>
          ${hz < 1000 ? hz : hz / 1000 + 'k'}</text>`)}
      </g>
    </svg>`
  }
}
customElements.define('undertow-scope', UndertowScope)
