import { inputDispatcher } from '../controls/input-dispatcher'
import type { ReadInk } from '../sim/paint-cycle'
import './palette-cycling'
import './preset-picker'
import { html, nothing, type PropertyValues } from 'lit'
import type { ScopeFeed } from './color-scope'
import { paletteEdit, paletteFrom, paletteLooks } from '../sim/color-recipes'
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
import './color-swatches'
import './color-plane'
import type { ColorPoint } from './color-plane'
import './color-scope'
import { emit } from './fields'
import { ColorDrag, ColorPanel } from './color-panel'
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
const palettePresets = Object.entries(paletteLooks).map(([name, colors]) => ({
  name,
  patch: paletteFrom(colors)!,
  description: lookHelp[name as keyof typeof paletteLooks],
}))

export class PaletteEditor extends ColorPanel {
  static override properties = {
    feed: { attribute: false },
    inkReader: { attribute: false },
    stop: { type: Number },
  }
  static override styles = [...super.styles, shared, styles]
  declare feed?: ScopeFeed
  declare inkReader?: ReadInk
  declare stop: Stop
  private readonly move = new ColorDrag<{ id: Stop; start: number; origin: number | undefined }>(this)

  constructor() {
    super()
    this.compactSliders = true
    this.stop = 3
  }

  private apply(patch: Partial<GradeSettings>) {
    const saved = this.writtenDials
    this.tune(paletteEdit(saved, !!saved.routes.paletteAmount, patch, this.stop))
  }

  protected override willUpdate(changes: PropertyValues<this>) {
    const grip = this.move.handle
    const before = changes.get('settings')
    if ((changes.has('stop') && grip?.id !== this.stop) ||
        (grip && (!included(this.settings, grip.id) || before && before.paletteReverse !== this.settings.paletteReverse))) this.move.retire()
  }

  setColor(hex: string) {
    this.apply(palettePatch(this.stop, hex))
  }

  private selectStop(id: Stop) {
    if (id === this.stop) return
    emit(this, 'select-stop', id)
  }
  private drag(e: PointerEvent) {
    if (e.type !== 'pointerdown' && !this.move.current(e)) return
    const host = e.currentTarget as HTMLElement
    const r = host.getBoundingClientRect()
    if (!r.width) return
    const u = (e.clientX - r.left) / r.width
    const x = 100 * (this.settings.paletteReverse ? 1 - u : u)
    if (e.type === 'pointerdown') {
      const knob = (e.target as HTMLElement).closest<HTMLElement>('[data-stop]')
      const id = stops.find((i) => i === Number(knob?.dataset.stop)) ?? this.stop
      const start = this.writtenDials[`palette${id}Position`]
      if (!this.move.start(e, { id, start, origin: knob ? x : undefined })) return
      this.selectStop(id)
      if (knob) return
    }
    const grip = this.move.current(e)
    if (!grip) return
    const key = `palette${grip.id}Position` as const
    const next = x === grip.origin ? grip.start : clamp(grip.origin === undefined ? x : grip.start + (x - grip.origin))
    if (this.move.change(e, key, this.writtenDials[key], next, grip.start)) this.apply({ [key]: next })
    if (e.type === 'pointerup') this.move.end(e)
  }
  private nudge(e: KeyboardEvent, id: Stop) {
    const omit = omission(id)
    if (omit && (e.key === 'Delete' || e.key === 'Backspace')) {
      e.stopPropagation()
      e.preventDefault()
      if (e.repeat) return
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
    const current = this.writtenDials[key]
    const p = current + dx * (e.shiftKey ? 0.1 : 1)
    const start = this.settings.paletteReverse ? 100 : 0
    const next = e.key === 'Home' ? start : e.key === 'End' ? 100 - start : clamp(p)
    if (this.move.change(e, key, current, next)) this.apply({ [key]: next })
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
        <preset-picker instant .scene=${this.editVisit} subject="Palette" .settings=${this.base ?? s} .recipes=${palettePresets}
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
          @pointerdown=${this.drag} @pointermove=${this.drag} @pointerup=${this.drag}
          @pointercancel=${this.move.end} @lostpointercapture=${this.move.end}>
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
            @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.nudge(e, i))}>${i}</button>`,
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
      <color-plane .scene=${this.editVisit} .base=${this.writtenDials}
        .channels=${[`palette${id}Hue`, `palette${id}Saturation`, `palette${id}Lightness`]}
        .subject=${'Stop ' + id} .hue=${s[`palette${id}Hue`]}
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
        <palette-cycling .settings=${s} .pins=${this.pins} .reader=${this.inkReader} .editVisit=${this.editVisit}></palette-cycling>
      </settings-details>
    `
  }
}
customElements.define('palette-editor', PaletteEditor)
