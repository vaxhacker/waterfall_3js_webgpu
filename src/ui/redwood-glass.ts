import { html } from 'lit'
import type { RedwoodShot } from '../gpu/redwood-portrait'
import { emit } from './events'
import { SceneGlass } from './scene-glass'

/** The first redwood of the scene, drawn again whole by the renderer: `metres`
 * from its lower to its upper edge, with the trunk at --axis of the box around it.
 *
 * @fires tree-shown with whether there is a picture */
export class RedwoodGlass extends SceneGlass {
  static override properties = { metres: { type: Number } }
  declare metres: number
  constructor() {
    super()
    this.metres = 118
  }
  protected override look(): RedwoodShot {
    return {
      redwood: true,
      size: () => ({ ...this.size, metres: this.metres, left: this.trunk }),
      shown: (there) => { emit(this, 'tree-shown', there) },
    }
  }
  private get trunk() {
    return (parseFloat(getComputedStyle(this).getPropertyValue('--axis')) - this.offsetLeft) / (this.clientWidth || 1)
  }
  protected override render() {
    return html`<canvas width="1" height="1"></canvas>`
  }
}
customElements.define('redwood-glass', RedwoodGlass)
