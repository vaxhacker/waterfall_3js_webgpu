import type { TreeShot } from '../../../renderer/plants/christmas/monitor'
import { SceneGlass } from '../../scenes/pictures/scene-glass'
import styles from '../../objects/deer/deer-glass.css'

/** One Christmas tree with everything on it, drawn by the scene's renderer.
 * Whatever lies behind the element shows around it. */
export class TreeGlass extends SceneGlass {
  static override styles = [SceneGlass.styles, styles]
  static override properties = { slotted: { type: Number }, height: { type: Number }, still: { type: Boolean }, crown: { type: Number }, floor: { type: Number }, side: { type: Number } }
  /** Its place in the list of the scene. */
  declare slotted: number
  /** Meters. */
  declare height: number
  /** It does not turn. */
  declare still: boolean
  /** Pixels from the top to the middle of the topper, and from the bottom to the foot. */
  declare crown: number
  declare floor: number
  /** Pixels that stay free at either side. */
  declare side: number

  constructor() {
    super()
    this.slotted = 0
    this.height = 2.4
    this.still = false
    this.crown = this.floor = this.side = 0
  }
  protected override look(): TreeShot {
    const host = this, density = () => Math.min(2, devicePixelRatio)
    return {
      get tree() { return { slot: host.slotted, height: host.height } },
      get frame() {
        const { across, down } = host.size, tall = down / density() || 1
        return { topper: host.crown / tall, foot: 1 - host.floor / tall, wide: across / down - 2 * host.side / tall }
      },
      get turns() { return !host.still },
      size: () => ({ ...host.size, density: density() }),
      failed: () => { host.failed = true },
    }
  }
  protected override updated(changed: Map<PropertyKey, unknown>) {
    super.updated(changed)
    if (['slotted', 'height', 'still', 'crown', 'floor', 'side'].some((key) => changed.has(key))) this.again()
  }
}
customElements.define('tree-glass', TreeGlass)
