/** Gate in the mixer: the running sound with a line to drag, with a linked downward expander. */
import { expansionGain } from '@waterfallsim/studio/audio/gate-kernel'
import { waterfallMark } from '@waterfallsim/studio/ui/waterfall-mark'
import { html, nothing, svg } from 'lit'
import { gate, gatePresets, gateWorks, type GateKey } from '@waterfallsim/studio/scene/gate-design'
import '@waterfallsim/studio/ui/gate-lane'
import { MeteredInsert } from '@waterfallsim/studio/ui/insert-status'
import '@waterfallsim/studio/ui/maker-mark'
import style from './styles/gate-device.css'

const dials = ['audioGateThreshold', 'audioGateFloor', 'audioGateAttack', 'audioGateHold', 'audioGateRelease', 'audioGateLowCut'] as const satisfies GateKey[]

const shaping = ['audioGateRatio', 'audioGateKnee', 'audioGateGap', 'audioGateHighCut', 'audioGateFocus', 'audioGateMix'] as const satisfies GateKey[]

/** One unlatched pass of the real processor's static curve. Input and
 * output are referenced to the same dB scale, before envelope smoothing. */
export function gatePlot(threshold: number, floor: number, wet: number, expand: boolean, ratio: number, knee: number) {
  const minimum = floor <= -80 ? 0 : 10 ** (floor / 20)
  const points = []
  for (let i = 0; i <= 160; i++) {
    const input = i / 2 - 80
    const relative = 10 ** ((input - threshold) / 20)
    const gain = expand ? expansionGain(relative, ratio, knee, minimum) : input < threshold ? minimum : 1
    const output = input + 20 * Math.log10(Math.max(.0001, 1 - wet / 100 * (1 - gain)))
    points.push(i + ',' + Math.min(80, -output))
  }
  return html`<svg viewBox="0 0 160 80" role="img" aria-label="Static output level from minus 80 to zero dB input">
    ${[1, 2, 3].map(i => svg`<path d=${'M' + i * 40 + ' 0v80M0 ' + i * 20 + 'h160'} stroke="#31544c" stroke-width=".6"/>`)}
    <path d="M0 80L160 0" stroke="#87a298" stroke-dasharray="2 3"/>
    <path d=${'M' + (threshold + 80) * 2 + ' 0v80'} stroke="#ffca71" stroke-width="1"/>
    <polyline points=${points.join(' ')} stroke="#85f2c4" stroke-linejoin="round" stroke-width="2" fill="none"/>
  </svg>`
}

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
    if (!this.bypassed && !this.settings[this.keys.audioGateMix]) return 'Dry only'
    if (!this.bypassed && this.settings[this.keys.audioGateExpand] >= .5 && this.settings[this.keys.audioGateRatio] === 1) return 'Unity ratio'
    return super.status
  }
  protected override render() {
    const s = this.settings, { status, keys: k } = this
    const expanding = s[k.audioGateExpand] >= .5
    const focus = s[k.audioGateFocus]
    const key = !focus ? 'Stereo peak' : (focus < 0 ? 'Mid ' : 'Side ') + Math.abs(focus).toFixed(0) + '%'
    const top = s[k.audioGateHighCut], bottom = s[k.audioGateLowCut]
    return html`<section class="chassis" aria-label="Gate">
      <header><maker-mark></maker-mark><strong>Gate</strong><span>STEREO &nbsp; / &nbsp; WG–12</span></header>
      ${this.strip('Gate', gatePresets)}
      <gate-lane .scene=${this.editVisit} .track=${this.track} .settings=${this.base ?? s} .live=${s} .active=${this.active}
        .sample=${this.sampleGate} .tell=${this.tell}></gate-lane>
      <div class="dials">${this.knobs(...dials)}</div>
      <section class="shape" aria-label="Dynamics and detector">
        <div class="plate" aria-hidden="true">${waterfallMark}</div>
        <div class="response">
          ${gatePlot(s[k.audioGateThreshold], s[k.audioGateFloor], s[k.audioGateMix], expanding, s[k.audioGateRatio], s[k.audioGateKnee])}
          <span>−80 · IN / OUT · 0 dB</span>
        </div>
        <div class="selector">
          <div class="modes" role="group" aria-label="Dynamics mode">
            ${['Gate', 'Expand'].map((name, i) => html`<button type="button" aria-pressed=${i === +expanding}
              @click=${() => this.pick('audioGateExpand', i)}>${name}</button>`)}
            ${this.routing(k.audioGateExpand, 'Expansion')}
          </div>
          <span>${expanding ? 'Downward expansion · ' + s[k.audioGateRatio].toFixed(1) + '∶1' : 'Hard gate · Ratio and Knee apply in Expand'}</span>
          <span class="key">Key · ${key} · ${bottom ? Math.round(bottom) : 'DC'} – ${top ? Math.round(top) + ' Hz' : 'Full'}</span>
          ${top && top <= bottom ? html`<strong role="status">Detector cuts overlap</strong>` : nothing}
        </div>
      </section>
      <div class="dials shaping">${this.knobs(...shaping)}</div>
      <footer>
        ${status ? html`<em role="status">${status}</em>`
          : this.open === undefined ? nothing : html`<b ?data-open=${this.open}>${this.open ? 'Open' : 'Closed'}</b>`}
        <span class="limits">Open ${s[this.keys.audioGateThreshold].toFixed(1)} · Close ${(s[this.keys.audioGateThreshold] - s[k.audioGateGap]).toFixed(1)} dBFS</span>
      </footer>
    </section>`
  }
}
customElements.define('gate-device', GateDevice)
