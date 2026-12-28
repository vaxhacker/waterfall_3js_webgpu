import { followerReading } from '../sim/route-followers'
import './route-follower'
import { guard } from 'lit/directives/guard.js'
import lcd from './styles/route-display.css'
import { css, html, LitElement, nothing } from 'lit'
import { logarithmicDial } from '../sim/dials'
import { controls, type ChainLane, type Parameter, type RouteRange, type Settings } from '../sim/settings'
import { isPictureLane, isTrigger, pictureTarget, scoreSource, sensorIndex } from '../sim/scene-signals'
import type { Sidechain } from '../sim/sidechain'
import { children, depthFor, display, newConnection, projectRoute, signalName, targetLabel } from './input-routing'
import { foundation } from './foundation'
import { emit } from './events'
import { VisibleMeter } from './visible-meter'
import panel from './styles/route-panel.css'
import './route-amount'
import './route-sources'
import './route-range'
import './signal-plot'

export type SidechainValue = { lane: ChainLane | 0; amount: number; range: RouteRange | undefined }

export function reading(chain: Sidechain | undefined, lane: number, base: Settings) {
  const score = scoreSource(lane)
  if (score) {
    const tick = chain?.readTick()
    return { input: undefined, level: tick === undefined ? undefined : score.signal(base, tick, score.id) }
  }
  const index = sensorIndex(lane)
  if (index >= 0) {
    const sensor = chain?.sensorReading(index)
    return { input: sensor?.input, level: isTrigger(lane) ? sensor?.trigger : sensor?.level }
  }
  const source = chain?.mode ? lane ? chain.lanes?.[lane - 1] : chain : undefined
  return { input: source?.input, level: source?.level }
}

export const measured = (v?: number) => v === undefined ? '—' : Math.round(v * 100) + '%'

