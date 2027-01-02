import { css, html, LitElement } from 'lit'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'

/** What a compressor says about itself, for its picture. */
export interface DipTrace {
  /** Four numbers for each slice of time, the oldest first: the loudest sidechain, input and
   * output as amplitudes, and the deepest dip in dB. */
  readonly slices: Float32Array
  /** Slices since the compressor began. */
  readonly count: number
  /** Seconds in one slice. */
  readonly seconds: number
  /** Where the dip starts, in dBFS. */
  readonly threshold: number
}

/** The lights behind the glass. The face draws its own displays with them too. */
export const lights = { key: '#4ff0dc', dip: '#ff8a3d', out: '#e8f6ff', clip: '#ff4338', dark: '#ffffff12' }
/** The whole height is 60 dB, for levels from the bottom and for dips from the top. */
const range = 60
const level = (amplitude: number) => Math.max(0, 1 + (20 * Math.log10(Math.max(1e-6, amplitude))) / range)
/** Seconds of sound across the picture. Two bars at 160 BPM. */
const span = 3
/** A column of lights with the gap after it, in CSS pixels. */
const pitch = 3
/** Room for the numbers and the three ladders beside the history. */
const side = 196

/** Which of the seven strokes light up for each digit, as bits: top, the two on the right from
 * the top down, bottom, the two on the left from the bottom up, and the middle. */
const strokes = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111]
/** The corners that each stroke joins: across in widths, down in halves of the height. */
const corners = [
  [0, 0, 1, 0],
  [1, 0, 1, 1],
  [1, 1, 1, 2],
  [0, 2, 1, 2],
  [0, 1, 0, 2],
  [0, 0, 0, 1],
  [0, 1, 1, 1],
] as const

/** A number in seven strokes that ends at `right`. The ones that are off glimmer through. */
function digits(g: CanvasRenderingContext2D, text: string, right: number, top: number, high: number, ink: string) {
  const wide = high * 0.5
  const gap = high * 0.26
  const thick = Math.max(1.4, high * 0.1)
  let x = right - wide
  g.lineCap = 'round'
  g.lineWidth = thick
  for (const sign of [...text].reverse()) {
    if (sign === '.') {
      g.fillStyle = ink
      g.beginPath()
      g.arc(x + wide + gap / 2, top + high, thick * 0.6, 0, 2 * Math.PI)
      g.fill()
      continue
    }
    const on = strokes[Number(sign)] ?? 0
    for (const light of [false, true]) {
      g.strokeStyle = light ? ink : lights.dark
      g.beginPath()
      for (const [i, [x0, y0, x1, y1]] of corners.entries()) {
        if (sign === ' ' ? light : light !== !!(on & (1 << i))) continue
        // A little shorter than the corners, so that the strokes stay apart.
        const [dx, dy] = [Math.sign(x1 - x0) * thick, Math.sign(y1 - y0) * thick]
        g.moveTo(x + x0 * wide + dx, top + (y0 * high) / 2 + dy)
        g.lineTo(x + x1 * wide - dx, top + (y1 * high) / 2 - dy)
      }
      g.stroke()
    }
    x -= wide + gap
  }
  g.lineCap = 'butt'
}

/** A compressor at work, on one long solid state display. The history scrolls in columns of
 * light: the sound that leaves it stands on the floor with the part that was taken away
 * behind it, the sidechain is a bright edge, and the dip hangs from the top. Beside it are
 * the dip as a number and three ladders with the highest of each held for a moment.
 * It asks `read` while it is in view, and draws on a canvas as every column changes. */
export class DipScope extends LitElement {
  static override properties = { label: {} }
  /** Not a property of Lit. A face hands over a new function with every draw, and the next
   * tick uses it. */
  declare read?: () => DipTrace | undefined
  declare label: string
  private seen = -1
  /** What the ladders show now. They rise at once and fall slowly enough to be read. */
  private readonly now = { dip: 0, in: 0, out: 0 }
  /** The highest of the last moments, and when each was reached, in milliseconds. */
  private readonly tops = { dip: { value: 0, at: 0 }, in: { value: 0, at: 0 }, out: { value: 0, at: 0 } }
  private watch: ResizeObserver | undefined

