import './print-curve'
import { isPrintKey } from '../sim/print-curve'
import { isInkKey, type ReadInk } from '../sim/paint-cycle'
import { html, nothing, type PropertyValues } from 'lit'
import { colorTargets, type ColorTarget } from '../sim/color'
import './color'
import './color-source'
import type {ColorSource} from './color-source'
import type { ColorStudio } from './color'
import { ScopeFeed } from './color-scope'
import type { ColorPoint } from './color-plane'
import type { ScopeReader } from '../gpu/color-scope'
import { bandLooks, maskKeys, paletteEdit, probeHue, probePalette } from '../sim/color-recipes'
import {
  bands,
  gradeDefaults,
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
} from '../sim/zones'
import type { Settings } from '../sim/settings'
import { advice } from './advice'
import { axes, type Axis } from './color-plot'
import { colorRoutes } from './color-routes'
import './color-zones'
import { emit, SettingsPanel, type Field } from './fields'
import { icon } from './icons'
import './palette-editor'
import type { PaletteEditor } from './palette-editor'
import { PinController } from './pins'
import { revealSetting } from './reveal'
import shared from './styles/color-controls.css'
import styles from './styles/color-console.css'

import { hasColorEdit } from '../sim/material-edits'
import { ColorHistory } from '../sim/color-history'
import './studio-tabs'
import './preset-picker'

const pages = ['Color EQ', 'Materials', 'Palette', 'Tone', 'Mask', 'Tints'] as const
type Page = (typeof pages)[number]
const pageHelp: Record<Page, string> = {
  'Color EQ':
    'Read the live hue distribution and shape eight overlapping bands. Select N for grays and whitewater.',
  Tone: 'Adjust how the whole image rolls into black and white. The graph models neutral light before effects and display encoding.',
  Palette:
    'Build a gradient from the scene, a harmony or HEX colors. Map it to light, hue or a material property.',
  Materials:
    'Adjust brightness, saturation or hue for one material. Find it in the image with Locate.',
  Mask: 'Limit the grade by height, wetness and speed. All three ranges must match unless you invert the selection.',
  Tints: 'Edit the original light and material tints. These stay active during Color bypass.',
}
const swatchKeys = (['Hue','Saturation','Lightness'] as const).flatMap(part=>[
  ...colorTargets.map(target => `tint${target}${part}` as const),
  ...(['A','B','C'] as const).map(id => `dye${id}${part}` as const),
])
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
  'Bars measure the graded output before film and lens effects. Bands target the original hues. The white line sums the enabled bands at full zone strength.'
const maskHelp =
  'Amber shows where the current selection reaches the scene. Dark areas are protected. The preview stays out of saved images.'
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
  if (!isGradeKey(key)) return
  const zone = zoneFor(key)
  const band = bandFor(key)
  const stop = stopFor(key)
  if (zone) return 'Color › Materials › ' + zoneLabels[zone]
  if (stop) return 'Color › Palette › Stop ' + stop
  if (band) return 'Color › Color EQ › Band ' + band
  if (maskKeys.includes(key)) return 'Color › Mask'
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
 * Every lasting edit goes through the same settings path as the inspector. */
