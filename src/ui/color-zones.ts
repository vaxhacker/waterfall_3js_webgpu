import './material-levels'
import { levelKey } from '../sim/zone-bank'
import type { Settings } from '../sim/settings'
import type { Send } from '../sim/color-recipes'
import { html } from 'lit'
import { maskLooks } from '../sim/color-recipes'
import { controls } from '../sim/settings'
import { zoneLabels, zones, type Zone } from '../sim/zones'
import { emit, SettingsPanel } from './fields'
import './material-edit'
import './preset-picker'
import { hasGradeMask, materialState } from '../sim/material-edits'
import shared from './styles/color-controls.css'
import styles from './styles/color-zones.css'

const maskHelp: Record<keyof typeof maskLooks, string> = {
  'Full range': 'Clear all three range limits and inversion while keeping the material faders in place.',
  'At the brink':
    'Focus on heights from 5.65 to 7.1 m, around the lip of the fall. Wetness and speed stay open.',
  'Wet surfaces': 'Select material at least 60% wet. Water and soaked stone qualify together.',
  'Fast water': 'Select motion above 4 m/s with a 2 m/s feather. Use the material mix to exclude fast props.',
  'Near the pool':
    'Select the band half a metre above and below pool level. The feather extends another 65 cm.',
}
const banks = { Blend: 'Material mix', Eq: 'Color EQ strength', Palette: 'Palette strength' } as const
const maskRows = [
  ['Height', 'gradeFloor', 'gradeCeiling', 'gradeHeightSoft', '#88daba'],
  ['Wetness', 'gradeDry', 'gradeWet', 'gradeWetSoft', '#70beff'],
  ['Speed', 'gradeSlow', 'gradeFast', 'gradeSpeedSoft', '#ffb772'],
] as const

type MaskRow = (typeof maskRows)[number]
type RangeDrag = {
  pointer: number
  from: number
  low: number
  high: number
  part: 'low' | 'high' | 'move' | 'feather'
}
const rangeHelp =
  'Drag the nearer edge to set a limit. Hold Shift to move the range or Alt to adjust feather.'

const maskPresets = Object.entries(maskLooks).map(([name, patch]) => ({
  name,
  patch,
  description: maskHelp[name as keyof typeof maskLooks],
}))

export class ColorZones extends SettingsPanel {
  static override properties = { bank: {}, zone: {}, masks: { type: Boolean }, base: { attribute: false } }
  static override styles = [...super.styles, shared, styles]
  declare bank: Send
  declare zone: Zone
  declare masks?: boolean
  declare base?: Settings
  private drag: RangeDrag | undefined

  constructor() {
    super()
    this.zone = 'Sheet'
    this.bank = 'Blend'
    this.compactSliders = true
  }

  private selectZone(zone: Zone) {
    if (zone !== this.zone) emit(this, 'select-zone', zone)
  }
  private matrix() {
    const s = this.settings, bank = this.bank
    return html`<section class="matrix" aria-label="Material levels">
      <label class="bank">Levels
        <select aria-label="Material fader source"
          aria-description="Choose the set of seven levels to edit. Changing the selection leaves the scene unchanged."
          @change=${(e: Event) => emit(this, 'select-bank', (e.currentTarget as HTMLSelectElement).value as Send)}>
          ${Object.entries(banks).map(([id, label]) => html`<option value=${id} .selected=${bank === id}>${label}</option>`)}
        </select>
      </label>
      <div class="faders" role="group" aria-label=${banks[bank] + ' by material'}>
        ${zones.map((z) => {
          const field = levelKey(bank, z)
          const name = zoneLabels[z]
          return html`<div class="fader" @dblclick=${(event: MouseEvent) => {
            const input = event.composedPath()[0]
            if (input instanceof HTMLInputElement && input.type === 'range') this.tune({ [field]: 100 })
          }} @focusin=${() => this.selectZone(z)}
            @pointerdown=${() => this.selectZone(z)}>
            <label><input type="radio" name="material" data-zone=${z}
              aria-label=${name} aria-description=${'Edit ' + name.toLowerCase() + ' without changing its color.'}
              .checked=${this.zone === z} @change=${() => this.selectZone(z)}></label>
            ${this.slider(field, name)}
          </div>`
        })}
      </div>
      <material-levels commands .settings=${this.base ?? s} .bank=${bank}></material-levels>
    </section>`
  }
  private strength() {
    const s = this.settings, z = this.zone
    const { weight, eq } = materialState(s, z)
    const fraction = (value: number) => +value.toFixed(1) + '%'
    const caption = 'Color mix × material mix × effect mix × material strength. Masks and pixel properties can reduce these limits.'
    return html`<div class="strength" role="group" aria-label=${zoneLabels[z] + ' maximum strengths'} data-tip=${caption}>
      <span>Max mix<b>${fraction(weight)}</b></span>
      <span>Color EQ<b>${eq ? fraction(weight * s.eqMix * s[`zone${z}Eq`] / 10000) : 'Idle'}</b></span>
      <span>Palette<b>${s.paletteAmount ? fraction(weight * s.paletteAmount * s[`zone${z}Palette`] / 10000) : 'Idle'}</b></span>
    </div>`
  }
  private materials() {
    const s = this.settings
    const name = zoneLabels[this.zone]
    return html`<div class="materials">
      ${this.matrix()}
      <section class="selected" aria-label=${name + ' color'}>
        <label class="compact-select">Material
          <select aria-label="Material" @change=${(e: Event) => this.selectZone((e.currentTarget as HTMLSelectElement).value as Zone)}>
            ${zones.map((z) => html`<option value=${z} .selected=${this.zone === z}>${zoneLabels[z]}</option>`)}
          </select>
        </label>
        <material-edit full .zone=${this.zone} .settings=${s} .base=${this.base} .pins=${this.pins}></material-edit>
        ${this.strength()}
        <div class="check"><slot name="preview"></slot>
          <small>${hasGradeMask(s) ? 'Mask limits visible coverage.' : 'Amber marks matching pixels.'}</small>
        </div>
      </section>
    </div>`
  }
  private adjustRange(e: PointerEvent, [, low, high, soft]: MaskRow) {
    if (e.type !== 'pointerdown' && !this.drag) return
    const chart = e.currentTarget as HTMLElement
    const bounds = chart.getBoundingClientRect()
    const [, min, max, step] = controls[low]
    const x = min + ((e.clientX - bounds.left) / bounds.width) * (max - min)
    if (e.type === 'pointerdown') {
      if (e.button !== 0 || !e.isPrimary) return
      const a = this.settings[low]
      const b = this.settings[high]
      const nearer = Math.abs(x - a) < Math.abs(x - b) ? 'low' : 'high'
      this.drag = {
        pointer: e.pointerId,
        from: x,
        low: a,
        high: b,
        part: e.altKey ? 'feather' : e.shiftKey ? 'move' : nearer,
      }
      chart.setPointerCapture(e.pointerId)
    }
    const d = this.drag
    if (!d || d.pointer !== e.pointerId || !chart.hasPointerCapture(e.pointerId)) return
    const snap = (n: number) => +(step * Math.round(n / step)).toFixed(2)
    if (d.part === 'feather') {
      const width = Math.min(Math.abs(x - d.low), Math.abs(x - d.high))
      this.tune({ [soft]: snap(Math.min(controls[soft][2], width)) })
    } else if (d.part === 'move') {
      const start = min - Math.min(d.low, d.high)
      const end = max - Math.max(d.low, d.high)
      const offset = Math.max(start, Math.min(end, x - d.from))
      this.tune({ [low]: snap(d.low + offset), [high]: snap(d.high + offset) })
    } else {
      this.tune({ [d.part === 'low' ? low : high]: snap(Math.max(min, Math.min(max, x))) })
    }
  }

