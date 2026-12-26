import { type CSSResultGroup, html, LitElement, type PropertyDeclarations } from 'lit'
import type { TreeShot } from '../../../renderer/plants/christmas/monitor'
import type { DeerShot } from '../../../renderer/objects/deer/deer-monitor'
import type { FaceShot } from '../../../renderer/buildings/mask/face-monitor'
import type { MoonfallShot } from '../../../renderer/sky/moon/moonfall-monitor'
import type { MossShot } from '../../../renderer/plants/moss/moss-monitor'
import type { MudShot } from '../../../renderer/water/mud/mud-monitor'
import type { OutfallShot } from '../../../renderer/water/outfall/outfall-monitor'
import type { PalmShot } from '../../../renderer/plants/palms/palm-monitor'
import type { PoppyShot } from '../../../renderer/plants/poppies/poppy-monitor'
import type { RedwoodShot } from '../../../renderer/plants/redwoods/redwood-monitor'
import type { SceneView } from '../../../renderer/windows/scene-monitor'
import type { ShroomShot } from '../../../renderer/plants/mushrooms/shroom-monitor'
import type { TankShot } from '../../../renderer/objects/fathomz/tank-monitor'
import type { VideoFeed } from '../../../renderer/windows/video-monitor'
import { type SceneCrop, wholeScene } from '../../../simulation/camera/scene-crop'
import { emit } from '../../controls/events'
import styles from './scene-glass.css'

/** A live piece of the running scene behind the glass of an instrument.
 *
 * It samples the frame the scene has just drawn, with its water, light and
 * weather. Style its box to any size and shape. `cut` picks the part of the
 * picture: a fixed crop, or a function asked again for every picture, such as
 * `fallsCrop`. A box and a crop of different shapes stretch the picture, so
 * the function is given the shape of the box. `rate` limits the pictures in a
 * second. Nothing is drawn while the scene rests, or while the glass is
 * folded, covered or out of sight. `scene-frame` follows every picture. */
export class SceneGlass extends LitElement {
  static override properties: PropertyDeclarations = {
    watchVideo: { attribute: false }, cut: { attribute: false }, rate: { type: Number }, label: {}, failed: { state: true },
  }
  static override styles: CSSResultGroup = styles
  /** The scene's own feed. Every studio already receives it. */
  declare watchVideo?: VideoFeed | undefined
  declare cut: SceneCrop | ((shape: number) => SceneCrop)
  declare rate: number
  declare label: string
  declare protected failed: boolean
  private feed: VideoFeed | undefined
  private release: (() => void) | undefined
  protected size = { across: 0, down: 0 }
  private readonly resize = new ResizeObserver(entries => {
    const box = entries.at(-1)?.contentRect
    if (!box) return
    const { across, down } = this.size, density = Math.min(2, devicePixelRatio)
    this.size = { across: Math.round(box.width * density), down: Math.round(box.height * density) }
    if (across !== this.size.across || down !== this.size.down) this.view.refresh?.()
  })
  protected readonly view: SceneView | PoppyShot | PalmShot | MossShot | DeerShot | RedwoodShot | TreeShot | MoonfallShot | FaceShot | ShroomShot | TankShot | MudShot | OutfallShot
  constructor() {
    super()
    this.cut = wholeScene
    this.rate = 24
    this.label = 'The waterfall, live'
    this.failed = false
    this.view = this.look()
  }
  /** What the scene draws behind this glass. */
  protected look(): SceneView | PoppyShot | PalmShot | MossShot | DeerShot | RedwoodShot | TreeShot | MoonfallShot | FaceShot | ShroomShot | TankShot | MudShot | OutfallShot {
    const host = this
    return {
      cut: () => ({ ...(typeof host.cut === 'function' ? host.cut(host.size.across / (host.size.down || 1)) : host.cut), ...host.size }),
      get rate() { return host.rate },
      drawn: () => { emit(host, 'scene-frame', undefined) },
      failed: () => { host.failed = true },
    }
  }
  /** A resting scene draws once more. */
  protected again() { this.view.refresh?.() }
  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.resize.disconnect()
    this.release?.()
    this.release = this.feed = undefined
    super.disconnectedCallback()
  }
  protected override updated(changed: Map<PropertyKey, unknown>) {
    if (!this.isConnected) return
    if (this.watchVideo === this.feed) {
      if (changed.has('cut')) this.again()
      return
    }
    this.release?.()
    this.failed = false
    this.feed = this.watchVideo
    const canvas = this.renderRoot.querySelector('canvas')
    this.release = canvas && this.feed ? this.feed(canvas, this.view) : undefined
  }
  protected override render() {
    const live = !!this.watchVideo && !this.failed
    return html`<canvas width="1" height="1" role="img" aria-label=${this.label} ?hidden=${!live}></canvas>
      ${live ? '' : html`<span>No picture from the scene</span>`}`
  }
}
customElements.define('scene-glass', SceneGlass)
