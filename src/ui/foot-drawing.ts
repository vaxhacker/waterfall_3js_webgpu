import { html } from 'lit'
import { LivePicture, showPicture, type Sheet } from '@waterfallsim/studio/ui/live-picture'
import type { RedwoodLook } from '@waterfallsim/studio/ui/redwood-drawing'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { sheetOf } from '@waterfallsim/studio/ui/sheet-helper'
import styles from './styles/foot-drawing.css'

/** The foot of a redwood in the fog. It stands in for the picture of one while that is still to come. */
export class FootDrawing extends LivePicture {
  static override styles = styles
  static override properties = { look: { attribute: false }, ferns: { type: Number } }
  declare look: RedwoodLook
  declare ferns: number
  private drawn = ''
  protected override get blank() { return !this.drawn }

  protected override *paint({ width, height, density }: Sheet) {
    const { look, ferns } = this, all = [width, height, density, ferns, ...Object.values(look)].join()
    if (all === this.drawn) return
    const sheet = yield* sheetOf({ width, height, density, subject: { of: 'foot', look, ferns } })
    showPicture(requiredElements(this.renderRoot)<HTMLCanvasElement>('canvas'), sheet)
    this.drawn = all
  }
  protected override render() {
    return html`<canvas></canvas><slot></slot>`
  }
}
customElements.define('foot-drawing', FootDrawing)
