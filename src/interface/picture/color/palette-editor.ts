import type { ReadInk } from '../../../simulation/picture/color/paint-cycle'
import './palette-cycling'
import '../../settings/preset-picker'
import { html, nothing } from 'lit'
import type { ScopeFeed } from './color-scope'
import { paletteEdit, paletteFrom, paletteLooks } from '../../../simulation/picture/color/color-recipes'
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
} from '../../../simulation/picture/zones'
import { advice } from '../../settings/advice'
import './color-swatches'
import './color-plane'
import type { ColorPoint } from './color-plane'
import './color-scope'
import { emit, SettingsPanel } from '../../settings/fields'
import { icon } from '../../controls/icons'
import shared from './color-controls.css'
import styles from './palette-editor.css'

const lookHelp: Record<keyof typeof paletteLooks, string> = {
  'Blue hour': 'Map dark tones to indigo, midtones to turquoise and highlights to pale gold.',
  'Sun print': 'Move from deep plum through terracotta to amber and warm white.',
  'Rose ice': 'Blend blue shadows through mauve into pink and peach highlights.',
  Forest: 'Shade the low end in deep green, then move through olive to soft yellow.',
  Ultraviolet: 'Place electric violet and magenta between near-black shadows and bright cyan greens.',
  Silver: 'Build a nearly monochrome ramp with a warm tint in the brightest tones.',
}
const clamp = (n: number) => Math.min(100, Math.max(0, Math.round(n * 10) / 10))
const palettePresets = Object.entries(paletteLooks).map(([name, colors]) => ({
  name,
  patch: paletteFrom(colors)!,
  description: lookHelp[name as keyof typeof paletteLooks],
}))

export class PaletteEditor extends SettingsPanel {
  static override properties = {
    base: { attribute: false },
    feed: { attribute: false },
    inkReader: { attribute: false },
    stop: { type: Number },
  }
  static override styles = [...super.styles, shared, styles]
  declare base?: GradeSettings
  declare feed?: ScopeFeed
  declare inkReader?: ReadInk
  declare stop: Stop
  private move: { id: Stop; pointer: number; offset: number } | undefined

  constructor() {
    super()
    this.compactSliders = true
    this.stop = 3
  }

  private apply(patch: Partial<GradeSettings>) {
    this.tune(paletteEdit(this.base ?? this.settings, !!this.settings.routes.paletteAmount, patch, this.stop))
  }

  setColor(hex: string) {
    this.apply(palettePatch(this.stop, hex))
  }

  private selectStop(id: Stop) {
    if (id === this.stop) return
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
        this.renderRoot.querySelector<HTMLElement>('select[aria-label="Palette stop"]')?.focus(),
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
  protected override render() {
    const s = this.settings
    const id = this.stop
    const colors = stops.map((stop) => paletteHex(s, stop))
    const hex = (stop: Stop) => colors[stop - 1]!
    const ink = hex(id)
    const omit = omission(id)
    const active = sortedStops(s)
    const angle = s.paletteReverse ? '270deg' : '90deg'
    const gradient = active.map((i) => hex(i) + ' ' + s[`palette${i}Position`] + '%').join(',')
    return html`
      <div class="palette-setup">
        <preset-picker instant subject="Palette" .settings=${this.base ?? s} .recipes=${palettePresets}
          @tune=${(e: CustomEvent<Partial<GradeSettings>>) => {
            e.stopPropagation()
            this.apply(e.detail)
          }}>
        </preset-picker>
        ${this.slider('paletteAmount')}
      </div>
      <div class="spectrum">
        <div class="meter">
          <color-scope .light=${s.paletteAxis !== 'Hue'} .feed=${this.feed}></color-scope>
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
            style=${'left:' + (s.paletteReverse ? 100 - s[`palette${i}Position`] : s[`palette${i}Position`]) + '%;--ink:' + hex(i)}
            @focus=${() => this.selectStop(i)}
            @click=${() => this.selectStop(i)}
            @keydown=${(e: KeyboardEvent) => this.nudge(e, i)}>${i}</button>`,
            )}
        </div>
      </div>
      <div class="row">
        <select aria-label="Palette stop" @change=${(e: Event) => this.selectStop(+(e.currentTarget as HTMLSelectElement).value as Stop)}>
          ${stops.map((i) => html`<option .value=${String(i)} .selected=${i === id}>
            Stop ${i} · ${included(s, i) ? +s[`palette${i}Position`].toFixed(1) + '%' : 'Off'}
          </option>`)}
        </select>
        <slot></slot>
        ${omit ? html`<button type="button" data-setting=${omit}
          aria-label=${(s[omit] ? 'Add' : 'Remove') + ' stop ' + id}
          aria-description=${s[omit] ? 'Restore this stop at its saved position with its color and routes intact.' : advice[omit]}
          @click=${() => this.tune({ [omit]: !s[omit] })}>
          ${s[omit] ? 'Add' : 'Remove'} stop
        </button>${this.pin(omit, 'Omit stop ' + id)}` : nothing}
        <button type="button" class="end" aria-label="Reset palette"
          aria-description="Restore the five default colors and luminance mapping. Set Palette mix to zero."
          @click=${() => this.tune(resetGrade(gradeKeys.filter(k => k.startsWith('palette'))))}>
          ${icon('reset', 15)} Reset
        </button>
      </div>
      <color-swatches compact .subject=${'Stop ' + id} .color=${included(s, id) && s.paletteAmount ? ink : ''}
        @choose-color=${(e: CustomEvent<string>) => this.setColor(e.detail)}></color-swatches>
      <color-plane .subject=${'Stop ' + id} .hue=${s[`palette${id}Hue`]}
        .saturation=${s[`palette${id}Saturation`]} .lightness=${s[`palette${id}Lightness`]}
        @edit-color=${(e: CustomEvent<ColorPoint>) => this.apply({
          [`palette${id}Hue`]: e.detail.hue,
          [`palette${id}Saturation`]: e.detail.saturation,
          [`palette${id}Lightness`]: e.detail.lightness,
        })}></color-plane>
      <settings-details heading="Stop channels & mapping">
      <div class="fields four" @tune=${(e: CustomEvent<Partial<GradeSettings>>) => {
          e.stopPropagation()
          this.apply(e.detail)
        }}>
          ${this.slider(`palette${id}Position`, 'Position')}
          ${this.slider(`palette${id}Hue`, 'Hue')}
          ${this.slider(`palette${id}Saturation`, 'Saturation')}
          ${this.slider(`palette${id}Lightness`, 'Lightness')}
      </div>
      <div class="row bar">
        ${this.control('paletteAxis')}${this.control('paletteReverse')}
      </div>
      <div class="fields">
        ${this.slider('paletteContrast', 'Contrast')}${this.slider('palettePivot', 'Midpoint')}
        ${this.slider('paletteDetail', 'Keep light')}${this.slider('paletteNeutral', 'Neutrals')}
      </div>
      </settings-details>
      <settings-details heading="Color cycling">
        <palette-cycling .settings=${s} .pins=${this.pins} .reader=${this.inkReader}></palette-cycling>
      </settings-details>
    `
  }
}
customElements.define('palette-editor', PaletteEditor)