  constructor() {
    super()
    this.label = 'Gain reduction'
    // 30 ms is two frames of most screens, and six slices of the meter.
    new VisibleMeter(
      this,
      30,
      () => true,
      () => this.tick(),
    )
  }
  override connectedCallback() {
    super.connectedCallback()
    this.watch = new ResizeObserver(() => this.draw(this.read?.()))
    this.watch.observe(this)
  }
  override disconnectedCallback() {
    this.watch?.disconnect()
    super.disconnectedCallback()
  }
  protected override firstUpdated() {
    this.draw(undefined)
  }

  private tick() {
    const trace = this.read?.()
    const { now, tops } = this
    // After a stop the ladders still have to fall.
    const moving = now.dip > 0.05 || now.in > 0.005 || now.out > 0.005
    if (!moving && (!trace || trace.count === this.seen)) return
    let [dip, input, output] = [0, 0, 0]
    if (trace) {
      const { slices, count } = trace
      const fresh = this.seen < 0 ? 0 : Math.max(0, Math.min(slices.length / 4, count - this.seen))
      this.seen = count
      for (let i = slices.length - 4 * fresh; i < slices.length; i += 4) {
        input = Math.max(input, slices[i + 1]!)
        output = Math.max(output, slices[i + 2]!)
        dip = Math.max(dip, slices[i + 3]!)
      }
    }
    now.dip = Math.max(dip, now.dip * 0.84)
    now.in = Math.max(level(input), now.in - 0.03)
    now.out = Math.max(level(output), now.out - 0.03)
    const at = performance.now()
    for (const [name, value] of [['dip', now.dip], ['in', input], ['out', output]] as const)
      if (value >= tops[name].value || at - tops[name].at > 1500) tops[name] = { value, at }
    this.draw(trace)
  }

