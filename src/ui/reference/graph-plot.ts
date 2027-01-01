import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, svg } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import focus from '../styles/focus.css'
import styles from '../styles/graph-plot.css'
import { stepKey } from '@waterfallsim/studio/ui/reference/step-key'
import '@waterfallsim/studio/ui/reference/tool-key'

export interface Trace {
  name: string
  /** Values at the shared positions along the bottom. Null leaves a gap. */
  values: readonly (number | null)[]
}
/** Line colors and dashes in order. Each line is also named at its end. A page
 * can bring its own colors in `--plot-1` to `--plot-4`. */
const pens = ['#075978', '#983517', '#13612e', '#6b4e00'] as const
const dashes = ['', '7 4', '2 3', '9 3 2 3'] as const
const markers = ['M-3.4-3.4h6.8v6.8h-6.8z', 'M0-4.4L4.2 3.4H-4.2Z', 'M-4 0L0-4L4 0L0 4Z', 'M0 4.4L4.2-3.4H-4.2Z'] as const
const pen = (k: number) => `var(--plot-${(k % 4) + 1},${pens[k % 4]!})`
const box = { left: 38, right: 12, top: 10, bottom: 34, width: 420, height: 190 } as const

/** Marks at round numbers from 0, about five of them. */
export function roundMarks(top: number, say = (value: number) => value.toLocaleString('en-US')) {
  const gap = roundGap(top)
  return Array.from({ length: Math.floor(top / gap + 1e-6) + 1 }, (_, i) => ({ at: i * gap, label: say(i * gap) }))
}
function roundGap(length: number) {
  const rough = length / 5
  const tens = 10 ** Math.floor(Math.log10(rough))
  return [1, 2, 2.5, 5, 10].map((k) => k * tens).find((k) => k >= rough) ?? 10 * tens
}
/** The same for a scale that also goes below 0. */
export function marksBetween(bottom: number, top: number, say = (value: number) => value.toLocaleString('en-US')) {
  const gap = roundGap(top - bottom), first = Math.ceil(bottom / gap - 1e-6)
  return Array.from({ length: Math.floor(top / gap + 1e-6) - first + 1 }, (_, i) => {
    // Adding 0 turns -0 into 0.
    const at = (first + i) * gap + 0
    return { at, label: say(at) }
  })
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
    bottom: { type: Number },
    log: { type: Boolean },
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
  /** The lowest value on the scale, 0 unless set. Values outside stay at the edge. */
  declare bottom: number
  /** Equal steps along the bottom are equal ratios, as for pitch. With a
   * position of 0 or less the steps stay even. */
  declare log: boolean
  declare xMarks: readonly { at: number; label: string }[]
  declare yMarks: readonly { at: number; label: string }[]
  /** Index of the position the model is at now. */
  declare at: number
  declare sayX: (x: number) => string
  declare sayY: (y: number) => string
  declare private probe?: number | undefined
  declare private table: boolean

  constructor() {
    super()
    this.label = this.xName = this.yName = ''
    this.xs = []
    this.traces = []
    this.xMarks = []
    this.yMarks = []
    this.top = 1
    this.bottom = 0
    this.log = false
    this.at = 0
    this.sayX = this.sayY = String
    this.table = false
  }
  private x(value: number) {
    const { xs } = this, on = this.log && xs.every((at) => at > 0) ? Math.log : Number
    const low = Math.min(...xs), high = Math.max(...xs), [from, to] = xs[0]! > xs.at(-1)! ? [high, low] : [low, high]
    return box.left + ((on(value) - on(from)) / (on(to) - on(from) || 1)) * (box.width - box.left - box.right)
  }
  private y(value: number) {
    const { top, bottom } = this
    return box.height - box.bottom - ((Math.max(bottom, Math.min(value, top)) - bottom) / (top - bottom)) * (box.height - box.top - box.bottom)
  }
  /** One line, lifted wherever a value is missing. A value with a gap on both
   * sides becomes a short dash. */
  private path(values: Trace['values']) {
    const there = (i: number) => values[i] !== null && values[i] !== undefined
    return values.map((v, i) => {
      if (v === null) return ''
      const x = this.x(this.xs[i]!), y = this.y(v).toFixed(1)
      if (there(i - 1)) return `L${x.toFixed(1)} ${y}`
      return there(i + 1) ? `M${x.toFixed(1)} ${y}` : `M${(x - 1.5).toFixed(1)} ${y}h3`
    }).join('')
  }
  /** The position that is read. Never past the end of a line that got shorter. */
  private get now() {
    return Math.max(0, Math.min(this.probe ?? this.at, this.xs.length - 1))
  }
  private say(value: number | null | undefined) {
    return value === null || value === undefined ? '–' : this.sayY(value)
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
  /** A finger always leaves when it lifts. What it chose stays until the focus goes. */
  private readonly leave = (event: PointerEvent) => {
    if (event.pointerType !== 'touch') this.probe = undefined
  }
  private readonly key = (event: KeyboardEvent) => {
    const next = stepKey(event, this.now, this.xs.length)
    if (next === undefined) return
    this.probe = next
    emit(this, 'probe', next)
  }
  protected override render() {
    const { xs, traces } = this
    if (xs.length < 2) return html``
    const { now } = this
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
            <tbody>${xs.map((x, i) => html`<tr><th scope="row">${this.sayX(x)}</th>${traces.map(({ values }) => html`<td>${this.say(values[i])}</td>`)}</tr>`)}</tbody>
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
          aria-valuetext=${`${this.sayX(xs[now]!)}. ${traces.map(({ name, values }) => `${name}: ${this.say(values[now])}`).join(', ')}`}
          @pointermove=${this.point}
          @pointerdown=${this.point}
          @pointerleave=${this.leave}
          @blur=${() => (this.probe = undefined)}
          @keydown=${inputDispatcher.focused(this.key)}
        >
          <rect x=${box.left} y=${box.top} width=${right - box.left} height=${foot - box.top} class="area" />
          ${this.yMarks.map(({ at, label }) => svg`<path class="grid" d=${`M${box.left} ${this.y(at)}H${right}`} /><text class="left" x=${box.left - 5} y=${this.y(at) + 4}>${label}</text>`)}
          ${this.xMarks.filter(({ at }) => Number.isFinite(this.x(at))).map(({ at, label }) => svg`<path class="tick" d=${`M${this.x(at)} ${foot}v4`} /><text x=${this.x(at)} y=${foot + 15}>${label}</text>`)}
          <path class="axis" d=${`M${box.left} ${box.top}V${foot}H${right}${this.bottom < 0 && this.top > 0 ? `M${box.left} ${this.y(0)}H${right}` : ''}`} />
          <text x=${(box.left + right) / 2} y=${box.height - 3}>${this.xName}</text>
          <path class="now" d=${`M${line} ${box.top}V${foot}`} />
          ${traces.map(({ values }, k) => svg`<path class="trace" style=${`stroke:${pen(k)}`} stroke-dasharray=${dashes[k % 4]!} d=${this.path(values)} />
            <path class="mark" style=${`fill:${pen(k)}`} d=${values[now] === null ? '' : markers[k % 4]!} transform=${`translate(${line} ${this.y(values[now] ?? 0)})`} />`)}
        </svg>`}
      <p><b>${this.sayX(xs[now]!)}</b>${traces.map(({ name, values }, k) => html`<span><svg viewBox="0 0 26 10" aria-hidden="true"><path class="trace" style=${`stroke:${pen(k)}`} stroke-dasharray=${dashes[k % 4]!} d="M0 5H26" /><path style=${`fill:${pen(k)}`} d=${markers[k % 4]!} transform="translate(13 5)" /></svg>${name}: <b>${this.say(values[now])}</b></span>`)}</p>
    </figure>`
  }
}
customElements.define('graph-plot', GraphPlot)
