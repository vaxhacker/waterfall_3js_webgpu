import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, type PropertyValues } from 'lit'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { emit } from '@waterfallsim/studio/ui/events'
import focus from '../styles/focus.css'
import scroll from '../styles/period-scroll.css'
import styles from '../styles/scale-bars.css'
import type { Ink } from '@waterfallsim/studio/ui/reference/brush'
import { roundMarks } from '@waterfallsim/studio/ui/reference/graph-plot'
import { rollKey, rollTo } from '@waterfallsim/studio/ui/reference/roll-list'

export interface Bar {
  id: string
  name: string
  /** The value, or its lowest and highest where people disagree. */
  low: number
  high: number
  /** The value as it is written out. */
  text: string
}
/** Where one bar stands on the picture. */
export interface BarBox {
  bar: Bar
  x: number
  width: number
  low: number
  high: number
  foot: number
}
export type PaintBar = (ink: Ink, box: BarBox, seconds: number) => void
export type PaintGround = (ink: Ink, width: number, height: number, foot: number, seconds: number) => void

const pitch = 76
const head = 20
const names = 44
const still = matchMedia('(prefers-reduced-motion: reduce)')

const plain: PaintBar = (c, { x, width, low, high, foot }) => {
  c.fillStyle = '#9999cc'
  c.fillRect(x, high, width, foot - high)
  c.fillStyle = '#6666aa'
  c.fillRect(x, low, width, foot - low)
  c.strokeStyle = '#000'
  c.lineWidth = 1
  c.strokeRect(x + 0.5, high + 0.5, width - 1, foot - high)
}

/** Columns drawn to one scale, side by side. Only the ones in view are
 * painted, so a long row costs no more than a short one. */
export class ScaleBars extends LitElement {
  static override styles = [focus, scroll, styles]
  static override properties = {
    label: {}, bars: { attribute: false }, chosen: {}, top: { type: Number }, unit: {}, paint: { attribute: false }, ground: { attribute: false }, running: { type: Boolean },
  }
  declare label: string
  declare bars: readonly Bar[]
  declare chosen: string
  /** The value at the top of the chart. Taller bars run off it. */
  declare top: number
  declare unit: string
  declare paint: PaintBar
  declare ground?: PaintGround | undefined
  declare running: boolean
  private seconds = 4
  private last = 0
  private pending = 0
  private readonly resize = new ResizeObserver(() => this.draw())
  private readonly loop = new VisibleMeter(this, 40, () => this.running && !still.matches, () => {
    const now = performance.now()
    this.seconds += Math.min(0.1, (now - this.last) / 1000)
    this.last = now
    this.draw()
  })

  constructor() {
    super()
    this.label = this.chosen = this.unit = ''
    this.bars = []
    this.top = 1
    this.paint = plain
    this.running = false
  }
  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.resize.disconnect()
    cancelAnimationFrame(this.pending)
    this.pending = 0
  }
  get shown() { return this.loop.shown }
  protected override updated(changed: PropertyValues) {
    if (changed.has('chosen') || changed.has('bars')) rollTo(this.renderRoot.querySelector('.strip')!, this.renderRoot.querySelector('[aria-selected="true"]'))
    this.draw()
  }
  private readonly slide = () => {
    this.pending ||= requestAnimationFrame(() => {
      this.pending = 0
      this.draw()
    })
  }
  private draw() {
    const canvas = this.renderRoot.querySelector('canvas')
    const strip = this.renderRoot.querySelector('.strip')
    const width = strip?.clientWidth
    const height = strip?.clientHeight
    if (!canvas || !strip || !width || !height) return
    const density = Math.min(2, devicePixelRatio)
    const [w, h] = [Math.round(width * density), Math.round(height * density)]
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
    }
    const c = canvas.getContext('2d')
    if (!c) return
    c.setTransform(density, 0, 0, density, 0, 0)
    const foot = height - names
    const y = (value: number) => foot - (value / this.top) * (foot - head)
    if (this.ground) this.ground(c, width, height, foot, this.seconds)
    else {
      c.fillStyle = '#c0c0c0'
      c.fillRect(0, 0, width, foot)
    }
    c.fillStyle = '#fff'
    c.fillRect(0, foot, width, names)
    c.lineWidth = 1
    c.strokeStyle = this.ground ? '#ffffff59' : '#00000073'
    for (const { at } of roundMarks(this.top)) {
      c.beginPath()
      c.moveTo(0, Math.round(y(at)) + 0.5)
      c.lineTo(width, Math.round(y(at)) + 0.5)
      c.stroke()
    }
    c.textAlign = 'center'
    c.textBaseline = 'alphabetic'
    const first = Math.max(0, Math.floor(strip.scrollLeft / pitch))
    const wide = 46
    for (let i = first; i < this.bars.length && i * pitch < strip.scrollLeft + width; i++) {
      const bar = this.bars[i]!
      const x = i * pitch - strip.scrollLeft + (pitch - wide) / 2
      const high = Math.max(-4, y(bar.high))
      c.save()
      this.paint(c, { bar, x, width: wide, low: Math.max(-4, y(bar.low)), high, foot }, this.seconds)
      c.restore()
      // A bar taller than the chart says so, with an arrow over its value.
      const over = bar.high > this.top * 1.0001
      const line = over ? 26 : high - 6
      c.font = `${bar.id === this.chosen ? '700 ' : ''}11px Arial, Helvetica, sans-serif`
      const say = c.measureText(bar.text).width
      c.fillStyle = '#ffffe1e6'
      c.fillRect(x + wide / 2 - say / 2 - 3, line - 10, say + 6, 13)
      c.fillStyle = '#000'
      c.fillText(bar.text, x + wide / 2, line)
      if (!over) continue
      c.beginPath()
      c.moveTo(x + wide / 2, 3)
      c.lineTo(x + wide / 2 + 6, 12)
      c.lineTo(x + wide / 2 - 6, 12)
      c.closePath()
      c.fillStyle = '#ffffe1'
      c.fill()
      c.strokeStyle = '#000'
      c.stroke()
    }
  }
  protected override render() {
    const { bars, chosen } = this
    const at = bars.findIndex(({ id }) => id === chosen)
    return html`<div class="chart">
      <div class="marks" aria-hidden="true">${roundMarks(this.top).map(({ at: value, label }) => html`<span style=${`--at:${value / this.top}`}>${label}</span>`)}<b>${this.unit}</b></div>
      <div
        class="strip" tabindex="0" role="listbox" aria-orientation="horizontal" aria-label=${this.label} aria-activedescendant=${at < 0 ? '' : `bar-${at}`}
        data-tip="Click a column, or use the arrow keys, to choose it. Enter opens its article"
        @scroll=${this.slide} @keydown=${inputDispatcher.focused((e: KeyboardEvent) => rollKey(this, e, bars.map(({ id }) => id), chosen))}
      ><div class="roll" role="presentation" style=${`width:${bars.length * pitch}px`}>
        <canvas aria-hidden="true"></canvas>
        ${bars.map(({ id, name, text }, i) => html`<div
          id=${`bar-${i}`} role="option" aria-selected=${id === chosen} style=${`left:${i * pitch}px`} data-tip=${`${name}, ${text}`}
          @click=${() => id !== chosen && emit(this, 'choose', id)} @dblclick=${() => emit(this, 'open', id)}
        ><span>${name}</span><small>${text}</small></div>`)}
      </div></div>
    </div>`
  }
}
customElements.define('scale-bars', ScaleBars)
