import { html } from 'lit'
import { glasshouse, plate } from '@waterfallsim/studio/ui/growroom-glass'
import { LivePicture, showPicture, type Sheet } from '@waterfallsim/studio/ui/live-picture'
import { requiredElements } from '@waterfallsim/sdk/dom'
import styles from './styles/growroom-layer.css'

/** The empty glasshouse around the falls. It changes with its size and its lamps. */
export class GlassHouse extends LivePicture {
  static override styles = styles
  static override properties = { lit: { type: Boolean } }
  declare lit?: boolean
  private drawn = ''

  protected override *paint({ width, height, density }: Sheet) {
    const wide = Math.round(width * density), high = Math.round(height * density), key = [wide, high, !!this.lit].join()
    if (key === this.drawn) return
    const picture = new OffscreenCanvas(wide, high), c = picture.getContext('2d', { alpha: false })
    if (!c) return
    const unit = high / plate
    c.scale(unit, unit)
    yield* glasshouse(c, wide / unit, wide / unit / 2, !!this.lit)
    showPicture(requiredElements(this.renderRoot)<HTMLCanvasElement>('canvas'), picture)
    this.drawn = key
  }
  protected override render() {
    return html`<canvas></canvas>`
  }
}
customElements.define('glass-house', GlassHouse)
