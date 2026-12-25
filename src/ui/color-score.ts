/**
 * The picture and its score, one above the other. A line crosses both. Where
 * it finds a new color, a shape is printed on the paper right below, higher
 * for a higher note. Each pass prints over the one before it.
 */
import { html, LitElement } from 'lit'
import type { VideoFeed } from '../gpu/video-monitor'
import { octaves, sweepPosition, type PictureColors, type Sweep, type Tone } from '../sim/color-sweep'
import { fitCrop, wholeScene, type SceneCrop } from '../sim/scene-crop'
import type { Settings } from '../sim/settings'
import { drawShape, inkOf, shapeOf } from './color-shapes'
import { emit } from './events'
import { arrowStep, PressDrag } from './press-drag'
import { VisibleMeter } from './visible-meter'
import './scene-glass'
import styles from './styles/color-score.css'

interface Mark { x: number, note: number, tone: Tone, hit: number, step: number }
const ink = '#191510', red = '#d5301f'
/** Marks of the pass before last are gone. */
const kept = 2

export class ColorScore extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false }, live: { attribute: false }, picture: { attribute: false }, watchVideo: { attribute: false }, running: { type: Boolean },
  }
  /** The scene's own values, which a drag starts from. */
  declare settings: Settings
  /** The values now, with everything that moves them. */
  declare live: Settings
  declare picture?: PictureColors | undefined
  declare watchVideo?: VideoFeed | undefined
  declare running: boolean
  private marks: Mark[] = []
  private last = -1
  private readonly gesture = new PressDrag()
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly resize = new ResizeObserver(() => this.paint())

  constructor() {
    super()
    this.running = false
    new VisibleMeter(this, 33, () => this.running, () => this.paint())
  }
  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
  }
  override disconnectedCallback() {
    this.resize.disconnect()
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: Map<PropertyKey, unknown>) {
    const before = changed.get('live') as Sweep | undefined, now = this.live
    // Another wheel or another place: what is printed was read differently.
    if (before && (['sweepWheel', 'sweepPath', 'sweepBars'] as const).some((key) => before[key] !== now[key])) this.marks = []
  }
  protected override updated() { this.paint() }

  /** The whole width, because the line crosses all of it. An upright picture
   * shows the part around the reading height. */
  private readonly cut = (shape: number): SceneCrop => {
    const aspect = this.picture?.aspect ?? shape
    return aspect < shape ? fitCrop(aspect, shape, .5, 1 - (this.live?.sweepHeight ?? 50) / 100) : wholeScene
  }

  private pen(id: string) {
    const canvas = this.renderRoot.querySelector<HTMLCanvasElement>(id)
    const pen = canvas?.getContext('2d')
    if (!canvas || !pen) return
    const density = Math.min(2, devicePixelRatio), { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return
    if (canvas.width !== Math.round(width * density) || canvas.height !== Math.round(height * density)) {
      canvas.width = Math.round(width * density)
      canvas.height = Math.round(height * density)
    }
    pen.setTransform(density, 0, 0, density, 0, 0)
    pen.clearRect(0, 0, width, height)
    return { pen, width, height }
  }

  /** Draws the line where it is heard, and prints what it struck. */
  private paint() {
    const { picture, live: s } = this
    if (!picture || !s) return
    const tick = picture.tick, x = sweepPosition(s, tick), beat = picture.beat(s, tick)
    if (beat.step !== this.last) {
      if (beat.step < this.last) this.marks = []
      this.last = beat.step
      if (beat.hit && this.running) this.marks.push({ x: beat.x, note: beat.note, tone: beat.tone, hit: beat.hit, step: beat.step })
    }
    const length = 8 * Math.max(1, Math.round(s.sweepBars))
    this.marks = this.marks.filter((mark) => beat.step - mark.step < kept * length)
    this.drawSight(x, beat.step, tick)
    this.drawPaper(x, beat.step, tick, length)
    emit(this, 'sweep-tone', picture.seen ? picture.at(s, x) : undefined)
  }
  /** How long ago a mark was struck, from one down to zero in half a beat. */
  private glow(mark: Mark, tick: number) {
    return this.calm.matches ? 0 : Math.max(0, 1 - (tick / 2 - mark.step) / 1.5)
  }
  private drawSight(x: number, step: number, tick: number) {
    const sheet = this.pen('#sight')
    if (!sheet) return
    const { pen, width, height } = sheet, s = this.live
    const crop = this.cut(width / height), full = height / crop.height
    const at = x * width, middle = (1 - s.sweepHeight / 100 - crop.y) * full + height / 2, half = Math.max(full / 72, s.sweepSpan / 200 * full)
    const top = Math.max(1, middle - half), end = Math.min(height - 1, middle + half)
    pen.fillStyle = '#fff'
    pen.fillRect(at - .75, 0, 1.5, height)
    // The part that reads.
    pen.fillStyle = red
    pen.fillRect(at - 2.5, top, 5, end - top)
    pen.fillStyle = '#fff'
    for (const y of [top, end]) pen.fillRect(at - 9, y - 1, 18, 2)
    const fresh = this.marks.at(-1)
    if (!fresh || step - fresh.step > 1) return
    const glow = this.glow(fresh, tick)
    if (!glow) return
    pen.globalAlpha = glow
    pen.strokeStyle = '#fff'
    pen.lineWidth = 2
    pen.fillStyle = inkOf(fresh.tone)
    drawShape(pen, shapeOf(fresh.tone), fresh.x * width, (top + end) / 2, 20 + 34 * (1 - glow))
    pen.stroke()
    pen.globalAlpha = 1
  }
  private drawPaper(x: number, step: number, tick: number, length: number) {
    const sheet = this.pen('#paper')
    if (!sheet) return
    const { pen, width, height } = sheet, edge = 15
    const y = (note: number) => height - edge - (height - 2 * edge) * note / (octaves - 1)
    // One rule for each octave, and a tick for each beat.
    pen.fillStyle = '#1915102b'
    for (const note of [0, 12]) pen.fillRect(0, y(note) - .5, width, 1)
    for (let beat = 0; beat <= length / 2; beat++) pen.fillRect(Math.min(width - 1, 2 * beat / length * width), height - (beat % 4 ? 5 : 10), 1, 10)

    // The melody as one thin line, then its notes.
    const now = this.marks.filter((mark) => step - mark.step < length)
    pen.strokeStyle = ink
    pen.lineWidth = 1
    pen.beginPath()
    let before: Mark | undefined
    for (const mark of now) {
      // The line starts again where the sweep does.
      if (before && Math.floor(before.step / length) === Math.floor(mark.step / length)) pen.lineTo(mark.x * width, y(mark.note))
      else pen.moveTo(mark.x * width, y(mark.note))
      before = mark
    }
    pen.stroke()
    for (const mark of this.marks) {
      const age = step - mark.step
      // The last pass stays ahead of the line, faint, until it is printed over.
      pen.globalAlpha = age < length ? 1 - .45 * age / length : .28 * (1 - (age - length) / length)
      pen.fillStyle = inkOf(mark.tone)
      const swell = 1 + .55 * this.glow(mark, tick)
      drawShape(pen, shapeOf(mark.tone), Math.min(width - 9, Math.max(9, mark.x * width)), y(mark.note), (9 + 17 * (mark.hit - .5) * 2) * swell)
    }
    pen.globalAlpha = 1
    pen.fillStyle = red
    pen.fillRect(x * width - 1, 0, 2, height)
  }

  private move(height: number) {
    const next = Math.round(Math.min(100, Math.max(0, height)))
    if (next !== this.settings.sweepHeight) emit(this, 'tune', { sweepHeight: next })
  }
  private readonly start = (event: PointerEvent) => {
    const box = (event.currentTarget as Element).getBoundingClientRect(), from = this.settings.sweepHeight
    const crop = this.cut(box.width / box.height), full = box.height / crop.height
    const pressed = 100 * (1 - crop.y - (event.clientY - box.top - box.height / 2) / full)
    this.gesture.start(event, {
      press: () => this.move(pressed),
      move: (_across, down) => this.move(from - 100 * down / full),
      undo: () => this.move(from),
    })
  }
  private readonly step = (event: KeyboardEvent) => {
    if (this.gesture.escape(event)) return
    const step = arrowStep(event)
    if (!step) return
    event.preventDefault()
    event.stopPropagation()
    this.move(this.settings.sweepHeight + step[0] + step[1])
  }

  protected override render() {
    const { sweepHeight } = this.settings, hint = 'Drag up or down to choose the part of the picture that is read.'
    return html`<div class="picture" role="slider" tabindex="0" aria-label="Reading height" aria-valuemin="0" aria-valuemax="100"
        aria-valuenow=${sweepHeight} aria-valuetext=${`${sweepHeight}%`} aria-orientation="vertical" aria-description=${hint} data-tip=${hint}
        @pointerdown=${this.start} @pointermove=${this.gesture.move} @pointerup=${this.gesture.end} @pointercancel=${this.gesture.cancel} @keydown=${this.step}>
        <scene-glass .cut=${this.cut} .watchVideo=${this.watchVideo} label="Your scene, live"></scene-glass>
        <canvas id="sight" aria-hidden="true"></canvas>
      </div>
      <canvas id="paper" role="img" aria-label="The notes of the last two sweeps"></canvas>`
  }
}
customElements.define('color-score', ColorScore)
