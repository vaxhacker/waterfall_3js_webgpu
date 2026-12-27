import { css, html, LitElement } from 'lit'
import { drumLanes } from '../sim/break-score'
import { assignable } from '../sim/destinations'
import { grainLanes } from '../sim/grain-score'
import { slideHolds, slideIdles } from '../sim/rock-slide'
import { editRoute, setConnection } from '../sim/routing'
import { isPictureLane, pictureTarget, sceneSensors } from '../sim/scene-signals'
import type { ChainLane, Parameter, Settings } from '../sim/settings'
import type { Sidechain } from '../sim/sidechain'
import { controlAvailable } from './concealed'
import { ControlScene } from './control-scene'
import { emit, sidechainBankReady } from './events'
import { newConnection, percent, signalName } from './input-routing'
import { RoutePicker, type RouteChoice } from './route-picker'

/** A shortcut for one known destination. Only Sens0R and Input own Map. */
class QuickSource extends LitElement {
  static override properties = { param:{}, label:{}, lane:{attribute:false}, amount:{type:Number} }
  declare param: Parameter
  declare label: string
  declare lane?: ChainLane | 0
  declare amount: number
  private chain?: Sidechain
  static override styles = css`
    :host { display:block; min-width:0; }
    button {
      display:flex; align-items:center; gap:4px; justify-content:space-between;
      cursor:pointer; width:100%; min-height:23px; padding:2px 6px;
      border:1px solid #78969166; background:#102325; border-radius:5px;
      font:600 11px/1.2 Arial,sans-serif; color:#c0d3d5;
    }
    span { overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
    button[data-on] { color:#ffc0d3; border-color:#d7799877; background:#39222e; }
    button:is(:hover,:focus-visible,[aria-expanded=true]) { box-shadow:inset 0 0 0 1px currentColor; }
    svg { flex:none; width:10px; stroke:currentColor; stroke-width:1.5; fill:none; }
    @media(pointer:coarse) { button { min-height:34px; font-size:12px; } }
  `
  private refresh = () => this.requestUpdate()
  override connectedCallback() {
    super.connectedCallback()
    emit(this,'get-chain',(chain: Sidechain) => { this.chain = chain })
    this.chain?.addEventListener('status',this.refresh)
    this.refresh()
  }
  override disconnectedCallback() {
    this.chain?.removeEventListener('status',this.refresh)
    delete this.chain
    super.disconnectedCallback()
  }
  private show(event: Event) {
    if (!sidechainBankReady(this)) return
    const { param:key, chain, lane:current } = this
    const base = chain?.base?.()
    if (!chain || !base || !assignable(key) || slideHolds(key,base) || slideIdles(key,base)) return
    const { mode, identity } = chain
    const scene = ControlScene.find(this), visit = scene?.current
    const valid = () => scene?.current === visit && this.param === key && chain.base?.() === base &&
      controlAvailable(this) && sidechainBankReady(this)
    const commit = (patch: Partial<Settings>) => {
      if (valid()) emit(this,'tune',patch)
    }
    const choices: RouteChoice[] = []
    const add = (group: string, lane: ChainLane | 0) => {
      const label = signalName(lane,mode), connected = current === lane
      choices.push({ group, label, connected, value:connected ? '✓ ' + percent(this.amount) : '',
        choose:() => {
          if (connected || (lane < 4 && (identity !== chain.identity || mode !== chain.mode))) return
          const { amount,range } = newConnection(base,key,lane)
          commit(editRoute(base,{ key,bit:16,lane,amount,range:range ?? null }))
        },
      })
    }
    if (mode) for (const lane of [0,1,2,3] as const) add('Input',lane)
    for (const sensor of sceneSensors) if (!isPictureLane(sensor.level)) add('Waterfall',sensor.level)
    for (const {id} of [...drumLanes,...grainLanes]) add('Drums & grains',id)
    for (const sensor of sceneSensors) if (!isPictureLane(sensor.level)) add('Triggers',sensor.trigger)
    if (pictureTarget(key)) for (const sensor of sceneSensors) if (isPictureLane(sensor.level)) {
      add('Synesthesia',sensor.level)
      add('Synesthesia',sensor.trigger)
    }
    RoutePicker.show(event.currentTarget as HTMLElement,{
      title:'Source → ' + this.label, prompt:'Search sources',
      choices:query => {
        const words = query.toLowerCase().split(/\s+/)
        return choices.filter(row => words.every(word => (row.group+' '+row.label).toLowerCase().includes(word)))
      },
      disconnect:current === undefined ? undefined : () => commit(setConnection(base,key,16,false)),
      drill:() => {
        if (valid()) emit(this,'open-input',current === undefined ? {} : {target:key})
      },
    })
  }
  protected override render() {
    const { lane,label } = this
    const name = lane === undefined ? 'Source' : signalName(lane,this.chain?.mode)
    const detail = lane === undefined ? label : name + ' · ' + percent(this.amount)
    return html`<button type="button" aria-label=${'Source · ' + label} aria-description=${detail}
      title=${detail} ?data-on=${lane !== undefined} aria-haspopup="listbox" aria-expanded="false" @click=${this.show}>
      <span>${name}</span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1 4l5 5 5-5"/></svg>
    </button>`
  }
}
customElements.define('quick-source',QuickSource)

export function quickSource(param: Parameter, label: string, s: Settings) {
  const active = (s.routes[param] ?? 0) & 16
  return html`<quick-source .param=${param} .label=${label} .lane=${active ? s.chainLanes[param] ?? 0 : undefined}
    .amount=${s.routeAmounts[param]?.[16] ?? 1}></quick-source>`
}
