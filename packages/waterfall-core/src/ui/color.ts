import { html } from 'lit'
import { colorTargets, colorHex, colorDefaults, colorPatch, tintEdit, type ColorTarget, type ColorSettings } from '@waterfallsim/studio/scene/color'
import { emit } from '@waterfallsim/studio/ui/fields'
import { ColorPanel } from '@waterfallsim/studio/ui/color-panel'
import { icon } from '@waterfallsim/studio/ui/icons'
import type { ColorPoint } from '@waterfallsim/studio/ui/color-plane'
import '@waterfallsim/studio/ui/color-plane'
import '@waterfallsim/studio/ui/color-swatches'
import '@waterfallsim/studio/ui/settings-details'
import shared from './styles/color-controls.css'
import styles from './styles/color.css'

export class ColorStudio extends ColorPanel {
  static override properties = { target: {} }
  static override styles = [...super.styles, shared, styles]
  declare target: ColorTarget

  constructor() {
    super()
    this.target = 'Water'
    this.compactSliders = true
  }
  private edit(patch: Partial<ColorSettings>) {
    this.tune(tintEdit(this.writtenDials, this.target, patch))
  }
  setColor(hex: string) {
    this.edit(colorPatch(this.target, hex))
  }
  private reset() {
    const patch: Partial<ColorSettings> = {}
    for (const part of ['Hue', 'Saturation', 'Lightness', 'Amount'] as const) {
      const key = `tint${this.target}${part}` as const
      patch[key] = colorDefaults[key]
    }
    this.tune(patch)
  }
  protected override render() {
    const { settings: s, target: id } = this
    const hue = `tint${id}Hue` as const, sat = `tint${id}Saturation` as const, light = `tint${id}Lightness` as const
    const strength = `tint${id}Amount` as const
    return html`
      <div class="targets">
        <label for="target">Tint</label>
        <select id="target" aria-label="Tint destination"
          aria-description="Choose one lighting or image tint. The scene stays as it was until you edit a color."
          @change=${(e: Event) => {
            this.target = (e.currentTarget as HTMLSelectElement).value as ColorTarget
            emit(this, 'select-tint', this.target)
          }}>
          ${colorTargets.map(target => html`<option value=${target} .selected=${target === id}>${target}</option>`)}
        </select>
        <slot></slot>
        <button aria-label=${'Reset ' + id + ' color'}
          aria-description="Restore the original color and strength for this tint only." @click=${this.reset}>
          ${icon('reset', 15)} Reset
        </button>
      </div>
      <color-swatches .subject=${id + ' tint'} .color=${s[strength] ? colorHex(s, id) : ''}
        @choose-color=${(e: CustomEvent<string>) => this.setColor(e.detail)}></color-swatches>
      ${this.slider(strength)}
      <color-plane .scene=${this.editVisit} .base=${this.writtenDials} .channels=${[hue, sat, light]}
        .subject=${id} .hue=${s[hue]} .saturation=${s[sat]} .lightness=${s[light]}
        @edit-color=${(e: CustomEvent<ColorPoint>) => this.edit({
          [hue]: e.detail.hue, [sat]: e.detail.saturation, [light]: e.detail.lightness,
        })}>
      </color-plane>
      <settings-details heading="Tint channels">
        <div class="fields" @tune=${(e: CustomEvent<Partial<ColorSettings>>) => {
          e.stopPropagation()
          this.edit(e.detail)
        }}>${this.sliders(hue, sat, light)}</div>
      </settings-details>`
  }
}
customElements.define('color-studio', ColorStudio)
