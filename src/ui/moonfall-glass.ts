import type { MoonfallLight, MoonfallShot } from '@waterfallsim/studio/graphics/moonfall-monitor'
import falls from './samples/moon-falls.webp'
import { SceneGlass } from '@waterfallsim/studio/ui/scene-glass'
import { emit } from '@waterfallsim/studio/ui/events'

/** A waterfall of its own by night, the same over every scene, in the light
 * of the moon that `light` describes. `cut` picks the part of it to show. */
export class MoonfallGlass extends SceneGlass {
  static override properties = { light: { attribute: false } }
  declare light: MoonfallLight

  constructor() {
    super()
    this.light = { color: [0, 0, 0], mist: 0, bow: 0, glint: 0 }
    this.label = 'An example waterfall in moonlight'
  }
  protected override look(): MoonfallShot {
    const host = this
    return {
      moonfall: 'example',
      source: falls,
      light: () => host.light,
      cut: () => ({ ...(typeof host.cut === 'function' ? host.cut(host.size.across / (host.size.down || 1)) : host.cut), ...host.size }),
      drawn: () => { emit(host, 'scene-frame', undefined) },
      failed: () => { host.failed = true },
    }
  }
  protected override updated(changed: Map<PropertyKey, unknown>) {
    super.updated(changed)
    if (changed.has('light')) this.again()
  }
}
customElements.define('moonfall-glass', MoonfallGlass)
