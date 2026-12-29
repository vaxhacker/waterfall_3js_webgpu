import { observeSize } from '@waterfallsim/studio/ui/observe-size'
import { html, LitElement, type PropertyValues } from 'lit'
import type { CascadeTransit } from '@waterfallsim/studio/scene/cascade'
import { riverFlow } from '@waterfallsim/studio/scene/discharge'
import { evenTransit, fallsHalf, lip, poolFlow, wrinkleRates } from '@waterfallsim/studio/scene/pool-flow'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { whirlField } from '@waterfallsim/studio/scene/whirlpool'
import type { Shore } from '@waterfallsim/studio/ui/chart-land'
import { eachFrame } from '@waterfallsim/studio/ui/each-frame'
import { FlowLines, type PoolView } from '@waterfallsim/studio/ui/flow-lines'
import { FlowPainter } from '@waterfallsim/studio/ui/flow-painter'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import styles from './styles/flow-water.css'

/** Milliseconds from one picture to the next: at most thirty a second. A slow
 * scene pays for one frame in three, like the pictures of MOSS and HUSH, and
 * no picture takes more than a fourteenth of the time. Seven a second are left. */
export const pictureGap = (frame: number, cost: number) => Math.min(150, Math.max(1000 / 30, frame > 20 ? 3 * frame : 0, 14 * cost))

/** The pool from above with the current drawn on it: how fast and which way
 * the water goes, the whirlpool, the wrinkles and the threads of the falls.
 * The current is the one that carries foam and dye in the scene. */
export class FlowWater extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false }, view: { attribute: false }, shore: { attribute: false }, running: { type: Boolean }, readTransit: { attribute: false }, failed: { state: true },
  }
  /** What the water does now, after automation. */
  declare settings: Settings
  declare view: PoolView
  /** Where land lies over the picture. */
  declare shore?: Shore
  declare running: boolean
  declare readTransit?: (() => CascadeTransit) | undefined
  declare private failed: boolean
  private readonly lines = new FlowLines()
  private canvas = this.page()
  private painter: FlowPainter | undefined
  private box = { width: 0, height: 0 }
  private last = 0
  /** When the screen last asked for a picture, how long it takes from one time to the next, and how long a picture takes. */
  private beat = 0
  private frame = 16
  private cost = 0
  /** Seconds of the picture, which has a clock of its own. */
  private time = 0
  private places = [0, 0, 0, 0, 0]
  private still?: { settings: Settings, transit: CascadeTransit }
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)')
  private get moving() { return this.running && !this.calm.matches }
  /** Something changed since the last picture. */
  private stale = true

  constructor() {
    super()
    observeSize(this, ([entry]) => {
      const { width, height } = entry!.contentRect
      if (width < 1 || height < 1) return
      this.box = { width, height }
      this.stale = true
      this.requestUpdate()
    })
    this.failed = this.running = false
    new VisibleMeter(this, 33, () => !this.failed && (this.moving || this.stale), () => this.tick(), () => { this.last = this.beat = 0 }, eachFrame)
  }
  override disconnectedCallback() {
    this.renew()
    // Opening the window again is a new try.
    this.failed = false
    super.disconnectedCallback()
  }
  private page() {
    const canvas = document.createElement('canvas')
    canvas.ariaHidden = 'true'
    canvas.addEventListener('webglcontextlost', () => { if (canvas === this.canvas) this.renew() })
    return canvas
  }
  /** Takes a new canvas, as a lost or returned context leaves the old one useless. */
  private renew() {
    const { painter } = this
    this.canvas = this.page()
    this.painter = undefined
    painter?.release()
    this.requestUpdate()
    this.stale = true
  }
  private transit(s: Settings) {
    const live = this.readTransit?.()
    // Before the first tick of a scene nothing has reached the pool.
    if (live?.seconds) return live
    if (this.still?.settings !== s) this.still = { settings: s, transit: evenTransit(s) }
    return this.still.transit
  }
  private tick() {
    const now = performance.now(), passed = now - this.last
    if (this.beat) this.frame += .15 * (Math.min(100, now - this.beat) - this.frame)
    this.beat = now
    // A resting scene leaves time enough. Frames are seldom right on time.
    if (passed < (this.moving ? pictureGap(this.frame, this.cost) : 1000 / 30) - Math.min(20, this.frame / 2)) return
    this.last = now
    // A picture after a break goes on from where it was.
    this.stale = !this.paint(this.moving ? Math.min(.15, passed / 1000) : 0)
    this.cost += .2 * (Math.min(12, performance.now() - now) - this.cost)
    // A still picture needs no clock until something changes again.
    if (!this.moving && !this.stale) this.requestUpdate()
  }
  /** Whether there is a picture now. */
  private paint(seconds: number) {
    const { settings: s, view, box, lines, places } = this
    if (!s || !view || !box.width) return false
    try {
      this.painter ??= new FlowPainter(this.canvas)
      const { painter } = this
      if (!painter.ready) return false
      this.time += seconds
      wrinkleRates(s).forEach((rate, i) => { places[i]! += rate * seconds })
      const flow = poolFlow(s, this.transit(s), this.time), from = flow.land(-.5), to = flow.land(.5)
      let step = seconds
      for (; step > .05; step -= .05) lines.drift(flow.velocity, .05)
      lines.trace(flow.velocity, view, box, step)
      lines.thread(s, flow, view, this.time)
      const { speed, depth, draw } = whirlField(s), half = fallsHalf(s)
      painter.paint(lines, view, box, this.shore, {
        whirl: [s.whirlX, s.whirlZ, s.whirlRadius, speed], funnel: [depth, draw, s.whirlFoam, s.whirlArms],
        places, time: this.time, foot: [from.x, from.z, to.x, to.z], landing: Math.min(1, riverFlow(s) / 4) * (1 - s.freeze / 100),
        lip: [lip.x, lip.z, half(0), half(1)],
      })
    } catch (error) {
      console.warn('Hydrodynamics cannot draw its picture', error)
      this.failed = true
    }
    return true
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.size) this.stale = true
  }
  protected override render() {
    return this.failed ? html`<p>The picture needs WebGL 2.</p>` : html`${this.canvas}`
  }
}
customElements.define('flow-water', FlowWater)