  private draw(trace: DipTrace | undefined) {
    const canvas = this.renderRoot?.querySelector('canvas')
    const g = canvas?.getContext('2d')
    const { clientWidth: width, clientHeight: height } = this
    if (!canvas || !g || !width || !height) return
    const sharp = Math.min(2, devicePixelRatio || 1)
    const [w, h] = [Math.round(width * sharp), Math.round(height * sharp)]
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h })
    g.setTransform(sharp, 0, 0, sharp, 0, 0)
    g.clearRect(0, 0, width, height)
    // A narrow panel keeps the numbers and gives the history what is left.
    const plot = Math.max(60, width - side)
    this.history(g, plot, height, trace)
    this.readout(g, plot, width - plot, height)
  }

  private history(g: CanvasRenderingContext2D, width: number, height: number, trace?: DipTrace) {
    g.font = '500 9px system-ui,sans-serif'
    g.textBaseline = 'middle'
    g.textAlign = 'left'
    for (let db = 12; db < range; db += 12) {
      const y = Math.round((height * db) / range)
      g.fillStyle = '#ffffff12'
      g.fillRect(0, y, width, 1)
      g.fillStyle = '#ffffff4d'
      g.fillText('-' + db, 5, y - 7)
    }
    const columns = Math.floor(width / pitch)
    if (trace?.count) {
      const { slices, count, seconds } = trace
      const total = slices.length / 4
      // A column always holds the same slices while it moves, so that no peak flickers.
      const each = Math.max(1, Math.round(span / seconds / columns))
      const newest = Math.ceil(count / each)
      const bar = (x: number, from: number, to: number, ink: string, alpha: number) => {
        if (to <= from) return
        g.fillStyle = ink
        g.globalAlpha = alpha
        g.fillRect(x, from, pitch - 1, to - from)
      }
      for (let column = 0; column < columns; column++) {
        const first = (newest - columns + column) * each
        const begin = Math.max(0, total - count + first)
        const end = Math.min(total, total - count + first + each)
        let [key, input, output, dip] = [0, 0, 0, 0]
        for (let i = begin; i < end; i++) {
          key = Math.max(key, slices[4 * i]!)
          input = Math.max(input, slices[4 * i + 1]!)
          output = Math.max(output, slices[4 * i + 2]!)
          dip = Math.max(dip, slices[4 * i + 3]!)
        }
        const x = column * pitch
        const top = (amplitude: number) => Math.round(height * (1 - Math.min(1, level(amplitude))))
        bar(x, top(input), height, lights.out, 0.16)
        bar(x, top(output), height, output >= 1 ? lights.clip : lights.out, 0.62)
        const low = Math.min(height, Math.round((height * dip) / range))
        bar(x, 0, low, lights.dip, 0.5)
        bar(x, low - 2, low, lights.dip, 1)
        if (key > 0.001) bar(x, top(key) - 1, top(key) + 2, lights.key, 1)
      }
      g.globalAlpha = 0.75
      g.fillStyle = '#ffffff'
      const line = Math.round((-trace.threshold * height) / range)
      for (let x = 24; x < width; x += 9) g.fillRect(x, line, 5, 1)
      g.globalAlpha = 1
    }
    g.fillStyle = '#ffffff1c'
    g.fillRect(width, 10, 1, height - 20)
  }

  private readout(g: CanvasRenderingContext2D, left: number, width: number, height: number) {
    const { now, tops } = this
    const edge = left + width - 84
    const caption = (text: string, x: number, y: number, align: CanvasTextAlign = 'left') => {
      g.font = '600 9px system-ui,sans-serif'
      g.textAlign = align
      g.fillStyle = '#ffffff80'
      g.fillText(text, x, y)
    }
    const db = (amplitude: number) => (amplitude > 0.001 ? Math.abs(20 * Math.log10(amplitude)).toFixed(1) : ' ')
    caption('REDUCTION dB', left + 14, 16)
    digits(g, tops.dip.value.toFixed(1).padStart(4), edge, 28, 40, lights.dip)
    for (const [i, name] of (['in', 'out'] as const).entries()) {
      const y = 92 + 34 * i
      const { value } = tops[name]
      caption(name.toUpperCase() + (value > 1 ? ' +' : ' -'), left + 14, y + 9)
      digits(g, db(value).padStart(4), edge, y, 18, value >= 1 ? lights.clip : lights.out)
    }

    const rows = 30
    const floor = height - 24
    const step = (floor - 12) / rows
    /** `share` and `held` go from 0 to 1, from the floor up or for the dip from the top down. */
    const ladder = (x: number, wide: number, share: number, held: number, ink: (row: number) => string, down = false) => {
      const mark = Math.min(rows, Math.round(held * rows)) - 1
      for (let row = 0; row < rows; row++) {
        g.fillStyle = (row + 0.5) / rows < share || row === mark ? ink(row) : lights.dark
        g.fillRect(x, 12 + step * (down ? row : rows - 1 - row), wide, step - 1.5)
      }
    }
    // The top two rows are the last 4 dB.
    const loud = (row: number) => (row >= rows - 2 ? lights.clip : lights.out)
    const x = left + width - 66
    ladder(x, 22, now.dip / range, tops.dip.value / range, () => lights.dip, true)
    ladder(x + 30, 11, now.in, level(tops.in.value), loud)
    ladder(x + 45, 11, now.out, level(tops.out.value), loud)
    caption('GR', x + 11, height - 11, 'center')
    caption('IN', x + 35.5, height - 11, 'center')
    caption('OUT', x + 51.5, height - 11, 'center')
  }

  protected override render() {
    return html`<canvas role="img" aria-label=${this.label}></canvas>`
  }
  static override styles = css`
    :host { display: block; height: 172px; min-width: 0; }
    canvas { display: block; width: 100%; height: 100%; }
  `
}
/** A face calls this when it draws, as the same file also loads where there is no page. */
export function registerDipScope() {
  if (!customElements.get('music-dip-scope')) customElements.define('music-dip-scope', DipScope)
}
