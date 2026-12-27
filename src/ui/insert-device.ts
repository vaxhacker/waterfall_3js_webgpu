import { PanelOutput } from './panel-output'
import { html, nothing, type TemplateResult } from 'lit'
import { deviceKeys, isReturn, localPatch, type DeviceKey, type TrackId } from '../sim/insert-design'
import { busAudible, mixKey } from '../sim/mixer'
import type { Settings } from '../sim/settings'
import { emit } from './events'
import './face-picker'
import type { ModelMenu } from './insert-model'
import { OutputDevice } from './output-device'
import './picture-choice'
import type { PictureOption } from './picture-choice'
import { returnStatus } from './return-status'

type Programs = Readonly<Record<string, Partial<Record<DeviceKey, number>>>>
type LocalBank = Record<string, Partial<Settings>>

// Preset identity separates effects even when two devices share a face or
// a preset name. Reopening a strip reuses its patches across both rack hosts.
const banks = new WeakMap<Programs, Map<TrackId, LocalBank>>()
function programsFor(track: TrackId, presets: Programs) {
  let tracks = banks.get(presets)
  if (!tracks) {
    tracks = new Map()
    banks.set(presets, tracks)
  }
  let bank = tracks.get(track)
  if (!bank) {
    bank = Object.fromEntries(Object.entries(presets).map(([name, patch]) => [name, localPatch(track, patch)]))
    tracks.set(track, bank)
  }
  return bank
}

/** A track-local OutputDevice. Keep the actual Lit controls in the device's
 * shadow tree so Explorer, mappings, pins and preview styling see them. */
export abstract class InsertDevice<Key extends DeviceKey> extends OutputDevice {
  static override properties = { ...super.properties, track: {} }
  declare track: TrackId
  protected readonly outputs = new PanelOutput(this)
  protected abstract readonly design: {
    controls: Record<Key, readonly [string, ...unknown[]]>
    advice: Record<Key, string>
  }
  protected abstract get powerKey(): Key
  protected get keys() { return deviceKeys(this.track) }
  protected get bypassed() { return this.settings[this.keys[this.powerKey]] >= .5 }
  protected get mix(): number { return 100 }
  protected get active() { return !!this.running && !this.bypassed && !!this.mix && !!this.outputs.destination }

  protected get blocked() {
    const id = this.track, s = this.settings
    if (this.bypassed) return 'Bypassed'
    if (!this.mix) return 'Dry only'
    if (!this.outputs.destination) return this.outputs.muteReason('Master level 0')
    if (!this.running) return 'Playback stopped'
    if (isReturn(id)) {
      const reason = returnStatus(s, id)
      if (reason && reason !== 'Sources off' && reason !== 'No open sends') return reason
    } else if (id !== 'Master') {
      if (!busAudible(s, id)) return s[mixKey(id, 'Mute')] >= .5 ? 'Strip muted' : 'Other strip soloed'
      if (Math.max(s[mixKey(id, 'Dry')], s[mixKey(id, 'TapeA')], s[mixKey(id, 'TapeB')]) <= -60)
        return 'Dry and sends off'
    }
    return ''
  }

  protected pick(key: Key, value: number) {
    this.tune({ [this.keys[key]]: value })
  }
  protected knob(key: Key, label: string = this.design.controls[key][0]) {
    return this.dial(this.keys[key], label)
  }
  protected knobs(...keys: Key[]) {
    return keys.map(key => this.knob(key))
  }
  protected choice(key: Key, options: readonly string[], label: string = this.design.controls[key][0]) {
    return this.indexed(this.keys[key], label, options)
  }
  protected modelPicker<T extends string>(key: Key, menu: ModelMenu<T>, label: string) {
    const field = this.keys[key], { options, preview } = menu
    const choose = (event: CustomEvent<T>) => {
      event.stopPropagation()
      const index = options.findIndex(item => item.id === event.detail)
      if (index >= 0) this.pick(key, index)
    }
    return html`<face-picker .label=${label} .setting=${field} .hint=${this.design.advice[key]}
      .value=${options[Math.round(this.settings[field])]?.id} .options=${options} .preview=${preview}
      @focusin=${() => emit(this, 'focus-mix', field)} @choose=${choose}></face-picker>`
  }
  protected model<T extends string>(key: Key, menu: ModelMenu<T>) {
    const label = this.design.controls[key][0]
    return html`<div class="device-choice">
      <div class="model"><span>${label}</span>${this.modelPicker(key, menu, label)}</div>
      ${this.routing(this.keys[key], label)}
    </div>`
  }
  protected pictures(key: Key, options: readonly PictureOption[],
    value = String(Math.round(this.settings[this.keys[key]])), choose = (id: string) => this.pick(key, Number(id))) {
    const field = this.keys[key], label = this.design.controls[key][0]
    return html`<div class="pictures">
      <picture-choice .options=${options} .value=${value} .label=${label}
        .hint=${this.design.advice[key]} .setting=${field}
        @choose=${({ detail }: CustomEvent<string>) => choose(detail)}></picture-choice>
      ${this.routing(field, label)}
    </div>`
  }
  protected latch(key: Key, route?: string) {
    const field = this.keys[key], label = this.design.controls[key][0], hint = this.design.advice[key]
    const on = this.settings[field] >= .5
    return html`<div class="latch">
      <button type="button" data-setting=${field} aria-pressed=${on} aria-label=${label}
        data-tip=${hint} aria-description=${hint} @click=${() => this.pick(key, +!on)}>${label}</button>
      ${this.routing(field, route ?? label)}
    </div>`
  }
  protected strip(label: string, presets?: Programs, end: TemplateResult | typeof nothing = nothing) {
    const key = this.powerKey, field = this.keys[key]
    return html`<device-strip .label=${label} .field=${field} .enabled=${!this.bypassed}
      .hint=${this.design.advice[key]} .settings=${this.base ?? this.settings}
      .recipes=${presets && programsFor(this.track, presets)}
      @power-change=${(e: CustomEvent<boolean>) => this.pick(key, +!e.detail)}>
      <div slot="modulation">${this.routing(field, label + ' bypass')}</div>
      ${end}
    </device-strip>`
  }
}