export class ColorConsole extends SettingsPanel {
  static override styles = [...super.styles, shared, styles]
  static override properties = {
    base: { attribute: false },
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
    requested: { state: true },
    axis: { state: true },
    watching: { type: Boolean, reflect: true },
    comparing: { type: Boolean, reflect: true },
    notice: { state: true },
  }
  declare base?: Settings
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
  declare private requested: string
  declare axis: Axis
  declare private watching: boolean
  declare private comparing: boolean
  declare private notice?: string
  private readonly feed = new ScopeFeed()
  private comparePointer = -1
  private previewKey = ''
  private noticeTimer = 0
  private previewTimer = 0
  private readonly history = new ColorHistory()
  private restoring = false
  private readonly separate = () => this.history.separate()
  private readonly record = (e: Event) => {
    if (this.restoring) return
    const patch = (e as CustomEvent<Partial<Settings>>).detail
    const base = this.base ?? this.settings
    const keys = Object.keys(patch)
    // A direct edit of a dormant stage engages it in the same gesture.
    // Leave authored modulation, explicit resets and presets untouched.
    if (keys.length === 1 && !base.gradeBypass && !Object.isFrozen(patch)) {
      const key = keys[0]!
      if (isPrintKey(key) && key !== 'toneMix' && !base.toneMix && !base.routes.toneMix) patch.toneMix = 100
      if (key === 'neutralHue' && !base.neutralTint && !base.routes.neutralTint) patch.neutralTint = 25
      if (key.startsWith('palette') && key !== 'paletteAmount' && !base.paletteAmount && !base.routes.paletteAmount)
        patch.paletteAmount = 70
    }
    this.history.remember(base, patch)
    this.clearPreview()
    if (this.page === 'Mask' && maskKeys.some(key => Object.hasOwn(patch,key))) this.flashSelection()
    this.notice = ''
    this.requestUpdate()
  }
  private readonly observer = new IntersectionObserver((entries) => {
    if (!entries.at(-1)?.isIntersecting) this.clearPreview()
  })

  constructor() {
    super()
    new PinController(this)
    this.page = 'Materials'
    this.compactSliders = true
    this.band = 5
    this.tint = 'Water'
    this.stop = 3
    this.neutral = this.watching = this.comparing = false
    this.zone = 'Sheet'
    this.requested = ''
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
    this.comparePointer = -1
    if (this.previewKey) this.inspectGrade?.()
    this.previewKey = ''
  }

  private get preview(): GradePreview | undefined {
    if (this.comparing) return { kind: 'original' }
    if (!this.watching) return undefined
    if (this.page === 'Mask') return { kind: 'mask' }
    if (this.page === 'Materials') return { kind: 'zone', zone: this.zone }
    if (this.page === 'Palette') return { kind: 'palette' }
    return this.neutral ? { kind: 'neutral' } : { kind: 'band', band: this.band }
  }
  protected override shouldUpdate(changes: PropertyValues<this>) {
    // Unrelated modulation supplies a fresh live frame while the authored
    // scene stays put. Tints also read controls outside the grade.
    if (changes.size !== 1 || !this.base || this.page === 'Tints') return true
    const old = changes.get('settings')
    return (
      !old ||
      colorRoutes.some((key) => old[key] !== this.settings[key]) ||
      ((this.page==='Color EQ' || this.page==='Palette') && swatchKeys.some((key)=>old[key]!==this.settings[key])) ||
      gradeKeys.some((key) => old[key] !== this.settings[key])
    )
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('sceneKey')) {
      this.clearPreview()
      this.history.clear()
      this.notice = ''
    }
    // A local update (for example the newly picked swatch) can render
    // before the parent echoes the authored patch. Compare only when the
    // authoritative scene changes, or this render would erase Undo.
    if (changes.has('base') || (!this.base && changes.has('settings'))) {
      this.history.reconcile(this.base ?? this.settings)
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
    const patch = this.history.undo(this.base ?? this.settings)
    if (!patch) return
    this.clearPreview()
    this.restoring = true
    try { this.tune(patch) } finally { this.restoring = false }
    this.message('Restored the last color edit.')
  }
  private reset() {
    this.clearPreview()
    this.tune({ ...gradeDefaults })
    this.message('Color reset. Tints and modulation routes are intact.')
  }

  private show(page: Page) {
    this.clearPreview()
    this.notice = ''
    this.requested = ''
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
    if (!isGradeKey(field)) return false
    const zone = zoneFor(field)
    const band = bandFor(field)
    const stop = stopFor(field)
    if (zone) {
      this.zone = zone
      this.show('Materials')
    } else if (field.startsWith('palette')) {
      if (stop) this.stop = stop
      this.show('Palette')
    } else if (maskKeys.includes(field)) {
      this.show('Mask')
    } else {
      if (band) this.selectBand(band)
      this.neutral = field.startsWith('neutral')
      this.show('Color EQ')
    }
    this.requested = field
    await this.updateComplete
    return revealSetting(this, field)
  }

