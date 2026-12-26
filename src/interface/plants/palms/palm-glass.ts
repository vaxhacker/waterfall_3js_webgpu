import type { PalmShot } from '../../../renderer/plants/palms/palm-monitor'
import { SceneGlass } from '../../scenes/pictures/scene-glass'

/** A few palms on their own, as the settings grow them. The page shows
 * through around their crowns. */
export class PalmGlass extends SceneGlass {
  protected override look(): PalmShot {
    return {
      palms: 'example',
      size: () => ({ ...this.size, density: Math.min(2, devicePixelRatio) }),
      failed: () => { this.failed = true },
    }
  }
}
customElements.define('palm-glass', PalmGlass)