/** The socket and expanded matrix row edit the same saved assignment. */
export class SidechainFields extends LitElement {
  static override properties = {
    focused: { type: Boolean },
    param: {}, label: {}, base: { attribute: false }, value: { attribute: false }, inline: { type: Boolean },
    active: { type: Boolean }, inputOnly: { type: Boolean }, changing: { state: true },
  }
  declare param: Parameter
  declare label: string
  declare base: Settings
  declare value: SidechainValue
  declare active: boolean
  declare inline: boolean
  declare focused: boolean
  declare inputOnly: boolean
  declare private changing: boolean
  private chain?: Sidechain
  private readLive?: (key: Parameter) => number
  static override styles = [...foundation, panel, lcd, css`
    :host { display:grid; gap:7px; min-width:0; color:inherit; font:inherit; }
    .assignment { font-size:15px; }
    .assignment span { padding-inline:5px; color:#8da9b5; }
    .assignment strong { color:#fff7e5; }
    .source-info { display:flex; gap:6px; align-items:center; justify-content:space-between; flex-wrap:wrap; }
    b { color:#80edd7; overflow-wrap:anywhere; }
    small { color:#c2d4df; line-height:1.35; }
    output { font:600 11px/1.4 ui-monospace,monospace; color:#ffe0a3; }
    summary { cursor:pointer; padding:6px 0; color:#91ece0; font-weight:600; }
    .envelope { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(114px,100%),1fr)); gap:6px 12px; }
    label { display:grid; gap:3px; min-width:0; }
    label span { display:flex; flex-wrap:wrap; align-items:baseline; justify-content:space-between; gap:3px; }
    label strong { font-variant-numeric:tabular-nums; color:#ffd89a; }
    input { width:100%; min-width:0; accent-color:#80edd7; margin:0; }
    details { border-block:1px solid #ffffff21; }
    details[open] { padding-bottom:8px; }
    .envelope { margin-top:7px; }
    .envelope label { padding:5px 8px; border:1px solid #10181c; border-radius:4px; background:#17282d; }
    .envelope label strong { font:600 12px ui-monospace,monospace; }
    .envelope input { min-height:22px; cursor:ew-resize; }
    .travel { height:7px; position:relative; margin:6px 3px 2px; background:#273b41; border-radius:2px; }
    .travel span { position:absolute; height:100%; background:#32736d; }
    .travel i { position:absolute; width:2px; background:#dae3ef; height:11px; top:-2px; }
    .travel i:last-child { width:5px; background:#ffc367; border-radius:2px; margin-left:-2px; }
    figure { flex:1 1 132px; display:grid; gap:2px; min-width:0; margin:0 0 6px; padding:5px 7px; }
    signal-plot { --plot-size:68px; }
    figcaption { display:flex; justify-content:space-between; font-size:10px; text-transform:uppercase; }
    .readout {
      background:repeating-linear-gradient(transparent 0 2px,#0002 2px 3px),linear-gradient(#102e34,#0c1a20);
      color:#a6fff1;
      border:1px solid #050b10;
      padding:8px 9px;
      border-radius:5px;
      box-shadow:inset 0 2px 5px #0009,0 1px #ffffff24;
      font:600 12px/1.5 ui-monospace,monospace;
      overflow-wrap:anywhere;
    }
  `]
  constructor() {
    super()
    new VisibleMeter(this, 100, () => this.active && !!this.chain && ((!this.inline && !this.base.chainFollowers[this.param]?.enabled) || !!this.value.range))
  }
  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-chain', (chain: Sidechain) => { this.chain = chain })
    if (!this.inline) emit(this, 'read-destination', (read: (key: Parameter) => number) => { this.readLive = read })
  }
  async focusAmount() {
    await this.updateComplete
    const target = this.renderRoot.querySelector<HTMLElement>('route-amount') ??
      this.renderRoot.querySelector<HTMLElement>('button,route-sources')
    if (target instanceof LitElement) await target.updateComplete
    if (!target?.isConnected) return
    if (target.localName === 'route-sources') target.shadowRoot?.querySelector<HTMLButtonElement>('button[aria-pressed=true]')?.focus({ preventScroll: true })
    else target.focus({ preventScroll: true })
  }
  private change(delta: Partial<SidechainValue>) {
    this.dispatchEvent(new CustomEvent('sc-edit', { detail: { ...this.value, ...delta } }))
  }
  private travel(quiet: number, peak: number, live: number) {
    const [, min, max] = controls[this.param]
    const position = (value: number) => 100 * (logarithmicDial(this.param)
      ? Math.log(value/min) / Math.log(max/min) : (value-min)/(max-min))
    const a = position(quiet), b = position(peak)
    return html`<div class="travel" aria-hidden="true" data-tip="White mark is the base. Gold follows the live value. The band shows this route alone.">
      <span style=${'left:' + Math.min(a,b) + '%;width:' + Math.abs(a-b) + '%'}></span>
      <i style=${'left:' + position(this.base[this.param]) + '%'}></i>
      <i style=${'left:' + position(live) + '%'}></i>
    </div>`
  }
  private envelope(lane: number) {
    if (scoreSource(lane)) return html`<small>Timing follows the pattern.</small>`
    const scene = sensorIndex(lane) >= 0
    const keys: Parameter[] = scene ? isTrigger(lane)
      ? ['sceneThreshold','sceneCooldown','sceneDecay'] : ['sceneAttack','sceneRelease']
      : ['chainAttack','chainHold','chainRelease','chainAdsr',...(this.base.chainAdsr
        ? ['chainThreshold','chainDecay','chainSustain'] as const : [])]
    return html`<details><summary>Envelope · shared ${scene ? 'scene & picture' : 'input'}</summary>
      <small>Changes affect all ${scene ? isTrigger(lane) ? 'scene and picture triggers' : 'scene and picture levels' : 'input readings'}.</small>
      <div class="envelope">${keys.map(key => {
        const [name,min,max,step] = controls[key]
        return html`<label><span>${name.replace(/^Follower /, '').replace(/^./, s => s.toUpperCase())} <strong>${display(key,this.base[key])}</strong></span>
          <input type="range" aria-label=${name} min=${min} max=${max} step=${step} .value=${String(this.base[key])}
            @input=${(e: Event) => emit(this,'tune',{ [key]: (e.currentTarget as HTMLInputElement).valueAsNumber })}>
        </label>`
      })}</div></details>`
  }
  protected override render() {
    const { param: key, label, base, chain } = this
    const { lane, amount, range } = this.value
    const readingName = signalName(lane,chain?.mode)
    const source = this.focused
      ? html`<span class="assignment">${readingName}<span>→</span><strong>${label}</strong></span>` : readingName
    const depth = depthFor(base,lane)
    const project = projectRoute(base,key,lane,amount,range)
    const quiet = project(0), peak = project(1)
    const { input, level } = reading(chain,lane,base)
    const following = base.chainFollowers[key]?.enabled
    const response = following ? followerReading(base, key) : undefined
    const live = following ? undefined : this.readLive?.(key)
    const linked = children(base,key)
    const moved = isPictureLane(lane) ? linked.filter(pictureTarget) : linked
    const canChange = !this.inputOnly || !!chain?.mode
    const saved = base.chainLanes[key] || range || base.routeAmounts[key]?.[16] !== undefined
    return html`${this.active ? html`<div class="source-info"><b>${source}</b>
      ${canChange ? html`<button class="route-key" aria-expanded=${!!this.changing} @click=${() => { this.changing = !this.changing }}>Change source</button>` : nothing}</div>`
      : html`<b>No sidechain attached</b>
        ${saved && (lane >= 4 || chain?.mode) ? html`<button class="route-key" @click=${() => this.change({})}>Reconnect ${source} · ${Math.round(amount*100)}%</button>` : nothing}
        <small>Choose a response, then click a reading to connect it to ${label}.</small>`}
      ${!this.active || (canChange && this.changing) ? html`<route-sources .inputOnly=${this.inputOnly} .mode=${chain?.mode} .destination=${key}
        .lane=${this.active ? lane : undefined} @lane-change=${(e: CustomEvent<ChainLane | 0>) => {
          this.changing = false
          this.change(newConnection(base,key,e.detail))
          void this.updateComplete.then(() => this.focusAmount())
        }}></route-sources>` : nothing}
      ${this.active ? html`
        ${this.inline ? nothing : html`<route-amount .label=${'Sidechain amount · ' + label} .amount=${amount}
          @edit-amount=${(e: CustomEvent<number>) => this.change({ amount: e.detail })}></route-amount>`}
        ${depth === 100 || !depth ? nothing : html`<small>Shared depth ${depth}%</small>`}
        ${!scoreSource(lane) && sensorIndex(lane) < 0 && !chain?.mode ? html`<small>Input disconnected. Connect a source to resume this mapping.</small>` : nothing}
        ${quiet === peak ? html`<small>${!depth ? 'Shared depth is zero.' : !amount ? 'Amount is zero.' : 'No travel. Reverse the amount or widen the range.'}</small>` : nothing}
        ${moved.length ? html`<small>${key === base.octopus.source ? 'Octopus' : 'Macro'} moves ${moved.map(k => targetLabel(base,k)).join(', ')}.</small>` : nothing}
        <route-follower .param=${key} .base=${base} .label=${label} .source=${readingName} .range=${range}>
          ${this.inline || following ? nothing : html`<div slot="readout" class="readout">
            ${this.focused ? nothing : html`${scoreSource(lane) ? 'Pattern' : 'Reading ' + measured(input) + ' → ' + (isTrigger(lane) ? 'Trigger' : 'Envelope')} ${measured(level)}<br>`}
            Base ${display(key,base[key])}${live === undefined ? '' : ' → Live ' + display(key,live)}
            ${live === undefined ? nothing : this.travel(quiet,peak,live)}
          </div>`}
          ${following || this.focused ? nothing : html`<output slot="readout">Quiet ${display(key,quiet)} → peak ${display(key,peak)}</output>`}
          <route-range mic .param=${key} .range=${range} .depth=${depth}
            .level=${following && level !== undefined ? response?.level : level} .source=${readingName} .following=${!!following}
            @edit-range=${(e: CustomEvent<RouteRange | null>) => this.change({ range: e.detail ?? undefined })}>
              ${range && !following ? guard([key, label, base[key], amount, depth, range.min, range.max, range.scale, range.curve, range.sourceMin, range.sourceMax], () => {
                const [, min, max] = controls[key]
                const position = logarithmicDial(key)
                  ? (x: number) => Math.log(project(x) / min) / Math.log(max / min)
                  : (x: number) => (project(x) - min) / (max - min)
                return html`<figure class="lcd">
                  <signal-plot .response=${position} label=${`${label} from quiet ${display(key, quiet)} to peak ${display(key, peak)}`}></signal-plot>
                  <figcaption><span>Quiet</span><span>Peak</span></figcaption>
                </figure>`
              }) : nothing}
          </route-range>
        </route-follower>
        ${range && !following ? html`<small>${Math.abs(amount) < 1 ? 'Use ±100% amount for full travel. ' : ''}Silence can hold an endpoint.</small>` : nothing}
        ${this.envelope(lane)}
      ` : nothing}`
  }
}
customElements.define('sidechain-fields', SidechainFields)
