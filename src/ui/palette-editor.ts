import type { ReadInk } from '../sim/paint-cycle'
import './palette-cycling'
import { html, nothing } from 'lit'
import type { ScopeReader } from '../gpu/color-scope'
import { colorPalette, harmonies, parseHex, type Harmony } from '../sim/color'
import { paletteEdit, paletteFrom, paletteLooks, readPalette, writePalette } from '../sim/color-recipes'
import {
  gradeKeys,
  included,
  omission,
  paletteHex,
  palettePatch,
  resetGrade,
  sortedStops,
  stops,
  type GradeSettings,
  type Stop,
} from '../sim/zones'
import { advice } from './advice'
import { beginCopy } from './clipboard'
import './color-plane'
import type { ColorPoint } from './color-plane'
import type { ColorScopeDisplay } from './color-scope'
import './color-scope'
import { emit, SettingsPanel } from './fields'
import { icon } from './icons'
import shared from './styles/color-controls.css'
import styles from './styles/palette-editor.css'

const lookHelp: Record<keyof typeof paletteLooks, string> = {
  'Blue hour': 'Map dark tones to indigo, midtones to turquoise and highlights to pale gold.',
  'Sun print': 'Move from deep plum through terracotta to amber and warm white.',
  'Rose ice': 'Blend blue shadows through mauve into pink and peach highlights.',
  Forest: 'Shade the low end in deep green, then move through olive to soft yellow.',
  Ultraviolet: 'Place electric violet and magenta between near-black shadows and bright cyan greens.',
  Silver: 'Build a nearly monochrome ramp with a warm tint in the brightest tones.',
}
const clamp = (n: number) => Math.min(100, Math.max(0, Math.round(n * 10) / 10))
export class PaletteEditor extends SettingsPanel {
  static override properties = {
    base: { attribute: false },
    reader: { attribute: false },
    inkReader: { attribute: false },
    stop: { type: Number },
    sample: {},
    notice: { state: true },
    harmony: { state: true },
  }
  static override styles = [...super.styles, shared, styles]
  declare base?: GradeSettings
  declare reader?: ScopeReader
  declare inkReader?: ReadInk
  declare stop: Stop
  declare sample?: string
  declare private notice?: string
  declare private harmony: Harmony
  private timer = 0
  private draft: string | undefined
  private move: { id: Stop; pointer: number; offset: number } | undefined

  constructor() {
    super()
    this.harmony = 'Analogous'
    this.stop = 3
  }

  override disconnectedCallback() {
    clearTimeout(this.timer)
    super.disconnectedCallback()
  }

  private message(text: string) {
    clearTimeout(this.timer)
    this.notice = text
    this.timer = window.setTimeout(() => (this.notice = ''), 3200)
  }

  private apply(patch: Partial<GradeSettings>) {
    this.tune(paletteEdit(this.base ?? this.settings, !!this.settings.routes.paletteAmount, patch, this.stop))
  }

  setColor(hex: string) {
    this.draft = undefined
    this.apply(palettePatch(this.stop, hex))
  }

  private useColors(colors?: readonly string[]) {
    const patch = colors && paletteFrom(colors)
    if (!patch) return this.message('Wait for a scene reading and try again.')
    this.apply(patch)
  }
  private extract() {
    const scope = this.renderRoot.querySelector<ColorScopeDisplay>('color-scope')
    this.useColors(scope?.reading?.swatches)
  }
  private harmonyFromStop() {
    this.useColors(colorPalette(paletteHex(this.base ?? this.settings, this.stop), this.harmony))
  }

