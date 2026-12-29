import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import '@waterfallsim/studio/ui/print-curve'
import { isPrintKey } from '@waterfallsim/studio/scene/print-curve'
import { isInkKey, type ReadInk } from '@waterfallsim/studio/scene/paint-cycle'
import { html, nothing, type PropertyValues } from 'lit'
import { colorTargets, type ColorTarget } from '@waterfallsim/studio/scene/color'
import '@waterfallsim/studio/ui/color'
import '@waterfallsim/studio/ui/color-source'
import type {ColorSource} from '@waterfallsim/studio/ui/color-source'
import type { ColorStudio } from '@waterfallsim/studio/ui/color'
import { ScopeFeed } from '@waterfallsim/studio/ui/color-scope'
import type { ColorPoint } from '@waterfallsim/studio/ui/color-plane'
import type { ScopeReader } from '@waterfallsim/studio/graphics/color-scope'
import { paletteEdit, probeHue, probePalette } from '@waterfallsim/studio/scene/color-recipes'
import {
  bands,
  gradeKeys,
  gradeSwitches,
  isGradeKey,
  resetGrade,
  stops,
  zoneLabels,
  zones,
  type Band,
  type GradeKey,
  type GradePreview,
  type Stop,
  type Zone,
} from '@waterfallsim/studio/scene/zones'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { advice } from '@waterfallsim/studio/ui/advice'
import { axes, ColorPlot, type Axis } from '@waterfallsim/studio/ui/color-plot'
import { ColorPanel } from '@waterfallsim/studio/ui/color-panel'
import { retireWhenHidden, SceneGesture } from '@waterfallsim/studio/ui/scene-gesture'
import { colorRoutes } from '@waterfallsim/studio/ui/color-routes'
import '@waterfallsim/studio/ui/color-zones'
import { emit, type Field } from '@waterfallsim/studio/ui/fields'
import { icon } from '@waterfallsim/studio/ui/icons'
import '@waterfallsim/studio/ui/palette-editor'
import { paintMark } from '@waterfallsim/studio/ui/paint-mark'
import type { PaletteEditor } from '@waterfallsim/studio/ui/palette-editor'
import { PinController } from '@waterfallsim/studio/ui/pins'
import { revealSetting } from '@waterfallsim/studio/ui/reveal'
import shared from './styles/color-controls.css'
import styles from './styles/color-console.css'

import { crayonEdit, legacyColorKey, savedLimits } from '@waterfallsim/studio/scene/material-edits'
import { ColorHistory } from '@waterfallsim/studio/scene/color-history'
import '@waterfallsim/studio/ui/studio-tabs'
import '@waterfallsim/studio/ui/preset-picker'

const pages = ['Color EQ', 'Materials', 'Palette', 'Tone', 'Tints'] as const
type Page = (typeof pages)[number]
const pageHelp: Record<Page, string> = {
  'Color EQ':
    'Read the live hue distribution and shape eight overlapping bands. Select N for grays and whitewater.',
  Tone: 'Adjust how the whole image rolls into black and white. The graph models neutral light before effects and display encoding.',
  Palette:
    'Color the scene with a gradient. Pick a color for each stop or drag over the scene for five colors.',
  Materials:
    'Choose a material and pick a color. Hold Locate to see where it appears.',
  Tints: 'Tint the light or the final image. These colors stay active during shared grade bypass.',
}
const pageTabs = pages.map((id) => ({ id, help: pageHelp[id] }))
const axisHelp: Record<Axis, string> = {
  Saturation: 'Drag a point up for richer color or down toward gray. The white curve sums the enabled bands.',
  Shift:
    'Rotate each band’s source colors up to 180° in either direction. Horizontal movement selects a different source hue.',
  Vibrance: 'Drag up to strengthen quieter colors first. Already saturated colors respond less.',
  Brightness: 'Move a point vertically to change exposure in the band. One stop doubles or halves the light.',
}
export type ColorPick = 'band' | 'stop' | 'tint' | 'zone'
export interface ProbeTransfer {
  hex: string
  target: ColorPick
  ramp?: readonly string[]
  zone?: Zone
  stop?: Stop
}
type Flag = keyof typeof gradeSwitches
const channels = {
  Saturation: 'Saturation',
  Shift: 'Hue shift',
  Brightness: 'Brightness',
  Vibrance: 'Vibrance',
}
const scopeHelp =
  'Bars measure the graded output before film and lens effects. Bands target the original hues. The white line sums the enabled bands before material edits.'
