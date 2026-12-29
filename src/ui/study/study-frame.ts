import styles from '../styles/study-frame.css'
import { html, LitElement } from 'lit'
import { detailFrame, drawGuide, type Guide, measure } from '@waterfallsim/studio/ui/study/measure'

/** A print-ready 3:2 study. Draw the subject in the full 1200 by 800 plane.
 * The frame keeps the artwork and its ruler under the same zoom. */
export class StudyFrame extends LitElement {
  static override properties = { draw: { attribute: false }, guide: { attribute: false }, label: {} }
  static override styles = styles
  declare draw?: (ctx: CanvasRenderingContext2D) => void
  declare guide?: Guide
  declare label?: string

  get canvas() { return this.renderRoot.querySelector('canvas')! }

  protected override updated() {
    const ctx = this.canvas.getContext('2d')!
    const geometry = this.guide && measure(this.guide.points)
    ctx.clearRect(0, 0, 1200, 800)
    ctx.save()
    if (geometry) {
      const { scale, x, y } = detailFrame(geometry)
      ctx.translate(-1.2 * x, -1.2 * y)
      ctx.scale(scale, scale)
    }
    this.draw?.(ctx)
    ctx.restore()
    if (geometry) drawGuide(ctx, geometry)
  }

  protected override render() {
    return html`<canvas width="1200" height="800" role="img" aria-label=${this.label ?? ''}></canvas>`
  }
}
customElements.define('study-frame', StudyFrame)
