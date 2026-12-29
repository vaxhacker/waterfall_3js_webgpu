import { html, LitElement, nothing } from 'lit'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import { type SceneCrop, wholeScene } from '@waterfallsim/studio/scene/scene-crop'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { calmRepeat } from '@waterfallsim/studio/scene/surge-pattern'
import { type LipLine, lipLine, surgeCrop, tapPush } from '@waterfallsim/studio/scene/surge-view'
import '@waterfallsim/studio/ui/lip-launcher'
import type { SentSurge } from '@waterfallsim/studio/ui/lip-launcher'
import type { PushBoard } from '@waterfallsim/studio/ui/push-board'
import '@waterfallsim/studio/ui/push-board'
import '@waterfallsim/studio/ui/scene-glass'
import styles from './styles/stacks-picture.css'

/** The live falls, and the taps on them. The one picture runs on under the
 * controls, so that anything cut out of them shows the same water. Set
 * --free-side and --free-foot to what they cover at the right and the foot.
 * @fires send-surge for a push that falls once
 * @fires tune when the pushes that come round are changed */
export class StacksPicture extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false }, watchVideo: { attribute: false }, rig: { attribute: false }, readTurn: { attribute: false },
    running: { type: Boolean }, shut: { type: Boolean }, board: { type: Boolean }, line: { state: true },
  }
  /** As the scene uses them now. */
  declare settings: Settings
  declare watchVideo?: VideoFeed | undefined
  declare rig?: CameraRig | undefined
  /** How many rounds the pushes that come round have made. */
  declare readTurn?: (() => number) | undefined
  declare running: boolean
  /** No surge can come down now. */
  declare shut: boolean
  /** Room over the lip for pushes that come round. */
  declare board: boolean
  declare private line: LipLine | undefined
  /** The view that the marker was last placed for. */
  private seen = ''
  /** The part of the scene in the last picture, how far it has made room for
   * the board, from 0 to 1, and when that was. */
  private crop: SceneCrop = wholeScene
  private raised = 0
  private at = 0

  constructor() {
    super()
    this.running = this.shut = this.board = false
  }
  private box(name: string) {
    const { offsetWidth: width, offsetHeight: height } = this.renderRoot.querySelector<HTMLElement>(name) ?? this
    return { width, height }
  }
  /** The view glides down when the board opens. A resting scene draws a single
   * picture, so there it goes at once. */
  private cut(raised: number) {
    const camera = this.rig?.camera, glass = this.box('scene-glass'), now = performance.now()
    const still = !this.running || matchMedia('(prefers-reduced-motion: reduce)').matches
    const next = still ? raised : raised + (this.raised - raised) * .001 ** (Math.min(100, now - this.at) / 1000)
    this.raised = Math.abs(next - raised) < .002 ? raised : next
    this.at = now
    this.crop = camera && glass.height ? surgeCrop(camera, glass, this.box('.free'), this.raised) : wholeScene
    return this.crop
  }
  private readonly low = () => this.cut(0)
  private readonly high = () => this.cut(1)
  /** The marker and the board stay on the lip while the camera or the window moves. */
  private readonly follow = () => {
    const camera = this.rig?.camera
    if (!camera || this.shut) return
    const glass = this.box('scene-glass'), free = this.box('.free'), { lip, waterfallShape, fallStrength } = this.settings
    // After the sizes are read, so that they need no second layout.
    this.renderRoot.querySelector<PushBoard>('push-board')?.follow()
    const view = [...camera.matrixWorld.elements, ...camera.projectionMatrix.elements, this.raised].map(n => n.toFixed(4)).concat(JSON.stringify([glass, free, lip, waterfallShape, fallStrength])).join()
    if (view === this.seen) return
    this.seen = view
    this.line = lipLine(camera, this.crop, glass, free, this.settings, this.raised)
  }
  /** With the board open a push joins the round and comes down as part of it.
   * Where that is full it falls once. */
  private readonly send = (event: CustomEvent<SentSurge>) => {
    if (this.renderRoot.querySelector<PushBoard>('push-board')?.join(100 * event.detail.across)) event.stopPropagation()
  }
  protected override render() {
    const { settings: s, line, board } = this, { size, width } = tapPush(s), { round, speed } = calmRepeat(s)
    const words = !this.running ? 'Paused' : board ? 'Place pushes over the lip' : 'Tap along the lip'
    return html`<scene-glass .watchVideo=${this.watchVideo} .cut=${board ? this.high : this.low} label="The falls, live" @scene-frame=${this.follow}></scene-glass>
      <div class="free">${this.shut || !line ? nothing : html`<lip-launcher .line=${line} .size=${size} .width=${width} .words=${words} .bare=${board} @send-surge=${this.send}></lip-launcher>
        ${board ? html`<push-board .pattern=${s.surgePattern} .round=${round / speed} .line=${line} .room=${this.box('.free').width} .width=${width} .readTurn=${this.readTurn}></push-board>` : nothing}`}</div>`
  }
}
customElements.define('stacks-picture', StacksPicture)
