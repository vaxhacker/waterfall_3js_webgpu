import type { TankShot } from '../gpu/tank-monitor'
import { SceneGlass } from './scene-glass'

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
