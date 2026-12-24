import { html, nothing, type PropertyValues } from 'lit'
import type { VideoFeed } from '../gpu/video-monitor'
import type { CameraRig } from '../sim/camera'
import type { Settings } from '../sim/settings'
import './company-seal'
import { emit, SettingsPanel } from './fields'
import './height-scale'
import './stacks-picture'
import styles from './styles/stacks-studio.css'
import './surge-bar'
import { surgeStop } from './surge-start'
import './surge-word'

/** Stacks: heavy pushes of water, sent over the lip by hand. The parts do the
 * work. This only connects them to the scene. */
export class StacksStudio extends SettingsPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false }, sceneName: {}, running: { type: Boolean }, preview: { type: Boolean, reflect: true }, rig: { attribute: false }, watchVideo: { attribute: false },
  }
  declare live?: Settings
  declare sceneName?: string | undefined
  declare running?: boolean
  declare preview?: boolean
  declare rig?: CameraRig | undefined
  declare watchVideo?: VideoFeed | undefined
  /** The scene, and what stops its surges, that the button was made ready for. */
  private ready?: string | undefined

  protected override updated(changed: PropertyValues<this>) {
    super.updated(changed)
    // The first surges take a while to compile. Started now, they come soon
    // after the button is pressed.
    const stop = this.preview ? undefined : surgeStop(this.settings, this.live ?? this.settings)
    const ready = stop && `${this.sceneName} ${stop.text}`
    if (stop && ready !== this.ready) emit(this, 'prepare-surges', stop.patch)
    this.ready = ready
  }

  protected override render() {
    const { settings: s } = this, live = this.live ?? s, stop = surgeStop(s, live)
    return html`<article aria-label="Stacks" ?data-stopped=${!!stop}>
      <stacks-picture data-no-tips .settings=${live} .running=${!!this.running} .shut=${!!stop} .rig=${this.rig} .watchVideo=${this.watchVideo}></stacks-picture>
      <height-scale .value=${s.realHeight}></height-scale>
      ${stop ? html`<div class="stop" data-no-tips><output role="status">${stop.text}</output>
        <button type="button" @click=${() => this.tune(stop.patch)}>${stop.label}</button></div>` : nothing}
      <surge-word .value=${s.realSurges}></surge-word>
      <footer>
        <surge-bar .param=${'surgeSize'} label="Surge size" .value=${s.surgeSize}></surge-bar>
        <surge-bar .param=${'surgeRate'} label="Surge pace" .value=${s.surgeRate}></surge-bar>
        <company-seal></company-seal>
      </footer>
    </article>`
  }
}
customElements.define('stacks-studio', StacksStudio)
