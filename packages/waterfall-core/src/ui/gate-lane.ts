import { amplitudeDb, dbAmplitude } from '@waterfallsim/sdk/audio/decibels'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, type PropertyValues } from 'lit'
import { gate } from '@waterfallsim/studio/scene/gate-design'
import { InsertPad } from '@waterfallsim/studio/ui/insert-pad'
import '@waterfallsim/studio/ui/level-gauge'
import type { LevelGauge } from '@waterfallsim/studio/ui/level-gauge'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { clamp, tenth } from '@waterfallsim/studio/ui/motion-pad'
import style from './styles/gate-lane.css'

const [, lowest, highest] = gate.controls.audioGateThreshold
const count = 320, column = 3, edge = 12
const gainMarks = [0, -10, -20, -30, -40, -50, -60, -70, -80]
const phosphor = '#a3ffcc'
const amber = '#ffcc72'
/** Height of a level in dBFS, from the top. */
const heightOf = (db: number, h: number) => edge + (highest - db) / (highest - lowest) * (h - 2 * edge)

export class GateLane extends InsertPad {
  static override styles = [...super.styles, style]
  static override properties = { ...super.properties, tell: { attribute: false } }
  /** Gets with every picture whether the gate is open, or nothing while it rests. */
  declare tell: (open: boolean | undefined) => void
  protected readonly label = 'Threshold line'
  protected readonly help = 'Open threshold in dBFS'
  protected override get interval() { return 33 }
  private readonly levels = new Float32Array(count).fill(lowest)
  private readonly gains = new Float32Array(count)
  private readonly opens = new Uint8Array(count)
  private next = 0
  private filled = 0
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private gauge!: LevelGauge
  /** Smoothed gain in the original indicator's square-root scale. */
  private lift = 1

  private source: Float32Array | undefined
  private get field() { return this.keys.audioGateThreshold }

  protected override firstUpdated() {
    super.firstUpdated()
    this.gauge = requiredElements(this.renderRoot)<LevelGauge>('level-gauge')
  }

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
    if (values) this.lift += (dbAmplitude(values[1]! / 2) - this.lift) * .6
    else this.lift = 1
    this.tell(values ? values[2]! > 0 : undefined)

