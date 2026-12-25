import { html, nothing } from 'lit'
import type { VideoFeed } from '../gpu/video-monitor'
import type { Crossfader } from '../sim/crossfader'
import type { Parameter, Settings } from '../sim/settings'
import { videoEffectDials, type VideoEffectKey } from '../sim/video-effects'
import { emit } from './events'
import { InstrumentPanel } from './instrument-panel'
import './maker-mark'
import './mix-scene'
import './preset-picker'
import './switcher-parts'
import styles from './styles/toaster.css'

const groups = {
  Picture: ['vtStrobe', 'vtMosaic', 'vtPaint'],
  Feedback: ['vtFeedback', 'vtZoom', 'vtTurn', 'vtTint'],
  Signal: ['vtSetup', 'vtVideo', 'vtChroma', 'vtHue'],
} as const satisfies Record<string, readonly VideoEffectKey[]>

const effect = (patch: Partial<Record<VideoEffectKey, number>>) => ({ ...videoEffectDials.defaults, ...patch })
export const videoEffectLooks = {
  Clean: effect({}),
  'Hall of mirrors': effect({ vtFeedback: 94, vtZoom: 3.5 }),
  'Color spiral': effect({ vtFeedback: 95, vtZoom: 2.4, vtTurn: 2.2, vtTint: 6, vtChroma: 140 }),
  'Music video': effect({ vtStrobe: .15, vtPaint: 30, vtChroma: 165, vtVideo: 108 }),
  'Poster paint': effect({ vtPaint: 72, vtChroma: 180 }),
  'Face withheld': effect({ vtMosaic: 62 }),
  'Security tape': effect({ vtStrobe: .5, vtChroma: 0, vtSetup: 7, vtVideo: 88 }),
}
const lookHint = 'Set the eleven video effects below. The two scenes, the switch and the T-bar stay as they are.'

/** The window of the TOASTER: the picture that goes out, the two scenes, every
 * way between them, the T-bar, and what the mixer does to the picture. */
export class ToasterStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false }, watchVideo: { attribute: false }, mix: { attribute: false }, black: { type: Boolean }, touring: { type: Boolean }, sceneName: {}, preview: { type: Boolean },
  }
  declare live?: Settings
  declare watchVideo?: VideoFeed | undefined
  declare mix?: Crossfader | undefined
  declare black?: boolean
  declare touring?: boolean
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
  private scenes() {
    const { mix } = this
    if (!mix) return this.touring
      ? html`<button type="button" class="start" @click=${() => emit(this, 'take-over-tour', 'Across')}>Stop tour and start live mix</button>`
      : html`<button type="button" class="start" @click=${() => emit(this, 'start-switcher', 'Across')}>Bring in a second scene</button>`
    return html`<mix-scene .mix=${mix} side="A"></mix-scene><mix-scene .mix=${mix} side="B"></mix-scene>
      <div class="end">
        <button type="button" title="Close the mix and keep this scene alone." @click=${() => emit(this, 'finish-mix', 'apply')}>
          End on ${mix.side} · ${this.sceneName}</button>
        <button type="button" title="Stop the fader and keep both scenes." @click=${() => emit(this, 'finish-mix', 'keep')}>Keep mix</button>
        <button type="button" title="Return to the scene you started from." @click=${() => emit(this, 'finish-mix', 'cancel')}>Restore start</button>
      </div>`
  }

  protected override render() {
    const s = this.settings
    return html`<article aria-label="TOASTER">
      <header>
        <h2>TOASTER</h2>
        <button type="button" class="fade" ?disabled=${!!this.preview} aria-pressed=${!!this.black}
          aria-description="Fade the picture out or back in over one second. Audio keeps playing."
          @click=${() => emit(this, 'program-fade', null)}>${this.black ? 'Fade back up' : 'Fade to Black'}</button>
        <small>Picture only · 1 s</small>
        <preset-picker instant compact subject="Video effects" .recipes=${videoEffectLooks} .settings=${s} .hint=${lookHint}></preset-picker>
      </header>
      <div class="desk">
        <section class="out" aria-label="Pictures">
          <h3>Program · Live output</h3>
          <div class="screen"><canvas ?hidden=${!this.watchVideo} role="img" aria-label="The picture that goes out"></canvas>
            ${this.watchVideo ? nothing : html`<span>No picture</span>`}</div>
          <div class="scenes">${this.scenes()}</div>
        </section>
        <switcher-grid .mix=${this.mix} .locked=${!!this.touring || !!this.preview}></switcher-grid>
        <switcher-lever .mix=${this.mix} ?hidden=${!this.mix}></switcher-lever>
        <switcher-trim .mix=${this.mix}></switcher-trim>
      </div>
      <h3 class="record">Video effects · ${this.mix ? this.mix.side + ' · ' : ''}${this.sceneName}</h3>
      <div class="effects">${Object.entries(groups).map(([name, keys]) => html`<section aria-label=${name}>
        <h3>${name}</h3>${keys.map((key) => this.level(key))}</section>`)}</div>
      <maker-mark></maker-mark>
    </article>`
  }
}
customElements.define('toaster-studio', ToasterStudio)
