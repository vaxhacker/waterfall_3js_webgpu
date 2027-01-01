import { html, LitElement, type TemplateResult } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { triode } from '@waterfallsim/studio/audio/triode'
import { valveModels } from '@waterfallsim/studio/scene/valve-design'
import type { FacePicker } from '@waterfallsim/studio/ui/face-picker'
import '@waterfallsim/studio/ui/valve-tube'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'

export { valveModels }
export type ValveReader = (() => Float32Array | undefined) | undefined

interface Socket {
  label: string
  model: number
  drive: number
}

// With no running circuit, solve DC locally for the selected bias and B+.
function idle(kind: number, bias: number, sag: number) {
  if (!kind) return html`<span>Original path</span>`
  const stage = triode(96000)
  stage.set(kind, 0, bias / 100, sag / 100)
  const { plate, current } = stage.meter
  return html`<span>Idle ${plate.toFixed(1)} V<br>${(current * 1000).toFixed(2)} mA</span>`
}

/** One request for both channels and both sockets. Only this readout
 * refreshes, so movement of the supply never redraws the knobs. */
class ValveSockets extends LitElement {
  static override properties = {
    sockets: { attribute: false }, sample: { attribute: false }, bias: {}, sag: {},
  }
  declare sockets: readonly Socket[]
  declare sample: ValveReader
  declare bias: number
  declare sag: number
  private readonly meter = new VisibleMeter(this, 80, () => !!this.sample, undefined, () => this.requestUpdate())
  protected override createRenderRoot() { return this }

  private choose(index: number) {
    // Converter shares one model across both sockets. Tape and the echo
    // reel have independent models with a stock selector in between.
    const models = this.closest('.valve-bank')?.querySelectorAll<FacePicker>('face-picker[data-valve]')
    const picker = models?.[models.length === 1 ? 0 : index]
    if (picker?.value) picker.previewChoice(picker.value)
  }

  protected override render() {
    const values = this.meter.shown ? this.sample?.() : undefined
    return this.sockets.map(({ label, model, drive }, index) => {
      const kind = Math.round(model), offset = index * 4
      const grid = values?.[offset + 1] ?? NaN, rail = values?.[offset + 2] ?? NaN, drop = values?.[offset + 3] ?? NaN
      const measured = !!kind && kind === values?.[offset] && Number.isFinite(grid + rail + drop) && rail > 0 && grid >= 0
      const tip = measured
        ? `Stereo mean supply, ${Math.abs(drop).toFixed(2)} V ${drop >= 0 ? 'below' : 'above'} idle. Higher grid current peak of both channels with 120 ms release.`
        : kind ? 'Idle plate voltage and current at the chosen cathode and supply settings.' : 'Original signal path.'
      return html`<div class="socket" ?data-hot=${!!kind} ?data-live=${measured} data-tip=${tip}>
        <valve-tube .label=${`Choose ${label} valve · ${valveModels[kind]}`}
          .heat=${kind ? .48 + drive / 90 + (measured ? Math.min(.22, grid) : 0) : 0}
          @click=${() => this.choose(index)}></valve-tube>
        <div><b>${label} · ${valveModels[kind]}</b>
          ${measured ? html`<span class="voltage">B+ ${rail.toFixed(1)} V<br>Grid ${grid.toFixed(2)} mA</span>`
            : guard([kind, this.bias, this.sag], () => idle(kind, this.bias, this.sag))}
        </div>
      </div>`
    })
  }
}
customElements.define('valve-sockets', ValveSockets)

/** Keep the actual dials in the owning strip's shadow tree so they retain
 * the standard pin, sidechain, automation, keyboard and reveal behavior. */
export function valveBank(sockets: readonly Socket[], bias: number, sag: number, sample: ValveReader, ...controls: TemplateResult[]) {
  const hot = sockets.some(s => s.model >= .5)
  return html`<section class="valve-bank" aria-label="Valve circuits">
    <valve-sockets class="sockets" .sockets=${sockets} .bias=${bias} .sag=${sag}
      .sample=${hot ? sample : undefined}></valve-sockets>
    <div class="valve-controls dial-bank rest-dials" ?data-rest=${!hot}>${controls}</div>
  </section>`
}
