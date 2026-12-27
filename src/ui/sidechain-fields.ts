import { guard } from 'lit/directives/guard.js'
import lcd from './styles/route-display.css'
import { css, html, LitElement, nothing } from 'lit'
import { logarithmicDial } from '../sim/dials'
import { controls, type ChainLane, type Parameter, type RouteRange, type Settings } from '../sim/settings'
import { envelopeLevel } from '../sim/modulation'
import { envelopeScreen } from './lfo-scope'
import { envelopeOutputs, envelopeSource, isPictureLane, isTrigger, pictureTarget, scoreSource, sensorIndex } from '../sim/scene-signals'
import type { Sidechain } from '../sim/sidechain'
import { children, depthFor, display, newConnection, projectRoute, signalName, targetLabel } from './input-routing'
import { foundation } from './foundation'
import { emit } from './events'
import { VisibleMeter } from './visible-meter'
import panel from './styles/route-panel.css'
import { quickSource } from './quick-source'
import './route-amount'
import './route-sources'
import './route-range'
import './signal-plot'

export type SidechainValue = { lane: ChainLane | 0; amount: number; range: RouteRange | undefined }

export function reading(chain: Sidechain | undefined, lane: number, base: Settings) {
  const envelope = envelopeSource(lane)
  if (envelope) return { input:undefined, level:envelopeLevel(base,envelope,chain?.readSignalTime?.() ?? base.lfoClock.time) }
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
    param: {}, label: {}, base: { attribute: false }, value: { attribute: false }, inline: { type: Boolean },
    shortcut: { type: Boolean }, active: { type: Boolean }, inputOnly: { type: Boolean }, changing: { state: true },
  }
  declare param: Parameter
  declare label: string
  declare base: Settings
  declare value: SidechainValue
  declare shortcut: boolean
  declare active: boolean
  declare inline: boolean
  declare inputOnly: boolean
  declare private changing: boolean
  private chain?: Sidechain
  private readLive?: (key: Parameter) => number
  static override styles = [...foundation, panel, lcd, css`
    :host { display:grid; gap:7px; min-width:0; color:inherit; font:inherit; }
    .source-info { display:flex; gap:6px; align-items:center; justify-content:space-between; flex-wrap:wrap; }
    quick-source { flex:1; min-width:86px; }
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
    .outputs, .gates { margin-top:7px; display:flex; align-items:center; gap:5px; }
    .outputs button.route-key, .gates button.route-key { flex:1; padding-inline:3px; min-width:0; }
    .outputs button.route-key[aria-pressed=true], .gates button.route-key[aria-pressed=true] { background:#82e2d5; color:#102427; }
    .source-info .outputs { margin-top:0; flex:1 0 145px; }
    .direct { display:grid; gap:5px; }
    .direct .envelope-screen, .direct .envelope, .direct .gates { margin:0; }
    .direct .envelope label { padding-block:3px; }
    .outputs b { font:700 11px ui-monospace,monospace; letter-spacing:.06em; }
    .envelope-screen {
      background:#0a1a22; border-radius:4px; padding:6px; display:flex; align-items:center;
      color:#87e7d9; gap:8px; margin:8px 0; font:600 11px/1.5 ui-monospace,monospace;
    }
    .envelope-screen svg { min-width:0; height:48px; flex:1; }
    .envelope-screen div { flex:none; text-align:right; }
    .trace { fill:none; stroke:currentColor; stroke-width:1.5; vector-effect:non-scaling-stroke; }
    .ticks { stroke:#ffd087; stroke-dasharray:2 2; }
    .envelope-screen circle { fill:#ffd087; }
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
    new VisibleMeter(this, 100, () => this.active && !this.inline && !!this.chain)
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
  private outputs(lane: number) {
    if (!this.inline || this.inputOnly) return nothing
    return html`<div class="outputs"><b>ADSR</b>${envelopeOutputs.map(({id,channel}) => html`
      <button class="route-key" aria-label=${'Use ADSR ' + channel} aria-pressed=${lane === id}
        @click=${() => {
          if (lane !== id) this.change(newConnection(this.base,this.param,id))
        }}>${channel}</button>`)}</div>`
  }
  private envelope(lane: number) {
    const id = envelopeSource(lane)
    if (id) {
      const s = this.base
      const now = () => this.chain?.readSignalTime?.() ?? s.lfoClock.time
      const loop = `loop${id}` as const
      const editor = html`<div class="direct">
        <small>Timing and retrigger shared with LFO ${id}</small>
        ${envelopeScreen(s,id,now(),matchMedia('(prefers-reduced-motion: reduce)').matches,true)}
        ${this.stages([`attack${id}`,`decay${id}`,`sustain${id}`,`hold${id}`,`release${id}`])}
        <div class="gates">
          <button class="route-key" aria-pressed=${s[loop]} @click=${() => emit(this,'tune',{ [loop]:!s[loop] })}>Loop</button>
          <button class="route-key" @click=${() => {
            const triggers = s.lfoClock.triggers.slice()
            triggers[envelopeOutputs.findIndex(o => o.channel === id)] = now()
            emit(this,'tune',{ lfoClock:{ ...s.lfoClock,triggers } })
          }}>Retrigger</button>
        </div></div>`
      return this.inline ? editor : html`<details><summary>Envelope · ADSR ${id}</summary>${editor}</details>`
    }
    if (scoreSource(lane)) return this.inline
      ? html`<details><summary>Envelope · pattern timing</summary>${this.outputs(lane)}</details>`
      : html`<small>Timing follows the pattern.</small>`
    const scene = sensorIndex(lane) >= 0
    const keys: Parameter[] = scene ? isTrigger(lane)
      ? ['sceneThreshold','sceneCooldown','sceneDecay'] : ['sceneAttack','sceneRelease']
      : ['chainAttack','chainHold','chainRelease','chainAdsr',...(this.base.chainAdsr
        ? ['chainThreshold','chainDecay','chainSustain'] as const : [])]
    return html`<details><summary>Envelope · ${scene ? 'scene and picture' : 'input'} timing</summary>
      <small>Changes affect all ${scene ? isTrigger(lane) ? 'scene and picture triggers' : 'scene and picture levels' : 'input readings'}.</small>
      ${this.stages(keys)}
      ${this.outputs(lane)}</details>`
  }
  private stages(keys: Parameter[]) {
    return html`<div class="envelope">${keys.map(key => {
        const [name,min,max,step] = controls[key]
        return html`<label><span>${name.replace(/^Follower /, '').replace(/^./, s => s.toUpperCase())} <strong>${display(key,this.base[key])}</strong></span>
          <input type="range" aria-label=${name} min=${min} max=${max} step=${step} .value=${String(this.base[key])}
            @input=${(e: Event) => emit(this,'tune',{ [key]: (e.currentTarget as HTMLInputElement).valueAsNumber })}>
        </label>`
      })}</div>`
  }
  protected override render() {
    const { param: key, label, base, chain } = this
    const { lane, amount, range } = this.value
    const source = signalName(lane,chain?.mode)
    const depth = depthFor(base,lane)
    const project = projectRoute(base,key,lane,amount,range)
    const quiet = project(0), peak = project(1)
    const { input, level } = reading(chain,lane,base)
    const live = this.readLive?.(key)
    const linked = children(base,key)
    const moved = isPictureLane(lane) ? linked.filter(pictureTarget) : linked
    const canChange = !this.inputOnly || !!chain?.mode
    const saved = base.chainLanes[key] || range || base.routeAmounts[key]?.[16] !== undefined
    return html`${this.active ? html`<div class="source-info">${this.inline && envelopeSource(lane)
      ? this.outputs(lane) : this.shortcut ? quickSource(key,label,base) : html`<b>${source}</b>`}
      ${canChange ? html`<button class="route-key" aria-expanded=${!!this.changing} @click=${() => { this.changing = !this.changing }}>Change source</button>` : nothing}</div>`
      : html`<div class="source-info"><b>No sidechain attached</b>${this.shortcut ? quickSource(key,label,base) : nothing}</div>
        ${saved && (lane >= 4 || chain?.mode) ? html`<button class="route-key" @click=${() => this.change({})}>Reconnect ${source} · ${Math.round(amount*100)}%</button>` : nothing}
        <small>Choose a response, then click a reading to connect it to ${label}.</small>`}
      ${!this.active || (canChange && this.changing) ? html`<route-sources .inputOnly=${this.inputOnly} .mode=${chain?.mode} .destination=${key}
        .lane=${this.active ? lane : undefined} @lane-change=${(e: CustomEvent<ChainLane | 0>) => {
          this.changing = false
          this.change(newConnection(base,key,e.detail))
          void this.updateComplete.then(() => this.focusAmount())
        }}></route-sources>` : nothing}
      ${this.active ? html`
        ${this.inline ? nothing : html`<div class="readout">
          ${envelopeSource(lane) ? 'Envelope' : scoreSource(lane) ? 'Pattern' : 'Reading ' + measured(input) + ' → ' + (isTrigger(lane) ? 'Trigger' : 'Envelope')} ${measured(level)}
          <br>Base ${display(key,base[key])}${live === undefined ? '' : ' → Live ' + display(key,live)}
          ${live === undefined ? nothing : this.travel(quiet,peak,live)}
        </div>
        <route-amount .label=${'Sidechain amount · ' + label} .amount=${amount}
          @edit-amount=${(e: CustomEvent<number>) => this.change({ amount: e.detail })}></route-amount>`}
        <output>Quiet ${display(key,quiet)} → peak ${display(key,peak)}</output>
        ${depth === 100 || !depth ? nothing : html`<small>Shared depth ${depth}%</small>`}
        ${!envelopeSource(lane) && !scoreSource(lane) && sensorIndex(lane) < 0 && !chain?.mode ? html`<small>Input disconnected. Connect a source to resume this mapping.</small>` : nothing}
        ${quiet === peak ? html`<small>${!depth ? 'Shared depth is zero.' : !amount ? 'Amount is zero.' : 'No travel. Reverse the amount or widen the range.'}</small>` : nothing}
        ${moved.length ? html`<small>${key === base.octopus.source ? 'Octopus' : 'Macro'} moves ${moved.map(k => targetLabel(base,k)).join(', ')}.</small>` : nothing}
        ${this.envelope(lane)}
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
        </route-range>
        ${range ? html`<small>Silence can hold an endpoint.</small>` : nothing}
      ` : nothing}`
  }
}
customElements.define('sidechain-fields', SidechainFields)