const bandColor = (s: Settings, id: Band) => `hsl(${s[`eq${id}Center`]} 94% 66%)`
const bandFor = (key: GradeKey) => bands.find((n) => key.startsWith('eq' + n))
const zoneFor = (key: GradeKey) => zones.find((name) => key.startsWith('zone' + name))
const tintFor = (key: string) => colorTargets.find((target) => key.startsWith('tint' + target))
const stopFor = (key: GradeKey) => stops.find((n) => key.startsWith('palette' + n))

/** Stable search paths even when a master slider appears on several pages. */
export function colorLocation(key: string) {
  if (isPrintKey(key)) return 'Color › Tone'
  const target = tintFor(key)
  if (target) return 'Color › Tints › ' + target
  if (!isGradeKey(key) || legacyColorKey(key)) return
  const zone = zoneFor(key)
  const band = bandFor(key)
  const stop = stopFor(key)
  if (zone) return 'Color › Materials › ' + zoneLabels[zone]
  if (stop) return 'Color › Palette › Stop ' + stop
  if (band) return 'Color › Color EQ › Band ' + band
  if (key.startsWith('neutral')) return 'Color › Color EQ › Neutrals'
  if (isInkKey(key)) {
    const lane = key.match(/[ABC]$/)
    const group = lane
      ? ' › Range ' + lane[0]
      : ['paletteWeave', 'palettePitch', 'paletteDither'].includes(key)
        ? ' › Dither screen'
        : ''
    return 'Color › Palette › Color cycling' + group
  }
  if (key.startsWith('palette')) return 'Color › Palette'
  return 'Color'
}

/** A single nonmodal editor owns the selected band, stop and material.
 * Every lasting edit goes through the same settings path as Explorer. */
export class ColorConsole extends ColorPanel {
  static override styles = [...super.styles, shared, styles]
  static override properties = {
    sample: {},
    ramp: {attribute:false},
    reader: { attribute: false },
    inkReader: { attribute: false },
    inspectGrade: { attribute: false },
    concealed: { type: Boolean },
    page: { state: true },
    sceneKey: {attribute:false},
    band: { state: true },
    tint: { state: true },
    neutral: { state: true },
    stop: { state: true },
    zone: { state: true },
    axis: { state: true },
    watching: { type: Boolean, reflect: true },
    comparing: { type: Boolean, reflect: true },
    notice: { state: true },
  }
  declare ramp?: readonly string[]
  declare sample?: string
  declare reader?: ScopeReader
  declare inkReader?: ReadInk
  declare inspectGrade?: (preview?: GradePreview) => void
  declare concealed?: boolean
  declare page: Page
  declare sceneKey?: number | string
  declare band: Band
  declare tint: ColorTarget
  declare neutral: boolean
  declare stop: Stop
  declare zone: Zone
  declare axis: Axis
  declare private watching: boolean
  declare private comparing: boolean
  declare private notice?: string
  private readonly feed = new ScopeFeed()
  private readonly previews = new SceneGesture(this)
  private previewPointer = -1
  private previewPress?: { key: string; watch: AbortController }
  private previewKey = ''
  private noticeTimer = 0
  private previewTimer = 0
  private readonly history = new ColorHistory()
  private restoring = false
  private readonly separate = () => this.history.separate()
  private readonly record = (e: Event) => {
    if (this.restoring) return
    const patch = (e as CustomEvent<Partial<Settings>>).detail
    const base = this.writtenDials
    const keys = Object.keys(patch)
    // A direct edit of a dormant stage engages it in the same gesture.
    // Leave authored modulation, explicit resets and presets untouched.
    if (keys.length === 1 && !Object.isFrozen(patch)) {
      const key = keys[0]!
      if (isPrintKey(key) && key !== 'toneMix' && !base.toneMix && !base.routes.toneMix) patch.toneMix = 100
      if (key === 'neutralHue' && !base.neutralTint && !base.routes.neutralTint) patch.neutralTint = 25
      if (key.startsWith('palette') && key !== 'paletteAmount' && !base.paletteAmount && !base.routes.paletteAmount)
        patch.paletteAmount = 70
    }
    // New shared grading should reach the whole scene. Older limits
    // stay untouched on open, on material edits and on master changes.
    // Fold the release into the first EQ or palette gesture and its Undo.
    if (!Object.isFrozen(patch) && keys.some(key => /^(eq|neutral|palette)/.test(key))) {
      const limits = savedLimits(base)
      if (limits.length) Object.assign(patch, resetGrade(limits))
      if (base.dyeMask) patch.dyeMask = 0
    }
    const source = e.composedPath()[0]
    this.history.remember(base, patch, source instanceof ColorPlot ? source.pointerEdit : undefined)
    this.clearPreview()
    this.notice = ''
    this.requestUpdate()
  }
  private readonly observer = new IntersectionObserver((entries) => {
    if (!entries.at(-1)?.isIntersecting) this.clearPreview()
  })

