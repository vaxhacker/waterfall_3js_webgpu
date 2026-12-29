import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, svg } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import focus from '../styles/focus.css'
import styles from '../styles/graph-plot.css'
import { stepKey } from '@waterfallsim/studio/ui/reference/step-key'
import '@waterfallsim/studio/ui/reference/tool-key'

export interface Trace {
  name: string
  /** Values at the shared positions along the bottom. */
  values: readonly number[]
}
/** Line colors and dashes in order. Each line is also named at its end. */
const pens = ['#075978', '#983517', '#13612e'] as const
const dashes = ['', '7 4', '2 3'] as const
const markers = ['M-3.4-3.4h6.8v6.8h-6.8z', 'M0-4.4L4.2 3.4H-4.2Z', 'M-4 0L0-4L4 0L0 4Z'] as const
const box = { left: 38, right: 12, top: 10, bottom: 34, width: 420, height: 190 } as const

/** Marks at round numbers from 0, about five of them. */
export function roundMarks(top: number, say = (value: number) => value.toLocaleString('en-US')) {
  const rough = top / 5
  const tens = 10 ** Math.floor(Math.log10(rough))
  const gap = [1, 2, 2.5, 5, 10].map((k) => k * tens).find((k) => k >= rough) ?? 10 * tens
  return Array.from({ length: Math.floor(top / gap + 1e-6) + 1 }, (_, i) => ({ at: i * gap, label: say(i * gap) }))
}

/** A small line chart as a worksheet of the time would draw one. Point at
 * it or use the arrow keys to read the values; Table lists them all. */
export class GraphPlot extends LitElement {
  static override styles = [focus, styles]
  static override properties = {
    label: {},
    xs: { attribute: false },
    traces: { attribute: false },
    xName: { attribute: 'x-name' },
    yName: { attribute: 'y-name' },
    top: { type: Number },
    xMarks: { attribute: false },
    yMarks: { attribute: false },
    at: { type: Number },
    sayX: { attribute: false },
    sayY: { attribute: false },
    probe: { state: true },
    table: { state: true },
  }
  declare label: string
  declare xs: readonly number[]
  declare traces: readonly Trace[]
  declare xName: string
  declare yName: string
  declare top: number
  declare xMarks: readonly { at: number; label: string }[]
  declare yMarks: readonly { at: number; label: string }[]
  /** Index of the position the model is at now. */
  declare at: number
  declare sayX: (x: number) => string
  declare sayY: (y: number) => string
  declare private probe?: number
  declare private table: boolean

  constructor() {
    super()
    this.label = this.xName = this.yName = ''
    this.xs = []
    this.traces = []
    this.xMarks = []
    this.yMarks = []
    this.top = 1
    this.at = 0
    this.sayX = this.sayY = String
    this.table = false
  }
  private x(value: number) {
    const from = this.xs[0]!
    return box.left + ((value - from) / (this.xs.at(-1)! - from)) * (box.width - box.left - box.right)
  }
  private y(value: number) {
    return box.height - box.bottom - (Math.min(value, this.top) / this.top) * (box.height - box.top - box.bottom)
  }
  private readonly point = (event: PointerEvent) => {
    const area = (event.currentTarget as Element).getBoundingClientRect()
    const x = ((event.clientX - area.left) / area.width) * box.width
    let best = 0
    this.xs.forEach((value, i) => {
      if (Math.abs(this.x(value) - x) < Math.abs(this.x(this.xs[best]!) - x)) best = i
    })
    this.probe = best
    if (event.buttons || event.type === 'pointerdown') emit(this, 'probe', best)
  }
  private readonly key = (event: KeyboardEvent) => {
    const next = stepKey(event, this.probe ?? this.at, this.xs.length)
    if (next === undefined) return
    this.probe = next
    emit(this, 'probe', next)
  }
  protected override render() {
    const { xs, traces } = this
    if (xs.length < 2) return html``
    const now = this.probe ?? this.at
    const line = this.x(xs[now]!)
    const right = box.width - box.right
    const foot = box.height - box.bottom
    return html`<figure>
      <figcaption><b>${this.label}</b>
        <tool-key toggle label="Table" hint="Lists every value on the chart" .pressed=${this.table} @click=${() => (this.table = !this.table)}></tool-key>
      </figcaption>
      ${this.table ? html`<div class="table" tabindex="0" role="region" aria-label=${this.label}>
          <table>
            <thead><tr><th scope="col">${this.xName}</th>${traces.map(({ name }) => html`<th scope="col">${name}</th>`)}</tr></thead>
            <tbody>${xs.map((x, i) => html`<tr><th scope="row">${this.sayX(x)}</th>${traces.map(({ values }) => html`<td>${this.sayY(values[i]!)}</td>`)}</tr>`)}</tbody>
          </table>
        </div>` : html`<svg
          viewBox=${`0 0 ${box.width} ${box.height}`}
          tabindex="0"
          role="slider"
          data-tip="Point at the chart, or use the arrow keys, to read a value"
          aria-label=${this.label}
          aria-valuemin="1"
          aria-valuemax=${xs.length}
          aria-valuenow=${now + 1}
          aria-valuetext=${`${this.sayX(xs[now]!)}. ${traces.map(({ name, values }) => `${name}: ${this.sayY(values[now]!)}`).join(', ')}`}
          @pointermove=${this.point}
          @pointerdown=${this.point}
          @pointerleave=${() => delete this.probe}
          @blur=${() => delete this.probe}
          @keydown=${inputDispatcher.focused(this.key)}
        >
          <rect x=${box.left} y=${box.top} width=${right - box.left} height=${foot - box.top} class="area" />
          ${this.yMarks.map(({ at, label }) => svg`<path class="grid" d=${`M${box.left} ${this.y(at)}H${right}`} /><text class="left" x=${box.left - 5} y=${this.y(at) + 4}>${label}</text>`)}
          ${this.xMarks.map(({ at, label }) => svg`<path class="tick" d=${`M${this.x(at)} ${foot}v4`} /><text x=${this.x(at)} y=${foot + 15}>${label}</text>`)}
          <path class="axis" d=${`M${box.left} ${box.top}V${foot}H${right}`} />
          <text x=${(box.left + right) / 2} y=${box.height - 3}>${this.xName}</text>
          <path class="now" d=${`M${line} ${box.top}V${foot}`} />
          ${traces.map(({ values }, k) => svg`<path class="trace" stroke=${pens[k % 3]!} stroke-dasharray=${dashes[k % 3]!} d=${values.map((v, i) => `${i ? 'L' : 'M'}${this.x(xs[i]!).toFixed(1)} ${this.y(v).toFixed(1)}`).join('')} />
            <path class="mark" fill=${pens[k % 3]!} d=${markers[k % 3]!} transform=${`translate(${line} ${this.y(values[now] ?? 0)})`} />`)}
        </svg>`}
      <p><b>${this.sayX(xs[now]!)}</b>${traces.map(({ name, values }, k) => html`<span><svg viewBox="0 0 26 10" aria-hidden="true"><path class="trace" stroke=${pens[k % 3]!} stroke-dasharray=${dashes[k % 3]!} d="M0 5H26" /><path fill=${pens[k % 3]!} d=${markers[k % 3]!} transform="translate(13 5)" /></svg>${name}: <b>${this.sayY(values[now]!)}</b></span>`)}</p>
    </figure>`
  }
}
customElements.define('graph-plot', GraphPlot)