  private range(row: MaskRow) {
    const [name, low, high, soft, ink] = row
    const s = this.settings
    const [, min, max, , unit] = controls[low]
    const a = Math.min(s[low], s[high])
    const b = Math.max(s[low], s[high])
    const width = Math.max(0.00001, s[soft])
    const position = (value: number) => (100 * (value - min)) / (max - min)
    // Evaluate both feather transitions at their own knots. This keeps
    // a narrow range visible even if its width falls below one pixel.
    const knots = [min, max]
    for (let i = 0; i <= 10; i++) {
      knots.push(Math.max(min, a - (width * i) / 10), Math.min(max, b + (width * i) / 10))
    }
    const points = knots
      .sort((x, y) => x - y)
      .map((signal) => {
        const t = Math.max(0, Math.min(1, Math.max(a - signal, signal - b) / width))
        return (1.2 * position(signal)).toFixed(5) + ',' + (3 + 27 * t * t * (3 - 2 * t)).toFixed(2)
      })
      .join(' ')
    const title = name + ' range before inversion'
    return html`<section style=${'--led:' + ink} aria-label=${name + ' mask'}>
      <div class="row"><strong class="label">${name}</strong><span class="end">${+a.toFixed(2)} – ${+b.toFixed(2)} ${unit}</span></div>
      <div class="mask-chart" data-tip=${rangeHelp}
        @pointerdown=${(e: PointerEvent) => this.adjustRange(e, row)}
        @pointermove=${(e: PointerEvent) => this.adjustRange(e, row)}
        @lostpointercapture=${() => {
          this.drag = undefined
        }}>
        <svg class="range" viewBox="0 0 120 31" preserveAspectRatio="none" role="img" aria-label=${title}>
          <path class="grid" d="M0 15H120M30 0V30M60 0V30M90 0V30"/>
          <polygon points=${'0,31 ' + points + ' 120,31'}/>
          <polyline points=${points}/>
        </svg>
        <i style=${'left:' + position(a) + '%'}></i>
        <i style=${'left:' + position(b) + '%'}></i>
      </div>
      ${this.slider(low, 'Minimum')}${this.slider(high, 'Maximum')}${this.slider(soft, 'Feather')}
    </section>`
  }
  private maskPanel() {
    return html`<div class="mask-top">
      <preset-picker instant subject="Mask" .recipes=${maskPresets} .settings=${this.base ?? this.settings}></preset-picker>
      <slot name="preview"></slot>
    </div>
    <div class="ranges">${maskRows.map((row) => this.range(row))}</div>
    <div class="row">${this.control('gradeInvert')}</div>
    <small>All three ranges apply together to the selected zones. Invert selects everything outside. The pool surface is near 0 m and the brink is near 6.5 m. Speed uses local motion estimates.</small>`
  }

  protected override render() {
    return this.masks ? this.maskPanel() : this.materials()
  }
}
customElements.define('color-zones', ColorZones)
