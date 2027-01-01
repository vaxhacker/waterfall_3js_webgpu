import { html, nothing } from 'lit'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { controls } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { LivePicture, showPicture, type Sheet } from '@waterfallsim/studio/ui/live-picture'
import { PressDrag, snap } from '@waterfallsim/studio/ui/press-drag'
import { footRadius, personPath, type RedwoodLook } from '@waterfallsim/studio/ui/redwood-drawing'
import type { Subject } from '@waterfallsim/studio/ui/redwood-sheets'
import { requiredElements } from '@waterfallsim/sdk/dom'
import '@waterfallsim/studio/ui/redwood-glass'
import { previewPicture } from '@waterfallsim/studio/ui/preview-picture'
import tree from './samples/tree.inline.webp'
import waterfall from './samples/falls.inline.webp'
import ground from './samples/ferns.inline.webp'
import { sheetOf } from '@waterfallsim/studio/ui/sheet-helper'
import styles from './styles/tree-scale.css'

/** Metres from the ground to the upper edge. tree-scale.css uses the same number. */
export const scaleTop = 118
const [, lowest, highest, step] = controls.redwoodHeight
const previewTree = previewPicture('oldgrowth', 'tree', tree)
const previewFalls = previewPicture('oldgrowth', 'falls', waterfall)
const previewGround = previewPicture('oldgrowth', 'ferns', ground)
const marks = [20, 40, 60, 80, 100]

/** A redwood drawn to scale beside a person and the falls. Its top can be
 * dragged to change the height. The drawing stretches at once and is painted
 * again as soon as there is time.
 *
 * @fires tune with redwoodHeight */
export class TreeScale extends LivePicture {
  static override styles = styles
  static override properties = {
    preview: { type: Boolean }, look: { attribute: false }, height: { type: Number }, ferns: { type: Number }, inView: { type: Number },
    watchVideo: { attribute: false }, real: { state: true },
  }
  /** The tree as it is set. */
  declare preview?: boolean
  declare look: RedwoodLook
  /** Its height right now, after automation. */
  declare height: number
  declare ferns: number
  /** Metres of the trunk that the picture on the left shows. */
  declare inView?: number | undefined
  declare watchVideo?: VideoFeed | undefined
  /** The tree itself is there. Until then there is a drawing. */
  declare private real: boolean
  private readonly pull = new PressDrag()
  constructor() {
    super()
    this.real = false
  }
  private readonly painted = new WeakMap<HTMLCanvasElement, string>()
  private drawn = 0

  protected override get blank() { return !this.preview && !this.real && !this.drawn }

  private get find() { return requiredElements(this.renderRoot) }

  protected override *paint({ density }: Sheet) {
    if (this.preview) return
    const { look, ferns, find } = this, axis = find('.axis').offsetLeft, scale = this.clientHeight / scaleTop
    const tree = find<HTMLCanvasElement>('canvas.tree')
    if (!this.real) yield* this.cover(tree, density, { of: 'tree', scale, look, at: axis - tree.offsetLeft, room: (this.clientWidth - axis) / scale })
    if (this.drawn !== look.height) {
      this.drawn = look.height
      this.stretch()
    }
    yield* this.cover(find('.falls'), density, { of: 'falls', scale })
    yield* this.cover(find('.ferns'), density, { of: 'ferns', scale, amount: ferns })
  }
  /** Draw one canvas, unless it already shows this. */
  private *cover(canvas: HTMLCanvasElement, density: number, subject: Subject) {
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return
    const drawing = { width, height, density, subject }, all = JSON.stringify(drawing)
    if (this.painted.get(canvas) === all) return
    showPicture(canvas, yield* sheetOf(drawing))
    this.painted.set(canvas, all)
  }
  private stretch() {
    if (!this.preview && this.drawn) this.find('canvas.tree').style.setProperty('--stretch', String(this.height / this.drawn))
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
      ${this.preview ? html`${previewFalls()}${previewTree()}${previewGround()}` : html`
        <canvas class="falls"></canvas>${previewFalls()}
        <canvas class="tree" ?hidden=${this.real}></canvas>${previewTree()}
        <redwood-glass class="tree" shot="whole" ?hidden=${!this.real} .metres=${scaleTop} .watchVideo=${this.watchVideo}
          @tree-shown=${(event: CustomEvent<number | undefined>) => { this.real = !!event.detail }}></redwood-glass><canvas class="ferns"></canvas>${previewGround()}`}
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
