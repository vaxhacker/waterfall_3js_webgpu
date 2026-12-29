import { html, LitElement, nothing } from 'lit'
import { controls } from '@waterfallsim/studio/scene/settings'
import { DrawingDrag } from '@waterfallsim/studio/ui/drawing-drag'
import { emit } from '@waterfallsim/studio/ui/events'
import { snap } from '@waterfallsim/studio/ui/press-drag'
import { requiredElements } from '@waterfallsim/sdk/dom'
import styles from './styles/pulse-strip.css'

const [, slowest, fastest, rateStep] = controls.wasteRate
const share = (rate: number) => (rate - slowest) / (fastest - slowest)
/** A wave that gets faster toward the right, as the scale below it says. It
 * runs from full light at the top to the full depth of a pulse. */
const cycles = 14, points = 900
const wave = Array.from({ length: points + 1 }, (_, i) => {
  const x = i / points
  return `${i ? 'L' : 'M'}${(1000 * x).toFixed(1)} ${(50 - 50 * Math.cos(2 * Math.PI * cycles * x * x)).toFixed(2)}`
}).join('')
export const pulseMarks = [0, 0.5, 1, 1.5, 2, 2.5, 3]

/** Pulse depth and Pulse frequency as one point on a strip of chart paper. Pull
 * the point down for deeper pulses and to the right for faster ones. The
 * pen beside it goes up and down with the light.
 *
 * It takes the pointer only. Give both values their own sliders beside it.
 *
 * @fires tune with `wastePulse` and `wasteRate`
 * @cssprop --point size of the point. Raise it while a slider beside it has the keyboard.
 */
export class PulseStrip extends LitElement {
  static override styles = styles
  static override properties = { depth: { type: Number }, rate: { type: Number }, light: { type: Number }, idle: {} }
  declare depth: number
  declare rate: number
  /** How bright the waste is right now, from 0 to 1. */
  declare light: number
  /** Why it cannot be moved now. */
  declare idle: string | undefined
  private readonly pull = new DrawingDrag()

  constructor() {
    super()
    this.depth = 0
    this.rate = this.light = 1
  }
  /** Lets go of a drag and puts nothing back. For a scene that is no longer the same. */
  drop() { this.pull.drop() }
  private set(x: number, y: number) {
    const wastePulse = snap(y, 0, 1, controls.wastePulse[3]), wasteRate = snap(slowest + Math.min(1, Math.max(0, x)) * (fastest - slowest), slowest, fastest, rateStep)
    const patch = { ...(wastePulse !== this.depth && { wastePulse }), ...(wasteRate !== this.rate && { wasteRate }) }
    if (Object.keys(patch).length) emit(this, 'tune', patch)
  }
  private readonly grab = (event: PointerEvent) => {
    if (this.idle) return
    const { depth, rate } = this, box = requiredElements(this.renderRoot)('.paper').getBoundingClientRect(), { clientX, clientY } = event
    this.pull.start(event, {
      press: () => this.set((clientX - box.x) / box.width, (clientY - box.y) / box.height),
      move: (across, down) => this.set(share(rate) + across / box.width, depth + down / box.height),
      undo: () => this.set(share(rate), depth),
    })
  }
  protected override render() {
    const { depth, rate, light, idle, pull } = this, x = (100 * share(rate)).toFixed(2)
    return html`<div class="strip" aria-hidden="true" ?data-idle=${!!idle} data-tip=${idle ?? nothing}
        @pointerdown=${this.grab} @pointermove=${pull.move} @pointerup=${pull.end} @pointercancel=${pull.cancel}>
        <div class="paper">
          <svg viewBox="0 0 1000 100" preserveAspectRatio="none"><path class="most" d=${wave}/><path class="ink" d=${wave} style=${`transform:scaleY(${depth})`}/></svg>
          <i class="rod" style=${`left:${x}%`}></i>
          <i class="pen" style=${`left:${x}%;top:${(100 * (1 - light)).toFixed(2)}%`}></i>
          <i class="point" style=${`left:${x}%;top:${(100 * depth).toFixed(2)}%`}></i>
        </div>
      </div>
      <div class="scale" aria-hidden="true">${pulseMarks.map((mark) => html`<span style=${`left:${(100 * Math.max(0, share(mark))).toFixed(2)}%`}>${mark}</span>`)}</div>`
  }
}
customElements.define('pulse-strip', PulseStrip)
