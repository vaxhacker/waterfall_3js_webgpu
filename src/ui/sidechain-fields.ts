import { css, html, LitElement, nothing } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { logarithmicDial } from '../sim/dials'
import { controls, type ChainLane, type Parameter, type RouteRange, type Settings } from '../sim/settings'
import { isTrigger, isPictureLane, pictureTarget, scoreSource, sensorIndex, sceneSensors } from '../sim/scene-signals'
import { depthFor, display, projectRoute } from './input-routing'
import { foundation } from './foundation'
import './route-amount'
import './chain-lane'
import './route-range'
import './signal-plot'
import lcd from './styles/route-display.css'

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
  static override styles = [...foundation, lcd, css`
    :host { display: grid; gap: 6px; min-width: 0; color: inherit; font: inherit; }
    output { white-space: normal; font: 600 11px/1.4 ui-monospace, monospace; color: #d4e4ee; }
    small { font: inherit; opacity: .85; }
    figure { flex:1 1 132px; display:grid; gap:2px; min-width:0; margin:0 0 6px; padding:5px 7px; }
    signal-plot { --plot-size:68px; }
    figcaption { display:flex; justify-content:space-between; font-size:10px; text-transform:uppercase; }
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
    const project = projectRoute(base, key, lane, amount, range)
    const quiet = project(0), peak = project(1)
    const sensor = sceneSensors[sensorIndex(lane)]
    const clock = isTrigger(lane) && !isPictureLane(lane) && key === 'audioSynth' && amount > 0
    const tip = clock ? 'This trigger also advances the Synth score.' : scoreSource(lane)?.tip ?? sensor?.tip
    return html`<chain-lane .label=${label} .destination=${key} .lane=${lane} .picturesOnly=${this.picturesOnly}
        @lane-change=${(e: CustomEvent<ChainLane | 0>) => this.change({ lane: e.detail })}></chain-lane>
      ${blocked ? html`<small role="status">Choose a visual control, water sound or effect for this color.</small>`
        : html`${tip ? html`<small>${tip}</small>` : nothing}
          <route-amount .label=${`Sidechain amount · ${label}`} .amount=${amount}
            @edit-amount=${(e: CustomEvent<number>) => this.change({ amount: e.detail })}></route-amount>
          <output>Quiet ${display(key, quiet)} → peak ${display(key, peak)} · depth ${depth}%</output>
          ${quiet === peak ? html`<small>${!depth ? 'Shared depth is zero.' : !amount ? 'Amount is zero.' : 'No travel. Try another direction or a wider range.'}</small>` : nothing}
          ${range ? html`<small>A silent source can hold an endpoint while this connection is active.</small>` : nothing}
          <route-range mic .param=${key} .range=${range} .depth=${depth}
            @edit-range=${(e: CustomEvent<RouteRange | null>) => this.change({ range: e.detail ?? undefined })}>
            ${range ? guard([key, label, base[key], amount, depth, range.min, range.max, range.scale, range.curve], () => {
              const [, min, max] = controls[key]
              const position = logarithmicDial(key)
                ? (x: number) => Math.log(project(x) / min) / Math.log(max / min)
                : (x: number) => (project(x) - min) / (max - min)
              return html`<figure class="lcd">
                <signal-plot .response=${position} label=${`${label} from quiet ${display(key, quiet)} to peak ${display(key, peak)}`}></signal-plot>
                <figcaption><span>Quiet</span><span>Peak</span></figcaption>
              </figure>`
            }) : nothing}
          </route-range>`}`
  }
}
customElements.define('sidechain-fields', SidechainFields)
