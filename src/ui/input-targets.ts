import { instrumentFor, instruments } from './instrument-catalog'
import { ownerIcon } from './app-activity'
import { html, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { editRoute, setConnection, sidechainConnection } from '../sim/routing'
import { slideHolds, slideIdles } from '../sim/rock-slide'
import { envelopeSource, type EnvelopeLane, firstSceneLane, scoreSource, sensorIndex, isTrigger } from '../sim/scene-signals'
import { controls, type ChainLane, type Parameter, type Settings } from '../sim/settings'
import type { MappingSource } from './click-mapping'
import type { Sidechain } from '../sim/sidechain'
import { emit, SettingsPanel } from './fields'
import { VisibleMeter } from './visible-meter'
import { quietReason } from './sensor-layout'
import './control-path'
import { sidechainBankReady } from './events'
import { destinations, unavailable } from './mapping-destinations'
import { RoutePicker } from './route-picker'
import { measured, reading, type SidechainValue } from './sidechain-fields'
import { depthFor, display, newConnection, predict, routeKeys, signalName, targetLabel } from './input-routing'
import styles from './styles/input-tools.css'
import panel from './styles/route-panel.css'
import routes from './styles/input-targets.css'

export class InputTargets extends SettingsPanel {
  static override properties = {
    owner: { attribute:false }, chain: { attribute: false }, version: { type: Number }, base: { attribute: false }, paused: { type: Boolean },
    savedOnly: { type:Boolean }, choosing: { state:true }, inputOnly: { type:Boolean, attribute:'input-only' },
    origin: { type: Number }, initial: { type: Number }, playing: { type: Boolean }, selected: { state: true }, expanded: { state: true },
  }
  static override styles = [...super.styles, styles, panel, routes]
  declare private choosing?: boolean
  declare inputOnly: boolean
  declare savedOnly: boolean
  declare initial?: ChainLane | 0
  declare origin?: ChainLane | 0
  declare owner?: object
  declare chain: Sidechain
  declare version: number
  declare base: Settings
  declare paused: boolean
  declare playing: boolean
  declare private selected?: ChainLane | 0
  declare private expanded: Parameter | undefined

  private shownLevel = 0
  private cancelMapping?: (() => void) | undefined
  private aim = ''

  // A quiet scene can have no mapped controls yet. Its first reading
  // still changes even though the base settings keep the same identity.
  constructor() {
    super()
    new VisibleMeter(this, 100, () => !!this.chain && !this.paused && !this.savedOnly &&
      (!this.inputOnly || !!this.chain.mode), () => {
      const { level } = reading(this.chain, this.lane, this.base)
      if (Math.round((level ?? -1) * 100) !== this.shownLevel) this.requestUpdate()
    })
  }

  private connection(key: Parameter) { return sidechainConnection(this.base, key) }
  private connected(key: Parameter) { return !!((this.base.routes[key] ?? 0) & 16) }
  private get lane() {
    const lane = this.origin ?? this.selected ?? this.initial ?? 0
    // The external input can disappear while Sens0R is open. Only the
    // pending choice falls back. Stored connections retain their source.
    return !this.inputOnly && !this.chain?.mode && lane < firstSceneLane ? this.initial ?? 4 : lane
  }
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
    if (!envelopeSource(this.connection(key).lane))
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
  private inputGuard() {
    const mode = this.chain.mode
    const source = this.chain.identity
    return () => this.chain.mode === mode && this.chain.identity === source
  }
  private browse(event: Event) {
    const lane = this.lane, owner = this.owner
    const guard = this.inputGuard()
    RoutePicker.show(event.currentTarget as HTMLElement,{
      title:signalName(lane,this.chain.mode) + ' → Destination', prompt:'Search settings or apps', filter:true,
      ...destinations(this.base,lane,this.chain.mode,key => {
        if (this.savedOnly || owner !== this.owner || lane !== this.lane || !sidechainBankReady(this) ||
          (lane < firstSceneLane && (!guard() || !this.chain.mode)) || unavailable(this.base,key,lane)) return false
        this.cancelMapping?.()
        this.choosing = false
        if (!this.connected(key) || this.connection(key).lane !== lane) this.write(key,newConnection(this.base,key,lane))
        // Wait for the authored patch to return through the app and studio.
        requestAnimationFrame(() => {
          if (this.isConnected && owner === this.owner && this.connection(key).lane === lane) void this.open(key)
        })
        return true
      }),
    })
  }
  async prepareEnvelope(lane: EnvelopeLane) {
    this.selected = lane
    this.choosing = false
    emit(this,'select-signal',lane)
    await this.updateComplete
    this.focusRow()
  }
  private arm() {
    if (this.cancelMapping) return this.cancelMapping()
    const lane = this.lane
    if (lane < firstSceneLane && !this.chain?.mode) return
    this.choosing = false
    emit<MappingSource>(this,'map-sidechain',{
      feedback: (cancel, target = '') => {
        this.cancelMapping = cancel
        this.aim = target
        this.requestUpdate()
      },
      lane, name:signalName(lane,this.chain?.mode),
      valid: lane < firstSceneLane ? this.inputGuard() : undefined,
      connect:(key:Parameter) => {
        this.write(key,newConnection(this.base,key,lane))
        this.expanded = key
      },
    })
  }
  // Disconnecting keeps saved input routes. A scene, picture or sequencer
  // route belongs in the full matrix, even when it drives the same dial.
  private keys() {
    const keys = routeKeys(this.base)
    return this.inputOnly ? keys.filter(key => (this.base.chainLanes[key] ?? 0) < firstSceneLane) : keys
  }
  private unmap(key: Parameter) {
    const keys = this.keys(), i = keys.indexOf(key)
    this.commit('Remove ' + targetLabel(this.base,key),setConnection(this.base,key,16,false))
    void this.back(keys[i+1] ?? keys[i-1])
  }
  private status(key: Parameter) {
    const { lane, amount, range } = this.connection(key)
    const internal = scoreSource(lane) || envelopeSource(lane), scene = sensorIndex(lane) >= 0
    if (this.paused) return 'Paused'
    if (slideHolds(key, this.base)) return 'Width held by the rock'
    if (slideIdles(key, this.base)) return 'The rock leads the water'
    if (!internal && !scene && !this.chain?.mode) return range ? 'Waiting for input · range can hold a limit' : 'Input disconnected'
    if (!amount) return 'Amount zero'
    if (!depthFor(this.settings, lane)) return 'Depth zero'
    if (!scene && !internal && this.chain?.suspended) return 'Input suspended'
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
    const showOwner = owner && !label.startsWith(owner)
    const read = envelopeSource(lane) ? 'Envelope ' + measured(level)
      : scoreSource(lane) ? level === undefined ? 'Follows pattern' : 'Pattern ' + measured(level)
      : measured(input) + ' → ' + (trigger ? 'Pulse ' : 'Envelope ') + measured(level)
    const base = display(key,this.base[key]), live = display(key,this.settings[key])
    return html`<div class="connection" ?data-trigger=${trigger} ?data-open=${open} ?data-envelope=${!!envelopeSource(lane)}>
      <div class="source">
        <b>${signalName(lane,this.chain?.mode)}</b>
        <small>${lane < firstSceneLane && !this.chain?.mode ? 'Saved mapping' : read}</small>
        ${level === undefined ? nothing : html`<meter min="0" max="1" .value=${level} aria-label="Envelope level"></meter>`}
      </div>
      <route-amount compact .label=${'Sidechain amount · ' + label} .amount=${amount}
        @edit-amount=${(e: CustomEvent<number>) => this.write(key,{ ...this.connection(key), amount:e.detail })}></route-amount>
      <button class="destination" data-edit=${key} aria-label=${'Edit ' + label + ' connection'}
        aria-expanded=${open} aria-description=${'Base ' + base + '. Live ' + live + '. Show source, envelope and range here.'}
        @click=${() => open ? this.back() : this.open(key)}>
        <span class="dial">
          <b>${label}</b>
          ${showOwner ? html`<small class="owner">${ownerIcon(key)}${owner}</small>` : nothing}
        </span>
        <span class="values"><span><span class="compact-label">Base </span>${base}</span><span class="to">→</span>
          <strong><span class="compact-label">Live </span>${live}</strong></span>
        <span class="arrow" aria-hidden="true">${open ? '▴' : '▾'}</span>
        ${range || status ? html`<small class="status">${range ? 'Range ' + range.min + '–' + range.max : ''}
          ${range && status ? ' · ' : ''}${status}</small>` : nothing}
      </button>
      <button class="remove route-key" aria-label=${'Remove ' + label + ' connection'} @click=${() => this.unmap(key)}>×</button>
      ${open ? html`<div class="edit">
        <sidechain-fields active inline .inputOnly=${this.inputOnly} .label=${label} .base=${this.base} .param=${key} .value=${route}
          @sc-edit=${(e: CustomEvent<SidechainValue>) => this.write(key,e.detail)}></sidechain-fields>
        <control-path link .field=${key}></control-path>
      </div>` : nothing}
    </div>`
  }
  protected override render() {
    const keys = this.keys()
    const name = signalName(this.lane,this.chain?.mode)
    const { level } = reading(this.chain,this.lane,this.base)
    this.shownLevel = Math.round((level ?? -1) * 100)
    const canMap = !this.savedOnly && (!this.inputOnly || !!this.chain?.mode)
    const canChoose = this.origin === undefined && !this.inputOnly
    const choosing = canChoose && (this.choosing ?? !keys.length)
    const preview = canChoose && canMap && !choosing && !this.cancelMapping &&
      !(this.expanded && this.connected(this.expanded)) && envelopeSource(this.lane)
    if (!canMap && !keys.length) return nothing
    return html`<div class="route-panel matrix-case">
      ${canMap ? html`
        ${this.inputOnly || choosing ? html`<route-sources .inputOnly=${this.inputOnly} .lane=${this.lane} .mode=${this.chain?.mode}
          @lane-change=${(e:CustomEvent<ChainLane | 0>) => {
            this.selected = e.detail
            emit(this,'select-signal',e.detail)
          }}></route-sources>` : nothing}
        <div class="matrix-head">
          <div class="current" ?data-trigger=${isTrigger(this.lane)}>
            <strong>${name}</strong>
            <i aria-hidden="true" style=${'--level:' + Math.min(100, Math.max(0, (level ?? 0) * 100)) + '%'}></i>
            <span>${measured(level)}</span>
            ${this.cancelMapping ? html`<b class="aim">→ ${this.aim || 'Dial or slider'}</b>` : nothing}
            ${canChoose ? html`<button class="choose" aria-expanded=${choosing}
              aria-label=${choosing ? 'Hide choices' : 'Choose reading'}
              @click=${() => { this.choosing = !choosing }}>${choosing ? '⌃' : '⌄'}</button>` : nothing}
          </div>
          <div class="mapping">
          <button id="add" class="primary route-key" aria-pressed=${!!this.cancelMapping}
            aria-label=${this.cancelMapping ? 'Cancel mapping ' + name : 'Map ' + name}
            aria-description="Then click a dial or slider in any app. Escape cancels." @click=${this.arm}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="7.5"></circle>
              <path d="M12 1v6m0 10v6M1 12h6m10 0h6"></path>
              <circle cx="12" cy="12" r="1.25" fill="currentColor"></circle>
            </svg>${this.cancelMapping ? 'Cancel' : 'Map'}<span hidden>${this.cancelMapping ? '' : ' ' + name}</span>
          </button>
          <button id="browse" class="route-key" aria-haspopup="listbox" aria-expanded="false"
            aria-label=${'Find a destination for ' + name} @click=${this.browse}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6l5 5 5-5"/></svg>
          </button>
          </div>
        </div>
      ` : nothing}
      ${preview ? html`<sensor-envelope class="preview" .base=${this.base} .channel=${preview}
          .clock=${this.chain?.readSignalTime}></sensor-envelope>` : nothing}
      ${keys.length ? html`<div class="connections" role="group" aria-label="Sidechain mappings">
        <div class="headings" aria-hidden="true">
          <span>Source → Envelope</span><span>Amount</span>
          <span class="dial-head">Dial<span class="values"><span>Base</span> → <span>Live</span></span></span>
        </div>
        ${repeat(keys, key => key, key => this.row(key))}
      </div>` : nothing}
    </div>`
  }
}
customElements.define('input-targets', InputTargets)
