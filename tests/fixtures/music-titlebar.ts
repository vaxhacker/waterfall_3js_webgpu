// One MIDI track with real devices, each in a windowed rack-device. It has
// everything a host wires up, so it also shows how to use the titlebar.
import { html, LitElement } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { rangeInput } from '@waterfallsim/sdk/controls'
import type { RackDevice } from '@waterfallsim/studio/ui/rack-device'
import '@waterfallsim/studio/ui/rack-device'
import '@waterfallsim/studio/ui/tip'
import { deviceBank } from '@waterfallmusic/sdk/devices/bank'
import { devicePanel } from '@waterfallmusic/sdk/devices/panel'
import { rackStyles } from '@waterfallmusic/sdk/devices/styles'
import type { Patch } from '@waterfallmusic/sdk/devices/types'
import { midiControls, type MidiControl } from '@waterfallmusic/sdk/midi-effects'
import { DevicePrograms, takeOff } from '@waterfallmusic/sdk/programs'
import { MusicProject } from '@waterfallmusic/sdk/project'
import { addDevice, catalog, trackDevices, type TrackDevice } from '@waterfallmusic/sdk/track-devices'
import { availableEffects, type RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import { bindingDefault, deviceKeys, insertOwners } from '@waterfallsim/studio/scene/insert-design'
import { instrumentIds, instruments } from '@waterfallsim/studio/ui/instrument-catalog'
import styles from '../../packages/waterfall-core/music/waterfallmusic/midi-mixer.css'

const channel = 1
class TitlebarDesk extends LitElement {
  static override styles = [styles, rackStyles]
  readonly project = new MusicProject()
  readonly log: [string, unknown][] = []
  private readonly programs = new DevicePrograms(this, () => this.project.sequence)
  private readonly folded = new Set<string>()
  private readonly out = new Set<string>()

  constructor() {
    super()
    if (!this.project.tracks.midi.includes(channel)) this.project.addMidiTrack()
  }
  add(...keys: string[]) {
    for (const key of keys) addDevice(this.project, channel, key)
  }
  /** The effects of an audio strip, over plain objects. */
  readonly effects: TrackDevice[] = []
  addEffect(name: RackEffect, uid = channel + ':strip:' + name) {
    const strip = deviceKeys('Falls')
    const state = Object.fromEntries(
      [...insertOwners.values()].flatMap(({ id, device, key }) =>
        id === 'Falls' && device === name ? [[key, bindingDefault(strip[key]!)] as const] : [],
      ),
    )
    this.effects.push({
      uid,
      entry: { key: 'strip:' + name, title: name, help: '', kind: 'effect', folder: 'Audio effects', tags: [], scope: 'track' },
      channel,
      bypassed: false,
      settings: {
        factory: [],
        read: () => ({ ...state }),
        write: patch => {
          Object.assign(state, patch)
          this.requestUpdate()
        },
      },
      setBypassed: () => {},
      remove: () => {
        this.effects.splice(this.effects.findIndex(d => d.uid === uid), 1)
        this.requestUpdate()
      },
    })
    this.requestUpdate()
  }
  get devices(): readonly TrackDevice[] {
    // Every track has PX-24XXL. It writes the notes and does not belong to the chain.
    const devices = trackDevices(this.project, channel).filter(d => d.entry.key !== 'px')
    return [...devices, ...this.effects.map((d, i) => ({ ...d, index: devices.length + i }))]
  }
  /** Every name a titlebar can get. */
  get titles() {
    return [
      ...catalog().map(({ title }) => title),
      ...availableEffects('Falls'),
      ...instrumentIds.map(id => instruments[id].title),
    ]
  }
  private mark(set: Set<string>, uid: string, on: boolean) {
    if (on) set.add(uid)
    else set.delete(uid)
    this.requestUpdate()
  }
  private face({ entry, settings }: TrackDevice) {
    const values = settings!.read()
    if (entry.key.startsWith('strip:')) return Object.keys(values).length + ' dials'
    const patch = values as Patch
    const model = deviceBank.get(entry.key.slice('chain:'.length))
    if (model) return devicePanel(model, this.project.sequence, channel, 0, patch, () => -1)
    return Object.entries(patch).map(([key, value]) => {
      const spec = midiControls[key as MidiControl]
      return html`<label class="param">${spec.label} ${rangeInput({ ...spec, step: 1, value, change: (next: number) => settings!.write({ [key]: next }) })}
        <output>${value} ${spec.unit}</output></label>`
    })
  }
  protected override render() {
    const { devices } = this
    return html`<article><section class="rack" aria-label="Device chain">${repeat(devices, d => d.uid, (d, i) => {
      const view = this.programs.view(d)
      const off = d.bypassed
      return html`<rack-device windowed role="region" data-device=${d.entry.key} aria-label=${d.entry.title}
        .heading=${d.entry.title} .number=${i + 1} .offset=${d.index} .length=${devices.length} .folded=${this.folded.has(d.uid)}
        .power=${!off} .brokenOut=${this.out.has(d.uid)}
        .program=${view?.program} .programs=${view?.programs} .programActions=${view?.actions}
        @power-device=${(e: CustomEvent<boolean>) => d.setBypassed(!e.detail)}
        @fold-device=${(e: CustomEvent<boolean>) => this.mark(this.folded, d.uid, e.detail)}
        @break-out=${() => this.mark(this.out, d.uid, true)}
        @remove-device=${() => takeOff(d)}
        @move-device=${(e: CustomEvent<number>) => d.canMoveTo?.(e.detail) && d.moveTo?.(e.detail)}
        @step-program=${(e: CustomEvent<1 | -1>) => view?.step(e.detail)}
        @choose-program=${(e: CustomEvent<string>) => view?.load(e.detail)}
        @program-action=${(e: CustomEvent<string>) => view?.act(e.detail, e.currentTarget as RackDevice)}>
        <div class="face" data-face ?data-off=${off}>${this.face(d)}</div>
      </rack-device>`
    })}</section></article>`
  }
}
customElements.define('titlebar-desk', TitlebarDesk)
const desk = new TitlebarDesk()
desk.add('chain:timing', 'chain:orbitloom', 'chain:cirrusbay')
document.body.style.cssText = 'margin:0;background:#1d2a2c'
document.body.append(desk)
Object.assign(window, { desk })
