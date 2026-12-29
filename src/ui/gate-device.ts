/** Gate in the mixer: the running sound with a line to drag, and six dials. */
import { html, nothing } from 'lit'
import { gate, gatePresets, gateWorks, type GateKey } from '@waterfallsim/studio/scene/gate-design'
import '@waterfallsim/studio/ui/gate-lane'
import { MeteredInsert } from '@waterfallsim/studio/ui/insert-status'
import '@waterfallsim/studio/ui/maker-mark'
import style from './styles/gate-device.css'

const dials = ['audioGateThreshold', 'audioGateFloor', 'audioGateAttack', 'audioGateHold', 'audioGateRelease', 'audioGateLowCut'] as const satisfies GateKey[]

export class GateDevice extends MeteredInsert<GateKey> {
  static override styles = [...super.styles, style]
  static override properties = { ...super.properties, open: { state: true } }
  declare private open: boolean | undefined
  protected readonly design = gate
  protected get powerKey() { return 'audioGateBypass' as const }
  protected get unit() { return this.audio?.gate?.(this.track) }
  protected override get active() {
    const s = this.settings, k = this.keys
    return !!this.running && gateWorks(s[k.audioGateBypass], s[k.audioGateFloor]) && !!this.outputs.destination
  }
  private readonly sampleGate = () => {
    const reading = this.sample()
    // Zeros until the gate has answered for the first time
    return reading?.state === 'active' && reading.values[2] ? reading : undefined
  }
  private readonly tell = (open: boolean | undefined) => { this.open = open }

  protected override get status() {
    // At a floor of 0 dB a closed gate is as loud as an open one.
    if (!this.bypassed && this.settings[this.keys.audioGateFloor] >= 0) return 'Floor at 0 dB, nothing closes'
    return super.status
  }
  protected override render() {
    const s = this.settings, { status } = this
    return html`<section class="chassis" aria-label="Gate">
      ${this.strip('Gate', gatePresets)}
      <gate-lane .scene=${this.editVisit} .track=${this.track} .settings=${this.base ?? s} .live=${s} .active=${this.active}
        .sample=${this.sampleGate} .tell=${this.tell}></gate-lane>
      <div class="dials">${this.knobs(...dials)}</div>
      <footer>
        ${status ? html`<em role="status">${status}</em>`
          : this.open === undefined ? nothing : html`<b ?data-open=${this.open}>${this.open ? 'Open' : 'Closed'}</b>`}
        <maker-mark></maker-mark>
      </footer>
    </section>`
  }
}
customElements.define('gate-device', GateDevice)
