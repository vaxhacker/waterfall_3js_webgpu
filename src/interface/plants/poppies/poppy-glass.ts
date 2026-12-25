import type { PoppyShot } from '../../../renderer/plants/poppies/poppy-monitor'
import { SceneGlass } from '../../scenes/pictures/scene-glass'

/** The poppies themselves, on their own: a few plants up close, or a stem of
 * every age in a row. `inset` is the room in CSS pixels that the row leaves
 * free at either end. */
export class PoppyGlass extends SceneGlass {
  static override properties = { shot: {}, inset: { type: Number } }
  declare shot: PoppyShot['poppies']
  declare inset: number
  constructor() {
    super()
    this.shot = 'example'
    this.inset = 0
  }
  protected override look(): PoppyShot {
    const host = this
    return {
      get poppies() { return host.shot },
      size: () => {
        const density = Math.min(2, devicePixelRatio)
        return { ...host.size, density, inset: host.inset * density }
      },
      failed: () => { host.failed = true },
    }
  }
}
customElements.define('poppy-glass', PoppyGlass)