  private selectStop(id: Stop) {
    if (id === this.stop) return
    this.draft = undefined
    emit(this, 'select-stop', id)
  }
  private drag(e: PointerEvent) {
    if (e.type !== 'pointerdown' && !this.move) return
    const host = e.currentTarget as HTMLElement
    const r = host.getBoundingClientRect()
    const u = (e.clientX - r.left) / r.width
    const x = 100 * (this.settings.paletteReverse ? 1 - u : u)
    if (e.type === 'pointerdown') {
      if (e.button !== 0 || !e.isPrimary) return
      const knob = (e.target as HTMLElement).closest<HTMLElement>('[data-stop]')
      const id = stops.find((i) => i === Number(knob?.dataset.stop)) ?? this.stop
      this.move = { id, pointer: e.pointerId, offset: knob ? this.settings[`palette${id}Position`] - x : 0 }
      host.setPointerCapture(e.pointerId)
      this.selectStop(id)
      if (knob) return
    }
    if (this.move?.pointer !== e.pointerId || !host.hasPointerCapture(e.pointerId)) return
    this.apply({ [`palette${this.move.id}Position`]: clamp(x + this.move.offset) })
  }
  private nudge(e: KeyboardEvent, id: Stop) {
    const omit = omission(id)
    if (omit && (e.key === 'Delete' || e.key === 'Backspace')) {
      e.stopPropagation()
      e.preventDefault()
      this.tune({ [omit]: true })
      void this.updateComplete.then(() =>
        this.renderRoot.querySelector<HTMLElement>('[data-select-stop="' + id + '"]')?.focus(),
      )
      return
    }
    const direction = this.settings.paletteReverse ? -1 : 1
    const dx = e.key === 'ArrowRight' ? direction : e.key === 'ArrowLeft' ? -direction : 0
    if (!dx && e.key !== 'Home' && e.key !== 'End') return
    e.preventDefault()
    e.stopPropagation()
    const key = `palette${id}Position` as const
    const p = (this.base ?? this.settings)[key] + dx * (e.shiftKey ? 0.1 : 1)
    const start = this.settings.paletteReverse ? 100 : 0
    this.apply({ [key]: e.key === 'Home' ? start : e.key === 'End' ? 100 - start : clamp(p) })
  }
  private input(e: Event) {
    const field = e.currentTarget as HTMLInputElement
    const hex = parseHex(field.value)
    this.draft = undefined
    if (hex) this.setColor(hex)
    else this.message('Use three or six HEX digits.')
    field.value = hex ?? paletteHex(this.settings, this.stop)
  }

  private interchange() {
    const text = writePalette(this.base ?? this.settings)
    return html`<details class="exchange">
      <summary aria-description="Exchange two to five HEX colors with their positions. The list follows the visible gradient from left to right.">Copy or paste colors</summary>
      <div class="row">
        <input class="values" type="text" autocomplete="off" spellcheck="false"
          aria-label="HEX palette stops"
          aria-description="Separate HEX values with commas. Add positions such as #ffab65 42%. Press Enter to apply or Escape to discard edits."
          .value=${text}
          @keydown=${(e: KeyboardEvent) => {
            e.stopPropagation()
            const input = e.currentTarget as HTMLInputElement
            if (e.key === 'Escape') {
              input.value = text
              input.blur()
            }
            if (e.key === 'Enter') this.paste(input)
          }}/>
        <button type="button" aria-description="Copy the active colors and positions in display order. Omitted stops stay out of the list."
          @click=${async () => {
            try {
              beginCopy()
              await navigator.clipboard.writeText(text)
              this.message('Copied the palette.')
            } catch {
              this.renderRoot.querySelector<HTMLInputElement>('.values')?.select()
              this.message('Copy the selected HEX stops.')
            }
          }}>${icon('copy', 15)} Copy</button>
        <button type="button" aria-description="Replace the gradient with the entered stops and set its direction to forward."
          @click=${() => this.paste(this.renderRoot.querySelector<HTMLInputElement>('.values')!)}>Apply</button>
      </div>
      <small>Separate two to five HEX colors with commas. Add a percentage after each color to keep its position.</small>
    </details>`
  }
  private paste(input: HTMLInputElement) {
    const patch = readPalette(input.value)
    if (patch) {
      this.apply(patch)
      this.message('Applied the palette.')
    } else {
      this.message('Enter two to five HEX colors with optional positions from 0% to 100%.')
      input.select()
    }
  }

