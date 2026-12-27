/** The sound of the last seconds as running water, with the line of Gate laid
 * across it. Drag the line up or down. At the right stands the gate itself. */
import { html, type PropertyValues } from 'lit'
import { gate } from '../sim/gate-design'
import { deviceKeys, type TrackId } from '../sim/insert-design'
import type { StripReading } from '../sim/strip-worklet'
import { clamp, MotionPad, tenth } from './motion-pad'
import style from './styles/gate-lane.css'

const [, lowest, highest] = gate.controls.audioGateThreshold
const count = 320, column = 3, boardWidth = 58, edge = 12
/** Height of a level in dB, from the top. */
const heightOf = (db: number, h: number) => edge + (highest - db) / (highest - lowest) * (h - 2 * edge)

export class GateLane extends MotionPad {
  static override styles = [...super.styles, style]
  static override properties = { ...super.properties, track: {}, active: { type: Boolean }, sample: { attribute: false }, tell: { attribute: false } }
  declare track: TrackId
  protected override get padMode() { return this.track }
  declare active: boolean
  /** The latest readings of the running gate. */
  declare sample: () => StripReading | undefined
  /** Gets with every picture whether the gate is open, or nothing while it rests. */
  declare tell: (open: boolean | undefined) => void
  protected readonly label = 'Threshold line'
  protected readonly help = 'Drag the line up or down. Sound that rises above it opens the gate. Arrow keys do the same. Hold Shift for fine steps.'
  protected override get interval() { return 33 }
  private readonly levels = new Float32Array(count).fill(lowest)
  private readonly opens = new Uint8Array(count)
  private next = 0
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  /** How far the board is up, 0 to 1. */
  private lift = 1
  // A strip reuses its reading buffer, even when the rack supplies a new wrapper.
  private source: Float32Array | undefined

  private get field() { return deviceKeys(this.track).audioGateThreshold }
  private resetTrace(source?: Float32Array) {
    this.source = source
    this.levels.fill(lowest)
    this.opens.fill(0)
    this.next = 0
    this.lift = 1
  }
  override disconnectedCallback() {
    this.resetTrace()
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    if (changed.has('scene') || changed.has('track') || (!this.active && this.source)) this.resetTrace()
  }
  protected override watch() { return this.active }

  protected override draw(c: CanvasRenderingContext2D, w: number, h: number, dirty: boolean) {
    const values = this.active ? this.sample()?.values : undefined
    const changed = values !== this.source
    if (changed) this.resetTrace(values)
    if (values && (changed || !dirty)) {
      this.levels[this.next] = values[0]!
      this.opens[this.next] = values[2]! > 0 ? 1 : 0
      this.next = (this.next + 1) % count
    }
    if (values) this.lift += (10 ** (values[1]! / 40) - this.lift) * .6
    else this.lift = 1
    this.tell(values && this.active ? values[2]! > 0 : undefined)

    const lane = w - boardWidth, bed = h - 2
    c.clearRect(0, 0, w, h)
    // The water: bright where it got through, dull where it was held back
    for (const open of [0, 1]) {
      c.beginPath()
      for (let i = 0; i < count; i++) {
        const x = lane - (i + 1) * column
        if (x < -column) break
        // With less motion the lane is one bar: the sound of now, which does not run.
        const at = (this.next - 1 - (this.reduced.matches ? 0 : i) + count) % count
        if (this.opens[at] !== open || this.levels[at]! <= lowest) continue
        const top = heightOf(this.levels[at]!, h)
        c.rect(x, top, column, bed - top)
      }
      c.fillStyle = open ? '#58c9b4' : '#48605f'
      c.fill()
    }
    this.board(c, lane, w, h)

    const s = this.live ?? this.settings, y = heightOf(s[this.field], h)
    c.fillStyle = '#0c1a1a'
    c.fillRect(0, y - 3, lane, 6)
    c.fillStyle = '#ffd27a'
    c.fillRect(0, y - 1.5, lane, 3)
    c.beginPath()
    c.roundRect(lane / 2 - 25, y - 9, 50, 18, 5)
    c.fill()
    c.strokeStyle = '#0c1a1a'
    c.lineWidth = 2
    c.stroke()
    c.beginPath()
    for (const row of [-3, 0, 3]) {
      c.moveTo(lane / 2 - 11, y + row)
      c.lineTo(lane / 2 + 11, y + row)
    }
    c.lineWidth = 1.5
    c.stroke()
  }
  /** Two posts and a red board that slides between them. */
  private board(c: CanvasRenderingContext2D, x: number, w: number, h: number) {
    const post = 9, left = x + 6, wide = w - left - 6, inside = wide - 2 * post
    c.fillStyle = '#58c9b4'
    c.globalAlpha = .85 * this.lift
    c.fillRect(left + post, 8, inside, h - 10)
    c.globalAlpha = 1
    const tall = h - 14, y = 8 - tall * .86 * this.lift
    c.save()
    c.beginPath()
    c.rect(left + post, 4, inside, h - 6)
    c.clip()
    c.fillStyle = '#b8543a'
    c.fillRect(left + post, y, inside, tall)
    c.fillStyle = '#7d3223'
    for (let n = 1; n < 5; n++) c.fillRect(left + post, y + tall * n / 5 - 1, inside, 2)
    c.fillRect(left + post, y + tall - 5, inside, 5)
    c.restore()
    c.fillStyle = '#a9bdb7'
    for (const side of [left, left + wide - post]) c.fillRect(side, 3, post, h - 5)
    c.fillRect(left - 3, 2, wide + 6, 6)
  }

  protected override drag(_x: number, y: number, _w: number, h: number) {
    const { track } = this, key = this.field, from = this.settings[key]
    return (_px: number, py: number) => {
      if (track !== this.track) return
      const db = tenth(clamp(from + (y - py) / (h - 2 * edge) * (highest - lowest), lowest, highest))
      return db === this.settings[key] ? undefined : { [key]: db }
    }
  }
  protected override key(event: KeyboardEvent) {
    const from = this.settings[this.field]
    const to = { Home: lowest, End: highest, PageUp: from + 6, PageDown: from - 6 }[event.key]
    super.key(event, to === undefined ? undefined : { [this.field]: tenth(clamp(to, lowest, highest)) })
  }
  protected override nudge(dx: number, dy: number) {
    return { [this.field]: tenth(clamp(this.settings[this.field] + dx + dy, lowest, highest)) }
  }
  protected override render() {
    const db = this.settings[this.field]
    return html`<canvas tabindex="0" role="slider" aria-orientation="vertical" aria-label=${this.label}
        aria-valuemin=${lowest} aria-valuemax=${highest} aria-valuenow=${db} aria-valuetext=${`${db} dB`}
        aria-description=${this.help} data-tip=${this.help}
        @pointerdown=${this.start} @pointermove=${this.move} @pointerup=${this.stop}
        @pointercancel=${this.stop} @lostpointercapture=${this.stop} @keydown=${this.key}></canvas>
      <span hidden></span>`
  }
}
customElements.define('gate-lane', GateLane)