  constructor() {
    super()
    new PinController(this)
    this.page = pages[0]
    this.compactSliders = true
    this.band = 5
    this.tint = 'Water'
    this.stop = 3
    this.neutral = this.watching = this.comparing = false
    this.zone = 'Sheet'
    this.addEventListener('tune', this.record)
    this.addEventListener('pointerdown', this.separate, true)
    this.addEventListener('focusin', this.separate, true)
    this.axis = 'Saturation'
  }

  override connectedCallback() {
    super.connectedCallback()
    this.observer.observe(this)
    window.addEventListener('blur', this.clearPreview)
  }
  override disconnectedCallback() {
    window.removeEventListener('blur', this.clearPreview)
    clearTimeout(this.noticeTimer)
    this.observer.disconnect()
    this.clearPreview()
    super.disconnectedCallback()
  }

  private flashSelection() {
    clearTimeout(this.previewTimer)
    this.watching = true
    this.previewTimer = window.setTimeout(this.clearPreview, 720)
  }

  private readonly clearPreview = () => {
    clearTimeout(this.previewTimer)
    this.watching = this.comparing = false
    this.previewPointer = -1
    this.previewPress?.watch.abort()
    delete this.previewPress
    if (this.previewKey) this.inspectGrade?.()
    this.previewKey = ''
  }

