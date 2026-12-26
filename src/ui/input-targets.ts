import { instrumentFor, instruments } from './instrument-catalog'
import { ownerIcon } from './app-activity'
import { html, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { editRoute, setConnection, sidechainConnection } from '../sim/routing'
import { slideHolds, slideIdles } from '../sim/rock-slide'
import { scoreSource, sensorIndex, isTrigger } from '../sim/scene-signals'
import { controls, type ChainLane, type Parameter, type Settings } from '../sim/settings'
import type { Sidechain } from '../sim/sidechain'
import { emit, SettingsPanel } from './fields'
import { quietReason } from './sensor-layout'
import './control-path'
import { measured, reading, type SidechainValue } from './sidechain-fields'
import { depthFor, display, newConnection, predict, routeKeys, signalName, targetLabel } from './input-routing'
import styles from './styles/input-tools.css'
import panel from './styles/route-panel.css'
import routes from './styles/input-targets.css'

export class InputTargets extends SettingsPanel {
  static override properties = {
    chain: { attribute: false }, version: { type: Number }, base: { attribute: false }, paused: { type: Boolean },
    origin: { type: Number }, initial: { type: Number }, playing: { type: Boolean }, selected: { state: true }, expanded: { state: true },
  }
  static override styles = [...super.styles, styles, panel, routes]
  declare initial?: ChainLane | 0
  declare origin?: ChainLane | 0
  declare chain: Sidechain
  declare version: number
  declare base: Settings
  declare paused: boolean
  declare playing: boolean
  declare private selected?: ChainLane | 0
  declare private expanded: Parameter | undefined

  private connection(key: Parameter) { return sidechainConnection(this.base, key) }
  private connected(key: Parameter) { return !!((this.base.routes[key] ?? 0) & 16) }
  private get lane() { return this.origin ?? this.selected ?? this.initial ?? 0 }
  get editing() { return !!this.expanded }
  private focusRow(key?: Parameter) {
    const el = this.renderRoot.querySelector<HTMLElement>(key && this.connected(key) ? '[data-edit="' + key + '"]' : '#add')
    el?.focus({preventScroll:true})
    el?.scrollIntoView({block:'nearest'})
  }
  async open(key: Parameter) {
    if (!this.connected(key)) return
    this.expanded = key
    await this.updateComplete
    this.focusRow(key)
    this.renderRoot.querySelector('sidechain-fields')?.scrollIntoView({block:'nearest'})
  }
  async back(key = this.expanded) {
    this.expanded = undefined
    await this.updateComplete
    this.focusRow(key)
  }
  private commit(name: string, patch: Partial<Settings>) { emit(this,'input-edit',{ name,patch }) }
  private write(key: Parameter, {amount,range,lane}: SidechainValue) {
    const patch = editRoute(this.base,{ key, bit:16, amount, lane, range:range ?? null })
    this.commit((this.connected(key) ? 'Edit ' : 'Add ') + targetLabel(this.base,key),patch)
  }
  private arm() {
    const lane = this.lane
    emit(this,'map-sidechain',{
      lane, name:signalName(lane,this.chain?.mode),
      connect:(key:Parameter) => {
        this.write(key,newConnection(this.base,key,lane))
        this.expanded = key
      },
    })
  }
  private unmap(key: Parameter) {
    const keys = routeKeys(this.base), i = keys.indexOf(key)
    this.commit('Remove ' + targetLabel(this.base,key),setConnection(this.base,key,16,false))
    void this.back(keys[i+1] ?? keys[i-1])
  }
  private status(key: Parameter) {
    const { lane, amount, range } = this.connection(key)
    const score = scoreSource(lane), scene = sensorIndex(lane) >= 0
    if (this.paused) return 'Paused'
    if (slideHolds(key, this.base)) return 'Width held by the rock'
    if (slideIdles(key, this.base)) return 'The rock leads the water'
    if (!score && !scene && !this.chain?.mode) return range ? 'Waiting · range can hold endpoint' : 'Waiting for input'
    if (!amount) return 'Amount zero'
    if (!depthFor(this.settings, lane)) return 'Depth zero'
    if (!scene && !score && this.chain?.suspended) return 'Input suspended'
    if (this.chain?.mode === 'Water' && !this.settings.senseFalls && (lane === 1 || lane === 3)) return 'Impacts only'
    if (scene) {
      const sensor = this.chain?.sensorReading(sensorIndex(lane))
      const reason = quietReason(lane, this.settings)
      if (reason && !sensor?.input && !sensor?.trigger && !(sensor && sensor.level > 0.001)) return reason
    }
    if (key.startsWith('audio') && !this.playing) return 'Playback off'
    const { quiet, peak } = predict(this.base, key, lane, amount, range)
    if (quiet === peak) return 'No travel'
    const [, low, high] = controls[key]
    const live = this.settings[key]
    if (live <= low || live >= high) return 'At limit'
    return ''
  }
  private row(key: Parameter) {
    const route = this.connection(key)
    const { lane, amount, range } = route
    const label = targetLabel(this.base,key)
    const status = this.status(key)
    const app = instrumentFor(key,this.base)
    const owner = app ? instruments[app].title : ''
    const open = this.expanded === key
    const { input, level } = reading(this.chain,lane,this.base)
    const trigger = isTrigger(lane)
    const read = scoreSource(lane) ? 'Pattern' : measured(input) + ' → ' + (trigger ? 'Pulse' : 'Env')
    return html`<div class="connection" ?data-trigger=${trigger} ?data-open=${open}>
      <div class="source">
        <b>${signalName(lane,this.chain?.mode)}</b>
        <small>${read} ${measured(level)}</small>
        ${level === undefined ? nothing : html`<meter min="0" max="1" .value=${level} aria-label="Envelope level"></meter>`}
      </div>
      <route-amount compact .label=${'Sidechain amount · ' + label} .amount=${amount}
        @edit-amount=${(e: CustomEvent<number>) => this.write(key,{ ...this.connection(key), amount:e.detail })}></route-amount>
      <button class="destination" data-edit=${key} aria-label=${'Edit ' + label + ' connection'}
        aria-expanded=${open} aria-description="Show source, envelope and range here."
        @click=${() => open ? this.back() : this.open(key)}>
        <b>${ownerIcon(key)}${owner && !label.startsWith(owner) ? owner + ' · ' : ''}${label} ${open ? '▴' : '▾'}</b>
        <small>${display(key,this.base[key])} → ${display(key,this.settings[key])}
          ${range ? ' · Range ' + range.min + '–' + range.max : ''}${status ? ' · ' + status : ''}</small>
      </button>
      <button class="remove route-key" aria-label=${'Remove ' + label + ' connection'} @click=${() => this.unmap(key)}>×</button>
      ${open ? html`<div class="edit">
        <sidechain-fields active inline .label=${label} .base=${this.base} .param=${key} .value=${route}
          @sc-edit=${(e: CustomEvent<SidechainValue>) => this.write(key,e.detail)}></sidechain-fields>
        <control-path link .field=${key}></control-path>
      </div>` : nothing}
    </div>`
  }
  protected override render() {
    const keys = routeKeys(this.base)
    const name = signalName(this.lane,this.chain?.mode)
    const { level } = reading(this.chain,this.lane,this.base)
    const waiting = !this.chain?.mode && this.lane < 4
    return html`<div class="route-panel matrix-case">
      ${this.origin === undefined ? html`<route-sources .lane=${this.lane} .mode=${this.chain?.mode}
        @lane-change=${(e:CustomEvent<ChainLane | 0>) => {
          this.selected = e.detail
          emit(this,'select-signal',e.detail)
        }}></route-sources>` : nothing}
      <div class="matrix-head">
        <strong>${name}</strong>
        <small>${waiting ? 'Waiting for input' : measured(level)}</small>
        <button id="add" class="primary route-key" aria-label=${'Map ' + name}
          aria-description="Then click a dial or slider in any app. Escape cancels." @click=${this.arm}>Map</button>
      </div>
      ${keys.length ? html`<div class="headings" aria-hidden="true">
        <span>Source → Env</span><span>Amount</span><span>Dial · Base → Live</span></div>
        <div class="connections" role="group" aria-label="Sidechain mappings">
          ${repeat(keys, key => key, key => this.row(key))}
        </div>` : html`<small>No mappings. Press Map, then click a dial or slider in any app.</small>`}
    </div>`
  }
}
customElements.define('input-targets', InputTargets)
