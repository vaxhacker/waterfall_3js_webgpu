/** The sound of the last seconds as running water, with the line of Gate laid
 * across it. Drag the line up or down. At the right stands the gate itself. */
import { inputDispatcher } from '../controls/input-dispatcher'
import { html, type PropertyValues } from 'lit'
import { gate } from '../sim/gate-design'
import { InsertPad } from './insert-pad'
import { clamp, tenth } from './motion-pad'
import style from './styles/gate-lane.css'

const [, lowest, highest] = gate.controls.audioGateThreshold
const count = 320, column = 3, boardWidth = 58, edge = 12
/** Height of a level in dB, from the top. */
const heightOf = (db: number, h: number) => edge + (highest - db) / (highest - lowest) * (h - 2 * edge)

export class GateLane extends InsertPad {
  static override styles = [...super.styles, style]
  static override properties = { ...super.properties, tell: { attribute: false } }
  /** Gets with every picture whether the gate is open, or nothing while it rests. */
  declare tell: (open: boolean | undefined) => void
  protected readonly label = 'Threshold line'
  protected readonly help = 'Drag the line up or down. Sound that rises above it opens the gate. Arrow keys do the same. Hold Shift for fine steps.'
  protected override get interval() { return 33 }
  private readonly levels = new Float32Array(count).fill(lowest)
  private readonly gains = new Float32Array(count)
  private readonly opens = new Uint8Array(count)
  private next = 0
  private filled = 0
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  /** How far the board is up, 0 to 1. */
  private lift = 1

  private source: Float32Array | undefined
  private get field() { return this.keys.audioGateThreshold }

  private resetTrace(source?: Float32Array) {
    this.source = source
    this.levels.fill(lowest)
    this.gains.fill(0)
    this.opens.fill(0)
    this.next = this.filled = 0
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

  protected override draw(c: CanvasRenderingContext2D, w: number, h: number, dirty: boolean) {
    const values = this.values
    const changed = values !== this.source
    if (changed) this.resetTrace(values)
    if (values && (changed || !dirty)) {
      this.levels[this.next] = values[0]!
      this.gains[this.next] = values[1]!
      this.opens[this.next] = values[2]! > 0 ? 1 : 0
      this.next = (this.next + 1) % count
      if (this.filled < count) this.filled++
    }
    if (values) this.lift += (10 ** (values[1]! / 40) - this.lift) * .6
    else this.lift = 1
    this.tell(values ? values[2]! > 0 : undefined)

    const edgeX = 33, lane = w - boardWidth, span = lane - edgeX
    const s = this.shown, threshold = s[this.field], y = heightOf(threshold, h)
    const shut = heightOf(Math.max(lowest, threshold - 4), h)
    c.clearRect(0, 0, w, h)
    c.font = '10px ui-monospace, monospace'
    c.textBaseline = 'middle'
    c.textAlign = 'right'
    for (let db = 0; db >= lowest; db -= 5) {
      const row = Math.round(heightOf(db, h))
      c.fillStyle = db % 20 ? '#90e1c314' : '#90e1c341'
      c.fillRect(edgeX, row, span, 1)
      if (db % 20 === 0) {
        c.fillStyle = '#b6d9c9'
        c.fillText(String(db), edgeX - 6, row)
      }
    }
    c.fillStyle = '#90e1c327'
    for (let i = 0; i <= 10; i++) c.fillRect(edgeX + Math.round(span * i / 10), edge, 1, h - edge * 2)
    c.fillStyle = '#f2b55725'
    c.fillRect(edgeX, y, span, shut - y)
    c.save()
    c.beginPath()
    c.rect(edgeX, edge - 2, span, h - edge * 2 + 4)
    c.clip()
    if (values) {
      const still = this.reduced.matches
      const points = Math.min(still ? count : this.filled, Math.ceil(span / column))
      c.beginPath()
      for (let i = 0; i < points; i++) {
        const at = (this.next - 1 - (still ? 0 : i) + count) % count
        const x = lane - (i + 1) * column
        const top = heightOf(this.levels[at]!, h)
        c.fillStyle = this.opens[at] ? '#45cba386' : '#70998e69'
        c.fillRect(x, top, column, h - edge - top)
        c.fillStyle = this.opens[at] ? '#8affd6' : '#a6bdb7'
        c.fillRect(x, top, column, 2)
        c.lineTo(x + column / 2, heightOf(this.gains[at]!, h))
      }
      c.strokeStyle = '#ff986b'
      c.lineWidth = 2
      c.stroke()
    } else {
      // Show the gain response to one opening followed by hold and release.
      // Match the kernel's exponential time constants. No invented input history.
      const k = this.keys, attack = s[k.audioGateAttack], hold = s[k.audioGateHold]
      const release = s[k.audioGateRelease], floor = s[k.audioGateFloor]
      const base = floor <= lowest ? 0 : 10 ** (floor / 20)
      const duration = attack + hold + release * 2
      const peak = 1 - (1 - base) * Math.exp(-3 * (attack + hold) / attack)
      c.beginPath()
      for (let i = 0; i <= span; i++) {
        const ms = duration * (i / span - .06) / .92
        const gain = ms < 0 ? base : ms < attack + hold
          ? 1 - (1 - base) * Math.exp(-3 * ms / attack)
          : base + (peak - base) * Math.exp(-3 * (ms - attack - hold) / release)
        c.lineTo(edgeX + i, heightOf(20 * Math.log10(Math.max(.0001, gain)), h))
      }
      c.lineWidth = 2
      c.strokeStyle = '#ff986b'
      c.stroke()
    }
    c.restore()
    this.board(c, lane, w, h)
    c.fillStyle = '#eeb362'
    for (let i = edgeX; i < lane - 3; i += 7) c.fillRect(i, shut, 3, 1)
    c.fillStyle = '#ffd27a'
    c.fillRect(edgeX, y - 1, span, 2)
    c.beginPath()
    const mid = edgeX + span / 2
    c.roundRect(mid - 32, y - 10, 64, 20, 4)
    c.fill()
    c.fillStyle = '#172821'
    c.textAlign = 'center'
    c.font = 'bold 11px ui-monospace, monospace'
    c.fillText(threshold.toFixed(1) + ' dB', mid, y + .5)
    this.readout(values
      ? 'Detector ' + values[0]!.toFixed(1) + ' dB   /   Gain ' + values[1]!.toFixed(1) + ' dB'
      : 'Gain preview   /   Attack · Hold · Release')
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
        @pointercancel=${this.stop} @lostpointercapture=${this.stop} @keydown=${inputDispatcher.focused(this.key)}></canvas>
      <span></span>`
  }
}
customElements.define('gate-lane', GateLane)
