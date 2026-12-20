import './print-curve'
import { isPrintKey } from '../sim/print-curve'
import { isInkKey, type ReadInk } from '../sim/paint-cycle'
import { html, nothing } from 'lit'
import { colorHex, colorTargets, type ColorTarget } from '../sim/color'
import './color'
import type { ColorStudio } from './color'
import type { ScopeReader } from '../gpu/color-scope'
import { bandLooks, maskKeys, paletteEdit, probeHue, probePalette, type Send } from '../sim/color-recipes'
import {
  bands,
  bandEnabled,
  gradeDefaults,
  gradeKeys,
  gradeSwitches,
  isGradeKey,
  paletteHex,
  resetGrade,
  soloed,
  stops,
  zoneLabels,
  zones,
  type Band,
  type GradeKey,
  type GradePreview,
  type GradeSettings,
  type Stop,
  type Zone,
} from '../sim/zones'
import type { Settings } from '../sim/settings'
import { advice } from './advice'
import { axes, type Axis } from './color-plot'
import './color-zones'
import { emit, SettingsPanel, type Field } from './fields'
import { icon } from './icons'
import './palette-editor'
import type { PaletteEditor } from './palette-editor'
import { PinController } from './pins'
import { revealSetting } from './reveal'
import shared from './styles/color-controls.css'
import styles from './styles/color-console.css'

import { sendFor, zoneNames, type ZoneEffect, type Coverage } from '../sim/zone-effects'
import './zone-sends'
import { ZoneMemory } from '../sim/zone-bank'

