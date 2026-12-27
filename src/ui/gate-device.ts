/** Gate in the mixer: the running sound with a line to drag, and six dials. */
import { html, nothing } from 'lit'
import { gate, gatePresets, gateWorks, type GateKey } from '../sim/gate-design'
import { deviceKeys, localPatch, type TrackId } from '../sim/insert-design'
import type { Settings } from '../sim/settings'
import type { StripReading } from '../sim/strip-worklet'
import './gate-lane'
import { insertStatus } from './insert-status'
import './maker-mark'
import { OutputDevice } from './output-device'
import { PanelOutput } from './panel-output'
import style from './styles/gate-device.css'

const recipes = new Map<TrackId, Record<string, Partial<Settings>>>()
function programs(track: TrackId) {
  let bank = recipes.get(track)
  if (!bank) {
    bank = Object.fromEntries(Object.entries(gatePresets).map(([name, patch]) => [name, localPatch(track, patch)]))
    recipes.set(track, bank)
  }
  return bank
}
const dials = ['audioGateThreshold', 'audioGateFloor', 'audioGateAttack', 'audioGateHold', 'audioGateRelease', 'audioGateLowCut'] as const satisfies GateKey[]

export class GateDevice extends OutputDevice {
  static override styles = [...super.styles, style]
  static override properties = { ...super.properties, track: {}, state: { state: true }, open: { state: true } }
  declare track: TrackId
  private readonly outputs = new PanelOutput(this)
  /** What the running gate last said of itself. */
  declare private state: StripReading['state'] | undefined
  declare private open: boolean | undefined

  private get keys() { return deviceKeys(this.track) }
  private get bypassed() { return this.settings[this.keys.audioGateBypass] >= .5 }
  private get active() {
    const s = this.settings, k = this.keys
    return !!this.running && gateWorks(s[k.audioGateBypass], s[k.audioGateFloor]) && !!this.outputs.destination
  }
  private readonly sample = () => {
    const reading = this.audio?.gate?.(this.track)?.read()
    this.state = reading?.state
    // Zeros until the gate has answered for the first time
    return reading?.state === 'active' && reading.values[2] ? reading : undefined
  }
  private readonly tell = (open: boolean | undefined) => { this.open = open }

  private get status() {
    const s = this.settings, k = this.keys
    // At a floor of 0 dB a closed gate is as loud as an open one.
    if (!this.bypassed && s[k.audioGateFloor] >= 0) return 'Floor at 0 dB, nothing closes'
    return insertStatus(s, this.track, this.outputs, {
      bypassed: this.bypassed, mix: 100, running: !!this.running, state: this.active ? this.state : undefined,
    })
  }
  protected override render() {
    const s = this.settings, k = this.keys, { status } = this
    return html`<section class="chassis" aria-label="Gate">
      <device-strip label="Gate" .field=${k.audioGateBypass} .enabled=${!this.bypassed}
        .hint=${gate.advice.audioGateBypass} .settings=${this.base ?? s} .recipes=${programs(this.track)}
        @power-change=${(e: CustomEvent<boolean>) => this.tune({ [k.audioGateBypass]: +!e.detail })}>
        <div slot="modulation">${this.routing(k.audioGateBypass, 'Gate bypass')}</div>
      </device-strip>
      <gate-lane .track=${this.track} .settings=${this.base ?? s} .live=${s} .active=${this.active}
        .sample=${this.sample} .tell=${this.tell}></gate-lane>
      <div class="dials">${dials.map(key => this.dial(k[key], gate.controls[key][0]))}</div>
      <footer>
        ${status ? html`<em role="status">${status}</em>`
          : this.open === undefined ? nothing : html`<b ?data-open=${this.open}>${this.open ? 'Open' : 'Closed'}</b>`}
        <maker-mark></maker-mark>
      </footer>
    </section>`
  }
}
customElements.define('gate-device', GateDevice)
