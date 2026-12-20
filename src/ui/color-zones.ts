import { indicators } from './zone-ring'
import { html, nothing } from 'lit'
import { maskLooks, zonePatch, type Send } from '../sim/color-recipes'
import { controls } from '../sim/settings'
import { gradeKeys, resetGrade, zoneLabels, zones, type Zone } from '../sim/zones'
import { emit } from './fields'
import { ZonePanel } from './zone-panel'
import { soloLevel } from '../sim/zone-bank'
import { icon } from './icons'
import shared from './styles/color-controls.css'
import styles from './styles/color-zones.css'

const sendNames = { Blend: 'All color', Eq: 'EQ', Palette: 'Palette' } as const
const sends = Object.keys(sendNames) as Send[]
const sendHelp: Record<Send, string> = {
  Blend: 'Scale the entire grade on each material, including its local trims. Zero protects that material.',
  Eq: 'Set how much of the eight hue bands and neutral correction reaches each material. Its palette send stays separate.',
  Palette:
    'Route the gradient to selected materials. The master Palette mix must be above zero to see the result.',
}
const maskHelp: Record<keyof typeof maskLooks, string> = {
  'Full range': 'Clear all three range limits and inversion while keeping the material faders in place.',
  'At the brink':
    'Focus on heights from 5.65 to 7.1 m, around the lip of the fall. Wetness and speed stay open.',
  'Wet surfaces': 'Select material at least 60% wet. Water and soaked stone qualify together.',
  'Fast water': 'Select motion above 4 m/s with a 2 m/s feather. Use Water in Zones to exclude fast props.',
  'Near the pool':
    'Select the band half a metre above and below pool level. The feather extends another 65 cm.',
}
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

export class ColorZones extends ZonePanel {
  static override properties = {
    zone: {},
    send: {},
    masks: { type: Boolean },
  }
  static override styles = [...super.styles, shared, styles]
  declare zone: Zone
  declare send: Send
  declare masks?: boolean
  private drag: RangeDrag | undefined

  constructor() {
    super()
    this.zone = 'Sheet'
    this.send = 'Blend'
  }

