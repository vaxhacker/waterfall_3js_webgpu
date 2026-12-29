import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { videoPreview } from '@waterfallsim/studio/ui/video-preview'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
export { videoEffectLooks } from '@waterfallsim/studio/ui/video-programs'
import { html } from 'lit'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import type { VideoEffectKey } from '@waterfallsim/studio/scene/video-effects'
import { emit } from '@waterfallsim/studio/ui/events'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import '@waterfallsim/studio/ui/maker-mark'
import '@waterfallsim/studio/ui/preset-picker'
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

  constructor() {
    super()
    videoPreview(this)
  }
  private level(key: Parameter) {
    const shapes = key === 'vtZoom' || key === 'vtTurn' || key === 'vtTint'
    const { vtFeedback, routes } = this.settings
    const idle = shapes && !vtFeedback && !routes.vtFeedback ? 'Raise Feedback first.' : undefined
    return this.liveLevel(key, { live: this.live, idle, inPlace: true })
  }
  protected override render() {
    const s = this.settings
    return html`<article aria-label=${appTitles.videofx}>
      <header>
        <h2>${appTitles.videofx}</h2>
        <div class="transition">
          <button type="button" class="fade" ?disabled=${!!this.preview} aria-pressed=${!!this.black}
            aria-description="Fade the picture out or back in over one second. Audio keeps playing."
            @click=${() => emit(this, 'program-fade', null)}>${this.black ? 'Fade back up' : 'Fade to Black'}</button>
          <small>Picture only · 1 s</small>
        </div>
        <preset-picker instant compact subject=${appTitles.videofx} .bank=${appBanks.videofx} .settings=${s} .hint=${lookHint}></preset-picker>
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
