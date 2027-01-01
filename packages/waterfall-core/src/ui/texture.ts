import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { videoPreview } from '@waterfallsim/studio/ui/video-preview'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { html, nothing, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { textureDials } from '@waterfallsim/studio/scene/texture-programs'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { displayValue } from '@waterfallsim/studio/ui/parameter-help'
import { surfaces } from '@waterfallsim/studio/ui/mode-samples'
import { materialStrip } from '@waterfallsim/studio/ui/texture-sample'
import styles from './styles/texture.css'

const mark = html`<svg viewBox="0 0 36 32" width="33" height="30" aria-hidden="true">
  <path d="M1 9 15 1l8 4-14 8zm10 5 14-8 9 5-14 8z" fill="#49d4f1"/>
  <path d="M1 13 20 23l14-8v4l-14 8L1 17z" fill="#fd9a51"/>
  <path d="M1 21 20 31l14-8" stroke="currentColor" stroke-width="1.6" fill="none"/>
</svg>`

export class TextureStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { sample: { state: true }, watchVideo: { attribute: false }, live: { attribute: false } }
  declare private sample: boolean
  declare watchVideo?: VideoFeed
  declare live?: Settings
  private displayed: Parameter[] = []
  private drag?: { ids: Set<number>; look: Settings['look']; layout: ReturnType<typeof textureDials> }

  constructor() {
    super()
    this.sample = false
    videoPreview(this)
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('scene')) this.sample = false
    if (changed.has('scene') || this.drag && this.drag.look !== this.settings?.look) delete this.drag
  }
  override disconnectedCallback() {
    delete this.drag
    super.disconnectedCallback()
  }

  protected override shouldUpdate(changed: PropertyValues<this>) {
    // The stage feed paints independently of Lit. Don't rebuild controls
    // on every frame of an unrelated modulation.
    const old = changed.get('live')
    const live = this.live
    return changed.size !== 1 || !old || !live || old.look !== live.look || old.bed !== live.bed ||
      this.displayed.some(key => old[key] !== live[key])
  }

  // Zero can hide several children. Defer their removal until the captured
  // gesture has finished, so the knob being turned stays under the pointer.
  private holdLayout(e: PointerEvent) {
    const input = e.composedPath()[0]
    if (!(input instanceof HTMLInputElement) || input.type !== 'range' || !input.hasPointerCapture(e.pointerId)) return
    this.drag ??= { ids: new Set(), look: this.settings.look, layout: textureDials(this.settings) }
    this.drag.ids.add(e.pointerId)
    this.gestures.watch(e, () => this.releaseLayout(e))
  }

  private releaseLayout(e: PointerEvent) {
    if (!this.drag?.ids.delete(e.pointerId) || this.drag.ids.size) return
    delete this.drag
    this.requestUpdate()
  }

  private revealFocus(e: FocusEvent) {
    const path = e.composedPath()
    const target = path[0]
    if (!(target instanceof HTMLElement) || !target.matches(':focus-visible') ||
      path.some(node => node instanceof HTMLElement && node.hasAttribute('popover'))) return
    const displays = this.renderRoot.querySelector('.displays')
    if (displays && getComputedStyle(displays).position === 'sticky' &&
        target.getBoundingClientRect().top < displays.getBoundingClientRect().bottom)
      target.scrollIntoView({ block: 'center', inline: 'nearest' })
  }

  private knob(key: Parameter) {
    const [label, min, max, step] = controls[key]
    const live = this.live?.[key] ?? this.settings[key]
    const mapped = this.settings.routes[key] || live !== this.settings[key]
    const digits = String(step).split('.')[1]?.length ?? 0
    const turn = (live - min) / (max - min) * 270
    return html`<div class="dial" style=${`--live:${turn}deg`} ?data-mapped=${!!mapped}>
      ${this.dial(key, label)}
      <output aria-live="off" aria-label=${`Live ${label}`}>
        ${mapped ? `→ ${displayValue(key, Number(live.toFixed(digits)))}` : nothing}
      </output>
    </div>`
  }

  private bank(title: string, dials: readonly Parameter[], kind: string) {
    return html`<section aria-label=${title} class=${kind}
      style=${`--count:${dials.length}`}>
      <h3>${title}</h3>
      <div class="controls">${repeat(dials, key => key, key => this.knob(key))}</div>
    </section>`
  }

  protected override render() {
    const s = this.settings
    if (!s) return nothing
    const live = this.live ?? s
    const { finish, mode } = this.drag?.look === s.look ? this.drag.layout : textureDials(s)
    this.displayed = [...finish, ...mode]
    const stage = !!this.watchVideo && !this.sample
    return html`<article>
      <div class="displays">
        <header>
          <h2>${mark}${appTitles.textures}</h2>
          <div class="mode-picker">
            <span>Texture mode</span>${this.pin('look', 'Texture mode')}
            <face-picker frames label="Texture mode" setting="look"
              hint="Browse examples of Hidden Sanctuary. Choose a shading style immediately and keep the current surface settings."
              .value=${s.look} .options=${surfaces.options} .preview=${surfaces.preview}
              @choose=${(e: CustomEvent<Settings['look']>) => {
                if (e.detail !== s.look) this.tune({ look: e.detail })
              }}></face-picker>
          </div>
          <preset-picker .scene=${this.scene} instant compact subject="Texture" .settings=${s} .bank=${appBanks.textures}></preset-picker>
          ${materialStrip(live)}
          ${this.watchVideo ? html`<button class="compare" type="button" aria-pressed=${this.sample}
            @click=${() => { this.sample = !this.sample }}>Ochre reference</button>` : nothing}
        </header>
        <figure class="surface">
          <figcaption>Surface <span>↔ Scale ${live.textureScale.toFixed(2)}× &nbsp; ↕ Relief ${live.relief.toFixed(2)}×</span></figcaption>
          <div class="glass-tube">
            <texture-sample .scene=${this.scene} .settings=${live} .scale=${s.textureScale} .relief=${s.relief}></texture-sample>
          </div>
        </figure>
        <figure class="result" data-tip=${stage
          ? 'The rendered scene including lighting, shading and camera effects.'
          : 'This reference applies your material finish to an ochre surface.'}>
          <figcaption>${stage ? 'Scene output' : 'Material sample'}
            <span>${stage ? this.running ? 'Live' : 'Paused' : 'Ochre'}</span>
          </figcaption>
          <div class="glass-tube">
            ${stage ? html`<canvas width="640" height="360" role="img" aria-label="Rendered scene"></canvas>`
              : html`<texture-sample shaded .settings=${live}></texture-sample>`}
          </div>
        </figure>
      </div>
      <div class="panel" ?data-short=${mode.length > 0 && mode.length <= 3 && finish.length + mode.length <= 9}
        @focusin=${this.revealFocus} @pointerdown=${this.holdLayout}
        @lostpointercapture=${this.releaseLayout} @pointercancel=${this.releaseLayout} @pointerup=${this.releaseLayout}>
        ${this.bank('Material finish', finish, 'material')}
        ${mode.length ? this.bank(s.look, mode, 'mode') : nothing}
      </div>
    </article>`
  }
}
customElements.define('texture-studio', TextureStudio)
