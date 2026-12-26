import { css, html, LitElement, nothing } from 'lit'
import { type ChainLane, type Parameter, type RouteRange, type Settings } from '../../../simulation/settings/settings'
import { isTrigger, isPictureLane, pictureTarget, scoreSource, sensorIndex, sceneSensors } from '../../../simulation/modulation/scene-signals'
import { depthFor, display, predict } from './input-routing'
import { foundation } from '../../controls/foundation'
import '../route-amount'
import slider from '../../controls/slider.css'
import '../../effects/compressors/chain-lane'
import '../route-range'

export type SidechainValue = { lane: ChainLane | 0; amount: number; range: RouteRange | undefined }

/** One controlled editor for every surface. The owner decides whether
 * this is a preview or a live edit and owns the scene's undo history. */
export class SidechainFields extends LitElement {
  static override properties = {
    param: {}, label: {}, base: { attribute: false }, value: { attribute: false }, picturesOnly: { type: Boolean },
  }
  declare param: Parameter
  declare label: string
  declare base: Settings
  declare value: SidechainValue
  declare picturesOnly?: boolean
  static override styles = [...foundation, slider, css`
    :host { display: grid; gap: 8px; min-width: 0; font-size: var(--ui-detail, 12px); }
    output { white-space: normal; line-height: 1.4; }
    small { font: inherit; opacity: .85; }
  `]

  async focusAmount() {
    await this.updateComplete
    this.renderRoot.querySelector<HTMLElement>('route-amount')?.focus()
  }
  private change(delta: Partial<SidechainValue>) {
    const next = { ...this.value, ...delta }
    if (isPictureLane(next.lane) && !pictureTarget(this.param)) return
    this.dispatchEvent(new CustomEvent('sc-edit', { detail: next }))
  }
  protected override render() {
    const { param: key, label, base } = this
    const { lane, amount, range } = this.value
    const blocked = isPictureLane(lane) && !pictureTarget(key)
    const depth = depthFor(base, lane)
    const { quiet, peak } = predict(base, key, lane, amount, range)
    const sensor = sceneSensors[sensorIndex(lane)]
    const clock = isTrigger(lane) && !isPictureLane(lane) && key === 'audioSynth' && amount > 0
    const tip = clock ? 'This trigger also advances the Synth score.' : scoreSource(lane)?.tip ?? sensor?.tip
    return html`<chain-lane .label=${label} .destination=${key} .lane=${lane} .picturesOnly=${this.picturesOnly}
        @lane-change=${(e: CustomEvent<ChainLane | 0>) => this.change({ lane: e.detail })}></chain-lane>
      ${blocked ? html`<small role="status">Choose a visual control, water sound or effect for this color.</small>`
        : html`${tip ? html`<small>${tip}</small>` : nothing}
          <route-amount .label=${'Sidechain amount · ' + label} .amount=${amount}
            @edit-amount=${(e: CustomEvent<number>) => this.change({ amount: e.detail })}></route-amount>
          <output>Quiet ${display(key, quiet)} → peak ${display(key, peak)} · depth ${depth}%</output>
          ${quiet === peak ? html`<small>${!depth ? 'Shared depth is zero.' : !amount ? 'Amount is zero.' : 'No travel. Try another direction or a wider range.'}</small>` : nothing}
          ${range ? html`<small>A silent source can hold an endpoint while this connection is active.</small>` : nothing}
          <route-range mic .param=${key} .range=${range} .depth=${depth}
            @edit-range=${(e: CustomEvent<RouteRange | null>) => this.change({ range: e.detail ?? undefined })}></route-range>`}`
  }
}
customElements.define('sidechain-fields', SidechainFields)