  protected override render() {
    const s = this.settings
    const id = this.stop
    const ink = paletteHex(s, id)
    const omit = omission(id)
    const active = sortedStops(s)
    const angle = s.paletteReverse ? '270deg' : '90deg'
    const gradient = active.map((i) => paletteHex(s, i) + ' ' + s[`palette${i}Position`] + '%').join(',')
    return html`
      <div class="looks" role="group" aria-label="Palette recipes">
        ${Object.entries(paletteLooks).map(
          ([name, colors]) => html`
          <button type="button" aria-label=${'Load ' + name + ' palette'}
            aria-description=${lookHelp[name as keyof typeof paletteLooks]}
            @click=${() => this.useColors(colors)}>
            <i style=${'background:linear-gradient(90deg in srgb-linear,' + colors.join(',') + ')'}></i>${name}
          </button>`,
        )}
      </div>
      <div class="spectrum">
        <div class="meter">
          <color-scope .light=${s.paletteAxis !== 'Hue'} .reader=${this.reader}></color-scope>
          <span>${s.paletteAxis === 'Hue' ? 'Scene hue' : 'Scene light'}</span>
        </div>
        <div class="strip" style=${'--ramp:linear-gradient(' + angle + ' in srgb-linear,' + gradient + ')'}
          @pointerdown=${this.drag} @pointermove=${this.drag} @lostpointercapture=${() => {
            this.move = undefined
          }}>
          ${stops
            .filter((i) => included(s, i))
            .map(
              (i) => html`<button type="button" class="stop" data-stop=${i}
            aria-label=${'Move stop ' + i + ' · ' + s[`palette${i}Position`].toFixed(1) + '%'}
            aria-description="Drag or use left and right arrows to set position. Hold Shift to adjust finely. Home and End move to the endpoints. Delete removes an interior stop."
            aria-pressed=${id === i}
            style=${'left:' + (s.paletteReverse ? 100 - s[`palette${i}Position`] : s[`palette${i}Position`]) + '%;--ink:' + paletteHex(s, i)}
            @focus=${() => this.selectStop(i)}
            @click=${() => this.selectStop(i)}
            @keydown=${(e: KeyboardEvent) => this.nudge(e, i)}>${i}</button>`,
            )}
        </div>
      </div>
      <div class="stops" role="group" aria-label="Palette stops">
        ${stops.map(
          (i) => html`<button type="button" aria-pressed=${id === i} data-select-stop=${i}
          aria-label=${'Edit stop ' + i}
          aria-description=${
            included(s, i)
              ? `Edit ${paletteHex(s, i).toUpperCase()} at ${s[`palette${i}Position`].toFixed(1)}%. Drag its numbered handle to move it.`
              : 'This stop is outside the gradient. Edit its color or position to put it back.'
          }
          @click=${() => this.selectStop(i)}>
          <i class=${included(s, i) ? '' : 'omitted'} style=${'background:' + paletteHex(s, i)}></i>
          ${i}<span>${included(s, i) ? s[`palette${i}Position`].toFixed(1) + '%' : 'Off'}</span>
        </button>`,
        )}
      </div>
      <div class="row">
        <label for="swatch">Stop ${id}</label>
        <input type="color" id="swatch" aria-label=${'Stop ' + id + ' color picker'}
          aria-description="Choose a new color for this stop in the system picker. Its position stays fixed."
          .value=${ink}
          @input=${(e: Event) => this.setColor((e.currentTarget as HTMLInputElement).value)}/>
        <input class="hex" type="text" spellcheck="false" autocomplete="off" maxlength="7"
          aria-label=${'Stop ' + id + ' HEX'}
          aria-description="Enter three or six HEX digits for this stop. Press Enter to apply or Escape to keep its current color."
          .value=${this.draft ?? ink}
          @input=${(e: Event) => {
            this.draft = (e.currentTarget as HTMLInputElement).value
          }}
          @keydown=${(e: KeyboardEvent) => {
            e.stopPropagation()
            const input = e.currentTarget as HTMLInputElement
            if (e.key === 'Escape') {
              input.value = ink
              this.draft = undefined
            }
            if (e.key === 'Escape' || e.key === 'Enter') input.blur()
          }} @change=${this.input}/>
        ${
          this.sample
            ? html`<button type="button" aria-description=${`Use the last scene sample, ${this.sample.toUpperCase()}, as the color of stop ${id}.`}
          @click=${() => this.setColor(this.sample!)}>
          <i style=${'background:' + this.sample}></i> Use sample</button>`
            : nothing
        }
        <button type="button" data-tip="Average the current scene in five luminance ranges. Hold Original to compare your grade with the source."
          @click=${this.extract}>${icon('scene', 16)} Use scene</button>
        <select aria-label="Harmony from this stop"
          aria-description="Choose how the companion hues relate to this stop. Build applies the chosen harmony."
          @change=${(e: Event) => {
            this.harmony = (e.currentTarget as HTMLSelectElement).value as Harmony
          }}>
          ${Object.keys(harmonies).map((name) => html`<option ?selected=${this.harmony === name}>${name}</option>`)}
        </select>
        <button type="button" aria-label="Build harmony from this stop"
          aria-description=${`Use ${this.harmony.toLowerCase()} colors for all five stops. The center keeps ${ink.toUpperCase()}.`}
          @click=${this.harmonyFromStop}>Build</button>
      </div>
      ${this.notice ? html`<output role="status">${this.notice}</output>` : nothing}
      <div class="picker">
        <color-plane .hue=${s[`palette${id}Hue`]} .saturation=${s[`palette${id}Saturation`]}
          .lightness=${s[`palette${id}Lightness`]}
          @edit-color=${(e: CustomEvent<ColorPoint>) =>
            this.apply({
              [`palette${id}Saturation`]: e.detail.saturation,
              [`palette${id}Lightness`]: e.detail.lightness,
            })}></color-plane>
        <div class="fields four" @tune=${(e: CustomEvent<Partial<GradeSettings>>) => {
          e.stopPropagation()
          this.apply(e.detail)
        }}>
          ${this.slider(`palette${id}Position`, 'Position')}
          ${this.slider(`palette${id}Hue`, 'Hue')}
          ${this.slider(`palette${id}Saturation`, 'Saturation')}
          ${this.slider(`palette${id}Lightness`, 'Lightness')}
        </div>
      </div>
      <div class="row bar">
        ${this.control('paletteAxis')}${this.control('paletteReverse')}
        <button type="button" class="end"
          aria-description="Restore the five default colors and luminance mapping. Set Palette mix to zero and keep the material sends."
          @click=${() => this.tune(resetGrade(gradeKeys.filter((k) => k.startsWith('palette'))))}>
          ${icon('reset', 15)} Reset palette
        </button>
      </div>
      <div class="fields">
        ${this.slider('paletteContrast', 'Contrast')}${this.slider('palettePivot', 'Midpoint')}
        ${this.slider('paletteDetail', 'Keep light')}${this.slider('paletteNeutral', 'Neutrals')}
        ${this.slider('paletteAmount')}
      </div>
      <div class="row manage">
        <span>${active.length} stops</span>
        ${
          omit
            ? html`<button type="button" data-setting=${omit}
          aria-label=${(s[omit] ? 'Add' : 'Remove') + ' stop ' + id}
          aria-description=${s[omit] ? 'Restore this stop at its saved position with its color and routes intact.' : advice[omit]} @click=${() => this.tune({ [omit]: !s[omit] })}>
          ${s[omit] ? 'Add' : 'Remove'} stop ${id}
        </button>${this.pin(omit, 'Omit stop ' + id)}`
            : html`<small>Stops 1 and 5 stay active.</small>`
        }
        ${stops
          .filter((i) => !included(s, i) && id !== i)
          .map(
            (i) => html`<button type="button"
          aria-description=${`Restore stop ${i} with its saved color and position. Its modulation routes still apply.`}
          @click=${() => {
            this.selectStop(i)
            this.tune({ [omission(i)!]: false })
          }}>Add stop ${i}</button>`,
          )}
      </div>
      <settings-details heading="Color cycling">
        <palette-cycling .settings=${s} .pins=${this.pins} .reader=${this.inkReader}></palette-cycling>
      </settings-details>
      ${this.interchange()}
    `
  }
}
customElements.define('palette-editor', PaletteEditor)
