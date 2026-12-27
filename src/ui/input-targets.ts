import { ownerIcon } from './app-activity'
import { instrumentFor, instruments } from './instrument-catalog'
import { html, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { assignable } from '../sim/modulation'
import { editRoute, setConnection, sidechainConnection } from '../sim/routing'
import { slideHolds, slideIdles } from '../sim/rock-slide'
import { scoreSource, isPictureLane, pictureTarget, sensorIndex, isTrigger } from '../sim/scene-signals'
import { controls, type ChainLane, type Parameter, type Settings } from '../sim/settings'
import type { Sidechain } from '../sim/sidechain'
import { emit, SettingsPanel } from './fields'
import { sensorRoute, quietReason } from './sensor-layout'
import { searchSettings } from './catalog'
import './control-path'
import type { SidechainFields, SidechainValue } from './sidechain-fields'
import './sidechain-fields'
import { children, depthFor, display, percent, predict, routeKeys, signalName, targetLabel } from './input-routing'
import './chain-lane'
import './route-range'
import styles from './styles/input-tools.css'
import panel from './styles/route-panel.css'
import pickers from './styles/route-picker.css'
import displayStyles from './styles/route-display.css'
import routes from './styles/input-targets.css'

const quick: Parameter[] = ['spray', 'flow', 'mist', 'ripple', 'bloom', 'tintWaterHue', 'audioPad', 'audioSynth', 'macro1']
const pictureQuick: Parameter[] = [...quick.filter(pictureTarget), 'audioRoar', 'audioSpray', 'audioEcho']
const examples = [
  { key: 'audioRoar', amount: -.4, label: 'Duck low roar' },
  { key: 'audioEcho', amount: .3, label: 'Raise dotted echo' },
  { key: 'mist', amount: .2, label: 'Lift mist' },
] as const
type Selection = SidechainValue & { key: Parameter }

export class InputTargets extends SettingsPanel {
  static override properties = {
    chain: { attribute: false }, version: { type: Number }, base: { attribute: false }, paused: { type: Boolean },
    matrix: { type: Boolean, reflect: true }, sensor: { type: Boolean }, origin: { type: Number },
    playing: { type: Boolean }, picking: { state: true }, selection: { state: true }, search: { state: true },
  }
  static override styles = [...super.styles, styles, displayStyles, routes, panel, pickers]
  declare matrix: boolean
  declare sensor: boolean
  declare origin?: ChainLane | 0
  declare chain: Sidechain
  declare version: number
  declare base: Settings
  declare paused: boolean
  declare playing: boolean
  declare private picking: boolean
  declare private selection: Selection | undefined
  declare private search: string
  private results = quick
  private savedScroll = 0
  private returning: Parameter | undefined

  protected override willUpdate(changes: Map<PropertyKey,unknown>) {
    if (this.matrix || !changes.has('origin') || !this.editing) return
    // A preview belongs to the bank in which it was opened. Switching
    // banks should never repurpose a target or expose a linked instrument.
    if (isPictureLane(Number(changes.get('origin'))) !== this.picture) {
      this.picking = false
      this.selection = undefined
      emit(this, 'target-page', false)
    } else if (this.picking && this.selection && !this.connected(this.selection.key)) {
      this.selection = { ...this.selection, lane: this.origin ?? 0 }
    }
  }
  private connection(key: Parameter): Selection {
    return sidechainConnection(this.base, key)
  }
  private owns(lane: number) { return this.matrix || sensorRoute(lane, this.chain?.mode === 'Water') }
  private get picture() { return !this.matrix && isPictureLane(this.origin ?? 0) }
  private keys() {
    return routeKeys(this.base).filter(key => {
      const lane = this.base.chainLanes[key] ?? 0
      return this.owns(lane) && (!this.picture || isPictureLane(lane))
    })
  }
  private connected(key: Parameter) { return !!((this.base.routes[key] ?? 0) & 16) }
  private get scroller() {
    const host = (this.getRootNode() as ShadowRoot).host
    return host?.shadowRoot?.querySelector('studio-tabs')?.shadowRoot?.querySelector('#view')
  }
  get editing() { return this.picking || !!this.selection }
  async open(key?: Parameter, example?: (typeof examples)[number]) {
    if (example && this.connected(example.key)) return
    this.savedScroll = this.scroller?.scrollTop ?? 0
    this.returning = key
    this.search = ''
    this.results = quick
    this.picking = !key
    if (example) this.selection = { key: example.key, amount: example.amount, lane: this.origin ?? 0, range: undefined }
    else this.choose(key)
    emit(this, 'target-page', true)
    await this.updateComplete
    this.scroller?.scrollTo(0, 0)
    if (this.picking && !example) this.focusField('#target')
    else await this.renderRoot.querySelector<SidechainFields>('sidechain-fields')?.focusAmount()
    if (this.sensor) this.scrollIntoView({ block: 'nearest' })
  }
  private choose(key?: Parameter) {
    if (!key) { this.selection = undefined; return }
    const [, low, high] = controls[key]
    const upper = this.base[key] > low + 0.77 * (high - low)
    const suggested = this.origin ?? 0
    const lane = this.matrix && !this.picking
      ? this.base.chainLanes[key] ?? (isPictureLane(suggested) && !pictureTarget(key) ? 0 : suggested)
      : suggested
    const amount = upper !== (depthFor(this.base, lane) < 0) ? -0.4 : 0.4
    this.selection = this.connected(key) ? this.connection(key) : { key, lane, amount, range: undefined }
  }
  private focusField(selector: string) {
    this.renderRoot.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true })
  }
  async back(key = this.returning) {
    if (!this.editing) this.savedScroll = this.scroller?.scrollTop ?? 0
    this.selection = undefined
    this.picking = false
    emit(this, 'target-page', false)
    await this.updateComplete
    this.scroller?.scrollTo(0, this.savedScroll)
    const selector = key && this.connected(key) && this.owns(this.base.chainLanes[key] ?? 0) ? '[data-edit="' + key + '"]' : '#add'
    this.focusField(selector)
    this.renderRoot.querySelector(selector)?.scrollIntoView({ block: 'nearest' })
  }
  private commit(name: string, patch: Partial<Settings>) { emit(this, 'input-edit', { name, patch }) }
  private edit(change: Partial<Selection>) {
    const key = this.selection!.key
    const active = this.connected(key)
    const current = active ? this.connection(key) : this.selection!
    if ((Object.keys(change) as (keyof Selection)[]).every(field => current[field] === change[field])) return
    const updated = { ...current, ...change }
    this.selection = updated
    if (active) this.write(updated)
  }
  private write({ key, amount, range, lane }: Selection) {
    const active = this.connected(key)
    const patch = editRoute(this.base, { key, bit: 16, amount, lane, range: range ?? null })
    this.commit((active ? 'Edit ' : 'Add ') + targetLabel(this.base, key), patch)
    if (!active) {
      if (this.matrix) this.origin = lane
      void this.back(key)
    }
  }
  private reconnect(key: Parameter) {
    this.commit('Reconnect ' + targetLabel(this.base, key), setConnection(this.base, key, 16, true))
    void this.back(key)
  }
  private unmap(key: Parameter) {
    const keys = this.keys(), i = keys.indexOf(key)
    this.commit('Remove ' + targetLabel(this.base, key), setConnection(this.base, key, 16, false))
    void this.back(keys[i + 1] ?? keys[i - 1])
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
    const { lane, amount, range } = this.connection(key)
    const label = targetLabel(this.base, key)
    const status = this.status(key)
    const tip = 'Saved value → live value with all automation. Edit the ' + signalName(lane, this.chain?.mode) + ' connection.'
    if (this.matrix) {
      const index = sensorIndex(lane)
      const meter = index >= 0 ? this.chain?.sensorReading(index) : undefined
      const value = meter && !this.paused ? isTrigger(lane) ? meter.trigger : meter.level : undefined
      return html`<div class="connection" ?data-trigger=${isTrigger(lane)}>
        <button class="destination" data-edit=${key} aria-label=${'Edit ' + label + ' connection'}
          aria-description=${tip} @click=${() => this.open(key)}>
          <span class="source">${signalName(lane, this.chain?.mode)}
            ${value === undefined ? nothing : html`<meter min="0" max="1" .value=${value} aria-label="Signal level"></meter>`}
          </span>
          <span><b>${ownerIcon(key)}${label}</b>
            <small>${display(key,this.base[key])} → ${display(key,this.settings[key])}
              ${range ? ' · Range ' + range.min + '–' + range.max : ''}${status ? ' · ' + status : ''}</small></span>
        </button>
        <route-amount compact .label=${'Sidechain amount · ' + label} .amount=${amount}
          @edit-amount=${(e: CustomEvent<number>) => {
            if (this.connected(key)) this.write({ ...this.connection(key), amount: e.detail })
          }}></route-amount>
        <button class="remove route-key" aria-label=${'Remove ' + label + ' connection'} @click=${() => this.unmap(key)}>×</button>
      </div>`
    }
    const detector = sensorIndex(lane)
    if (this.sensor && detector >= 0) {
      const app = instrumentFor(key, this.base)
      const sensor = this.chain?.sensorReading(detector)
      const trigger = isTrigger(lane)
      const value = trigger ? sensor?.trigger : sensor?.level
      const age = trigger && sensor && Number.isFinite(sensor.age) ? sensor.age : undefined
      const fresh = age !== undefined && age < .38
      const owner = app ? instruments[app].title : ''
      const source = signalName(lane)
      const measured = value === undefined || this.paused ? '—' : Math.round(value * 100) + '%'
      return html`<div class="route sensor-route" ?data-trigger=${trigger} ?data-fresh=${fresh}
        ?data-selected=${this.origin === lane}>
        <button type="button" class="destination" data-edit=${key} aria-label=${'Edit ' + label + ' connection'}
          data-tip=${tip} aria-description=${tip} @click=${() => this.open(key)}>
          <span class="from">
            <i style=${'--value:' + (value ?? 0) * 100 + '%'}></i>${source}
            <strong>${measured}</strong><em class="lcd">${percent(amount)}</em>
          </span>
          <b>${ownerIcon(key)}${owner && !label.startsWith(owner) ? owner + ' · ' : ''}${label}</b>
          <small>${display(key, this.base[key])} → ${display(key, this.settings[key])}
            ${range ? ' · Range ' + range.min + '–' + range.max : ''}${status ? ' · ' + status : ''}</small>
        </button>
        <div class="action">
          ${trigger ? html`<small>${age !== undefined ? `${age.toFixed(age < 10 ? 1 : 0)} s ago` : 'No hit'}</small>` : nothing}
          <button class="route-key" aria-label=${'Remove ' + label + ' connection'} @click=${() => this.unmap(key)}>Remove</button>
        </div>
      </div>`
    }
    return html`<div class="route">
      <button type="button" class="destination" data-edit=${key} aria-label=${'Edit ' + label + ' connection'}
        data-tip=${tip} aria-description=${tip} @click=${() => this.open(key)}>
        <span><b>${ownerIcon(key)}${label}</b> · ${signalName(lane, this.chain?.mode)} ${percent(amount)}</span>
        <small>${display(key, this.base[key])} → ${display(key, this.settings[key])}
          ${range ? ' · Range ' + range.min + '–' + range.max : ''}${status ? ' · ' + status : ''}</small>
      </button>
      <button class="route-key" aria-label=${'Remove ' + label + ' connection'} @click=${() => this.unmap(key)}>Remove</button>
    </div>`
  }
  private list() {
    const keys = this.keys()
    if (this.matrix) {
      const lane = (key: Parameter) => this.base.chainLanes[key] ?? 0
      keys.sort((a,b) => lane(a) - lane(b))
      return html`<div class="route-panel matrix-case"><div class="matrix-head">
        <chain-lane choosing .lane=${this.origin ?? 0}
          @lane-change=${(e: CustomEvent<ChainLane | 0>) => { this.origin = e.detail }}></chain-lane>
        <button id="add" class="primary route-key" @click=${() => this.open()}>Add target</button>
      </div>
      ${keys.length ? html`<div class="headings" aria-hidden="true">
          <span>Source</span><span>Destination · ${keys.length}</span><span>Amount</span></div>
        <div class="connections" role="group" aria-label="Sidechain mappings">
          ${repeat(keys, key => key, key => this.row(key))}</div>
        <small>Select a row for the source and range. Drag an amount or click its value to type.</small>`
        : html`<small>Choose a source and add a target. Use a level for continuous movement or a trigger for a pulse.</small>`}</div>`
    }
    if (this.sensor) keys.sort((a, b) => Number(b.startsWith('audio')) - Number(a.startsWith('audio')))
    const moving = this.picture ? [] : keys.filter(key => !this.status(key) && Math.abs(this.settings[key] - this.base[key]) > 1e-6)
    const name = this.sensor ? signalName(this.origin ?? 0, this.chain?.mode) : ''
    const shared = this.chain?.mode === 'Water'
    const title = this.picture ? 'Color targets' : this.sensor && !shared ? 'Scene targets' : !this.sensor && shared ? 'Other targets' : 'Targets'
    return html`<div class="line">
      <strong>${title}</strong>${keys.length && !this.picture ? html`<small>${keys.length} linked · ${moving.length} displaced</small>` : nothing}
      <button class="primary route-key" id="add" aria-description="Preview a connection to one control. Choose a signal, signed amount and optional range." @click=${() => this.open()}>${name ? 'Map ' + name : 'Add target'}</button>
    </div>
    ${keys.length ? html`<div role="group" ?data-sensors=${this.sensor} aria-label="Sidechain mappings">${repeat(keys, key => key, key => this.row(key))}</div>`
      : nothing}
    ${this.picture ? this.suggestions() : nothing}`
  }
  private suggestions() {
    const free = examples.filter(({ key, amount }) => {
      if (this.connected(key)) return false
      const [, low, high] = controls[key]
      return amount < 0 ? this.base[key] > low : this.base[key] < high
    })
    return html`<div class="examples">
      <small>${isTrigger(this.origin ?? 0) ? 'A rise across the threshold sends one pulse.' : 'Level follows the picture continuously.'}
        A negative amount turns the control down.</small>
      ${free.length ? html`<strong>Try a connection</strong>
        ${free.map(item => html`<button class="route-key" type="button" aria-label=${'Preview ' + item.label}
          @click=${() => this.open(undefined, item)}>
          ${item.label}<span>${percent(item.amount)}</span>
        </button>`)}` : nothing}
    </div>`
  }
  private picker() {
    const targets = !isPictureLane(this.origin ?? 0) ? this.results
      : this.results === quick ? pictureQuick : this.results.filter(pictureTarget)
    return html`<div class="field-pair route-picker">
      <label>Find a control
        <input type="search" placeholder="Search settings" .value=${this.search}
          @input=${(e: Event) => {
            this.search = (e.currentTarget as HTMLInputElement).value
            this.results = this.search.trim() ? searchSettings(this.search, this.base)
              .filter((k): k is Parameter => Object.hasOwn(controls, k) && assignable(k as Parameter)) : quick
            this.choose()
          }}>
      </label>
      <label>Target
        <select id="target" aria-label="Target" @change=${(e: Event) => this.choose((e.currentTarget as HTMLSelectElement).value as Parameter)}>
          <option value="" .selected=${!this.selection} disabled>${targets.length ? 'Choose target…' : 'No matching controls'}</option>
          ${targets.map(key => html`<option value=${key} .selected=${this.selection?.key === key}
            ?disabled=${this.connected(key)}
            >${targetLabel(this.base, key)}${this.connected(key) ? ' · Linked to ' + signalName(this.base.chainLanes[key] ?? 0, this.chain?.mode) : ''}</option>`)}
        </select>
      </label>
    </div>`
  }
  private editor(selection: Selection) {
    const { key } = selection
    const active = this.connected(key)
    const saved = this.connection(key)
    if (active && this.picking) return html`<small role="status">Already linked. Return to the list to edit this connection.</small>`
    if (active && (!this.owns(saved.lane) || (this.picture && !isPictureLane(saved.lane)))) {
      const owner = 'Sens0R matrix'
      return html`<section class="line"><span>${targetLabel(this.base, key)} · ${signalName(saved.lane, this.chain?.mode)}</span>
        <button class="link" @click=${() => emit(this, 'open-input', {target: key})}>${owner} ↗</button></section>`
    }
    const dormant = !active && (saved.range || saved.lane || this.base.routeAmounts[key]?.[16] !== undefined)
    const { lane } = active ? saved : selection
    const blocked = isPictureLane(lane) && !pictureTarget(key)
    const [, low, high] = controls[key]
    const label = targetLabel(this.base, key)
    const linked = children(this.base, key)
    const targets = isPictureLane(lane) ? linked.filter(pictureTarget) : linked
    const mode = this.chain?.mode
    return html`<section class="route-panel">
      <div class="line route-title">
        <b>SC</b><strong>${label}</strong>
        ${active ? nothing
          : html`<button class="primary route-key" ?disabled=${blocked} aria-description=${dormant ? 'Replace the saved connection with this preview.' : 'Use the signal, amount and range shown below.'}
                aria-label=${'Add ' + label + ' connection'} @click=${() => this.write(selection)}>Add</button>`}
      </div>
      ${dormant ? html`<small>Adding replaces the saved connection for ${label}.</small>` : nothing}
      ${dormant && (!this.picture || isPictureLane(saved.lane)) ? html`<button class="route-key" @click=${() => this.reconnect(key)}>
        Reconnect previous · ${signalName(saved.lane, mode)} ${percent(saved.amount)}
        ${saved.range ? saved.range.min + '–' + saved.range.max + ' ×' + saved.range.scale + ' curve ' + saved.range.curve : 'relative'}</button>` : nothing}
      <control-path link .field=${key}></control-path>
      <small>${active ? '' : 'Preview · '}${low}–${high} · Base ${display(key, this.base[key])} · Live ${display(key, this.settings[key])}</small>
      ${targets.length ? html`<small>${key === this.base.octopus.source ? 'Octopus' : 'Macro'} moves ${targets.map(k => targetLabel(this.base, k)).join(', ')}.</small>` : nothing}
      <sidechain-fields .label=${label} .base=${this.base} .param=${key} .picturesOnly=${this.picture}
        .value=${active ? saved : selection} @sc-edit=${(e: CustomEvent<SidechainValue>) => this.edit(e.detail)}></sidechain-fields>
      ${!scoreSource(lane) && sensorIndex(lane) < 0 && !mode ? html`<small>Waiting for input.</small>` : nothing}
      ${!this.owns(lane) ? html`<small>The Sens0R matrix will list this connection.</small>` : nothing}
      ${active ? html`<button class="route-key remove" @click=${() => this.unmap(key)}>Remove ${label} connection</button>` : nothing}
    </section>`
  }
  protected override render() {
    if (!this.editing) return this.list()
    return html`<div class="line back"><button class="route-key" @click=${() => this.back()}>← Back to targets</button></div>
      ${this.picking ? this.picker() : nothing}
      ${this.selection ? this.editor(this.selection) : nothing}`
  }
}
customElements.define('input-targets', InputTargets)
