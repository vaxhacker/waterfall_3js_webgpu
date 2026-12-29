import { html, type PropertyValues } from 'lit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { details } from '@waterfallsim/studio/ui/growroom-settings'
import { paintStudy } from '@waterfallsim/studio/ui/growroom-study'
import { LivePicture, showPicture, type Sheet } from '@waterfallsim/studio/ui/live-picture'
import { requiredElements } from '@waterfallsim/sdk/dom'
import '@waterfallsim/studio/ui/clay-pot'
import styles from './styles/flower-study.css'

const shape = ['hempForm', 'hempLeaf', ...details] as const

/** One plant close up in its pot. It shows even when the bank is empty. */
export class FlowerStudy extends LivePicture {
  static override styles = styles
  static override properties = { settings: { attribute: false } }
  declare settings: Settings
  private drawn = ''

  protected override shouldUpdate(changes: PropertyValues<this>) {
    const old = changes.get('settings')
    return !old || shape.some(key => this.settings[key] !== old[key])
  }
  protected override *paint({ width, height, density }: Sheet) {
    const wide = Math.round(width * density), high = Math.round(height * density)
    const key = [wide, high, ...shape.map(name => this.settings[name])].join()
    if (key === this.drawn) return
    const picture = new OffscreenCanvas(wide, high), c = picture.getContext('2d')
    if (!c) return
    yield* paintStudy(c, wide, high, this.settings)
    showPicture(requiredElements(this.renderRoot)<HTMLCanvasElement>('canvas'), picture)
    this.drawn = key
  }
  protected override render() {
    return html`<clay-pot></clay-pot><canvas></canvas>`
  }
}
customElements.define('flower-study', FlowerStudy)
