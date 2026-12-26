import { html } from 'lit'
import { LivePicture, showPicture, type Sheet } from '../../controls/live-picture'
import type { RedwoodLook } from './redwood-drawing'
import { requiredElements } from '../../controls/required-element'
import { sheetOf } from './sheet-helper'
import styles from './foot-drawing.css'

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
    return html`<canvas></canvas>`
  }
}
customElements.define('foot-drawing', FootDrawing)