  async receiveProbe(value: string | ProbeTransfer, fallback: ColorPick = 'band') {
    const transfer = typeof value === 'string' ? { hex: value, target: fallback } : value
    const { hex, target } = transfer
    this.sample = hex
    if (transfer.stop) this.stop = transfer.stop
    if (target === 'zone' || (target === 'stop' && transfer.ramp)) {
      const zone = target === 'zone' ? (transfer.zone ?? this.zone) : undefined
      const patch = probePalette(transfer.ramp ?? [hex], zone)
      if (!patch) return
      if (zone) {
        this.zone = zone
      }
      this.show('Palette')
      const edit = paletteEdit(this.base ?? this.settings, !!this.settings.routes.paletteAmount, patch)
      this.history.separate()
      this.tune(edit)
      const name = transfer.ramp ? 'Five sampled colors' : hex.toUpperCase()
      this.message(
        zone ? name + ' → ' + zoneLabels[zone] + ' only · Palette sends replaced.' : name + ' → Palette',
      )
      return
    }
    return this.sendSwatch(hex, target)
  }
  private async sendSwatch(hex: string, target: Exclude<ColorPick, 'zone'>) {
    this.show(target === 'band' ? 'Color EQ' : target === 'stop' ? 'Palette' : 'Tints')
    if (target === 'tint') {
      await this.updateComplete
      this.renderRoot.querySelector<ColorStudio>('color-studio')?.setColor(hex)
      this.message(this.tint + ' · ' + hex.toUpperCase())
    } else if (target === 'stop') {
      await this.updateComplete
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
    return html`<color-studio .settings=${this.settings} .pins=${this.pins} .sample=${this.sample} .ramp=${this.ramp} .target=${this.tint}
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

  private previewButton(label: string) {
    const momentary = this.page === 'Materials' || this.page === 'Mask'
    const start = () => {
      clearTimeout(this.previewTimer)
      this.watching = true
    }
    return html`<button slot="preview" type="button" class="preview" aria-pressed=${this.watching}
      ?disabled=${this.page === 'Palette' && !this.settings.paletteAmount}
      aria-description=${maskHelp} data-tip=${maskHelp}
      @keydown=${(e:KeyboardEvent) => {
        if (!momentary || (e.key !== 'Enter' && e.key !== ' ')) return
        e.preventDefault()
        e.stopPropagation()
        start()
      }}
      @keyup=${(e:KeyboardEvent) => {
        if (!momentary || (e.key !== 'Enter' && e.key !== ' ')) return
        e.preventDefault()
        this.clearPreview()
      }}
      @pointerdown=${(e:PointerEvent)=>{
        if(!momentary || e.button!==0 || !e.isPrimary) return
        ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
        start()
      }}
      @lostpointercapture=${()=>{ if(momentary) this.clearPreview() }}
      @blur=${()=>{ if(momentary) this.clearPreview() }}
      @click=${async () => {
        if (momentary) return this.flashSelection()
        this.watching = !this.watching
        await this.updateComplete
        if (this.watching) this.renderRoot.querySelector('.preview')?.scrollIntoView({ block: 'nearest' })
      }}>
      ${icon(this.watching ? 'hide' : 'eye', 15)} ${this.watching && this.page !== 'Materials' && this.page !== 'Mask' ? 'Hide mask' : label}
    </button>`
  }

  private beginCompare(e: PointerEvent) {
    if (e.button !== 0 || !e.isPrimary) return
    this.comparePointer = e.pointerId
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    this.comparing = true
  }
  private keyCompare(e: KeyboardEvent) {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    e.stopPropagation()
    this.comparing = e.type === 'keydown'
  }
  get destination() {
    if (this.page === 'Palette') return 'stop ' + this.stop
    if (this.page === 'Tints') return this.tint + ' tint'
    return 'band ' + this.band
  }
  get pickHint() {
    if (this.page === 'Palette') return 'Click for ' + this.destination + ' · Drag for a five-color palette'
    return this.page === 'Tints'
      ? 'Sample a new ' + this.destination
      : 'Set the center of ' + this.destination + ' · Adjust the band to change the scene'
  }
  private pickZone:Zone|undefined
  get sampleZone(){return this.pickZone}
  focusPick() {
    this.renderRoot.querySelector<ColorSource>('color-source')?.focusPick()
  }
  private pick(target: Exclude<ColorPick, 'zone'>) {
    const help = this.pickHint + '. Aim with arrows, Enter to sample, Escape to cancel.'
    return html`<color-source .settings=${this.settings} .target=${target}
       .sample=${this.sample} .ramp=${this.ramp} .destination=${this.destination} .hint=${help}
       @sample-color=${(e:CustomEvent<{target:ColorPick,zone?:Zone}>)=>{
        this.clearPreview()
        this.pickZone=e.detail.zone
        emit(this,'pick-color',e.detail.target)
       }}
       @use-color=${(e:CustomEvent<ProbeTransfer>)=>{
         this.clearPreview()
         const value=e.detail
         if(value.ramp || value.zone){
           const patch=probePalette(value.ramp??[value.hex],value.zone)
           if(patch){
             this.history.separate()
             this.tune(paletteEdit(this.base??this.settings,!!this.settings.routes.paletteAmount,patch))
             this.message(value.zone?'Palette applied to '+zoneLabels[value.zone]+' only.':'Five stops replaced. Material levels preserved.')
           }
         }else void this.sendSwatch(value.hex,target)
       }}
    ></color-source>`
  }

  private actions() {
    const undo = html`<button type="button" class="end" ?disabled=${!this.history.canUndo}
      aria-description="Restore the values from before the last Color adjustment."
      @click=${this.restore}>Undo</button>`
    if (this.page === 'Tints') return html`<div class="actions">
      ${undo}
    </div>`
    return html`<div class="actions">
      ${this.flag('gradeBypass', 'Bypass')}
      <button type="button" class="compare" aria-pressed=${this.comparing}
        aria-label="Hold to compare grade"
        data-tip="Hold for the scene without Color grading. Tints and film stay active."
        aria-description="Hold with a pointer or the space bar to see the scene without Color grading. Release to return."
        @pointerdown=${this.beginCompare}
        @lostpointercapture=${(e: PointerEvent) => {
          if (e.pointerId === this.comparePointer) this.comparing = false
        }}
        @keydown=${this.keyCompare} @keyup=${this.keyCompare}
        @blur=${() => (this.comparing = false)}>Hold to compare</button>
      ${undo}
      <button type="button" class="reset" aria-label="Reset Color"
        aria-description="Clear Color EQ, materials, masks, palette and tone. Keep tints and modulation routes."
        @click=${this.reset}>${icon('reset', 15)}<span>Reset Color</span></button>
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
    <div class="fields shaping">
      ${this.slider(`eq${id}Center`, 'Center')}
      ${this.slider(`eq${id}Width`, 'Width')}
      ${this.slider(`eq${id}Q`, 'Q')}
      ${this.slider(`eq${id}Feather`, 'Feather')}
      ${this.slider(`eq${id}Amount`, 'Band amount')}
    </div>`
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
        <preset-picker instant subject="Color EQ" .recipes=${bandLooks} .settings=${this.base ?? s}></preset-picker>
      </div>
      <color-plot .settings=${s} .selected=${this.neutral ? 0 : id}
          .sampleHue=${this.sample ? probeHue(this.sample, s.neutralCut) : undefined}
          .feed=${this.feed} .axis=${this.axis}
          @select-band=${(e: CustomEvent<Band>) => this.selectBand(e.detail)}>
        </color-plot>
        <div class="row band-tools">
          ${this.selectBandControl()}
          ${!this.neutral ? html`${this.flag(`eq${id}Solo`, 'Solo')}${this.flag(`eq${id}Bypass`, 'Bypass')}` : nothing}
          ${this.previewButton('Show mask')}
          <label class="source-hue">${this.neutral ? 'Tint hue' : 'Source hue'}
            <color-plane hue-only .subject=${this.neutral ? 'Neutral hue' : 'Band ' + id + ' source'}
              .hue=${this.neutral ? s.neutralHue : s[`eq${id}Center`]} .saturation=${100} .lightness=${50}
              @edit-color=${(e: CustomEvent<ColorPoint>) => {
                const { hue } = e.detail
                this.tune(this.neutral ? {
                  neutralHue: hue,
                  ...(!s.neutralTint && !s.routes.neutralTint ? { neutralTint: 25 } : {}),
                } : { [`eq${id}Center`]: hue })
              }}>
            </color-plane>
          </label>
          ${this.pick('band')}
          <button type="button" class="end" aria-label=${this.neutral ? 'Reset neutrals' : 'Reset band ' + id}
            aria-description="Restore the selected range and remove its corrections."
            @click=${() => this.tune(resetGrade(gradeKeys.filter((k) => this.neutral ? k.startsWith('neutral') : bandFor(k) === id)))}>
            ${icon('reset', 14)} Reset ${this.neutral ? 'neutrals' : 'band'}
          </button>
        </div>
        ${this.neutral ? this.neutralPanel() : this.bandPanel(id)}
      ${this.slider('eqMix')}
    </div>`
  }
  private view() {
    const s = this.settings
    if (this.page === 'Tints') return this.sources()
    if (this.page === 'Tone') return html`<print-curve .base=${this.base} .settings=${s} .pins=${this.pins}></print-curve>`
    if (this.page === 'Color EQ') return this.equalizer()
    if (this.page === 'Palette')
      return html`<palette-editor
        .settings=${s} .pins=${this.pins} .base=${this.base} .stop=${this.stop}
        .inkReader=${this.concealed || this.preview ? undefined : this.inkReader}
        .feed=${this.feed}
        @select-stop=${(e: CustomEvent<Stop>) => (this.stop = e.detail)}>
        ${this.pick('stop')}
        ${this.previewButton('Show mask')}
      </palette-editor>`
    return html`<color-zones .settings=${s} .pins=${this.pins} .zone=${this.zone}
        .masks=${this.page === 'Mask'} .base=${this.base} .feed=${this.feed} .requested=${this.requested}
        @select-zone=${(e: CustomEvent<Zone>) => (this.zone = e.detail)}>
        ${this.previewButton(this.page === 'Materials' ? 'Locate' : 'Show mask')}
      </color-zones>`
  }
  protected override render() {
    const s = this.settings
    const mix = this.page !== 'Tints' && this.page !== 'Mask' &&
      (hasColorEdit(s) || s.gradeMix !== 100 || s.routes.gradeMix || this.requested === 'gradeMix')
    return html`<color-measurements .reader=${this.concealed || this.preview ? undefined : this.reader}
      .feed=${this.feed} .picture=${this.page === 'Materials'} .sceneKey=${this.sceneKey}></color-measurements>
    <studio-tabs label="Color sections" scrollable .tabs=${pageTabs}
      .selected=${this.page} @change-view=${(e: CustomEvent<Page>) => this.show(e.detail)}>
      ${this.view()}
    </studio-tabs>
    <footer>
      <div class="global" data-page=${this.page}>
        ${this.actions()}
        <div class="strength" ?inert=${!mix}>${this.page === 'Tints' ? nothing : this.slider('gradeMix','Overall strength')}</div>
      </div>
      <span role="status" class="announce">${this.notice}</span>
    </footer>`
  }
}
customElements.define('color-console', ColorConsole)
