import { css, LitElement, nothing, svg } from 'lit'

/** The last few seconds of one reading. Pass a new array to draw again.
 * A value that holds still keeps its room, and shows a faint line if `rest` is set. */
export class ReadingTrace extends LitElement {
  static override styles = css`
    :host { display: block; height: 16px; min-width: 0; }
    svg { display: block; width: 100%; height: 100%; overflow: visible; }
    path { fill: none; stroke: var(--aqua); stroke-width: 1.5; vector-effect: non-scaling-stroke; stroke-linejoin: round; }
  `
  static override properties = { values: { attribute: false }, span: { type: Number }, rest: { type: Boolean } }
  declare values: readonly number[]
  /** How many values fill the width. */
  declare span: number
  declare rest: boolean
  constructor() {
    super()
    this.rest = false
    this.values = []
    this.span = 80
  }
  protected override render() {
    const { values, span } = this
    let low = Infinity, high = -Infinity
    for (const value of values) {
      if (value < low) low = value
      if (value > high) high = value
    }
    const range = high - low
    // Rounding in the last digits is not movement.
    if (!Number.isFinite(range) || range <= 1e-6 * Math.max(Math.abs(low), Math.abs(high)))
      return this.rest ? svg`<svg viewBox="0 0 1 16" preserveAspectRatio="none" aria-hidden="true"><path opacity=".35" d="M0 8H1"></path></svg>` : nothing
    const start = span - values.length
    const d = values.map((v, i) => `${i ? 'L' : 'M'}${start + i} ${(15 - (14 * (v - low)) / range).toFixed(2)}`).join('')
    return svg`<svg viewBox="0 0 ${span - 1} 16" preserveAspectRatio="none" aria-hidden="true"><path d=${d}></path></svg>`
  }
}
customElements.define('reading-trace', ReadingTrace)

/** Keeps the recent past of a set of named values. */
export class ReadingHistory {
  private readonly past = new Map<string, readonly number[]>()
  private last = -Infinity
  constructor(readonly length = 80) {}
  /** A clock that stands still adds nothing. One that jumps back starts over. */
  add(time: number, rows: Iterable<readonly [string, number]>) {
    if (time === this.last) return
    if (time < this.last) this.past.clear()
    this.last = time
    for (const [name, value] of rows) {
      if (!Number.isFinite(value)) continue
      const old = this.past.get(name) ?? []
      this.past.set(name, [...old.slice(old.length >= this.length ? 1 : 0), value])
    }
  }
  of(name: string) {
    return this.past.get(name) ?? none
  }
}
const none: readonly number[] = []
