import { LitElement, html, svg } from 'lit'
import terminal from './styles/signal-terminal.css'
import styles from './styles/signal-scope.css'

type Point = { time: number, values: readonly (number | undefined)[] }
const windowSeconds = 4

/** A passive, clocked scope for any normalized control signals. The final
 * series is the foreground trace. No timer, sensor access or audio context.
 * Replacing a cable or seeking backward starts a new history. */
export class SignalScope extends LitElement {
  static override styles = [styles, terminal]
  static override properties = {
    sample: { attribute: false }, colors: { attribute: false }, identity: { attribute: false },
    paused: { type: Boolean }, small: { type: Boolean, reflect: true },
  }
  declare sample?: Point
  declare identity: unknown
  declare colors: readonly string[]
  declare small: boolean
  declare paused: boolean
  private points: Point[] = []
  private previous: unknown

  protected override willUpdate() {
    const sample = this.sample
    if (this.identity !== this.previous || !sample) this.points.length = 0
    this.previous = this.identity
    if (!sample || this.paused) return
    const last = this.points.at(-1)
    if (last && last.time > sample.time) this.points.length = 0
    else if (last && last.time === sample.time) this.points.pop()
    this.points.push(sample)
    while (this.points.length > 256 || sample.time - (this.points[0]?.time ?? sample.time) > windowSeconds) this.points.shift()
  }

  private trace(index: number, color: string) {
    const last = this.points.at(-1)
    if (!last) return
    const main = index === this.colors.length - 1
    let line = '', start = 0
    for (const p of this.points) {
      const v = p.values[index]
      if (v === undefined) { line = ''; continue }
      const x = Math.round(1000 * (1 - (last.time - p.time) / windowSeconds))
      if (!line) start = x
      line += (line ? 'L' : 'M') + x + ' ' + (100 - 100 * v).toFixed(2)
    }
    if (!line) return
    return svg`<g stroke=${color} opacity=${main ? 1 : .58}>
      ${main ? svg`<path d=${line + 'L1000 100H' + start + 'Z'} fill="url(#fade)" stroke="none"/>` : null}
      <path d=${line} fill="none" stroke-width=${main ? this.small ? 1.6 : 2.4 : 1} vector-effect="non-scaling-stroke"/>
    </g>`
  }

  protected override render() {
    const v = this.points.at(-1)?.values.at(-1)
    return html`${this.small ? null : html`<aside aria-hidden="true"><span>100</span><span>50</span><span>0</span></aside>`}
      <div class="graph" aria-hidden="true">
        <svg viewBox="0 0 1000 100" preserveAspectRatio="none">
          <defs><linearGradient id="fade" x2="0" y2="1">
            <stop stop-color=${this.colors.at(-1)} stop-opacity=".28"/>
            <stop offset="1" stop-color=${this.colors.at(-1)} stop-opacity=".015"/>
          </linearGradient></defs>
          ${this.colors.map((color, i) => this.trace(i, color))}
        </svg>
        ${v === undefined ? null : html`<i style="--at:${100 * v}%;background:${this.colors.at(-1)}"></i>`}
      </div>`
  }
}
customElements.define('signal-scope', SignalScope)
