import { html, LitElement, type PropertyValues } from 'lit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { DropOptics, DropSurface } from '@waterfallsim/studio/ui/drop-optics'
import { eachFrame } from '@waterfallsim/studio/ui/each-frame'
import { paintBath, paintTube } from '@waterfallsim/studio/ui/tension-painter'
import { pendant, releaseFrame, type TensionSample, tip } from '@waterfallsim/studio/ui/tension-model'
import { rippleInstant, RippleTray } from '@waterfallsim/studio/ui/tension-ripples'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import styles from './styles/tension-glass.css'

/** The tube, its pendant drop and a cut through the sample bath. The glass
 * only runs while a drop is falling or the disturbance is still passing. */
export class TensionGlass extends LitElement {
  static override styles = styles
  static override properties = { source: { attribute: false }, sample: { attribute: false }, overhead: { type: Boolean } }
  declare source: Settings
  declare sample: TensionSample
  declare overhead: boolean
  private tray?: RippleTray
  private atX = .5
  private atY = .46
  private readonly optics = new DropOptics()
  private readonly layer = document.createElement('canvas')
  private readonly bead = new DropSurface(this.layer)
  private readonly less = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly resize = new ResizeObserver(() => this.draw())
  private start = -Infinity
  private still: number | undefined
  private last = -Infinity
  private readonly meter = new VisibleMeter(this, 32, () => {
    this.draw()
    return Number.isFinite(this.start)
  }, () => {
    if (performance.now() - this.last >= 30) this.draw()
  }, () => { this.start = -Infinity }, eachFrame)

  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
    this.less.addEventListener('change', this.reset)
  }
  override disconnectedCallback() {
    this.stop()
    this.resize.disconnect()
    this.less.removeEventListener('change', this.reset)
    super.disconnectedCallback()
  }
  readonly reset = () => {
    this.stop()
    this.atX = .5
    this.atY = .46
    this.requestUpdate()
  }
  private stop() {
    this.start = -Infinity
    window.clearTimeout(this.still)
    this.still = undefined
  }
  release(x = .5, y = .46) {
    this.stop()
    this.atX = Math.max(0, Math.min(1, x))
    this.atY = Math.max(0, Math.min(1, y))
    if (!this.less.matches) this.start = performance.now()
    // With reduced motion show a single impact, then return to rest.
    else if (!this.overhead) this.still = window.setTimeout(this.reset, 650)
    this.requestUpdate()
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('source')) this.optics.prepare(this.source)
  }

  private draw() {
    if (!this.hasUpdated || !this.meter.shown) return
    this.last = performance.now()
    const age = this.still === undefined ? (this.last - this.start) / 1000 : .8
    if (Number.isFinite(this.start) && age >= (this.overhead ? 10 * rippleInstant : 2.1)) {
      this.start = -Infinity
      this.requestUpdate()
      return
    }
    const canvas = this.renderRoot.querySelector('canvas')
    if (!canvas) return
    const pen = canvas.getContext('2d')
    const w = this.clientWidth, h = this.clientHeight
    if (!pen || !w || !h) return
    const ratio = Math.min(2, devicePixelRatio)
    if (canvas.width !== Math.round(w * ratio)) canvas.width = Math.round(w * ratio)
    if (canvas.height !== Math.round(h * ratio)) canvas.height = Math.round(h * ratio)
    pen.setTransform(ratio, 0, 0, ratio, 0, 0)
    pen.clearRect(0, 0, w, h)

    const s = this.sample, cx = w / 2, lip = .16 * h, line = .687 * h
    if (this.overhead) {
      const time = Math.min(rippleInstant, age / 10)
      this.tray ??= new RippleTray()
      this.tray.paint(pen, w, h, s, this.atX, this.atY, time)
      return
    }
    const full = pendant(s.radius, 1)
    // Ease the magnification down as the drop fills the glass. At the
    // high end a longer drop still looks longer and the ruler follows.
    const scale = Math.min(1 / Math.hypot(1 / (100 * h), full.height / ((line - lip) * .94)), .24 * w / Math.max(s.radius, tip))
    const frame = Number.isFinite(age) ? releaseFrame(s, age, (line - lip) / scale) : undefined
    this.bead.begin(w, h)
    const paint = (drop: typeof full, top: number) => {
      const half = drop.height * scale / 2
      this.optics.paintProfile(this.bead, drop.profile, cx, top + half, scale, half)
    }
    if (!frame) paint(full, lip)
    else {
      if (frame.fill) paint(pendant(s.radius * Math.cbrt(frame.fill), 1), lip)
      if (lip + frame.top * scale < h) paint(frame.drop, lip + frame.top * scale)
    }
    this.bead.show()
    pen.drawImage(this.layer, 0, 0, w, h)
    paintTube(pen, cx, lip, tip * scale, scale, w, line - Math.max(0, Math.min(.25 * h, s.rise * scale)) * .74)
    paintBath(pen, s, w, h, line, scale, frame?.time ?? -1, this.layer)
  }

  protected override render() { return html`<canvas aria-hidden="true"></canvas>` }
}
customElements.define('tension-glass', TensionGlass)
