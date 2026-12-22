import { html, LitElement, svg } from 'lit'
import { emit } from '../events'
import focus from '../styles/focus.css'
import styles from '../styles/graph-plot.css'
import { roundMarks } from './graph-plot'
import './tool-key'

export interface Column {
  name: string
  /** A few letters for the axis. */
  short: string
  value: number
  text: string
}
const box = { left: 44, right: 8, top: 10, bottom: 34, width: 420, height: 170 } as const

/** Columns you can pick from. One is always chosen, and the arrow keys move
 * along them. */
export class ColumnChart extends LitElement {
  static override styles = [focus, styles]
  static override properties = {
    label: {}, yName: { attribute: 'y-name' }, columns: { attribute: false }, chosen: { type: Number }, rule: { type: Number }, ruleName: { attribute: 'rule-name' }, table: { state: true },
  }
  declare label: string
  declare yName: string
  declare columns: readonly Column[]
  declare chosen: number
  /** A level drawn across the chart, such as the mean. */
  declare rule?: number
  declare ruleName: string
  declare private table: boolean

  constructor() {
    super()
    this.label = this.yName = this.ruleName = ''
    this.columns = []
    this.chosen = 0
    this.table = false
  }
  private pick(index: number) {
    const next = (index + this.columns.length) % this.columns.length
    if (next !== this.chosen) emit(this, 'choose', next)
  }
  private readonly point = (event: PointerEvent) => {
    if (event.type === 'pointermove' && !event.buttons) return
    const area = (event.currentTarget as Element).getBoundingClientRect()
    const x = ((event.clientX - area.left) / area.width) * box.width - box.left
    const index = Math.floor((x / (box.width - box.left - box.right)) * this.columns.length)
    if (index >= 0 && index < this.columns.length) this.pick(index)
  }
  private readonly key = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 }[event.key]
    const to = event.key === 'Home' ? 0 : event.key === 'End' ? this.columns.length - 1 : step === undefined ? undefined : this.chosen + step
    if (to === undefined) return
    event.preventDefault()
    event.stopPropagation()
    this.pick(to)
  }
  protected override render() {
    const { columns, chosen, rule } = this
    const now = columns[chosen]
    if (!now) return html``
    const most = Math.max(...columns.map(({ value }) => value), rule ?? 0)
    const gap = roundMarks(most)[1]!.at
    const top = Math.ceil((most * 1.02) / gap) * gap
    const marks = roundMarks(top)
    const foot = box.height - box.bottom
    const right = box.width - box.right
    const y = (value: number) => foot - (value / top) * (foot - box.top)
    const wide = (right - box.left) / columns.length
    return html`<figure>
      <figcaption><b>${this.label}</b>
        <tool-key toggle label="Table" hint="Lists every value on the chart" .pressed=${this.table} @click=${() => (this.table = !this.table)}></tool-key>
      </figcaption>
      ${this.table ? html`<div class="table" tabindex="0" role="region" aria-label=${this.label}><table>
          <tbody>${columns.map(({ name, text }) => html`<tr><th scope="row">${name}</th><td>${text}</td></tr>`)}</tbody>
        </table></div>` : html`<svg
          viewBox=${`0 0 ${box.width} ${box.height}`} tabindex="0" role="slider"
          aria-label=${this.label} aria-valuemin="1" aria-valuemax=${columns.length} aria-valuenow=${chosen + 1} aria-valuetext=${`${now.name}, ${now.text}`}
          data-hint="Click a column, or use the arrow keys, to choose it"
          @pointerdown=${this.point} @pointermove=${this.point} @keydown=${this.key}
        >
          <rect x=${box.left} y=${box.top} width=${right - box.left} height=${foot - box.top} class="area" />
          ${marks.map(({ at, label }) => svg`<path class="grid" d=${`M${box.left} ${y(at)}H${right}`} /><text class="left" x=${box.left - 5} y=${y(at) + 4}>${label}</text>`)}
          ${columns.map(({ short, value }, i) => svg`<rect class=${i === chosen ? 'bar chosen' : 'bar'} x=${box.left + i * wide + wide * 0.17} y=${y(value)} width=${wide * 0.66} height=${foot - y(value)} />
            <text class=${i === chosen ? 'chosen' : ''} x=${box.left + (i + 0.5) * wide} y=${foot + 15}>${short}</text>`)}
          <path class="axis" d=${`M${box.left} ${box.top}V${foot}H${right}`} />
          ${rule === undefined ? '' : svg`<path class="rule" d=${`M${box.left} ${y(rule)}H${right}`} />`}
          <text x=${(box.left + right) / 2} y=${box.height - 3}>${this.yName}</text>
        </svg>`}
      <p><b>${now.name}</b><span>${now.text}</span>${rule === undefined ? '' : html`<span><svg viewBox="0 0 26 10" aria-hidden="true"><path class="rule" d="M0 5H26" /></svg>${this.ruleName}</span>`}</p>
    </figure>`
  }
}
customElements.define('column-chart', ColumnChart)
