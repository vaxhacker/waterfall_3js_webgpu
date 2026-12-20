import './color-plane'
import type { ColorPoint } from './color-plane'
import { beginCopy } from './clipboard'
import colorStyles from './styles/color.css'
import { html, nothing } from 'lit'
import type { Reading } from '../gpu/probe'
import {
  colorTargets,
  colorHex,
  colorDefaults,
  colorPalette,
  colorPatch,
  harmonies,
  parseHex,
  type ColorTarget,
  type ColorSettings,
  type Harmony,
} from '../sim/color'
import { emit, SettingsPanel } from './fields'
import { icon } from './icons'

export class ColorStudio extends SettingsPanel {
  static override properties = {
    sample: { attribute: false },
    ramp: { attribute: false },
    target: { state: true },
    harmony: { state: true },
    notice: { state: true },
  }
  declare sample: Reading | string | undefined
  declare ramp?: readonly string[]
  declare target: ColorTarget
  declare harmony: Harmony | 'Sampled ramp'
  declare notice: string
  private timer = 0
  private copyText = ''
  constructor() {
    super()
    this.harmony = 'Analogous'
    this.notice = ''
  }

  static override styles = [...super.styles, colorStyles]

  protected override willUpdate(changed: Map<PropertyKey, unknown>) {
    if (changed.has('ramp') && !changed.get('ramp') && this.ramp) this.harmony = 'Sampled ramp'
    if (!this.ramp && this.harmony === 'Sampled ramp') this.harmony = 'Analogous'
    if (!this.target) {
      const label = typeof this.sample === 'object' ? this.sample.label : ''
      this.target =
        (typeof this.sample === 'object' ? this.sample.target : undefined) ??
        (label === 'Sky' ? 'Sky' : label.includes(this.settings.bed) ? 'Stone' : 'Water')
    }
  }
  override disconnectedCallback() {
    clearTimeout(this.timer)
    super.disconnectedCallback()
  }
  private message(text: string, copyText = '') {
    this.copyText = copyText
    clearTimeout(this.timer)
    this.notice = text
    if (!copyText) this.timer = window.setTimeout(() => (this.notice = ''), 2300)
  }
  private async copy(hex: string, ramp = false) {
    try {
      beginCopy()
      await navigator.clipboard.writeText(hex)
      this.message(ramp ? 'Copied five colors and positions.' : 'Copied ' + hex.toUpperCase())
    } catch {
      this.message(ramp ? 'Copy the selected stops.' : 'Copy the selected HEX value.', hex)
      await this.updateComplete
      this.renderRoot.querySelector<HTMLInputElement>('input[readonly]')?.select()
    }
  }
  private edit(patch: Partial<ColorSettings>) {
    const amount = `tint${this.target}Amount` as const
    const grade = ['Shadows', 'Midtones', 'Highlights'].includes(this.target)
    if (!this.settings[amount] && !this.settings.routes[amount]) patch[amount] = grade ? 20 : 55
    this.tune(patch)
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
  private grade(palette: readonly string[]) {
    this.tune({
      ...colorPatch('Shadows', palette[0]!),
      ...colorPatch('Midtones', palette[2]!),
      ...colorPatch('Highlights', palette[4]!),
      tintShadowsAmount: 18,
      tintMidtonesAmount: 12,
      tintHighlightsAmount: 18,
    })
  }
  protected override render() {
    const s = this.settings,
      id = this.target
    const hue = `tint${id}Hue` as const,
      sat = `tint${id}Saturation` as const,
      light = `tint${id}Lightness` as const
    const active = colorHex(s, id)
    const sample = parseHex(typeof this.sample === 'string' ? this.sample : (this.sample?.hex ?? ''))
    const palette = this.harmony === 'Sampled ramp' ? this.ramp! : colorPalette(sample ?? active, this.harmony)
    const strength = `tint${id}Amount` as const
    const grade = ['Shadows', 'Midtones', 'Highlights'].includes(id)
    const start = grade ? 20 : 55
    return html`
      <div class="targets">
        <label for="target">Tint</label>
        <select id="target" aria-label="Tint destination"
          aria-description="Choose one scene tint to edit. Changing this selection leaves the scene alone."
          @change=${(e: Event) => {
            this.target = (e.currentTarget as HTMLSelectElement).value as ColorTarget
            emit(this, 'select-tint', this.target)
          }}>
          ${colorTargets.map((target) => html`<option value=${target} .selected=${target === id}>
            ${target} · ${+s[`tint${target}Amount`].toFixed(1)}%
          </option>`)}
        </select>
        <slot></slot>
      </div>
      <div class="tint-level">
        ${this.slider(strength)}
        <button aria-label=${'Copy ' + id + ' HEX'} aria-description="Copy this six-digit color to the clipboard."
          @click=${() => this.copy(active)}>Copy HEX</button>
        <button aria-label=${'Reset ' + id + ' color'}
          aria-description="Restore the original color and strength for this tint only." @click=${this.reset}>
          ${icon('reset', 15)} Reset tint
        </button>
      </div>
      <small class="explain" role="status">${this.notice ||
        (s[strength] ? id + (grade ? ' across the image' : ' in this scene') + ' · ' + +s[strength].toFixed(1) + '% tint.'
          : s.routes[strength] ? 'Modulation is holding the ' + id + ' tint at zero.'
          : 'Choosing a color turns on the ' + id + ' tint at ' + start + '%.')}
        ${this.notice && this.copyText ? html`<input type="text" aria-label="HEX value to copy" readonly
          .value=${this.copyText} @blur=${() => (this.notice = '')}/>` : nothing}
      </small>
      <color-plane .subject=${id} .hue=${s[hue]} .saturation=${s[sat]} .lightness=${s[light]}
        @edit-color=${(e: CustomEvent<ColorPoint>) => this.edit({
          [hue]: e.detail.hue, [sat]: e.detail.saturation, [light]: e.detail.lightness,
        })}>
      </color-plane>
      <div class="palette">
        ${sample ? 'From sample' : 'Suggestions'} · ${id}
        <select
          aria-label="Palette harmony"
          @change=${(e: Event) => (this.harmony = (e.currentTarget as HTMLSelectElement).value as typeof this.harmony)}
        >
          ${this.ramp ? html`<option .selected=${this.harmony === 'Sampled ramp'}>Sampled ramp</option>` : nothing}
          ${Object.keys(harmonies).map((name) => html`<option .selected=${name === this.harmony}>${name}</option>`)}
        </select>
      </div>
      <div class="swatches">
        ${palette.map(
          (hex) =>
            html`<button
              aria-label=${'Tint ' + id + ' ' + hex}
              title=${'Set ' + id + ' tint to ' + hex.toUpperCase()}
              style=${'--swatch:' + hex}
              @click=${() => this.setColor(hex)}
            ></button>`,
        )}
      </div>
      <div
        class="sliders"
        @tune=${(e: CustomEvent<Partial<ColorSettings>>) => {
          e.stopPropagation()
          this.edit(e.detail)
        }}
      >
        ${this.sliders(hue, sat, light)}
      </div>
      <div class="actions">
        <button @click=${() => this.tune({ ...colorDefaults })}>Reset all tints</button>
        ${this.ramp ? html`<button type="button" aria-description="Copy the five sampled colors with positions for the Palette editor."
          @click=${() => this.copy(this.ramp!.map((color, i) => color + ' ' + i * 25 + '%').join(', '), true)}>Copy ramp</button>` : nothing}
        <button
          title="Use the first, middle and last swatches for shadows, midtones and highlights"
          @click=${() => this.grade(palette)}
        >
          Tint shadows, midtones & highlights
        </button>
      </div>
      <small class="help">The first, middle and last suggestions set the three image tints together.</small>
    `
  }
}
customElements.define('color-studio', ColorStudio)
