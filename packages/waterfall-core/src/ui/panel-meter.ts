import { html, LitElement, nothing, svg } from 'lit'
import { type Arc, arcPoint, arcShare } from '@waterfallsim/studio/ui/arc-slider'
import { DrawingDrag } from '@waterfallsim/studio/ui/drawing-drag'
import { emit } from '@waterfallsim/studio/ui/events'
import { snap } from '@waterfallsim/studio/ui/press-drag'
import styles from './styles/panel-meter.css'

/** The scale, in degrees from straight up. */
const arc: Arc = { from: -46, to: 46 }
/** The needle turns around a point under the face, in units of the drawing. */
const axis = { x: 100, y: 124 } as const
const rim = 88
const turn = (share: number) => arc.from + (arc.to - arc.from) * Math.min(1, Math.max(0, share))
const spot = (degrees: number, radius: number) => {
  const [x, y] = arcPoint(degrees, radius)
  return `${(axis.x + x).toFixed(2)} ${(axis.y + y).toFixed(2)}`
}
const line = (degrees: number, from: number, to: number) => `M${spot(degrees, from)}L${spot(degrees, to)}`

/** A meter with a needle. The needle shows what there is right now, and the
 * mark on the scale what is set. Drag anywhere on the face to move the mark.
 *
 * It takes the pointer only. Give the value a slider beside it.
 *
 * @fires meter-input with the new value
 * @cssprop --meter-lit how brightly the face glows, from 0 to 1
 * @cssprop --meter-mark size of the mark. Raise it while the slider beside it has the keyboard.
 */
export class PanelMeter extends LitElement {
  static override styles = styles
  static override properties = {
    value: { type: Number }, live: { type: Number }, min: { type: Number }, max: { type: Number }, step: { type: Number },
    marks: { attribute: false }, between: { type: Number }, caption: {}, idle: {},
  }
  /** What is set, and what it is right now. */
  declare value: number
  declare live: number
  declare min: number
  declare max: number
  declare step: number
  /** Values with a number at the scale, and the short lines between two of them. */
  declare marks: readonly number[]
  declare between: number
  /** A word on the face. */
  declare caption: string
  /** Why it cannot be moved now. */
  declare idle: string | undefined
  private readonly pull = new DrawingDrag()

  constructor() {
    super()
    this.value = this.live = this.min = 0
    this.max = 1
    this.step = 0.01
    this.marks = []
    this.between = 5
    this.caption = ''
  }
  /** Lets go of a drag and puts nothing back. For a scene that is no longer the same. */
  drop() { this.pull.drop() }
  private share(value: number) { return (value - this.min) / (this.max - this.min) }
  private readonly grab = (event: PointerEvent) => {
    if (this.idle) return
    const { min, max, step, value } = this, { left, top, width, height } = this.getBoundingClientRect()
    const scale = 200 / width, x = (event.clientX - left) * scale - axis.x, y = (event.clientY - top) * (112 / height) - axis.y
    const set = (next: number) => { if (next !== this.value) emit(this, 'meter-input', next) }
    const at = (across: number, down: number) => snap(min + arcShare(arc, x + across * scale, Math.min(-8, y + down * scale)) * (max - min), min, max, step)
    this.pull.start(event, { press: () => set(at(0, 0)), move: (across, down) => set(at(across, down)), undo: () => set(value) })
  }
  private scale() {
    const { marks, between } = this, long = marks.map((mark) => line(turn(this.share(mark)), rim, rim + 9)).join('')
    const short = marks.slice(1).flatMap((mark, i) => Array.from({ length: between - 1 }, (_, k) => {
      const start = marks[i] ?? mark
      return line(turn(this.share(start + ((mark - start) * (k + 1)) / between)), rim, rim + 5)
    })).join('')
    return svg`<path class="rail" d=${`M${spot(arc.from, rim)}A${rim} ${rim} 0 0 1 ${spot(arc.to, rim)}`}/><path class="fine" d=${short}/><path class="main" d=${long}/>
      ${marks.map((mark) => {
        const [x, y] = arcPoint(turn(this.share(mark)), rim - 11)
        return svg`<text x=${axis.x + x} y=${axis.y + y + 4}>${mark}</text>`
      })}`
  }
  protected override render() {
    const { pull, idle } = this
    return html`<svg viewBox="0 0 200 112" aria-hidden="true" ?data-idle=${!!idle} data-tip=${idle ?? nothing}
      @pointerdown=${this.grab} @pointermove=${pull.move} @pointerup=${pull.end} @pointercancel=${pull.cancel}>
      <defs><radialGradient id="lit" cx=".5" cy="1.05" r="1.05"><stop stop-color="#c8ff3d"/><stop offset=".45" stop-color="#6fdc12"/><stop offset="1" stop-color="#1c6a05"/></radialGradient></defs>
      <rect class="face" width="200" height="112" rx="7"/><rect class="lit" width="200" height="112" rx="7" fill="url(#lit)"/>
      ${this.scale()}<text class="caption" x="100" y="88">${this.caption}</text>
      <g transform=${`translate(${spot(turn(this.share(this.value)), rim)}) rotate(${turn(this.share(this.value)).toFixed(2)})`}><path class="mark" d="M-5.500 -13.500H5.500L0 -2.500Z"/></g>
      <g class="needle" transform=${`rotate(${turn(this.share(this.live)).toFixed(2)} ${axis.x} ${axis.y})`}><path d=${`M${axis.x - 1.6} ${axis.y}L${axis.x - 0.5} ${axis.y - rim - 5}H${axis.x + 0.5}L${axis.x + 1.6} ${axis.y}Z`}/></g>
      <path class="cover" d="M62 112Q66 97 100 97T138 112Z"/>
    </svg>`
  }
}
customElements.define('panel-meter', PanelMeter)
