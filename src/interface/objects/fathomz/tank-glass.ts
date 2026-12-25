import type { TankShot } from '../../../renderer/objects/fathomz/tank-monitor'
import { SceneGlass } from '../../scenes/pictures/scene-glass'

/** The animals of the pool in a tank of their own, as the settings make them. */
export class TankGlass extends SceneGlass {
  protected override look(): TankShot {
    return {
      tank: 'example',
      size: () => ({ ...this.size, density: Math.min(2, devicePixelRatio) }),
      failed: () => { this.failed = true },
    }
  }
}
customElements.define('tank-glass', TankGlass)
