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
import { SettingsPanel } from './fields'
import { icon } from './icons'

export class ColorStudio extends SettingsPanel {
  static override properties = {
    sample: { attribute: false },
    target: { state: true },
    harmony: { state: true },
    notice: { state: true },
  }
  declare sample: Reading | string | undefined
  declare target: ColorTarget
  declare harmony: Harmony
  declare notice: string
  private timer = 0
  private copyText = ''
  private draft: string | undefined
  constructor() {
    super()
    this.harmony = 'Analogous'
    this.notice = ''
  }

  static override styles = [...super.styles, colorStyles]

  protected override willUpdate() {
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
  private async copy(hex: string) {
    try {
      beginCopy()
      await navigator.clipboard.writeText(hex)
      this.message('Copied ' + hex.toUpperCase())
    } catch {
      this.message('Copy the selected HEX value.', hex)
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
  private apply(hex: string) {
    this.draft = undefined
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
  private grade(palette: string[]) {
    this.tune({
      ...colorPatch('Shadows', palette[0]!),
      ...colorPatch('Midtones', palette[2]!),
      ...colorPatch('Highlights', palette[4]!),
      tintShadowsAmount: 18,
      tintMidtonesAmount: 12,
      tintHighlightsAmount: 18,
    })
    this.message('Applied to shadows, midtones and highlights.')
  }
  private paint(e: PointerEvent) {
    const field = e.currentTarget as HTMLElement
    if (e.type === 'pointerdown' && e.button === 0) field.setPointerCapture(e.pointerId)
    if (!field.hasPointerCapture(e.pointerId)) return
    const r = field.getBoundingClientRect()
    const pct = (x: number) => Math.min(100, Math.max(0, Math.round(x * 1000) / 10))
    this.edit({
      [`tint${this.target}Saturation`]: pct((e.clientX - r.left) / r.width),
      [`tint${this.target}Lightness`]: pct((r.bottom - e.clientY) / r.height),
    })
  }
  private inputHex(e: Event) {
    const field = e.currentTarget as HTMLInputElement
    const value = parseHex(field.value)
    this.draft = undefined
    if (value) this.apply(value)
    else this.message('Enter three or six hexadecimal digits.')
    field.value = value ?? colorHex(this.settings, this.target)
  }

  protected override render() {
    const s = this.settings,
      id = this.target
    const hue = `tint${id}Hue` as const,
      sat = `tint${id}Saturation` as const,
      light = `tint${id}Lightness` as const
    const active = colorHex(s, id)
    const sample = parseHex(typeof this.sample === 'string' ? this.sample : (this.sample?.hex ?? ''))
    const palette = colorPalette(sample ?? active, this.harmony)
    return html`
      <div class="targets" role="group" aria-label="Tint destination">
        ${colorTargets.map(
          (target) =>
            html`<button
              aria-pressed=${target === id}
              title=${target + ' · ' + s[`tint${target}Amount`].toFixed(1) + '% tint'}
              @click=${() => (this.target = target)}
            >
              <i
                class=${s[`tint${target}Amount`] > 0 ? 'on' : ''}
                style=${'--swatch:' + colorHex(s, target)}
              ></i
              >${target}
            </button>`,
        )}
      </div>
      ${
        sample
          ? html`<div class="sample">
              <button aria-label=${'Apply sample to ' + id} @click=${() => this.apply(sample)}>
                <i style=${'--swatch:' + sample}></i>${sample.toUpperCase()} → ${id}
              </button>
              <button aria-label="Copy sample HEX" @click=${() => this.copy(sample)}>Copy HEX</button>
            </div>`
          : nothing
      }
      <div class="edit">
        <input
          type="color"
          aria-label=${id + ' color picker'}
          aria-description="Choose a tint with the system color picker. This turns the tint on if it was off."
          .value=${active}
          @input=${(e: Event) => this.apply((e.currentTarget as HTMLInputElement).value)}
        />
        <input
          type="text"
          autocomplete="off"
          spellcheck="false"
          maxlength="7"
          aria-label=${id + ' HEX'}
          aria-description="Enter a color such as #62EED8. Press Enter to apply or Escape to cancel."
          .value=${this.draft ?? active}
          @input=${(e: Event) => (this.draft = (e.currentTarget as HTMLInputElement).value)}
          @change=${this.inputHex}
          @keydown=${(e: KeyboardEvent) => {
            e.stopPropagation()
            const field = e.currentTarget as HTMLInputElement
            if (e.key === 'Escape') {
              field.value = active
              this.draft = undefined
            }
            if (e.key === 'Enter' || e.key === 'Escape') field.blur()
          }}
        />
        <button aria-label=${'Copy ' + id + ' HEX'} aria-description="Copy this six-digit color to the clipboard."
          @click=${() => this.copy(active)}>Copy HEX</button>
        <button aria-label=${'Reset ' + id + ' color'} aria-description="Restore the original hue, saturation, lightness and amount for this tint only." @click=${this.reset}>
          ${icon('reset', 15)}
        </button>
      </div>
      ${
        this.notice
          ? html`<div role="status">
              ${this.notice}
              ${
                this.copyText
                  ? html`<input
                      type="text"
                      aria-label="HEX value to copy"
                      readonly
                      .value=${this.copyText}
                      @blur=${() => (this.notice = '')}
                    />`
                  : nothing
              }
            </div>`
          : nothing
      }
      <div
        class="plane"
        aria-hidden="true"
        title="Drag to set saturation and lightness"
        style="--hue:${s[hue]};--sat:${s[sat]}%;--y:${100 - s[light]}%;--swatch:${active}"
        @pointerdown=${this.paint}
        @pointermove=${this.paint}
      ></div>
      <div class="palette">
        ${sample ? 'Sample palette' : 'Tint palette'}
        <select
          aria-label="Palette harmony"
          @change=${(e: Event) => (this.harmony = (e.currentTarget as HTMLSelectElement).value as Harmony)}
        >
          ${Object.keys(harmonies).map((name) => html`<option ?selected=${name === this.harmony}>${name}</option>`)}
        </select>
      </div>
      <div class="swatches">
        ${palette.map(
          (hex) =>
            html`<button
              aria-label=${'Tint ' + id + ' ' + hex}
              title=${hex}
              style=${'--swatch:' + hex}
              @click=${() => this.apply(hex)}
            ></button>`,
        )}
      </div>
      ${this.sliders(`tint${id}Amount`)}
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
        <button
          title="Apply the dark, center and light swatches to shadows, midtones and highlights"
          @click=${() => this.grade(palette)}
        >
          Grade scene
        </button>
      </div>
      <small class="help">Use Grade scene to tint shadows, midtones and highlights together.</small>
    `
  }
}
customElements.define('color-studio', ColorStudio)
