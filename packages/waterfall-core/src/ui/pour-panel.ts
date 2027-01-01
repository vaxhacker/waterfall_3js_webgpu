import { html, nothing, type PropertyValues } from 'lit'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { displayValue } from '@waterfallsim/studio/ui/parameter-help'
import { SettingsPanel } from '@waterfallsim/studio/ui/fields'
import '@waterfallsim/studio/ui/preset-picker'
import { pourChanged } from '@waterfallsim/studio/ui/pour-scope'
import { liquidGate } from '@waterfallsim/studio/ui/liquid-programs'
import styles from './styles/liquid-mixer.css'

const short: Partial<Record<Parameter, string>> = {
  mixBias: 'Ratio bias', mixDrag: 'Extra drag', mixSurface: 'Cohesion',
  mixScale: 'Ribbon size', mixSwirl: 'Eddies', mixStretch: 'Stretch', mixSpeed: 'Travel',
  mixBoundary: 'Soft edge', mixFoam: 'Bubbles', tension: 'Tension', ior: 'Refraction',
  filmNm: 'Thickness', oilShine: 'Iridescence', slickScale: 'Islands', slickRate: 'Drift',
  slickCurl: 'Shear', slickBreak: 'Breakup', slickBands: 'Fringes', slickRough: 'Roughness', slickMirror: 'Mirror',
  temperature: 'Bath', syrupHeat: 'Thinning', syrupResistance: 'Drag',
  syrupPull: 'Pull', syrupWidth: 'Ropes', syrupCreep: 'Wander', syrupBead: 'Beading',
  syrupFold: 'Folds', syrupCoils: 'Turns', syrupRise: 'Mound',
  syrupTransmission: 'Maple light', syrupGloss: 'Gloss', syrupLight: 'Backlight',
  syrupAir: 'Air', syrupBubble: 'Radius', syrupScatter: 'Size bias', syrupPearls: 'Fine bubbles',
  syrupLens: 'Reflections', syrupSpray: 'Splash', fallThickness: 'Thickness',
  crestRefract: 'Bending', crestClarity: 'Clarity',
}

export abstract class PourPanel extends SettingsPanel {
  static override properties = {
    live: { attribute: false }, running: { type: Boolean }, readTime: { attribute: false },
  }
  static override styles = [...super.styles, styles]
  declare live?: Settings
  declare running?: boolean
  declare readTime?: () => number

  protected override shouldUpdate(changed: PropertyValues<this>) {
    if (!super.shouldUpdate(changed)) return false
    const was = changed.get('live')
    const live = this.live
    return !was || !live || changed.size !== 1 || pourChanged(was, live)
  }

  protected scope(walker: boolean) {
    return html`<pour-scope .scene=${this.editVisit} .source=${this.live ?? this.settings} .authored=${this.settings} .walker=${walker}
      .running=${this.running} .readTime=${this.readTime}></pour-scope>`
  }
  protected reading(key: Parameter) {
    const current = this.live?.[key] ?? this.settings[key]
    if (!this.settings.routes[key] && current === this.settings[key]) return nothing
    const digits = String(controls[key][3]).split('.')[1]?.length ?? 0
    return html`<output aria-live="off">Live ${displayValue(key, Number(current.toFixed(digits)))}</output>`
  }
  protected bank(title: string, fields: readonly Parameter[], rotary = true) {
    // The live scope samples the current scene. The authoring controls
    // follow the selected side and keep their focus as the signal changes.
    return this.guardControls([title, rotary, ...fields, ...fields.map(key => this.live?.[key])], () => html`<section aria-label=${title} class="bank">
      <h3>${title}</h3>
      <div class="knobs" style=${'--count:' + fields.length}>
        ${fields.map(key => {
          const hint = liquidGate(key, this.settings)?.hint
          return html`<div class="knob" ?data-resting=${!!hint} data-tip=${hint ?? nothing}>
            ${this.slider(key, short[key] ?? controls[key][0], undefined, rotary, hint)}${this.reading(key)}
          </div>`
        })}
      </div>
    </section>`)
  }
}
