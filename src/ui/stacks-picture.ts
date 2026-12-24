import { html, LitElement, nothing } from 'lit'
import type { VideoFeed } from '../gpu/video-monitor'
import type { CameraRig } from '../sim/camera'
import { wholeScene, type SceneCrop } from '../sim/scene-crop'
import type { Settings } from '../sim/settings'
import { lipLine, pushWidth, surgeCrop, type LipLine } from '../sim/surge-view'
import './lip-launcher'
import './scene-glass'
import styles from './styles/stacks-picture.css'

/** The live falls, and the taps on them. The one picture runs on under the
 * controls, so that anything cut out of them shows the same water. Set
 * --free-side and --free-foot to what they cover at the right and the foot.
 * @fires send-surge */
export class StacksPicture extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false }, watchVideo: { attribute: false }, rig: { attribute: false },
    running: { type: Boolean }, shut: { type: Boolean }, line: { state: true },
  }
  /** As the scene uses them now. */
  declare settings: Settings
  declare watchVideo?: VideoFeed | undefined
  declare rig?: CameraRig | undefined
  declare running: boolean
  /** No surge can come down now. */
  declare shut: boolean
  declare private line: LipLine | undefined
  /** The view that the marker was last placed for. */
  private seen = ''

  constructor() {
    super()
    this.running = this.shut = false
  }
  private box(name: string) {
    const { offsetWidth: width, offsetHeight: height } = this.renderRoot.querySelector<HTMLElement>(name) ?? this
    return { width, height }
  }
  private readonly cut = (): SceneCrop => {
    const camera = this.rig?.camera, glass = this.box('scene-glass')
    return camera && glass.height ? surgeCrop(camera, glass, this.box('.free')) : wholeScene
  }
  /** The marker stays on the lip while the camera or the window moves. */
  private readonly follow = () => {
    const camera = this.rig?.camera
    if (!camera || this.shut) return
    const glass = this.box('scene-glass'), free = this.box('.free'), { lip, waterfallShape, fallStrength } = this.settings
    const view = [...camera.matrixWorld.elements, ...camera.projectionMatrix.elements].map(n => n.toFixed(4)).concat(JSON.stringify([glass, free, lip, waterfallShape, fallStrength])).join()
    if (view === this.seen) return
    this.seen = view
    this.line = lipLine(camera, this.cut(), glass, free, this.settings)
  }
  protected override render() {
    const { settings: s } = this
    return html`<scene-glass .watchVideo=${this.watchVideo} .cut=${this.cut} label="The falls, live" @scene-frame=${this.follow}></scene-glass>
      <div class="free">${this.shut || !this.line ? nothing : html`<lip-launcher .line=${this.line} .size=${s.surgeSize} .width=${pushWidth(s, s.surgeSize)}
        .words=${this.running ? 'Tap along the lip' : 'Paused'}></lip-launcher>`}</div>`
  }
}
customElements.define('stacks-picture', StacksPicture)