const pages = ['Color EQ', 'Palette', 'Tone', 'Zones', 'Effects', 'Mask', 'Tints'] as const
type Page = (typeof pages)[number]
const pageHelp: Record<Page, string> = {
  'Color EQ':
    'Read the live hue distribution and shape eight overlapping bands. Select N for grays and whitewater.',
  Tone: 'Adjust how the whole image rolls into black and white. The graph models neutral light before effects and display encoding.',
  Palette:
    'Build a gradient from the scene, a harmony or HEX colors. Map it to light, hue or a material property.',
  Zones:
    'Set separate EQ and palette strengths for seven materials. Select a material to trim its hue, saturation or brightness.',
  Effects: 'Set the strength of light and refraction effects independently on each material.',
  Mask: 'Limit the grade by height, wetness and speed. All three ranges must match unless you invert the selection.',
  Tints:
    'Edit the scene’s source colors. Transfer a tint to a band or palette stop, or use a stop as a tint.',
}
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
  'The bars show hues in the active scene before film and lens effects. The white line sums the enabled bands at full zone strength.'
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
  const effect = sendFor(key)
  if (effect) return 'Color › Effects › ' + zoneNames[effect]
  const target = tintFor(key)
  if (target) return 'Color › Tints › ' + target
  if (!isGradeKey(key)) return
  const zone = zoneFor(key)
  const band = bandFor(key)
  const stop = stopFor(key)
  if (zone) return 'Color › Zones › ' + zoneLabels[zone]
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
    reader: { attribute: false },
    inkReader: { attribute: false },
    inspectGrade: { attribute: false },
    concealed: { type: Boolean },
    page: { state: true },
    effect: { state: true },
    coverage: {},
    band: { state: true },
    tint: { state: true },
    neutral: { state: true },
    stop: { state: true },
    zone: { state: true },
    send: { state: true },
    axis: { state: true },
    watching: { type: Boolean, reflect: true },
    comparing: { type: Boolean, reflect: true },
    notice: { state: true },
  }
  declare base?: Settings
  declare sample?: string
  declare reader?: ScopeReader
  declare inkReader?: ReadInk
  declare inspectGrade?: (preview?: GradePreview) => void
  declare concealed?: boolean
  declare page: Page
  declare effect: ZoneEffect
  declare coverage?: Coverage
  declare band: Band
  declare tint: ColorTarget
  declare neutral: boolean
  declare stop: Stop
  declare zone: Zone
  declare send: Send
  declare axis: Axis
  declare private watching: boolean
  declare private comparing: boolean
  declare private notice?: string
  private comparePointer = -1
  private previewKey = ''
  private noticeTimer = 0
  private undo:
    | {
        origin: GradeSettings
        before: Partial<GradeSettings>
        after: GradeSettings
        label: string
      }
    | undefined
  private readonly zoneMemory = new ZoneMemory()
  private readonly observer = new IntersectionObserver((entries) => {
    if (!entries.at(-1)?.isIntersecting) this.clearPreview()
  })

  constructor() {
    super()
    new PinController(this)
    this.page = 'Color EQ'
    this.effect = 'bloom'
    this.band = 1
    this.tint = 'Water'
    this.stop = 3
    this.neutral = this.watching = this.comparing = false
    this.zone = 'Sheet'
    this.send = 'Blend'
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

  private readonly clearPreview = () => {
    this.watching = this.comparing = false
    this.comparePointer = -1
    if (this.previewKey) this.inspectGrade?.()
    this.previewKey = ''
  }

  private get preview(): GradePreview | undefined {
    if (this.comparing) return { kind: 'original' }
    if (!this.watching) return undefined
    if (this.page === 'Mask') return { kind: 'mask' }
    if (this.page === 'Zones')
      return this.send === 'Blend'
        ? { kind: 'zone', zone: this.zone }
        : { kind: this.send === 'Eq' ? 'eq' : 'palette' }
    if (this.page === 'Palette') return { kind: 'palette' }
    return this.neutral ? { kind: 'neutral' } : { kind: 'band', band: this.band }
  }
  protected override willUpdate() {
    const authored = this.base ?? this.settings
    const undo = this.undo
    if (undo && authored !== undo.origin && gradeKeys.some((k) => authored[k] !== undo.after[k]))
      this.undo = undefined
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
  private replaceGrade(patch: Partial<GradeSettings>, label: string) {
    const s = this.base ?? this.settings
    const before = Object.fromEntries(gradeKeys.filter((k) => k in patch).map((k) => [k, s[k]]))
    this.undo = { origin: s, before, after: { ...s, ...patch }, label }
    this.tune(patch)
  }
  private reset() {
    this.clearPreview()
    this.replaceGrade({ ...gradeDefaults }, 'Reset Color')
    this.message('Color reset. Routes are intact.')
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
    const effect = sendFor(field)
    if (effect) {
      this.effect = effect
      this.show('Effects')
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
      this.send = field.endsWith('Eq') ? 'Eq' : field.endsWith('Palette') ? 'Palette' : 'Blend'
      this.show('Zones')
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
    await this.updateComplete
    return revealSetting(this, field)
  }

  async receiveProbe(value: string | ProbeTransfer, fallback: ColorPick = 'band') {
    const transfer = typeof value === 'string' ? { hex: value, target: fallback } : value
    const { hex, target } = transfer
    this.sample = hex
    if (transfer.stop) this.stop = transfer.stop
    if (target === 'zone' || transfer.ramp) {
      const zone = target === 'zone' ? (transfer.zone ?? this.zone) : undefined
      const patch = probePalette(transfer.ramp ?? [hex], zone)
      if (!patch) return
      if (zone) {
        this.zone = zone
        this.send = 'Palette'
      }
      this.show(zone ? 'Zones' : 'Palette')
      const edit = paletteEdit(this.base ?? this.settings, !!this.settings.routes.paletteAmount, patch)
      this.replaceGrade(edit, 'the sample')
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
    const tint = colorHex(this.settings, this.tint)
    const stop = paletteHex(this.settings, this.stop)
    return html`<div class="row transfers">
      <button type="button" aria-description=${`Center band ${this.band} on the ${this.tint} tint. A gray tint opens Neutrals.`}
        @click=${() => this.sendSwatch(tint, 'band')}>
        <i style=${'background:' + tint}></i> ${this.tint} → Band ${this.band}
      </button>
      <button type="button" aria-description=${`Copy the ${this.tint} tint to stop ${this.stop} without moving it. This also restores an omitted stop.`}
        @click=${() => this.sendSwatch(tint, 'stop')}>
        <i style=${'background:' + tint}></i> ${this.tint} → Stop ${this.stop}
      </button>
      <button type="button" aria-description=${`Use stop ${this.stop} as the ${this.tint} tint. Adjust the tint amount below.`}
        @click=${() => this.sendSwatch(stop, 'tint')}>
        <i style=${'background:' + stop}></i> Stop ${this.stop} → ${this.tint}
      </button>
    </div>
    <color-studio .settings=${this.settings} .pins=${this.pins} .sample=${this.sample} .target=${this.tint}
      @select-tint=${(e: CustomEvent<ColorTarget>) => (this.tint = e.detail)}></color-studio>`
  }
  private flag(key: Flag, label: string) {
    return html`<div class="flag">
      <button type="button" aria-label=${gradeSwitches[key]} aria-pressed=${this.settings[key]}
        data-setting=${key} data-tip=${advice[key]} aria-description=${advice[key]}
        @click=${() => this.tune({ [key]: !this.settings[key] })}>${label}</button>
      ${this.pin(key, gradeSwitches[key])}
    </div>`
  }

  private previewButton(label: string) {
    return html`<button slot="preview" type="button" class="preview" aria-pressed=${this.watching}
      aria-description=${maskHelp} data-tip=${maskHelp}
      @click=${async () => {
        this.watching = !this.watching
        await this.updateComplete
        if (this.watching) this.renderRoot.querySelector('.preview')?.scrollIntoView({ block: 'nearest' })
      }}>
      ${icon(this.watching ? 'hide' : 'eye', 15)} ${this.watching ? 'Hide mask' : label}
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
  get destination(): string {
    if (this.page === 'Zones') return zoneLabels[this.zone] + ' only'
    if (this.page === 'Palette') return 'stop ' + this.stop
    if (this.page === 'Tints') return this.tint + ' tint'
    return 'band ' + this.band
  }
  get pickHint() {
    return this.page === 'Zones'
      ? this.destination + ' · Replaces palette'
      : 'Click for ' + this.destination + ' · Drag for palette'
  }
  focusPick() {
    this.renderRoot.querySelector<HTMLElement>('.pick')?.focus({ preventScroll: true })
  }
  private controls() {
    const sample = this.sample
    const pick: ColorPick =
      this.page === 'Zones'
        ? 'zone'
        : this.page === 'Palette'
          ? 'stop'
          : this.page === 'Tints'
            ? 'tint'
            : 'band'
    const destination = this.destination
    const action =
      pick === 'zone'
        ? 'Click for one color or drag for a ramp. Replace the palette and send it to ' +
          destination +
          ', muting the six other palette sends. Undo in Color'
        : 'Click to sample a color for ' + destination + ' or drag to replace the palette'
    const pickHelp = action + '. Use arrows to aim, Enter to sample and Escape to cancel.'
    const undo = this.undo
    return html`<header>
      <nav aria-label="Color sections">
        ${pages.map(
          (page) => html`<button type="button" data-page=${page} aria-description=${pageHelp[page]}
          aria-pressed=${this.page === page} @click=${() => this.show(page)}>${page}</button>`,
        )}
      </nav>
      <div class="row actions">
        ${
          this.page === 'Tone'
            ? nothing
            : html`<button type="button" class="pick"
          aria-label=${'Sample scene for ' + destination}
          aria-description=${pickHelp} data-tip=${pickHelp}
          @click=${() => {
            this.clearPreview()
            emit(this, 'pick-color', pick)
          }}>
          ${icon('probe', 16)} ${sample ? html`<i style=${'background:' + sample}></i>` : 'Pick'}
        </button>`
        }
        <button type="button" class="compare" aria-pressed=${this.comparing}
          aria-label="Hold to compare original color"
          data-tip="Hold to see the scene without the Color adjustments. Existing tints and film stay active."
          aria-description="Hold the button or the space bar to compare. Let go to return to the grade."
          @pointerdown=${this.beginCompare}
          @lostpointercapture=${(e: PointerEvent) => {
            if (e.pointerId === this.comparePointer) this.comparing = false
          }}
          @keydown=${this.keyCompare} @keyup=${this.keyCompare}
          @blur=${() => (this.comparing = false)}>${icon('similar', 15)} Original</button>
        ${this.flag('gradeBypass', 'Bypass')}
        ${
          undo
            ? html`<button type="button" aria-description=${'Restore the color settings from just before ' + undo.label + '.'}
              @click=${() => {
                this.undo = undefined
                this.tune(undo.before)
                this.message('Restored color.')
              }}>Undo</button>`
            : html`<button type="button" class="reset" aria-label="Reset Color" data-tip="Reset bands, zones, mask, palette and tone curve. Keep tints and modulation routes."
          @click=${this.reset}>${icon('reset', 15)}</button>`
        }
      </div>
    </header>`
  }

  private strip() {
    const s = this.settings
    const solo = soloed(s)
    return html`<div class="bands" role="group" aria-label="Color bands">
      ${bands.map((id) => {
        const hue = s[`eq${id}Center`]
        const enabled = bandEnabled(s, id, solo)
        const status = s[`eq${id}Bypass`] ? 'Bypass' : s[`eq${id}Solo`] ? 'Solo' : ''
        const changed =
          s[`eq${id}Shift`] || s[`eq${id}Saturation`] || s[`eq${id}Vibrance`] || s[`eq${id}Brightness`]
        return html`<button type="button" class=${enabled ? '' : 'muted'}
          data-select-band=${id} style=${'--ink:' + bandColor(s, id)}
          aria-label=${'Select band ' + id} aria-pressed=${!this.neutral && id === this.band}
          aria-description=${`Edit the band at ${hue.toFixed(1)}° with a width of ${s[`eq${id}Width`].toFixed(1)}°. ${status || (changed ? 'Adjusted' : 'Flat')}.`}
          @click=${() => this.selectBand(id)}>
          <i class=${changed ? 'lit' : ''}></i>${id}<span>${status || Math.round(hue) + '°'}</span>
        </button>`
      })}
      <button type="button" class="gray" aria-label="Neutrals"
        aria-description="Set the saturation threshold separating gray from color. Tint or brighten whitewater and other neutrals here."
        aria-pressed=${this.neutral}
        @click=${() => (this.neutral = true)}><i></i>N<span>Gray</span></button>
    </div>`
  }

  private neutralPanel() {
    return html`<div class="row">
        <strong>Neutrals</strong>
        ${this.previewButton('Show mask')}
        <button type="button" class="end" aria-description="Remove neutral tint and exposure changes and restore the 8% saturation threshold."
          @click=${() => this.tune(resetGrade(gradeKeys.filter((k) => k.startsWith('neutral'))))}>
          ${icon('reset', 14)} Reset neutrals
        </button>
      </div>
      <div class="fields four">${this.sliders('neutralCut', 'neutralBrightness', 'neutralHue', 'neutralTint')}</div>
      <small>The threshold protects low saturation colors from the EQ. Neutral tint adds color to white and gray surfaces.</small>`
  }
  private bandPanel(id: Band) {
    const sample = this.sample
    return html`<div class="row band-tools">
      <strong><i style=${'background:' + bandColor(this.settings, id)}></i>Band ${id}</strong>
      ${this.flag(`eq${id}Solo`, 'Solo')}${this.flag(`eq${id}Bypass`, 'Bypass')}
      ${this.previewButton('Show mask')}
      ${
        sample
          ? html`<button type="button" aria-label=${'Move band ' + id + ' to sample'}
        aria-description=${'Use ' + sample.toUpperCase() + ' as the source hue. A gray sample opens Neutrals.'}
        @click=${() => this.receiveProbe(sample)}><i style=${'background:' + sample}></i> Use sample</button>`
          : nothing
      }
      <button type="button" class="end" aria-label=${'Reset band ' + id}
        aria-description=${`Restore band ${id} to its original center and 90° width. Clear its corrections, solo and bypass.`}
        @click=${() => this.tune(resetGrade(gradeKeys.filter((k) => bandFor(k) === id)))}>
        ${icon('reset', 14)} Reset band
      </button>
    </div>
    <div class="fields">
      ${this.slider(`eq${id}Center`, 'Center')}
      ${this.slider(`eq${id}Shift`, 'Hue shift')}
      ${this.slider(`eq${id}Saturation`, 'Saturation')}
      ${this.slider(`eq${id}Width`, 'Width')}
      ${this.slider(`eq${id}Q`, 'Q')}
      ${this.slider(`eq${id}Vibrance`, 'Vibrance')}
      ${this.slider(`eq${id}Feather`, 'Feather')}
      ${this.slider(`eq${id}Amount`, 'Amount')}
      ${this.slider(`eq${id}Brightness`, 'Brightness')}
    </div>`
  }
  private equalizer() {
    const s = this.settings
    return html`<div class="row">
      <div class="row axis" role="group" aria-label="Color plot response" data-tip=${scopeHelp}>
        ${axes.map(
          (axis) => html`<button type="button" aria-pressed=${axis === this.axis}
          aria-description=${axisHelp[axis]} @click=${() => (this.axis = axis)}>${channels[axis]}</button>`,
        )}
      </div>
      <select class="end" aria-label="Load color EQ"
        aria-description="Replace the eight bands, neutral correction and EQ mix. Flat clears those adjustments and keeps the zones and palette."
        @change=${(e: Event) => {
          const picker = e.currentTarget as HTMLSelectElement
          this.tune({ ...bandLooks[picker.value as keyof typeof bandLooks] })
          picker.selectedIndex = 0
        }}>
        <option disabled selected>EQ presets</option>
        ${Object.keys(bandLooks).map((name) => html`<option>${name}</option>`)}
      </select>
    </div>
    <color-plot .settings=${s} .selected=${this.neutral ? 0 : this.band}
      .sampleHue=${this.sample ? probeHue(this.sample, s.neutralCut) : undefined}
      .reader=${this.concealed || this.preview ? undefined : this.reader} .axis=${this.axis}
      @select-band=${(e: CustomEvent<Band>) => this.selectBand(e.detail)}>
    </color-plot>
    ${this.strip()}
    ${this.neutral ? this.neutralPanel() : this.bandPanel(this.band)}`
  }

  private help() {
    const s = this.settings
    if (this.comparing) return 'Original · Release to restore the grade.'
    if (this.watching) {
      const selection = this.preview?.kind
      if (selection === 'palette' && !s.paletteAmount) {
        return 'Palette mix is at zero. Raise it to see this mask.'
      }
      if ((selection === 'eq' || selection === 'band' || selection === 'neutral') && !s.eqMix) {
        return 'Color EQ mix is at zero. Raise it to see this mask.'
      }
      return maskHelp
    }
    if (this.notice) return this.notice
    if (s.gradeBypass) return 'Bypass is on. Turn it off to see your changes.'
    if (!s.gradeMix) return 'Color mix is at zero. Raise it to see your changes.'
    if (this.page === 'Tone') return !s.toneMix
      ? 'Standard print. Drag a point, choose a curve or raise Curve mix to begin.'
      : 'Applies across all zones. Drag a point to edit the full curve.'
    if (this.page === 'Color EQ') {
      const y = channels[this.axis].toLowerCase()
      return `Drag a point to set hue and ${y}. Drag an edge for width.`
    }
    if (this.page === 'Palette') return 'Drag stops or edit their values. Palette mix sets the strength.'
    if (this.page === 'Zones') return 'Select a material to edit its mix, hue, saturation and brightness.'
    return 'Drag a limit. Hold Shift to move the range or Alt to adjust feather.'
  }

  protected override render() {
    const s = this.settings
    if (this.page === 'Tone')
      return html`${this.controls()}
      <print-curve .settings=${s} .pins=${this.pins}></print-curve>
      <div class="row bar">${this.slider('gradeMix')}
        <small class="help" role="status">${this.help()}</small></div>`
    if (this.page === 'Effects')
      return html`${this.controls()}
      <zone-sends .memory=${this.zoneMemory} .settings=${s} .pins=${this.pins} .effect=${this.effect} .mode=${this.coverage}
        @select-effect=${(e: CustomEvent<ZoneEffect>) => (this.effect = e.detail)}></zone-sends>
        <small class="help" role="status">${this.notice || 'Color bypass and Reset Color leave effect levels in place.'}</small>`
    if (this.page === 'Tints')
      return html`${this.controls()}${this.sources()}
      <small class="help" role="status">${this.notice || 'These are scene tints. Original, Bypass and Reset Color leave tints in place.'}</small>`
    return html`${this.controls()}
      ${
        this.page === 'Color EQ'
          ? this.equalizer()
          : this.page === 'Palette'
            ? html`<palette-editor
            .settings=${s} .pins=${this.pins} .base=${this.base} .stop=${this.stop}
            .inkReader=${this.concealed || this.preview ? undefined : this.inkReader}
            .sample=${this.sample} .reader=${this.concealed || this.preview ? undefined : this.reader}
            @select-stop=${(e: CustomEvent<Stop>) => (this.stop = e.detail)}></palette-editor>`
            : html`<color-zones .memory=${this.zoneMemory} .settings=${s} .pins=${this.pins} .zone=${this.zone}
              .masks=${this.page === 'Mask'} .send=${this.send}
              @select-zone=${(e: CustomEvent<Zone>) => (this.zone = e.detail)}
              @select-send=${(e: CustomEvent<Send>) => (this.send = e.detail)}>
              ${this.previewButton(this.page === 'Zones' && this.send === 'Blend' ? 'Show zone' : 'Show mask')}
            </color-zones>`
      }
      <footer class="fields">
        ${this.slider('gradeMix')}${this.slider('eqMix')}
        ${this.page === 'Palette' ? this.previewButton('Palette mask') : this.slider('paletteAmount')}
      </footer>
      <small class="help" role="status">${this.help()}</small>`
  }
}
customElements.define('color-console', ColorConsole)
