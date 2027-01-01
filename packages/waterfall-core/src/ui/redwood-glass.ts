import { html } from 'lit'
import type { RedwoodShot } from '@waterfallsim/studio/graphics/redwood-monitor'
import { emit } from '@waterfallsim/studio/ui/events'
import { SceneGlass } from '@waterfallsim/studio/ui/scene-glass'

/** An example redwood with the settings of the scene, drawn on its own: its foot
 * up close, or the whole tree to scale. A whole tree has `metres` from the
 * lower to the upper edge, its trunk at --axis of the box around it, and its
 * limbs keep to --rule beside it.
 *
 * @fires tree-shown with the metres of the tree in the picture, or with nothing
 * while there is no picture */
export class RedwoodGlass extends SceneGlass {
  static override properties = { shot: {}, metres: { type: Number } }
  declare shot: RedwoodShot['redwood']
  declare metres: number
  constructor() {
    super()
    this.shot = 'foot'
    this.metres = 118
    this.label = 'The foot of an example redwood'
  }
  protected override look(): RedwoodShot {
    const host = this
    return {
      get redwood() { return host.shot },
      size: () => ({ ...host.size, density: Math.min(2, devicePixelRatio), metres: host.metres, ...host.place }),
      planting: busy => { if (host.shot === 'foot') emit(host, 'grove-busy', busy) },
      shown: (metres) => { emit(host, 'tree-shown', metres) },
    }
  }
  /** Where the trunk stands across the box and how far its limbs reach, measured once for each size of it. */
  private measured = { size: this.size, left: .5, room: Infinity }
  private get place() {
    if (this.shot === 'whole' && this.measured.size !== this.size) {
      const style = getComputedStyle(this), points = (name: string) => parseFloat(style.getPropertyValue(name))
      this.measured = { size: this.size, left: (points('--axis') - this.offsetLeft) / (this.clientWidth || 1),
        room: points('--rule') * this.metres / (this.clientHeight || 1) }
    }
    const { left, room } = this.measured
    return { left, room }
  }
  protected override render() {
    return html`<canvas width="1" height="1" role="img" aria-label=${this.label}></canvas>`
  }
}
customElements.define('redwood-glass', RedwoodGlass)
