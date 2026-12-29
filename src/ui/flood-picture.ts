import { html, LitElement } from 'lit'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import { worksRunning } from '@waterfallsim/studio/scene/headworks-design'
import { poolTide } from '@waterfallsim/studio/scene/orrery'
import { type SceneCrop, wholeScene } from '@waterfallsim/studio/scene/scene-crop'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { floodState } from '@waterfallsim/studio/ui/flood-cycle'
import { findShore, highest, levelScale, type Shore, shoreCrop } from '@waterfallsim/studio/ui/flood-view'
import '@waterfallsim/studio/ui/level-line'
import '@waterfallsim/studio/ui/scene-glass'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import styles from './styles/flood-picture.css'

/** The scene's own waterline, live, with its two water levels to drag. */
export class FloodPicture extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false }, live: { attribute: false }, running: { type: Boolean },
    rig: { attribute: false }, terrain: { attribute: false }, watchVideo: { attribute: false }, readTime: { attribute: false },
    scale: { state: true }, state: { state: true },
  }
  declare settings: Settings
  declare live: Settings
  declare running: boolean
  declare rig?: CameraRig | undefined
  declare terrain?: Terrain | undefined
  declare watchVideo?: VideoFeed | undefined
  declare readTime?: (() => number) | undefined
  declare private scale: ReturnType<typeof levelScale>
  declare private state: string
  private cut: SceneCrop = wholeScene
  private shore: Shore | undefined
  private looked = -Infinity
  private readonly resize = new ResizeObserver(() => this.requestUpdate())

  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
  }
  override disconnectedCallback() {
    this.resize.disconnect()
    super.disconnectedCallback()
  }

  constructor() {
    super()
    this.scale = levelScale(wholeScene)
    this.state = ''
    new VisibleMeter(this, 200, () => this.running, this.follow)
  }
  private readonly crop = (shape: number) => {
    const camera = this.rig?.camera, now = performance.now()
    if (camera && this.terrain && now - this.looked > 400) {
      this.looked = now
      this.shore = findShore(this.terrain, camera, this.shore)
    }
    this.cut = camera ? shoreCrop(camera, shape, this.shore) : wholeScene
    return this.cut
  }
  /** Keep the lines on the shore while the camera and the tide move. */
  private readonly follow = () => {
    const time = this.readTime?.() ?? 0
    this.state = floodState(this.live, time)
    const { zero, rise, seen } = levelScale(this.cut, this.rig?.camera, this.shore)
    const next = { zero: zero - rise * poolTide(this.live, time), rise, seen }, tall = this.clientHeight
    const { scale } = this
    if (seen !== scale.seen || Math.abs(next.zero - scale.zero) * tall > .4 || Math.abs(rise - scale.rise) * highest * tall > .4) this.scale = next
  }
  protected override willUpdate() { this.state = floodState(this.live, this.readTime?.() ?? 0) }

  protected override render() {
    const { settings: s, state, scale: { zero, rise, seen } } = this
    const crest = s.floodBase + (highest - s.floodBase) * s.floodPulse / 100
    const tall = this.clientHeight || 420, edge = 24 / tall
    const at = (level: number) => Math.min(1 - edge, Math.max(edge, zero - rise * level))
    // Two grips on one spot step aside and leave their lines in place.
    const upper = at(crest) * tall, lower = at(s.floodBase) * tall
    const gap = Math.max(0, 44 - (lower - upper))
    // At either edge move the pair together so neither target leaves the glass.
    const lift = Math.min(upper - 22, Math.max(gap / 2, lower + gap - tall + 22))
    const works = worksRunning(this.live) && !this.live.hardFloor
    const idle = works ? 'HEADWORKS sets the waterline.' : this.live.hardFloor ? 'Hard floor uses its own water volume.' : undefined
    const line = (level: number, shift: number) => `top:${(100 * at(level)).toFixed(2)}%;--apart:${shift.toFixed(1)}px`
    return html`<scene-glass .watchVideo=${this.watchVideo} .cut=${this.crop} label="The scene at its waterline, live" @scene-frame=${this.follow}></scene-glass>
      <i class="grade" aria-hidden="true"></i>
      <level-line data-key="floodPulse" param="floodPulse" label="Flood pulse" note="water rises to here" .text=${`${s.floodPulse}%`} ?idle=${!!idle} .idle=${idle} ?bare=${!seen}
        .settings=${s} .scale=${100 / Math.max(.05, highest - s.floodBase) / (rise * tall)} style=${line(crest, -lift)}></level-line>
      <level-line data-key="floodBase" param="floodBase" label="Pool rise" note="water drops to here" .text=${`${s.floodBase.toFixed(2)} m`} ?idle=${!!idle} .idle=${idle} ?bare=${!seen}
        .settings=${s} .scale=${1 / (rise * tall)} style=${line(s.floodBase, gap - lift)}></level-line>
      <p class="state">${works ? 'HEADWORKS sets the water' : state}</p>`
  }
}
customElements.define('flood-picture', FloodPicture)
