import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, nothing, type PropertyValues } from 'lit'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { controls, type Settings, type Parameter } from '@waterfallsim/studio/scene/settings'
import { demoKeys, demoPower, juliaKeys, juliaPower } from '@waterfallsim/studio/scene/post-programs'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { matchesRecipe } from '@waterfallsim/studio/ui/preset-picker'
import { emit } from '@waterfallsim/studio/ui/events'
import { displayValue } from '@waterfallsim/studio/ui/parameter-help'
import type { examples } from '@waterfallsim/studio/ui/mode-samples'
import '@waterfallsim/studio/ui/device-power'
import '@waterfallsim/studio/ui/face-picker'
import '@waterfallsim/studio/ui/post-display'
import '@waterfallsim/studio/ui/settings-details'
import styles from './styles/post-panel.css'

const labels: Partial<Record<Parameter, string>> = {
  juliaX: 'Real', juliaY: 'Imaginary', orbitPlane: 'Mandelbrot', orbitFold: 'Fold', orbitCubic: 'Cubic',
  orbitConjugate: 'Conjugate', orbitX: 'Center X', orbitY: 'Center Y', orbitTurn: 'Angle', orbitBudget: 'Extra steps',
  orbitTrap: 'Trap radius', orbitBands: 'Contours', orbitHue: 'Palette', orbitHold: 'Scene hold',
  orbitLens: 'Refraction', detailGain: 'Strength', detailScale: 'Scale', detailDrift: 'Drift',
}

export abstract class PostPanel extends InstrumentPanel {
  static override properties = {
    live: { attribute: false }, readTime: { attribute: false }, watchVideo: { attribute: false },
  }
  static override styles = [...super.styles, styles]
  declare live?: Settings
  declare watchVideo?: VideoFeed
  declare readTime?: () => number
  protected abstract readonly orbit: boolean
  protected get source() { return this.live ?? this.settings }
  protected override shouldUpdate(changes: PropertyValues<this>) {
    if (!super.shouldUpdate(changes)) return false
    const prev = changes.get('live'), live = this.live
    const keys = this.orbit ? juliaKeys : demoKeys
    return !prev || !live || changes.size !== 1 || keys.some(key => prev[key] !== live[key])
  }
  protected program(name: string, programs: Record<string, Partial<Settings>>, frames: ReturnType<typeof examples<string>>) {
    const bypass = this.orbit ? 'juliaBypass' : 'demoBypass'
    const muted = this.settings[bypass]
    const selected = Object.entries(programs).find(([, recipe]) =>
      matchesRecipe(this.settings, muted ? { ...recipe, [bypass]: true } : recipe)
    )?.[0]
    const hint = this.orbit
      ? 'Recall the equation, framing, light and lens. Keep surface detail, modulation and material routing.'
      : 'Recall the effect, mix, speed, scale and folds. Keep modulation and material routing.'
    return html`<face-picker frames label=${name + ' preset'} .value=${selected} placeholder="Custom"
      .hint=${hint} .options=${frames.options} .preview=${frames.preview}
      @choose=${(e: CustomEvent<string>) => {
        const patch = programs[e.detail]
        if (patch && (muted || selected !== e.detail)) {
          this.tune({ ...patch })
          emit(this, 'recipe-applied', e.detail)
        }
      }}></face-picker>`
  }
  protected power() {
    const s = this.settings
    const field = this.orbit ? 'juliaBypass' : 'demoBypass'
    const name = this.orbit ? appTitles.julia : appTitles.demo
    const enabled = this.orbit
      ? !s.juliaBypass && !!(s.julia || s.routes.julia)
      : !s.demoBypass && s.demo !== 'Off' && !!(s.demoMix || s.routes.demoMix)
    const hint = this.orbit
      ? 'Switch orbit light and refraction on or off. Surface detail stays independent. From zero, start at 52% mix.'
      : 'Bypass this effect without losing its settings or routes. With no effect selected, power starts Tunnel.'
    return html`<div class="power">
      <device-power .field=${field} label=${this.orbit ? 'Orbit' : 'FX'} .accessible=${name + ' power'}
        .enabled=${enabled} .hint=${hint} @power-change=${(e: CustomEvent<boolean>) =>
          this.tune((this.orbit ? juliaPower : demoPower)(s, e.detail))}></device-power>
      ${this.pin(field, 'Bypass ' + name)}
    </div>`
  }
  protected screen(reading: string) {
    return html`<post-display .scene=${this.sliderVisit} .base=${this.settings} .source=${this.source}
      .running=${this.running} .readTime=${this.readTime} .watchVideo=${this.watchVideo}>
      <output aria-live="off">${reading}</output>
    </post-display>`
  }
  protected readout(key: Parameter) {
    const value = this.source[key]
    if (!this.settings.routes[key] && value === this.settings[key]) return nothing
    const digits = String(controls[key][3]).split('.')[1]?.length ?? 0
    return html`<output aria-live="off">Live ${displayValue(key, Number(value.toFixed(digits)))}</output>`
  }
  protected group(name: string, keys: readonly Parameter[]) {
    return this.guardControls([name, ...keys, ...keys.map(key => this.source[key])], () =>
      html`<section aria-label=${name}>
        <h3>${name}</h3>
        <div class="knobs" style=${'--columns:' + keys.length}>
          ${keys.map(key => html`<div class="knob">
            ${this.dial(key, labels[key] ?? controls[key][0])}${this.readout(key)}
          </div>`)}
        </div>
      </section>`)
  }
}