    const s = this.shown, k = this.keys, threshold = s[this.field]
    // Keep the original lift response and undo its compression for the dB scale.
    this.gauge.value = tenth(Math.max(lowest, 2 * amplitudeDb(this.lift)))
    this.gauge.marker = s[k.audioGateFloor]
    this.gauge.label = values ? 'Gate gain' : 'Gate gain preview'
    const edgeX = 34, lane = w - 10, span = lane - edgeX
    const y = heightOf(threshold, h)
    const shut = heightOf(Math.max(lowest, threshold - this.shown[this.keys.audioGateGap]), h)
    c.clearRect(0, 0, w, h)
    this.graticule(c, edgeX, span, h)
    c.save()
    c.beginPath()
    c.rect(edgeX, edge - 3, span, h - edge * 2 + 6)
    c.clip()
    c.lineJoin = 'round'
    c.lineCap = 'round'
    c.beginPath()
    if (values) {
      const still = this.reduced.matches
      const points = Math.min(still ? count : this.filled, Math.ceil(span / column))
      for (let i = 0; i < points; i++) {
        const at = (this.next - 1 - (still ? 0 : i) + count) % count
        const x = lane - (i + 1) * column
        const top = heightOf(this.levels[at]!, h)
        c.fillStyle = this.opens[at] ? '#40babb83' : '#6a928d62'
        c.fillRect(x, top, column, h - edge - top)
        c.fillStyle = this.opens[at] ? '#7becee' : '#a6bdb7'
        c.fillRect(x, top, column, 2)
        c.lineTo(x + column / 2, heightOf(this.gains[at]!, h))
      }
      this.trace(c)
    } else {
      // Show the gain response to one opening followed by hold and release.
      // Match the kernel's exponential time constants. No invented input history.
      const attack = s[k.audioGateAttack], hold = s[k.audioGateHold]
      const release = s[k.audioGateRelease], floor = s[k.audioGateFloor]
      const shutGain = s[k.audioGateExpand] && s[k.audioGateRatio] === 1 ? 1 : floor <= lowest ? 0 : 10 ** (floor / 20)
      const base = 1 - s[k.audioGateMix] / 100 * (1 - shutGain)
      const duration = attack + hold + release * 2
      const peak = 1 - (1 - base) * Math.exp(-3 * (attack + hold) / attack)
      for (let i = 0; i <= span; i++) {
        const ms = duration * (i / span - .06) / .92
        const gain = ms < 0 ? base : ms < attack + hold
          ? 1 - (1 - base) * Math.exp(-3 * ms / attack)
          : base + (peak - base) * Math.exp(-3 * (ms - attack - hold) / release)
        c.lineTo(edgeX + i, heightOf(amplitudeDb(Math.max(.0001, gain)), h))
      }
      this.trace(c)
      const wash = c.createLinearGradient(0, edge, 0, h - edge)
      wash.addColorStop(0, '#7affbb43')
      wash.addColorStop(.55, '#2be6b61a')
      wash.addColorStop(1, '#1fcbb403')
      c.lineTo(lane, h - edge)
      c.lineTo(edgeX, h - edge)
      c.closePath()
      c.fillStyle = wash
      c.fill()
      // The break in the envelope marks the start of release. It still
      // lines up when an extreme Hold leaves only a few pixels of decay.
      const x = edgeX + span * (.06 + .92 * (attack + hold) / duration)
      const top = heightOf(amplitudeDb(peak), h)
      c.fillStyle = '#96fac467'
      for (let i = top; i < h - edge; i += 5) c.fillRect(Math.round(x), i, 1, 2)
      c.fillStyle = '#09241e'
      c.strokeStyle = phosphor
      c.lineWidth = 1.5
      c.beginPath()
      c.arc(x, top, 3, 0, 2 * Math.PI)
      c.fill()
      c.stroke()
    }
    c.restore()
    this.cursor(c, edgeX, span, y, shut, threshold)
    if (w < 420) {
      const range = `Open ${threshold.toFixed(1)} · Close ${(threshold - s[k.audioGateGap]).toFixed(1)} dBFS`
      this.readout(range + '\n' + (values ? `Key ${values[0]!.toFixed(1)} · Gain ${values[1]!.toFixed(1)} dB` : 'Gain preview'))
      return
    }
    this.readout(values
      ? 'Detector ' + values[0]!.toFixed(1) + ' dBFS   /   Gain ' + values[1]!.toFixed(1) + ' dB'
      : w >= 520 ? 'Gain preview   /   Attack ' + tenth(s[k.audioGateAttack]) + ' ms   ·   Hold ' + Math.round(s[k.audioGateHold]) +
        ' ms   ·   Release ' + Math.round(s[k.audioGateRelease]) + ' ms'
      : 'Gain preview   /   Attack · Hold · Release')
  }

  private graticule(c: CanvasRenderingContext2D, x: number, span: number, h: number) {
    c.font = '10px ui-monospace, monospace'
    c.textBaseline = 'middle'
    c.textAlign = 'right'
    for (let db = 0; db >= lowest; db -= 5) {
      const row = Math.round(heightOf(db, h))
      const major = db % 20 === 0
      c.fillStyle = major ? '#9ae4c23b' : '#9ae4c212'
      c.fillRect(x, row, span, 1)
      c.fillStyle = major ? '#c0decc' : '#68897b'
      c.fillRect(x - (major ? 4 : 2), row, major ? 4 : 2, 1)
      if (major) c.fillText(String(db), x - 7, row + .5)
    }
    // Fine edge divisions and a dotted centre rule, like a scope reticle.
    const fine = span > 300 ? 5 : 2
    for (let i = 0; i <= 10 * fine; i++) {
      const at = x + Math.round(span * i / (10 * fine))
      if (!(i % fine)) {
        c.fillStyle = '#90e1c326'
        c.fillRect(at, edge, 1, h - edge * 2)
      }
      c.fillStyle = '#aadfc77a'
      c.fillRect(at, edge, 1, 3)
      c.fillRect(at, h - edge - 2, 1, 3)
      c.fillRect(at, Math.round(h / 2) - 1, 1, 3)
    }
  }

  private trace(c: CanvasRenderingContext2D) {
    c.strokeStyle = '#37ef9240'
    c.lineWidth = 5
    c.stroke()
    c.strokeStyle = phosphor
    c.lineWidth = 1.7
    c.stroke()
  }

  private cursor(c: CanvasRenderingContext2D, x: number, span: number, y: number, shut: number, threshold: number) {
    c.fillStyle = '#f2b5572b'
    c.fillRect(x, y, span, shut - y)
    c.fillStyle = amber
    for (let i = x; i < x + span - 3; i += 7) c.fillRect(i, Math.round(shut), 3, 1)
    c.fillRect(x, y - 1, span, 2)
    if (span < 376) return
    // Keep the grip off
    // both thresholds, with a short leader back to the open line.
    const mid = Math.round(x + span / 2), stacked = span < 206
    const width = Math.min(span, stacked ? 122 : 212), height = stacked ? 34 : 21
    const top = y >= edge + height + 6 ? Math.round(y) - height - 6 : Math.round(shut) + 6
    c.fillRect(mid, y, 1, (top < y ? top + height : top) - y)
    c.fillStyle = '#161f19'
    c.strokeStyle = amber
    c.lineWidth = 1
    c.beginPath()
    c.roundRect(mid - width / 2, top, width, height, 3)
    c.fill()
    c.stroke()
    c.fillStyle = '#ffda93'
    c.textAlign = 'center'
    c.font = 'bold 11px ui-monospace, monospace'
    const open = `Open ${threshold.toFixed(1)}`, close = `Close ${(threshold - this.shown[this.keys.audioGateGap]).toFixed(1)} dBFS`
    if (stacked) {
      c.fillText(open + ' dBFS', mid, top + 10, width - 8)
      c.fillText(close, mid, top + 24, width - 8)
    } else c.fillText(`${open} · ${close}`, mid, top + height / 2, width - 8)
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
        aria-valuemin=${lowest} aria-valuemax=${highest} aria-valuenow=${db} aria-valuetext=${`Open ${db} dBFS, close ${+(db - this.settings[this.keys.audioGateGap]).toFixed(1)} dBFS`}
        aria-description=${this.help} data-tip=${this.help}
        @pointerdown=${this.start} @pointermove=${this.move} @pointerup=${this.stop}
        @pointercancel=${this.stop} @lostpointercapture=${this.stop} @keydown=${inputDispatcher.focused(this.key)}></canvas>
      <span></span>
      <aside data-tip="Gain in dB. The amber stop marks Floor. Preview shows the fully open gate.">
        <level-gauge vertical label="Gate gain preview" unit="dB" .min=${lowest} .max=${highest} .marks=${gainMarks}></level-gauge>
        <b>Gain <small>dB</small></b>
      </aside>`
  }
}
customElements.define('gate-lane', GateLane)