  private channel(id: Zone) {
    const key = `zone${id}${this.send}` as const
    const s = this.settings
    const value = s[key]
    const active = id === this.zone
    const [name, color] = indicators[id]
    const select = () => emit(this, 'select-zone', id)
    const label = zoneLabels[id]
    const gain = this.send === 'Blend' ? 1 : s[`zone${id}Blend`] / 100
    const drive = this.send === 'Palette' ? s.paletteAmount : this.send === 'Eq' ? s.eqMix : 100
    const effective = s.gradeBypass ? 0 : (value * gain * drive * s.gradeMix) / 10000
    return html`<div class="channel ${active ? 'active' : ''}"
      style=${'--level:' + value + '%;--led:' + color}>
      <button type="button" class="read" aria-label=${'Edit ' + label} aria-pressed=${active}
        aria-description=${`Edit ${label.toLowerCase()} sends and local trims below. The ${sendNames[this.send]} fader is at ${value.toFixed(1)}%.`}
        data-zone=${id} @click=${select}>${name}</button>
      <div class="fader">
        <div class="rail"></div><div class="throw"></div>
        <input type="range" min="0" max="100" step=".1" .value=${String(value)}
          aria-orientation="vertical" aria-label=${label + ' · ' + sendNames[this.send] + ' fader'}
          aria-valuetext=${value.toFixed(1) + '%'}
          aria-description=${`Set the ${sendNames[this.send]} level on ${label.toLowerCase()}. Double-click for full strength.`}
          @pointerdown=${select} @focus=${select} @dblclick=${() => this.tune({ [key]: 100 })}
          @input=${(e: Event) => this.tune({ [key]: (e.currentTarget as HTMLInputElement).valueAsNumber })}/>
      </div>
      <output data-tip=${'After master levels · ' + effective.toFixed(1) + '%'}>
        ${Math.round(value)}<span>%</span>
      </output>
    </div>`
  }
  private sendPanel() {
    const id = this.zone
    const s = this.settings
    const only = soloLevel(s, this.send) === id
    const target = (selection: Parameters<typeof zonePatch>[1]) => {
      this.memory.clearSolo()
      this.tune(zonePatch(this.send, selection))
    }
    const off = (this.send === 'Eq' && !s.eqMix) || (this.send === 'Palette' && !s.paletteAmount)
    return html`<div class="row">
      <div class="row" role="group" aria-label="Zone fader source">
        ${sends.map(
          (send) => html`<button type="button" aria-pressed=${send === this.send}
          aria-description=${sendHelp[send]} @click=${() => emit(this, 'select-send', send)}>${sendNames[send]}</button>`,
        )}
      </div>
      <div class="row end" role="group" aria-label="Set zone levels">
        ${this.transfers(this.send)}
        <button type="button" aria-description="Raise all seven faders in this bank to 100%. Other banks keep their levels."
          @click=${() => target('all')}>All</button>
        <button type="button" aria-description="Raise the pool and river, falls and spray to 100%. Set the other four materials in this bank to zero."
          @click=${() => target('water')}>${icon('droplet', 14)} Water</button>
        <button type="button" aria-description="Set this bank to 100% on stone, structures and vegetation and zero elsewhere."
          @click=${() => target('land')}>Land</button>
        <button type="button" aria-description="Lower this bank to zero on every material. Raise individual faders to build a new selection."
          @click=${() => target('none')}>None</button>
      </div>
    </div>
    <div class="rack" role="group" aria-label=${sendNames[this.send] + ' by material'}>
      ${zones.map((id) => this.channel(id))}
    </div>
    <div class="row">
      <strong class="label" style=${'--led:' + indicators[id][1]}>${zoneLabels[id]}</strong>
      <button type="button" aria-label=${'Only ' + zoneLabels[id] + ' · ' + sendNames[this.send]}
        aria-pressed=${only} aria-description=${only ? 'Restore the previous levels, or all materials if no previous mix is stored.' : `Set ${sendNames[this.send]} to 100% on ${zoneLabels[id].toLowerCase()} and zero on the other six materials.`}
        @click=${() => this.tune(this.memory.isolate(s, this.send, id))}>${only ? 'Restore' : 'Only here'}</button>
      <button type="button" aria-description=${`Reset all three sends and remove hue, saturation and exposure trims on ${zoneLabels[id].toLowerCase()}.`}
        @click=${() => this.tune(resetGrade(gradeKeys.filter((k) => k.startsWith('zone' + id))))}>
        ${icon('reset', 14)} Reset zone
      </button>
      <slot name="preview"></slot>
    </div>
    ${off ? html`<output>${sendNames[this.send]} mix is at zero. Raise it below to see these changes.</output>` : nothing}
    <div class="fields">
      ${this.slider(`zone${id}Blend`, 'Blend')}
      ${this.slider(`zone${id}Eq`, 'Color EQ')}
      ${this.slider(`zone${id}Palette`, 'Palette')}
      ${this.slider(`zone${id}Shift`, 'Hue shift')}
      ${this.slider(`zone${id}Saturation`, 'Saturation')}
      ${this.slider(`zone${id}Brightness`, 'Brightness')}
    </div>
    <small>Blend scales all three trims, EQ and palette together. Water includes the pool, river, falls, spray and rain. Land selects stone and vegetation.</small>`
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
    return html`<div class="row">
      ${Object.entries(maskLooks).map(
        ([
          name,
          patch,
        ]) => html`<button type="button" aria-description=${maskHelp[name as keyof typeof maskLooks]}
        @click=${() => this.tune(patch)}>${name}</button>`,
      )}
    </div>
    <div class="ranges">${maskRows.map((row) => this.range(row))}</div>
    <div class="row">${this.control('gradeInvert')}<slot name="preview"></slot></div>
    <small>All three ranges apply together to the selected zones. Invert selects everything outside. The pool surface is near 0 m and the brink is near 6.5 m. Speed uses local motion estimates.</small>`
  }

  protected override render() {
    return this.masks ? this.maskPanel() : this.sendPanel()
  }
}
customElements.define('color-zones', ColorZones)
