import { html } from 'lit'
import { LivePicture, showPicture, type Sheet } from './live-picture'
import { footRadius, paintFerns, paintFoot, type RedwoodLook } from './redwood-drawing'
import { requiredElements } from './required-element'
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
    const sheet = new OffscreenCanvas(Math.round(width * density), Math.round(height * density)), c = sheet.getContext('2d')
    if (!c) return
    c.scale(density, density)
    const ground = .93 * height, scale = Math.min(.47 * width / footRadius(look), .1 * height)
    yield* paintFoot({ c, x: .5 * width, y: ground, scale }, look, ground / scale)
    const fog = c.createLinearGradient(0, 0, 0, ground)
    fog.addColorStop(0, '#c3cbc6e0')
    fog.addColorStop(.7, '#a9b5af30')
    fog.addColorStop(1, '#a9b5af00')
    c.globalCompositeOperation = 'source-atop'
    c.fillStyle = fog
    c.fillRect(0, 0, width, ground)
    c.globalCompositeOperation = 'source-over'
    c.fillStyle = '#26352a'
    c.fillRect(0, ground - 2, width, height)
    for (const row of [.02, .35, .68, 1]) yield* paintFerns({ c, x: -9 * row, y: ground + row * (height - ground), scale: (.35 + .3 * row) * scale }, width + 18, .16 * ferns)
    showPicture(requiredElements(this.renderRoot)<HTMLCanvasElement>('canvas'), sheet)
    this.drawn = all
  }
  protected override render() {
    return html`<canvas></canvas>`
  }
}
customElements.define('foot-drawing', FootDrawing)
