import type { PropertyDeclarations } from 'lit'
import { FaceMonitor, type FaceShot } from '@waterfallsim/studio/graphics/face-monitor'
import type { FaceLook } from '@waterfallsim/studio/graphics/face-view'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { SceneGlass } from '@waterfallsim/studio/ui/scene-glass'

/** The carved face by itself, as the settings shape it: under the lamp of its
 * window, with water from its mouth, or as `film`, with its bones. It never
 * shows the scene. Around the face the page shows through. */
export class FaceGlass extends SceneGlass {
  static override properties: PropertyDeclarations = { ...super.properties, settings: { attribute: false }, facing: { attribute: false }, film: { type: Boolean } }
  declare settings: Settings
  /** Which way it looks. */
  declare facing: FaceLook
  declare film: boolean
  protected override look(): FaceShot {
    const host = this
    const shot: FaceShot = {
      // Asked again with every picture, because this runs before the attributes are read.
      get face() { return host.film ? 'film' : 'lamp' },
      settings: () => this.settings,
      look: () => this.facing,
      size: () => this.size,
      failed: () => { this.failed = true },
      open: (canvas) => new FaceMonitor(canvas, shot),
    }
    return shot
  }
  protected override updated(changed: Map<PropertyKey, unknown>) {
    super.updated(changed)
    if (changed.has('settings') || changed.has('facing')) this.again()
  }
}
customElements.define('face-glass', FaceGlass)
