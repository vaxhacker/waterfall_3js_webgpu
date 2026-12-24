import { html } from 'lit'
import type { RedwoodShot } from '../gpu/redwood-monitor'
import { emit } from './events'
import { SceneGlass } from './scene-glass'

/** An example redwood with the settings of the scene, drawn on its own: its foot
 * up close, or the whole tree to scale. A whole tree has `metres` from the
 * lower to the upper edge, and its trunk at --axis of the box around it.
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
      size: () => ({ ...host.size, density: Math.min(2, devicePixelRatio), metres: host.metres, left: host.trunk }),
      shown: (metres) => { emit(host, 'tree-shown', metres) },
    }
  }
  /** Where the trunk stands across the box, measured once for each size of it. */
  private measured = { size: this.size, trunk: .5 }
  private get trunk() {
    if (this.shot === 'foot') return .5
    if (this.measured.size !== this.size) this.measured = { size: this.size,
      trunk: (parseFloat(getComputedStyle(this).getPropertyValue('--axis')) - this.offsetLeft) / (this.clientWidth || 1) }
    return this.measured.trunk
  }
  protected override render() {
    return html`<canvas width="1" height="1" role="img" aria-label=${this.label}></canvas>`
  }
}
customElements.define('redwood-glass', RedwoodGlass)
