import { html } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { insertOwners, localPatch, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { towBands, undertowFields, undertowOptions, towSplits, undertow, undertowPresets, type TowBand, type UndertowKey } from '@waterfallsim/studio/scene/undertow-design'
import { MeteredInsert } from '@waterfallsim/studio/ui/insert-status'
import { displayValue } from '@waterfallsim/studio/ui/parameter-help'
import { studioValue } from '@waterfallsim/studio/ui/studio-options'
import '@waterfallsim/studio/ui/undertow-scope'
import { engraving } from '@waterfallsim/studio/ui/undertow-engraving'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { icon } from '@waterfallsim/studio/ui/icons'
import { choicePath } from '@waterfallsim/studio/ui/picture-choice'
import { towCurve } from '@waterfallsim/studio/scene/undertow-kernel'
import { RouteView } from '@waterfallsim/studio/ui/used-routes'
import metal from './styles/undertow.css'

const programs = Object.entries(undertowPresets).slice(0, 12)
type Patch = typeof programs[number][1]
const programKeys = Object.keys(undertowPresets['Shore break']) as (keyof Patch)[]
// Performance slots stay with the strip while switching rack hosts. The
// current sound is still ordinary scene data. Never rewrite factory recipes.
const memory = new Map<TrackId, Map<number, Patch>>()
const notes = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const columns = [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13]

const pages = {
  Drive: ['Gain', 'Type', 'Family', 'Mix', 'Pan', 'Level'],
  Tone: ['Bass', 'Mid', 'Bite', 'Air', 'Detector', 'Strike'],
  Shape: ['Shape', 'Body', 'Alt', 'Bias'],
  Gate: ['Threshold', 'Depth', 'Attack', 'Release'],
  Feedback: ['Feedback', 'Pitch', 'Spread'],
} as const
type Page = keyof typeof pages
const groups = ['Main', ...towBands.map(n => 'Band ' + n)]
const groupOf = (key: UndertowKey) => Number(key[8]) || 0
const banks = groups.map((_, i) => undertowFields.filter(key => groupOf(key) === i))
const curves = undertowOptions.audioTow1Type!.map((label, i) => ({
  id: String(i), label, picture: choicePath(Array.from({length: 61}, (_, j) => {
    const y = towCurve(i, (j - 30) / 16, .45)
    return (j ? 'L' : 'M') + (j + 2) + ' ' + (16 - 13 * Math.max(-1, Math.min(1, y))).toFixed(1)
  }).join(''), '0 0 64 32'),
}))
const detectors = towBands.map(n => ({
  id: String(n - 1), label: 'Band ' + n,
  picture: choicePath(`M2 24H30M${n * 7 - 4} 23V9h5v14Z`),
}))
const families = ['M2 16Q15 16 17 9T32 2', 'M2 16Q9 16 17 9T32 2', 'M2 2L17 16L32 2']
  .map((path, i) => ({ id: String(i), label: undertowOptions.audioTow1Family![i]!, picture: choicePath(path) }))

class UndertowDevice extends MeteredInsert<UndertowKey> {
  static override styles = [...super.styles, metal]
  protected readonly design = undertow
  protected get powerKey() { return 'audioTowBypass' as const }
  protected get unit() { return this.audio?.studioEffect?.(this.track, 'UNDERTOW') }
  protected override get mix() { return this.settings[this.keys.audioTowMix] }
  private routes = false
  private page: Page = 'Drive'
  private group = 0
  private turn?: Animation
  private readonly routeView = new RouteView(this, used => {
    if (this.routes) this.group = used ? groups.length : groupOf(this.selected)
  })

  // Change faces edge-on. The header stays mounted and keeps keyboard focus.
  private flip() {
    const chassis = this.renderRoot.querySelector<HTMLElement>('.chassis')!
    const angle = this.routes ? 90 : -90
    const show = () => {
      this.routes = !this.routes
      if (this.routes) this.group = this.routeView.used ? groups.length : groupOf(this.selected)
      this.requestUpdate()
    }
    if (this.turn?.playState === 'running') return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return show()
    const frame = (a: number) => ({ transform: `perspective(1800px) rotateY(${a}deg)`, filter: a ? 'brightness(.65)' : 'none' })
    this.turn = chassis.animate([frame(0), frame(angle)], { duration: 145, easing: 'ease-in' })
    this.turn.onfinish = () => {
      if (!this.isConnected) return
      show()
      this.turn = chassis.animate([frame(-angle), frame(0)], { duration: 175, easing: 'ease-out' })
    }
  }

  openSetting(field: Field) {
    const owner = insertOwners.get(field)
    if (owner?.device !== 'UNDERTOW' || owner.id !== this.track) return
    this.turn?.cancel()
    this.routes = false
    const key = owner.key as UndertowKey
    const page = (Object.keys(pages) as Page[]).find(p => pages[p].some(part => key === 'audioTow' + groupOf(key) + part))
    if (page) this.page = page
    this.selected = key
    this.requestUpdate()
  }

  private patchPanel() {
    const ports = this.keys, s = this.settings
    const active = (key: UndertowKey) => !!s.routes[ports[key]]
    const used = undertowFields.filter(active)
    const fields = banks[this.group] ?? used
    return html`<div class="patch">
      <div class="patch-head"><strong>Modulation</strong><small>A–D · LFO　 ${this.routeView.starts ? 'EF · Envelope follower' : 'SC · Sidechain'}</small></div>
      <div class="tabs" role="group" aria-label="Route destinations">
        ${[...groups, 'Used'].map((name, i) => html`<button type="button" aria-pressed=${i === this.group}
          @click=${() => { this.group = i; this.requestUpdate() }}>${name}<b>${(banks[i] ?? used).filter(active).length || ''}</b></button>`)}
      </div>
      <div class="routing-grid">${fields.map(key => {
        const label = undertow.controls[key][0], field = ports[key]
        return html`<div class="destination" ?data-wired=${active(key)}>
          <span>${this.group === groups.length ? label : label.replace(/^Band . /, '')}</span>
          ${this.routing(field, label)}
        </div>`
      })}</div>
      <small>${!fields.length ? 'No routes yet. Choose Main or a band to connect one.' :
        'Tap to connect or edit. Drag a connected letter to adjust its amount.'}</small>
    </div>`
  }
  private armed: TrackId | undefined
  private selected: UndertowKey = 'audioTowMid'
  private readonly read = () => {
    const unit = this.unit
    const reading = this.sample()
    return unit && reading ? { unit, reading } : undefined
  }

  private inspect(event: Event) {
    const control = event.target as HTMLElement & { param?: string }
    const owner = insertOwners.get(control.param ?? control.dataset.setting ?? '')
    if (owner?.device !== 'UNDERTOW' || owner.key === this.selected) return
    this.selected = owner.key as UndertowKey
    this.requestUpdate()
  }

  private pads() {
    const s = this.writtenDials, ports = this.keys, id = this.track
    const bank = memory.get(id), storing = this.armed === id
    const action = (i: number, patch: Patch) => {
      if (!storing) return this.tune(localPatch(id, patch))
      const copy = { ...patch }
      for (const key of programKeys) copy[key] = s[ports[key]]
      const saved = bank ?? new Map<number, Patch>()
      saved.set(i, copy)
      memory.set(id, saved)
      this.armed = undefined
      this.requestUpdate()
    }
    return html`<div class="pads" role="group" aria-label="Morph presets">
      ${programs.map(([name, factory], i) => {
        const patch = bank?.get(i) ?? factory
        const title = bank?.has(i) ? 'Stored sound ' + (i + 1) : name
        const on = programKeys.every(key => s[ports[key]] === patch[key])
        return html`<button type="button" class="pad" ?data-saved=${bank?.has(i)}
          style=${'grid-column:' + columns[i] + ' / span 2;grid-row:' + (notes[i]!.length > 1 ? 1 : 2)}
          aria-label=${notes[i] + ' · ' + title} aria-pressed=${on} title=${title}
          @click=${() => action(i, patch)}>${notes[i]}</button>`
      })}
    </div>
    <div class="memory">
      <button type="button" aria-pressed=${storing} title="Choose a key to store this sound for this session"
        @click=${() => { this.armed = storing ? undefined : id; this.requestUpdate() }}>${storing ? 'Cancel' : 'Store'}</button>
      <small>${storing ? 'Choose a key' : bank?.size ? 'This session' : 'Presets'}</small>
      ${bank?.size ? html`<button type="button" title="Restore the twelve factory keys for this strip"
        @click=${() => { memory.delete(id); this.armed = undefined; this.requestUpdate() }}>Factory</button>` : null}
    </div>`
  }

  private band(id: TowBand, lo: number, hi: number) {
    const k = `audioTow${id}` as const
    const label = 'Band ' + id
    const pretty = (hz: number) => hz >= 1000 ? +(hz / 1000).toFixed(2) + 'k' : Math.round(hz)
    return html`<section class="band" aria-label=${label} ?data-off=${hi <= lo}>
      <h3>${label} · ${this.page}<small>${hi <= lo ? 'Off' : pretty(lo) + ' – ' + pretty(hi) + ' Hz'}</small></h3>
      <div class="keys">
        ${this.latch(`${k}Solo`, { caption: 'Solo' })}
        ${this.latch(`${k}Mute`, { caption: 'Mute' })}
        ${this.latch(`${k}Side`, { caption: 'M/S' })}
      </div>
      <div class="bank-page" ?hidden=${this.page !== 'Drive'}>
        <div class="drive">
          ${this.knob(`${k}Gain`, 'Gain')}
          <div class="selectors"><span>Curve</span>${this.pictureMenu(`${k}Type`, curves, label + ' type')}
            <span>Family</span>${this.pictureMenu(`${k}Family`, families, label + ' family')}</div>
        </div>
        <div class="trio">${this.knob(`${k}Mix`, 'Wet')}${this.knob(`${k}Pan`, 'Pan')}${this.knob(`${k}Level`, 'Level')}</div>
      </div>
      <div class="bank-page" ?hidden=${this.page !== 'Tone'}>
        <div class="pair">
          ${this.knob(`${k}Bass`, 'Bass')}${this.knob(`${k}Mid`, 'Mid')}
          ${this.knob(`${k}Bite`, 'Bite')}${this.knob(`${k}Air`, 'Air')}
        </div>
        <div class="pair strike">
          <div class="selectors"><span>Detector</span>${this.pictureMenu(`${k}Detector`, detectors, label + ' detector')}</div>
          ${this.knob(`${k}Strike`, 'Strike')}
        </div>
      </div>
      <div class="pair" ?hidden=${this.page !== 'Shape'}>
        ${this.knob(`${k}Shape`, 'Shape')}${this.knob(`${k}Body`, 'Body')}
        ${this.knob(`${k}Alt`, 'Alt')}${this.knob(`${k}Bias`, 'Bias')}
      </div>
      <div class="pair" ?hidden=${this.page !== 'Gate'}>
        ${this.knob(`${k}Threshold`, 'Thresh')}${this.knob(`${k}Depth`, 'Amount')}
        ${this.knob(`${k}Attack`, 'Attack')}${this.knob(`${k}Release`, 'Release')}
      </div>
      <div class="trio" ?hidden=${this.page !== 'Feedback'}>
        ${this.knob(`${k}Feedback`, 'Send')}${this.knob(`${k}Pitch`, 'Freq')}${this.knob(`${k}Spread`, 'Spread')}
      </div>
    </section>`
  }

  private readonly editPlot = (key: UndertowKey, value?: number) => {
    if (this.selected !== key) {
      this.selected = key
      this.requestUpdate()
    }
    if (value !== undefined) this.pick(key, value)
  }

  private front() {
    const s = this.settings, k = this.keys
    const edges = towSplits({ audioTowLow: s[k.audioTowLow], audioTowMid: s[k.audioTowMid],
      audioTowHigh: s[k.audioTowHigh] })
    const solo = towBands.some(i => edges[i] > edges[i-1]! && s[k[`audioTow${i}Solo`]] >= .5)
    const heard = towBands.map(i => s[k[`audioTow${i}Level`]] > -60 &&
      (solo ? s[k[`audioTow${i}Solo`]] >= .5 : s[k[`audioTow${i}Mute`]] < .5))
    const field = k[this.selected]
    return html`<div class="front" @focusin=${this.inspect} @pointerdown=${this.inspect}>
      <div class="console">
        <div class="ends">${this.knobs('audioTowInput', 'audioTowPre')}${this.latch('audioTowLink', { caption: 'Link' })}</div>
        <div class="glass">
          <div class="lcd"><b>${undertow.controls[this.selected][0]}</b><b>${studioValue(field, s[field]) ?? displayValue(field, s[field])}</b></div>
          ${keyed(this.track, html`<undertow-scope .edges=${edges} .heard=${heard} .read=${this.read}
            .active=${this.active} .ports=${k} .edit=${this.editPlot} .scene=${this.sliderVisit}
            .live=${s} .base=${this.writtenDials}></undertow-scope>`)}
          <div class="lcd"><span class="status">${this.status || 'Stereo'}</span><span class="legend">IN <b>OUT</b></span></div>
        </div>
        <div class="ends">${this.knobs('audioTowCut','audioTowRes')}${this.knobs('audioTowTrim','audioTowMix')}</div>
      </div>
      <div class="plate">
        <div class="stamp"><strong>Undertow</strong><small>Four-band distortion</small></div>
        <div class="recall">${this.pads()}</div>${this.knob('audioTowGlide')}
      </div>
      <div class="splits">${this.knobs('audioTowLow','audioTowMid','audioTowHigh')}</div>
      <div class="tabs" role="group" aria-label="Band controls">
        ${(Object.keys(pages) as Page[]).map(page => html`<button type="button" aria-pressed=${page === this.page}
          @click=${() => { this.page = page; this.requestUpdate() }}>${page}</button>`)}
      </div>
      <div class="bands">${towBands.map(id => this.band(id, edges[id-1]!, edges[id]))}</div>
    </div>`
  }

  protected override render() {
    return html`<section class="chassis" ?data-routes=${this.routes}>
      ${engraving}
      <header>${this.strip('UNDERTOW', undertowPresets, html`
        <button class="map" type="button" aria-label="Routes" aria-pressed=${this.routes}
          title=${this.routes ? 'Return to the controls' : 'Show modulation routes and pins'}
          @click=${this.flip}>${icon('swap', 16)} ${this.routes ? 'Controls' : 'Routes'}</button>`)}</header>
      ${this.routes ? this.patchPanel() : this.front()}
    </section>`
  }
}
customElements.define('undertow-device', UndertowDevice)
