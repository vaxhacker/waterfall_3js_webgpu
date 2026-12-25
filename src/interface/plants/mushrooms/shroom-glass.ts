import type { PropertyDeclarations } from 'lit'
import type { ShroomShot } from '../../../renderer/plants/mushrooms/shroom-monitor'
import { SceneGlass } from '../../scenes/pictures/scene-glass'

/** A few mushrooms on their own, as the settings grow them. `dark` turns the
 * daylight off, so their own glow is what shows. The scene keeps its light. */
export class ShroomGlass extends SceneGlass {
  static override properties: PropertyDeclarations = { ...super.properties, dark: { type: Boolean } }
  declare dark: boolean
  protected override look(): ShroomShot {
    return {
      shrooms: 'example',
      size: () => ({ ...this.size, density: Math.min(2, devicePixelRatio) }),
      dark: () => this.dark,
      failed: () => { this.failed = true },
    }
  }
  protected override updated(changed: Map<PropertyKey, unknown>) {
    super.updated(changed)
    if (changed.has('dark')) this.again()
  }
}
customElements.define('shroom-glass', ShroomGlass)
