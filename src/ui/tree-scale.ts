import { html, nothing } from 'lit'
import type { VideoFeed } from '../gpu/video-monitor'
import { controls } from '../sim/settings'
import { emit } from './events'
import { LivePicture, showPicture, type Sheet } from './live-picture'
import { clamp } from './plate-brush'
import { PressDrag, snap } from './press-drag'
import { footRadius, paintFalls, paintFerns, paintRedwood, personPath, type Ground, type RedwoodLook } from './redwood-drawing'
import { requiredElements } from './required-element'
import './redwood-glass'
import styles from './styles/tree-scale.css'

/** Metres from the ground to the upper edge. tree-scale.css uses the same number. */
export const scaleTop = 118
const [, lowest, highest, step] = controls.redwoodHeight
const marks = [20, 40, 60, 80, 100]
type Painter = (ground: Ground, width: number) => Iterable<unknown>

/** A redwood drawn to scale beside a person and the falls. Its top can be
 * dragged to change the height. The drawing stretches at once and is painted
 * again as soon as there is time.
 *
 * @fires tune with redwoodHeight */
export class TreeScale extends LivePicture {
  static override styles = styles
  static override properties = {
    look: { attribute: false }, height: { type: Number }, ferns: { type: Number }, inView: { type: Number },
    watchVideo: { attribute: false }, real: { state: true },
  }
  /** The tree as it is set. */
  declare look: RedwoodLook
  /** Its height right now, after automation. */
  declare height: number
  declare ferns: number
  /** Metres of the trunk that the picture on the left shows. */
  declare inView?: number | undefined
  declare watchVideo?: VideoFeed | undefined
  /** The scene draws the tree itself. Until then, and without trees, there is a drawing. */
  declare private real: boolean
  private readonly pull = new PressDrag()
  constructor() {
    super()
    this.real = false
  }
  private readonly painted = new WeakMap<HTMLCanvasElement, string>()
  private drawn = 0

  private get find() { return requiredElements(this.renderRoot) }

  protected override *paint({ density }: Sheet) {
    const { look, ferns, find } = this, axis = find('.axis').offsetLeft
    const tree = find<HTMLCanvasElement>('canvas.tree')
    if (!this.real) yield* this.cover(tree, density, Object.values(look).join(), ({ c, y, scale }) =>
      this.redwood({ c, x: axis - tree.offsetLeft, y, scale }, look, (this.clientWidth - axis) / scale))
    if (this.drawn !== look.height) {
      this.drawn = look.height
      this.stretch()
    }
    yield* this.cover(find('.falls'), density, '', ({ c, y, scale }, width) => paintFalls({ c, x: width / 2, y, scale }))
    yield* this.cover(find('.ferns'), density, String(ferns), (ground, width) => paintFerns(ground, width, ferns))
  }
  /** The branches keep to the room beside the trunk, in metres. The top of a very high tree fades into the fog. */
  private *redwood(ground: Ground, look: RedwoodLook, room: number) {
    yield* paintRedwood(ground, look, { spread: clamp(room / 1.9, 4, 8.4) })
    const { c, y } = ground, fog = c.createLinearGradient(0, 0, 0, .42 * y)
    fog.addColorStop(0, '#e4e9e6c0')
    fog.addColorStop(1, '#d3dad600')
    c.globalCompositeOperation = 'source-atop'
    c.fillStyle = fog
    c.fillRect(-1e4, 0, 2e4, y)
  }
  /** Paint one canvas, unless it already shows this. */
  private *cover(canvas: HTMLCanvasElement, density: number, subject: string, draw: Painter) {
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return
    const all = [width, height, density, subject].join()
    if (this.painted.get(canvas) === all) return
    const sheet = new OffscreenCanvas(Math.round(width * density), Math.round(height * density)), c = sheet.getContext('2d')
    if (!c) return
    c.scale(density, density)
    yield* draw({ c, x: 0, y: height, scale: this.clientHeight / scaleTop }, width)
    showPicture(canvas, sheet)
    this.painted.set(canvas, all)
  }
  private stretch() {
    if (this.drawn) this.find('canvas.tree').style.setProperty('--stretch', String(this.height / this.drawn))
  }
  protected override updated() {
    super.updated()
    this.stretch()
  }

  private grab(event: PointerEvent) {
    const start = this.look.height, metre = this.clientHeight / scaleTop
    const change = (height: number) => {
      const redwoodHeight = snap(height, lowest, highest, step)
      if (redwoodHeight !== this.look.height) emit(this, 'tune', { redwoodHeight })
    }
    this.pull.start(event, { axis: 'y', move: (_, down) => change(start - down / metre), undo: () => change(start) })
  }

  protected override render() {
    const { look, inView, height, pull } = this, foot = footRadius(look), seen = inView && Math.min(inView, height)
    const person = Math.max(7, foot + 1.4)
    return html`<div class="land" style=${`--top:${height};--person:${person};--falls:${Math.min(15, person + 7.4)}`}>
      ${seen ? html`<svg class="seen" viewBox=${`0 0 100 ${scaleTop}`} preserveAspectRatio="none">
        <path d=${`M0 0 52 ${scaleTop - seen}H100V${scaleTop}H0Z`}/><path class="edge" d=${`M0 0 52 ${scaleTop - seen}H100`}/></svg>` : nothing}
      <i class="axis"></i>
      <canvas class="falls"></canvas><canvas class="tree" ?hidden=${this.real}></canvas>
      <redwood-glass class="tree" shot="whole" ?hidden=${!this.real} .metres=${scaleTop} .watchVideo=${this.watchVideo}
        @tree-shown=${(event: CustomEvent<number | undefined>) => { this.real = event.detail !== undefined }}></redwood-glass><canvas class="ferns"></canvas>
      <svg class="person" viewBox="0 0 100 180"><path d=${personPath}/></svg>
      <div class="rule">${marks.map(mark => html`<span style=${`--at:${mark}`}>${mark}</span>`)}</div>
      <small class="person">1.8 m</small><small class="falls">6 m</small>
      <div class="top" data-tip="Drag to change the height."
        @pointerdown=${this.grab} @pointermove=${pull.move} @pointerup=${pull.end} @pointercancel=${pull.cancel}>
        <svg viewBox="0 0 34 34"><circle cx="17" cy="17" r="16"/><path d="m12 13 5-5 5 5M12 21l5 5 5-5"/></svg>
      </div>
    </div>`
  }
}
customElements.define('tree-scale', TreeScale)
