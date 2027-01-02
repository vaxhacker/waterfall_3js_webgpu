import { PanelOutput } from '@waterfallsim/studio/ui/panel-output'
import { html, nothing, type TemplateResult } from 'lit'
import { deviceKeys, isReturn, localPatch, type DeviceKey, type TrackId, type LocalKey } from '@waterfallsim/studio/scene/insert-design'
import { insertBlock } from '@waterfallsim/studio/ui/channel-status'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import '@waterfallsim/studio/ui/face-picker'
import type { ModelMenu } from '@waterfallsim/studio/ui/insert-model'
import { OutputDevice } from '@waterfallsim/studio/ui/output-device'
import '@waterfallsim/studio/ui/picture-choice'
import type { PictureOption } from '@waterfallsim/studio/ui/picture-choice'
import { returnStatus } from '@waterfallsim/studio/ui/return-status'

const menus = new WeakMap<readonly PictureOption[], ReturnType<typeof illustrate>>()
function illustrate(options: readonly PictureOption[]) {
  return options.map(({ id, label, name, picture }) => ({ id, label: name ?? label, diagram: picture, thumbnail: picture }))
}
function menuOptions(options: readonly PictureOption[]) {
  let choices = menus.get(options)
  if (!choices) {
    choices = illustrate(options)
    menus.set(options, choices)
  }
  return choices
}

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
export abstract class InsertDevice<Key extends LocalKey> extends OutputDevice {
  static override properties = { ...super.properties, track: {} }
  declare track: TrackId
  protected readonly outputs = new PanelOutput(this)
  protected abstract readonly design: {
    controls: Record<Key, readonly [string, ...unknown[]]>
    advice: Record<Key, string>
  }
  protected abstract get powerKey(): Key
  protected get keys() { return deviceKeys(this.track) }
  // The local ports all resolve to the same Binding type. Widen Key at
  // lookup only, keeping each device's setters restricted to its own keys.
  protected get bypassed() { return this.settings[this.keys[this.powerKey as LocalKey]] >= .5 }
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
    } else return insertBlock(s, id)
    return ''
  }

  protected pick(key: Key, value: number) {
    this.tune({ [this.keys[key as LocalKey]]: value })
  }
  protected knob(key: Key, label: string = this.design.controls[key][0]) {
    return this.dial(this.keys[key as LocalKey], label)
  }
  protected knobs(...keys: Key[]) {
    return keys.map(key => this.knob(key))
  }
  protected choice(key: Key, label: string = this.design.controls[key][0]) {
    return this.indexed(this.keys[key as LocalKey], label)
  }
  protected modelPicker<T extends string>(key: Key, menu: ModelMenu<T>, label: string) {
    const field = this.keys[key as LocalKey], { options, preview } = menu
    const choose = (event: CustomEvent<T>) => {
      event.stopPropagation()
      const index = options.findIndex(item => item.id === event.detail)
      if (index >= 0) this.pick(key, index)
    }
    return html`<face-picker .label=${label} .setting=${field} .hint=${this.design.advice[key]}
      .value=${options[Math.round(this.writtenDials[field])]?.id} .options=${options} .preview=${preview}
      @focusin=${() => emit(this, 'focus-mix', field)} @choose=${choose}></face-picker>`
  }
  protected model<T extends string>(key: Key, menu: ModelMenu<T>) {
    const label = this.design.controls[key][0]
    return html`<div class="device-choice">
      <div class="model"><span>${label}</span>${this.modelPicker(key, menu, label)}</div>
      ${this.routing(this.keys[key as LocalKey], label)}
    </div>`
  }
  /** Same picture data as a row of radios. The picker owns browse, focus
   * and dismissal. Only a confirmed choice writes the strip's saved value. */
  protected pictureMenu(key: Key, options: readonly PictureOption[], label = this.design.controls[key][0],
    value = String(Math.round(this.writtenDials[this.keys[key as LocalKey]])), choose = (id: string) => this.pick(key, Number(id))) {
    const field = this.keys[key as LocalKey]
    return html`<div class="device-choice illustrated">
      <face-picker frames .label=${label} .setting=${field} .hint=${this.design.advice[key]}
        .value=${value} .options=${menuOptions(options)}
        @focusin=${() => emit(this, 'focus-mix', field)}
        @choose=${(event: CustomEvent<string>) => {
          event.stopPropagation()
          choose(event.detail)
        }}></face-picker>
      ${this.routing(field, label)}
    </div>`
  }
  protected pictures(key: Key, options: readonly PictureOption[],
    value = String(Math.round(this.writtenDials[this.keys[key as LocalKey]])), choose = (id: string) => this.pick(key, Number(id))) {
    const field = this.keys[key as LocalKey], label = this.design.controls[key][0]
    return html`<div class="pictures">
      <picture-choice .options=${options} .value=${value} .label=${label}
        .hint=${this.design.advice[key]} .setting=${field}
        @choose=${({ detail }: CustomEvent<string>) => choose(detail)}></picture-choice>
      ${this.routing(field, label)}
    </div>`
  }
  protected latch(key: Key, { caption, route }: { caption?: string, route?: string } = {}) {
    const field = this.keys[key as LocalKey], label = this.design.controls[key][0], hint = this.design.advice[key]
    const on = this.writtenDials[field] >= .5
    return html`<div class="latch">
      <button type="button" data-setting=${field} aria-pressed=${on} aria-label=${label}
        data-tip=${hint} aria-description=${hint} @click=${() => this.pick(key, +!on)}>${caption ?? label}</button>
      ${this.routing(field, route ?? label)}
    </div>`
  }
  protected strip(label: string, presets?: Programs, end: TemplateResult | typeof nothing = nothing,
    diagrams?: Readonly<Record<string, TemplateResult>>) {
    const key = this.powerKey, field = this.keys[key as LocalKey]
    return html`<device-strip .label=${label} .field=${field} .enabled=${this.writtenDials[field] < .5}
      ?data-rest=${end === nothing && !this.writtenDials.routes[field]}
      .hint=${this.design.advice[key]} .settings=${this.base ?? this.settings}
      .recipes=${presets && programsFor(this.track, presets)} .diagrams=${diagrams}
      @power-change=${(e: CustomEvent<boolean>) => this.pick(key, +!e.detail)}>
      <div slot="modulation">${this.routing(field, label + ' bypass')}</div>
      ${end}
    </device-strip>`
  }
}