  private get preview(): GradePreview | undefined {
    if (this.comparing) return { kind: 'original' }
    if (!this.watching) return undefined
    return { kind: 'zone', zone: this.zone }
  }
  protected override shouldUpdate(changes: PropertyValues<this>) {
    if (!super.shouldUpdate(changes)) return false
    // Unrelated modulation supplies a fresh live frame while the authored
    // scene stays put. Tints also read controls outside the grade.
    if (changes.size !== 1 || !this.base || this.page === 'Tints') return true
    const old = changes.get('settings')
    return (
      !old ||
      colorRoutes.some((key) => old[key] !== this.settings[key]) ||
      old.dyeMask !== this.settings.dyeMask ||
      gradeKeys.some((key) => old[key] !== this.settings[key])
    )
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('editVisit') || (!this.editVisit && changes.has('sceneKey'))) {
      this.feed.publish()
      this.clearPreview()
      this.history.clear()
      this.notice = ''
    }
    // A local update (for example the newly picked swatch) can render
    // before the parent echoes the authored patch. Compare only when the
    // authoritative scene changes, or this render would erase Undo.
    if (changes.has('base') || (!this.base && changes.has('settings'))) {
      this.history.reconcile(this.writtenDials)
    }
  }
  protected override updated() {
    if (this.concealed || !this.isConnected) return this.clearPreview()
    const preview = this.preview
    const key = preview ? JSON.stringify(preview) : ''
    if (key !== this.previewKey) {
      this.previewKey = key
      this.inspectGrade?.(preview)
    }
  }

  private message(text: string) {
    this.notice = text
    clearTimeout(this.noticeTimer)
    this.noticeTimer = window.setTimeout(() => (this.notice = ''), 3800)
  }
  private restore() {
    const patch = this.history.undo(this.writtenDials)
    if (!patch) return
    this.clearPreview()
    this.restoring = true
    try { this.tune(patch) } finally { this.restoring = false }
    this.message('Restored the last color edit.')
  }
  private show(page: Page) {
    this.clearPreview()
    this.notice = ''
    this.page = page
  }
  private selectBand(id: Band) {
    this.band = id
    this.neutral = false
  }

  async reveal(field: Field) {
    if (isPrintKey(field)) {
      this.show('Tone')
      return revealSetting(this, field)
    }
    const target = tintFor(field)
    if (target) {
      this.tint = target
      this.show('Tints')
      return revealSetting(this, field)
    }
    if (!isGradeKey(field) || legacyColorKey(field)) return false
    const zone = zoneFor(field)
    const band = bandFor(field)
    const stop = stopFor(field)
    if (zone) {
      this.zone = zone
      this.show('Materials')
    } else if (field.startsWith('palette')) {
      if (stop) this.stop = stop
      this.show('Palette')
    } else {
      if (band) this.selectBand(band)
      this.neutral = field.startsWith('neutral')
      this.show('Color EQ')
    }
    await this.updateComplete
    return revealSetting(this, field)
  }

  async receiveProbe(value: string | ProbeTransfer, fallback: ColorPick = 'band') {
    const transfer = typeof value === 'string' ? { hex: value, target: fallback } : value
    const { hex, target } = transfer
    this.sample = hex
    if (transfer.stop) this.stop = transfer.stop
    this.history.separate()
    if (target === 'zone') {
      this.zone = transfer.zone ?? this.zone
      this.show('Materials')
      const patch = crayonEdit(this.base ?? this.settings, this.zone, hex)
      if (patch) this.tune(patch)
      return
    }
    if (target === 'stop' && transfer.ramp) {
      const patch = probePalette(transfer.ramp)
      if (!patch) return
      this.show('Palette')
      this.tune(paletteEdit(this.base ?? this.settings, !!this.settings.routes.paletteAmount, patch))
      this.message('Five sampled colors → Palette')
      return
    }
    return this.sendSwatch(hex, target)
  }
  private async sendSwatch(hex: string, target: Exclude<ColorPick, 'zone'>) {
    this.show(target === 'band' ? 'Color EQ' : target === 'stop' ? 'Palette' : 'Tints')
    const visit = this.editVisit, destination = this.destination
    if (target !== 'band') {
      await this.updateComplete
      if (!this.isConnected || this.editVisit !== visit || this.destination !== destination) return
    }
    if (target === 'tint') {
      this.renderRoot.querySelector<ColorStudio>('color-studio')?.setColor(hex)
      this.message(this.tint + ' · ' + hex.toUpperCase())
    } else if (target === 'stop') {
      this.renderRoot.querySelector<PaletteEditor>('palette-editor')?.setColor(hex)
      this.message('Stop ' + this.stop + ' · ' + hex.toUpperCase())
    } else {
      const hue = probeHue(hex, this.settings.neutralCut)
      this.neutral = hue === undefined
      if (hue === undefined) {
        this.message('Near gray · Adjust Neutral tint or reduce the neutral threshold.')
      } else {
        this.tune({ [`eq${this.band}Center`]: hue })
        this.message(`Band ${this.band} moved to ${hue.toFixed(1)}° · ${hex.toUpperCase()}`)
      }
    }
  }

  private sources() {
    return html`<color-studio .settings=${this.settings} .base=${this.base} .editVisit=${this.editVisit}
      .pins=${this.pins} .target=${this.tint}
      @select-tint=${(e: CustomEvent<ColorTarget>) => (this.tint = e.detail)}>${this.pick('tint')}</color-studio>`
  }
  private flag(key: Flag, label: string) {
    return html`<div class="flag">
      <button type="button" role="switch" aria-label=${gradeSwitches[key]} aria-checked=${this.settings[key]}
        data-setting=${key} data-tip=${advice[key]} aria-description=${advice[key]}
        @click=${() => this.tune({ [key]: !this.settings[key] })}><span class="switch" aria-hidden="true"></span>${label}</button>
      ${this.pin(key, gradeSwitches[key])}
    </div>`
  }

  private locate() {
    const help = 'Hold to highlight ' + zoneLabels[this.zone] + ' in amber. Release to return to your colors.'
    return html`<button slot="preview" type="button" class="preview" aria-pressed=${this.watching}
      aria-description=${help} data-tip=${help}
      @keydown=${inputDispatcher.focused(this.beginPreview)} @keyup=${inputDispatcher.focused(this.endPreview)}
      @pointerdown=${this.beginPreview} @lostpointercapture=${this.endPreview}
      @blur=${this.clearPreview}
      @click=${(e: MouseEvent) => { if (!e.detail) this.flashSelection() }}>
      ${icon('eye', 15)} Locate
    </button>`
  }

  private beginPreview(e: PointerEvent | KeyboardEvent) {
    if (e instanceof KeyboardEvent) {
      if (e.key !== 'Enter' && e.key !== ' ') return
      e.preventDefault()
      e.stopPropagation()
      if (e.repeat || this.previewPress || this.previewPointer !== -1) return
      const watch = new AbortController()
      this.previewPress = { key: e.key, watch }
      retireWhenHidden(e.currentTarget, watch.signal, this.clearPreview)
    } else {
      if (e.button || e.ctrlKey || this.previewPress || this.previewPointer !== -1) return
      this.previewPointer = e.pointerId
      this.previews.capture(e, this.clearPreview)
    }
    clearTimeout(this.previewTimer)
    if (this.page === 'Materials') this.watching = true
    else this.comparing = true
  }
  private endPreview(e: PointerEvent | KeyboardEvent) {
    if (e instanceof KeyboardEvent) {
      if (e.key !== this.previewPress?.key) return
      e.preventDefault()
      e.stopPropagation()
    } else if (e.pointerId !== this.previewPointer) return
    this.clearPreview()
  }
  get destination() {
    if (this.page === 'Materials') return zoneLabels[this.zone]
    if (this.page === 'Palette') return 'stop ' + this.stop
    if (this.page === 'Tints') return this.tint + ' tint'
    return 'band ' + this.band
  }
  get pickHint() {
    if (this.page === 'Materials') return 'Pick a color for ' + this.destination + ' only'
    if (this.page === 'Palette') return 'Click for ' + this.destination + ' · Drag for a five-color palette'
    return this.page === 'Tints'
      ? 'Sample a new ' + this.destination
      : 'Set the center of ' + this.destination + ' · Adjust the band to change the scene'
  }
  get sampleZone() { return this.page === 'Materials' ? this.zone : undefined }
  focusPick() {
    this.renderRoot.querySelector<ColorSource>('color-source')?.focusPick()
  }
  private pick(target: ColorPick) {
    const help = this.pickHint + '. Aim with arrows, Enter to sample, Escape to cancel.'
    return html`<color-source .destination=${this.destination} .hint=${help}
      @sample-color=${() => {
        this.clearPreview()
        emit(this, 'pick-color', target)
      }}></color-source>`
  }
  private get local() {
    return this.page === 'Materials' || this.page === 'Tints'
  }
  private get status() {
    const s = this.settings
    if (this.page === 'Materials') {
      const key = `zone${this.zone}Crayon` as const
      if (!s[key] && s.routes[key]) return 'Modulation is holding color strength at zero.'
      return zoneLabels[this.zone] + ' only · ' + (s[key] ? 'Hold Locate to find it.' : 'Choose a color.')
    }
    if (this.page === 'Tints') {
      const key = `tint${this.tint}Amount` as const
      if (!s[key] && s.routes[key]) return 'Modulation is holding tint strength at zero.'
      return this.tint + (['Shadows','Midtones','Highlights'].includes(this.tint) ? ' across the image' : ' lighting') + ' · Independent of the shared grade.'
    }
    if (s.gradeBypass) return 'Shared grade bypassed'
    if (!s.gradeMix) return 'Shared grade at zero'
    if (this.page !== 'Tone' && (savedLimits(s).length || s.dyeMask)) return 'Next edit removes saved limits.'
    if (this.page === 'Palette' && !s.paletteAmount && s.routes.paletteAmount) return 'Palette held at zero'
    return this.notice || ''
  }

  private actions() {
    const undo = html`<button type="button" class="end" ?disabled=${!this.history.canUndo}
      aria-description="Restore the values from before the last Color adjustment."
      @click=${this.restore}>Undo</button>`
    if (this.local) return html`<div class="actions">
      ${this.page === 'Materials' && this.reader ? html`<color-measurements picture .feed=${this.feed}
        .reader=${this.concealed || this.preview ? undefined : this.reader} .sceneKey=${this.editVisit ?? this.sceneKey}></color-measurements>` : nothing}
      <small role="status">${this.status}</small>
      ${undo}
    </div>`
    return html`<div class="actions">
      ${this.flag('gradeBypass', 'Bypass')}
      <button type="button" class="compare" aria-pressed=${this.comparing}
        aria-label="Hold to compare grade"
        data-tip="Hold for the scene without EQ, Palette or Tone."
        aria-description="Hold with a pointer or space to compare without the shared grade. Materials and Tints stay on."
        @pointerdown=${this.beginPreview}
        @lostpointercapture=${this.endPreview}
        @keydown=${inputDispatcher.focused(this.beginPreview)} @keyup=${inputDispatcher.focused(this.endPreview)}
        @blur=${this.clearPreview}>Hold to compare</button>
      ${undo}
      <small role="status">${this.status}</small>
    </div>`
  }

  private neutralPanel() {
    return html`<div class="fields four">
      ${this.sliders('neutralBrightness', 'neutralTint', 'neutralHue', 'neutralCut')}
    </div>
    <small>Neutral tint colors whites, grays and spray. The threshold separates gray from colored pixels.</small>`
  }

  private bandPanel(id: Band) {
    const hue = this.settings[`eq${id}Center`]
    return html`<section class="band-strip" style="--ring:hsl(${hue} 91% 65%)" aria-label=${'Band ' + id + ' adjustments'}>
      ${this.dial(`eq${id}Brightness`, 'Brightness')}
      ${this.dial(`eq${id}Saturation`, 'Saturation')}
      ${this.dial(`eq${id}Shift`, 'Hue shift')}
      ${this.dial(`eq${id}Vibrance`, 'Vibrance')}
    </section>
    <settings-details heading="Band shape">
    <div class="fields shaping">
      ${this.slider(`eq${id}Center`, 'Center')}
      ${this.slider(`eq${id}Width`, 'Width')}
      ${this.slider(`eq${id}Q`, 'Q')}
      ${this.slider(`eq${id}Feather`, 'Feather')}
      ${this.slider(`eq${id}Amount`, 'Band amount')}
    </div>
    </settings-details>`
  }
  private selectBandControl() {
    const s = this.settings
    return html`<label class="band-choice">
      <i style=${'background:' + (this.neutral ? '#ccc' : bandColor(s, this.band))}></i>
      <select aria-label="Color band" aria-description="Select a hue range to edit. Neutrals controls grays and whitewater."
        @change=${(e: Event) => {
          const value = +(e.currentTarget as HTMLSelectElement).value
          if (!value) this.neutral = true
          else this.selectBand(value as Band)
        }}>
        ${bands.map((id) => html`<option value=${id} .selected=${!this.neutral && this.band === id}>
          Band ${id} · ${+s[`eq${id}Center`].toFixed(1)}°${s[`eq${id}Solo`] ? ' · Solo' : s[`eq${id}Bypass`] ? ' · Off' : ''}
        </option>`)}
        <option value="0" .selected=${this.neutral}>Neutrals</option>
      </select>
    </label>`
  }
  private equalizer() {
    const s = this.settings
    const id = this.band
    return html`<div class="eq">
      <div class="eq-top">
        <label>Plot
          <select aria-label="Plot response" data-tip=${axisHelp[this.axis]} aria-description=${scopeHelp}
            @change=${(e: Event) => (this.axis = (e.currentTarget as HTMLSelectElement).value as Axis)}>
            ${axes.map((axis) => html`<option .selected=${axis === this.axis} value=${axis}>${channels[axis]}</option>`)}
          </select>
        </label>
        <preset-picker instant .scene=${this.editVisit} subject="Color EQ" .bank=${appBanks.color} .settings=${this.base ?? s}></preset-picker>
        ${this.slider('eqMix')}
      </div>
      <color-plot .settings=${s} .base=${this.base} .scene=${this.editVisit} .selected=${this.neutral ? 0 : id}
          .sampleHue=${this.sample ? probeHue(this.sample, s.neutralCut) : undefined}
          .feed=${this.feed} .axis=${this.axis}
          @select-band=${(e: CustomEvent<Band>) => this.selectBand(e.detail)}>
        </color-plot>
        <div class="row band-tools">
          ${this.selectBandControl()}
          ${!this.neutral ? html`${this.flag(`eq${id}Solo`, 'Solo')}${this.flag(`eq${id}Bypass`, 'Bypass')}` : nothing}
          <label class="source-hue">${this.neutral ? 'Tint hue' : 'Source'}
            <color-plane hue-only .scene=${this.editVisit} .subject=${this.neutral ? 'Neutral hue' : 'Band ' + id + ' source'}
              .hue=${this.neutral ? s.neutralHue : s[`eq${id}Center`]} .saturation=${100} .lightness=${50}
              @edit-color=${(e: CustomEvent<ColorPoint>) => {
                const { hue } = e.detail
                this.tune(this.neutral ? { neutralHue: hue } : { [`eq${id}Center`]: hue })
              }}>
            </color-plane>
          </label>
          ${this.pick('band')}
          <button type="button" class="end" aria-label=${this.neutral ? 'Reset neutrals' : 'Reset band ' + id}
            aria-description="Restore the selected range and remove its corrections."
            @click=${() => this.tune(resetGrade(gradeKeys.filter((k) => this.neutral ? k.startsWith('neutral') : bandFor(k) === id)))}>
            ${icon('reset', 14)} Reset
          </button>
        </div>
        ${this.neutral ? this.neutralPanel() : this.bandPanel(id)}
    </div>`
  }
  private view() {
    const s = this.settings
    if (this.page === 'Tints') return this.sources()
    if (this.page === 'Tone') return html`<print-curve .editVisit=${this.editVisit} .base=${this.base} .settings=${s} .pins=${this.pins}></print-curve>`
    if (this.page === 'Color EQ') return this.equalizer()
    if (this.page === 'Palette')
      return html`<palette-editor
        .settings=${s} .pins=${this.pins} .base=${this.base} .editVisit=${this.editVisit} .stop=${this.stop}
        .inkReader=${this.concealed || this.preview ? undefined : this.inkReader}
        .feed=${this.feed}
        @select-stop=${(e: CustomEvent<Stop>) => (this.stop = e.detail)}>
        ${this.pick('stop')}
      </palette-editor>`
    return html`<color-zones .settings=${s} .pins=${this.pins} .zone=${this.zone} .editVisit=${this.editVisit}
        .base=${this.base}
        @select-zone=${(e: CustomEvent<Zone>) => (this.zone = e.detail)}>
        ${this.locate()}
        ${this.pick('zone')}
      </color-zones>`
  }
  protected override render() {
    return html`<studio-tabs label="Color sections" scrollable .tabs=${pageTabs}
      .selected=${this.page} @change-view=${(e: CustomEvent<Page>) => this.show(e.detail)}>
      ${paintMark}
      ${this.view()}
    </studio-tabs>
    ${this.local ? nothing : html`<color-measurements .reader=${this.concealed || this.preview ? undefined : this.reader}
      .feed=${this.feed} .sceneKey=${this.editVisit ?? this.sceneKey}></color-measurements>`}
    <footer>
      <div class="global" data-page=${this.page}>
        ${this.actions()}
        ${this.local ? nothing : html`<div class="strength">${this.slider('gradeMix','Shared grade')}</div>`}
      </div>
    </footer>`
  }
}
customElements.define('color-console', ColorConsole)
