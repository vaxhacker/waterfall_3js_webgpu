import { html } from 'lit'
import { insertOwners, localPatch, type TrackId } from '../sim/insert-design'
import { towBands, towSplits, undertow, undertowPresets, type TowBand, type UndertowKey } from '../sim/undertow-design'
import { MeteredInsert } from './insert-status'
import { displayValue } from './parameter-help'
import { studioValue } from './studio-options'
import './undertow-scope'
import metal from './styles/undertow.css'

const programs = Object.entries(undertowPresets)
type Patch = typeof programs[number][1]
const programKeys = Object.keys(undertowPresets['Shore break']) as (keyof Patch)[]
// Performance slots stay with the strip while switching rack hosts. The
// current sound is still ordinary scene data. Never rewrite factory recipes.
const memory = new Map<TrackId, Map<number, Patch>>()
const notes = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const columns = [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13]

class UndertowDevice extends MeteredInsert<UndertowKey> {
  static override styles = [...super.styles, metal]
  protected readonly design = undertow
  protected get powerKey() { return 'audioTowBypass' as const }
  protected get unit() { return this.audio?.studioEffect?.(this.track, 'UNDERTOW') }
  protected override get mix() { return this.settings[this.keys.audioTowMix] }
  private routes = false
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

  private button(field: UndertowKey, text: string) {
    const key = this.keys[field], label = undertow.controls[field][0]
    const enabled = this.writtenDials[key] >= .5
    return html`<div class="key">
      <button type="button" data-setting=${key} aria-label=${label} aria-pressed=${enabled}
        data-tip=${undertow.advice[field]} @click=${() => this.pick(field, +!enabled)}>${text}</button>
      ${this.routing(key, label)}
    </div>`
  }

  private band(id: TowBand, lo: number, hi: number) {
    const k = `audioTow${id}` as const
    const label = 'Band ' + id
    const pretty = (hz: number) => hz >= 1000 ? +(hz / 1000).toFixed(2) + 'k' : Math.round(hz)
    return html`<section class="band" aria-label=${label} ?data-off=${hi <= lo}>
      <h3>${label}<small>${hi <= lo ? 'Off' : pretty(lo) + ' – ' + pretty(hi) + ' Hz'}</small></h3>
      <div class="keys">${this.button(`${k}Solo`, 'Solo')}${this.button(`${k}Mute`, 'Mute')}${this.button(`${k}Side`, 'M/S')}</div>
      <h4>Noise gate</h4>
      <div class="pair gates">
        ${this.knob(`${k}Threshold`, 'Thresh')}${this.knob(`${k}Depth`, 'Amount')}
        ${this.knob(`${k}Attack`, 'Attack')}${this.knob(`${k}Release`, 'Release')}
      </div>
      <h4>Dynamics</h4>
      <div class="pair body">${this.knob(`${k}Shape`, 'Shape')}${this.knob(`${k}Body`, 'Body')}</div>
      <div class="drive">
        ${this.knob(`${k}Gain`, 'Gain')}
        <div class="selectors">${this.indexed(this.keys[`${k}Type`], label + ' type')}
          ${this.indexed(this.keys[`${k}Family`], label + ' family')}</div>
      </div>
      <div class="pair">${this.knob(`${k}Alt`, 'Alt')}${this.knob(`${k}Bias`, 'Bias')}</div>
      <h4>Feedback</h4>
      <div class="trio">${this.knob(`${k}Feedback`, 'Send')}${this.knob(`${k}Pitch`, 'Freq')}${this.knob(`${k}Spread`, 'Spread')}</div>
      <h4>Output</h4>
      <div class="trio">${this.knob(`${k}Mix`, 'Wet')}${this.knob(`${k}Pan`, 'Pan')}${this.knob(`${k}Level`, 'Level')}</div>
    </section>`
  }

  protected override render() {
    const s = this.settings, k = this.keys
    const edges = towSplits({ audioTowLow: s[k.audioTowLow], audioTowMid: s[k.audioTowMid],
      audioTowHigh: s[k.audioTowHigh] })
    const solo = towBands.some(i => edges[i] > edges[i-1]! && s[k[`audioTow${i}Solo`]] >= .5)
    const levels = towBands.map(i => (solo ? s[k[`audioTow${i}Solo`]] < .5 : s[k[`audioTow${i}Mute`]] >= .5)
      ? -60 : s[k[`audioTow${i}Level`]])
    const field = k[this.selected]
    return html`<section class="chassis" ?data-routes=${this.routes} @focusin=${this.inspect} @pointerdown=${this.inspect}>
      <header>${this.strip('UNDERTOW', undertowPresets, html`
        <button class="map" type="button" title="Show modulation routes and pins" aria-pressed=${this.routes}
          @click=${() => { this.routes = !this.routes; this.requestUpdate() }}>Routes</button>`)}</header>
      <div class="console">
        <div class="ends">${this.knobs('audioTowInput', 'audioTowPre')}${this.button('audioTowLink', 'Link')}</div>
        <div class="glass">
          <div class="lcd"><b>${undertow.controls[this.selected][0]}</b><b>${studioValue(field, s[field]) ?? displayValue(field, s[field])}</b></div>
          <undertow-scope .edges=${edges} .levels=${levels} .read=${this.read} .active=${this.active}></undertow-scope>
          <div class="lcd"><span>${this.status || 'Stereo'}</span><span class="legend">IN <b>OUT</b></span></div>
        </div>
        <div class="ends">${this.knobs('audioTowCut','audioTowRes')}${this.knobs('audioTowTrim','audioTowMix')}</div>
      </div>
      <div class="plate">
        <div class="stamp"><strong>Undertow</strong><small>Four-band distortion</small></div>
        <div class="recall">${this.pads()}</div>${this.knob('audioTowGlide')}
      </div>
      <div class="splits">${this.knobs('audioTowLow','audioTowMid','audioTowHigh')}</div>
      <div class="bands">${towBands.map(id => this.band(id, edges[id-1]!, edges[id]))}</div>
    </section>`
  }
}
customElements.define('undertow-device', UndertowDevice)
