import { html, type PropertyValues } from 'lit'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import { fitCrop, pictureAspect, wholeScene } from '@waterfallsim/studio/scene/scene-crop'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { particleAmount, shaftPower, underwaterDials } from '@waterfallsim/studio/scene/underwater'
import { waterLooks } from '@waterfallsim/studio/scene/underwater-looks'
import { emit } from '@waterfallsim/studio/ui/events'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import '@waterfallsim/studio/ui/maker-mark'
import { matchesRecipe } from '@waterfallsim/studio/ui/preset-picker'
import '@waterfallsim/studio/ui/scene-glass'
import styles from './styles/underwater.css'

const observed = [...Object.keys(underwaterDials.controls), 'clearWater', 'caustics', 'diveBubbles', 'diveHeight'] as Parameter[]

/** The porthole samples the picture already drawn for the main camera. */
export class UnderwaterStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false }, rig: { attribute: false }, watchVideo: { attribute: false },
  }
  declare live?: Settings
  declare rig?: CameraRig
  declare watchVideo?: VideoFeed

  private readonly crop = (shape: number) => this.rig ? fitCrop(pictureAspect(this.rig.camera), shape) : wholeScene

  private manualDive = false

  /** Only the readout moves when a wave passes. */
  private markDepth() {
    const manual = !!this.rig?.descent
    if (this.manualDive !== manual) {
      this.manualDive = manual
      this.requestUpdate()
    }
    const display = this.renderRoot.querySelector('output')
    const dive = this.rig?.dive
    if (display && dive) display.textContent = !dive.active ? 'Dive off' :
      `${Math.abs(dive.depth).toFixed(2)} m ${dive.depth > 0 ? 'below' : 'above'}`
  }

  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live'), { live } = this
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return observed.some(key => previous[key] !== live[key])
  }
  private level(key: Parameter, name?: string) {
    return this.liveLevel(key, { ...(name && { name }), live: this.live, inPlace: true })
  }
  private link(key: 'diveShafts' | 'diveParticles') {
    const shafts = key === 'diveShafts', label = shafts ? 'caustics' : 'bubbles'
    const percent = (s: Settings) => Math.round(shafts ? shaftPower(s) * 100 : particleAmount(s))
    const linked = this.settings[key] < 0
    return html`<button class="follow" type="button" aria-pressed=${linked}
      title=${linked ? 'Set independently at the current level' : 'Follow ' + label}
      @click=${() => this.tune({ [key]: linked ? percent(this.live ?? this.settings) : -1 })}>
      Follow ${label}${linked ? ' · ' + percent(this.live ?? this.settings) + '%' : ''}</button>`
  }
  private get entryHeight() {
    return this.settings.diveHeight < 0 ? this.settings.diveHeight : -.85
  }
  private camera() {
    const s = this.settings
    if (!s.diveEnabled && (this.manualDive || this.rig?.descent)) return emit(this, 'surface-camera', null)
    this.tune(s.diveEnabled ? { diveEnabled: false } :
      { diveEnabled: true, diveHeight: this.entryHeight })
  }
  protected override render() {
    const s = this.settings
    return html`<article aria-label="Underwater optics">
      <div class="scope">
        <figure>
          <scene-glass .watchVideo=${this.watchVideo} .cut=${this.crop} rate="12"
            label="View through the scene camera" @scene-frame=${this.markDepth}></scene-glass>
          <figcaption><h2>Underwater</h2><output aria-live="off" aria-label="Camera depth">Waiting for depth</output></figcaption>
          <button type="button" class="dive" @click=${this.camera}>${s.diveEnabled || this.manualDive ? 'Exit dive' : 'Dive in'}</button>
        </figure>
        ${!s.diveEnabled && !this.manualDive ? html`<p>Dive to ${Math.abs(this.entryHeight).toFixed(2)} m below the surface.</p>` : ''}
        ${this.level('diveHeight', s.diveEnabled ? undefined : 'Auto dive height')}
      </div>
      <div class="left">
        <div class="looks" role="group" aria-label="Water presets">
          ${waterLooks.map(({ name, patch }) => html`<button type="button" aria-pressed=${matchesRecipe(s, patch)}
            @click=${() => this.tune({ ...patch })}><i style="--hue:${patch.diveHue}deg;--light:${20 + 20 * patch.diveAmbient}%"></i>${name}</button>`)}
        </div>
        <section aria-label="Sun shafts"><h3>Sun shafts ${this.link('diveShafts')}</h3>
          ${this.level('diveShafts', 'Intensity')}${this.level('diveShaftWidth', 'Width')}${this.level('divePenetration', 'Penetration')}
        </section>
        <section aria-label="Caustics"><h3>Caustics</h3>
          ${this.level('caustics', 'Light')}${this.level('causticSharpness', 'Sharpness')}${this.level('causticPace', 'Movement')}
        </section>
      </div>
      <div class="right">
        <section><h3>Water column</h3>
          ${this.level('clearWater')}${this.level('diveVisibility', 'Visibility')}${this.level('diveAbsorption')}
          ${this.level('diveScatter')}${this.level('diveFalloff')}${this.level('diveSediment')}
          <p>${s.hardFloor ? 'Suspended sediment changes clarity as the bed erodes.' : 'Sediment haze takes effect on an eroding hard floor.'}</p>
        </section>
        <section><h3>Illumination</h3>
          ${this.level('diveHue')}${this.level('diveTint')}${this.level('diveAmbient', 'Ambient light')}
        </section>
        <section aria-label="Suspended particles"><h3>Particles ${this.link('diveParticles')}</h3>
          ${this.level('diveParticles', 'Density')}${this.level('diveParticleSize', 'Size')}${this.level('diveDrift', 'Drift')}
        </section>
        <section aria-label="Bubbles"><h3>Bubbles</h3>
          ${this.level('diveBubbles', 'Density')}${this.level('diveTurbulence', 'Turbulence')}
        </section>
        <maker-mark></maker-mark>
      </div>
    </article>`
  }
}
customElements.define('underwater-studio', UnderwaterStudio)
