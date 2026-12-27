import { appBanks } from './app-banks'
export { videoEffectLooks } from './video-programs'
import { html } from 'lit'
import type { VideoFeed } from '../gpu/video-monitor'
import type { Parameter, Settings } from '../sim/settings'
import type { VideoEffectKey } from '../sim/video-effects'
import { emit } from './events'
import { InstrumentPanel } from './instrument-panel'
import './maker-mark'
import './preset-picker'
import styles from './styles/video-effects.css'

const groups = {
  Picture: ['vtStrobe', 'vtMosaic', 'vtPaint'],
  Feedback: ['vtFeedback', 'vtZoom', 'vtTurn', 'vtTint'],
  Signal: ['vtSetup', 'vtVideo', 'vtChroma', 'vtHue'],
} as const satisfies Record<string, readonly VideoEffectKey[]>

const lookHint = 'Set the eleven video effects below. The two scenes, the transition and the A/B fader stay as they are.'

export class VideoEffectsStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false }, watchVideo: { attribute: false }, black: { type: Boolean }, sceneName: {}, preview: { type: Boolean },
  }
  declare live?: Settings
  declare watchVideo?: VideoFeed | undefined
  declare black?: boolean
  declare sceneName?: string
  declare preview?: boolean
  private feed: VideoFeed | undefined
  private release: (() => void) | undefined

  override connectedCallback() {
    super.connectedCallback()
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.release?.()
    this.feed = this.release = undefined
    super.disconnectedCallback()
  }
  protected override updated() {
    if (!this.isConnected || this.feed === this.watchVideo) return
    this.release?.()
    this.feed = this.watchVideo
    const canvas = this.renderRoot.querySelector('canvas')
    this.release = canvas && this.feed ? this.feed(canvas) : undefined
  }

  private level(key: Parameter) {
    const shapes = key === 'vtZoom' || key === 'vtTurn' || key === 'vtTint'
    const { vtFeedback, routes } = this.settings
    const idle = shapes && !vtFeedback && !routes.vtFeedback ? 'Raise Feedback first.' : undefined
    return this.liveLevel(key, { live: this.live, idle, inPlace: true })
  }
  protected override render() {
    const s = this.settings
    return html`<article aria-label="Video effects">
      <header>
        <h2>Video effects</h2>
        <button type="button" class="fade" ?disabled=${!!this.preview} aria-pressed=${!!this.black}
          aria-description="Fade the picture out or back in over one second. Audio keeps playing."
          @click=${() => emit(this, 'program-fade', null)}>${this.black ? 'Fade back up' : 'Fade to Black'}</button>
        <small>Picture only · 1 s</small>
        <preset-picker instant compact subject="Video effects" .bank=${appBanks.videofx} .settings=${s} .hint=${lookHint}></preset-picker>
      </header>
      <div class="screen" ?hidden=${!this.watchVideo}>
        <canvas role="img" aria-label="Live output"></canvas>
      </div>
      <h3 class="record">${this.sceneName}</h3>
      <div class="effects">${Object.entries(groups).map(([name, keys]) => html`<section aria-label=${name}>
        <h3>${name}</h3>${keys.map((key) => this.level(key))}</section>`)}</div>
      <maker-mark></maker-mark>
    </article>`
  }
}
customElements.define('video-effects-studio', VideoEffectsStudio)
