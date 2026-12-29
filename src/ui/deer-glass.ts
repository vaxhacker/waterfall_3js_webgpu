import type { DeerFinder, DeerShot } from '@waterfallsim/studio/graphics/deer-monitor'
import type { Deer } from '@waterfallsim/studio/graphics/deer-sites'
import { SceneGlass } from '@waterfallsim/studio/ui/scene-glass'
import styles from './styles/deer-glass.css'

/** Deer on their own, drawn by the scene's renderer. Whatever lies behind the
 * element shows around them. */
export class DeerGlass extends SceneGlass {
  static override styles = [SceneGlass.styles, styles]
  static override properties = { herd: { attribute: false }, camera: { attribute: false }, follow: { attribute: false }, level: { type: Number }, outlined: { type: Boolean } }
  declare herd: readonly Deer[]
  /** See DeerShot. */
  declare camera: DeerShot['camera']
  declare level: number
  /** Set it before the element is connected. */
  declare outlined?: boolean
  /** Told after every picture where the deer are in it. */
  declare follow?: ((find: DeerFinder) => void) | undefined

  constructor() {
    super()
    this.herd = []
    this.level = 0
  }
  protected override look(): DeerShot {
    const host = this
    return {
      herd: () => host.herd,
      camera: (shape) => host.camera(shape),
      get level() { return host.level },
      get outlined() { return !!host.outlined },
      get rate() { return host.rate },
      size: () => ({ ...host.size, density: Math.min(2, devicePixelRatio) }),
      drawn: (find) => { host.follow?.(find) },
      failed: () => { host.failed = true },
    }
  }
  protected override updated(changed: Map<PropertyKey, unknown>) {
    super.updated(changed)
    if (changed.has('herd') || changed.has('camera')) this.again()
  }
}
customElements.define('deer-glass', DeerGlass)
