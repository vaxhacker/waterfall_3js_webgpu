import { ownerIcon } from './app-activity'
import { html, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { assignable, editMapping } from '../sim/modulation'
import { scoreSource, sceneSensors, sensorIndex, isTrigger } from '../sim/scene-signals'
import { controls, type ChainLane, type Parameter, type RouteRange, type Settings } from '../sim/settings'
import type { Sidechain } from '../sim/sidechain'
import { emit, SettingsPanel } from './fields'
import { searchSettings } from './catalog'
import './control-path'
import { numberField } from './number-field'
import { children, depthFor, display, percent, predict, routeKeys, signalName, targetLabel } from './input-routing'
import './chain-lane'
import './route-range'
import styles from './styles/input-tools.css'
import routes from './styles/input-targets.css'

const quick: Parameter[] = ['spray', 'flow', 'mist', 'ripple', 'bloom', 'tintWaterHue', 'audioPad', 'audioSynth', 'macro1']
type Selection = { key: Parameter; lane: ChainLane | 0; amount: number; range: RouteRange | undefined }

export class InputTargets extends SettingsPanel {
  static override properties = {
    chain: { attribute: false }, version: { type: Number }, base: { attribute: false }, paused: { type: Boolean },
    playing: { type: Boolean }, picking: { state: true }, selection: { state: true }, search: { state: true },
  }
  static override styles = [...super.styles, styles, routes]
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

  private connection(key: Parameter): Selection {
    const s = this.base
    return { key, amount: s.routeAmounts[key]?.[16] ?? 1, lane: s.chainLanes[key] ?? 0, range: s.routeRanges[key]?.[16] }
  }
  private connected(key: Parameter) { return !!((this.base.routes[key] ?? 0) & 16) }
  private get scroller() {
    const host = (this.getRootNode() as ShadowRoot).host
    return host?.shadowRoot?.querySelector('studio-tabs')?.shadowRoot?.querySelector('#view')
  }
  get editing() { return this.picking || !!this.selection }
  async open(key?: Parameter) {
    this.savedScroll = this.scroller?.scrollTop ?? 0
    this.returning = key
    this.search = ''
    this.results = quick
    this.picking = !key
    this.choose(key)
    emit(this, 'target-page', true)
    await this.updateComplete
    this.scroller?.scrollTo(0, 0)
    this.focusField(this.picking ? '#target' : '#amount')
  }
  private choose(key?: Parameter) {
    if (!key) { this.selection = undefined; return }
    const [, low, high] = controls[key]
    const upper = this.base[key] > low + 0.77 * (high - low)
    const amount = upper !== (this.base.chainDepth < 0) ? -0.4 : 0.4
    this.selection = this.connected(key) ? this.connection(key) : { key, lane: 0, amount, range: undefined }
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
    const selector = key && this.connected(key) ? '[data-edit="' + key + '"]' : '#add'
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
    const patch = editMapping(this.base, { key, bit: 16, amount, lane, range: range ?? null })
    this.commit((active ? 'Edit ' : 'Add ') + targetLabel(this.base, key), patch)
    if (!active) void this.back(key)
  }
  private reconnect(key: Parameter) {
    this.commit('Reconnect ' + targetLabel(this.base, key), {
      routes: { ...this.base.routes, [key]: (this.base.routes[key] ?? 0) | 16 },
    })
    void this.back(key)
  }
  private unmap(key: Parameter) {
    const keys = routeKeys(this.base), i = keys.indexOf(key)
    const routes = { ...this.base.routes }
    const mask = (routes[key] ?? 0) & ~16
    if (mask) routes[key] = mask
    else delete routes[key]
    this.commit('Remove ' + targetLabel(this.base, key), { routes })
    void this.back(keys[i + 1] ?? keys[i - 1])
  }
  private status(key: Parameter) {
    const { lane, amount, range } = this.connection(key)
    const score = scoreSource(lane), scene = sensorIndex(lane) >= 0
    if (this.paused) return 'Paused'
    if (!score && !scene && !this.chain?.mode) return range ? 'Waiting · range can hold endpoint' : 'Waiting for input'
    if (!amount) return 'Amount zero'
    if (!depthFor(this.settings, lane)) return 'Depth zero'
    if (this.chain?.mode === 'Water' && !this.settings.senseFalls && (lane === 1 || lane === 3)) return 'Impacts only'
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
    return html`<div class="route">
      <button type="button" class="destination" data-edit=${key} aria-label=${'Edit ' + label + ' connection'}
        @click=${() => this.open(key)}>
        <span><b>${ownerIcon(key)}${label}</b> · ${signalName(lane, this.chain?.mode)} ${percent(amount)}</span>
        <small>${display(key, this.base[key])} → ${display(key, this.settings[key])}
          ${range ? ' · Range ' + range.min + '–' + range.max : ''}${status ? ' · ' + status : ''}</small>
      </button>
      <button aria-label=${'Remove ' + label + ' connection'} @click=${() => this.unmap(key)}>Remove</button>
    </div>`
  }
  private list() {
    const keys = routeKeys(this.base)
    const moving = keys.filter(key => !this.status(key) && Math.abs(this.settings[key] - this.base[key]) > 1e-6)
    return html`<div class="line">
      <strong>Targets</strong><small>${keys.length ? keys.length + ' linked · ' + moving.length + ' displaced' : 'No targets'}</small>
      <button class="primary" id="add" aria-description="Preview a connection to one control. Choose a signal, signed amount and optional range." @click=${() => this.open()}>Add target</button>
    </div>
    ${keys.length ? html`<small>Base → live includes all automation. Select a row to edit its connection.</small>
      <div role="group" aria-label="Sidechain mappings">${repeat(keys, key => key, key => this.row(key))}</div>`
      : html`<small>Choose one control like Spray. For a group of controls, review a Response.</small>`}`
  }
  private picker() {
    return html`<div class="field-pair">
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
          <option value="" .selected=${!this.selection} disabled>${this.results.length ? 'Choose target…' : 'No matching controls'}</option>
          ${this.results.map(key => html`<option value=${key} .selected=${this.selection?.key === key}>${targetLabel(this.base, key)}${this.connected(key) ? ' · Linked' : ''}</option>`)}
        </select>
      </label>
    </div>`
  }
  private editor(selection: Selection) {
    const { key } = selection
    const active = this.connected(key)
    const saved = this.connection(key)
    const dormant = !active && (saved.range || saved.lane || this.base.routeAmounts[key]?.[16] !== undefined)
    const { lane, amount, range } = active ? saved : selection
    const [, low, high] = controls[key]
    const label = targetLabel(this.base, key)
    const depth = depthFor(this.base, lane)
    const { quiet, peak } = predict(this.base, key, lane, amount, range)
    const targets = children(this.base, key)
    const score = scoreSource(lane), sensor = sceneSensors[sensorIndex(lane)]
    const mode = this.chain?.mode
    const name = signalName(lane, mode)
    const value = Number((100 * amount).toFixed(4))
    return html`<section>
      <div class="line">
        <strong>${active ? label : percent(amount)}</strong>
        ${active ? html`<small>Editing this connection</small>`
          : html`<button class="primary" aria-description=${dormant ? 'Replace the saved connection with this preview.' : 'Use the signal, amount and range shown below.'}
                @click=${() => this.write(selection)}>Add ${label} connection</button>`}
      </div>
      ${dormant ? html`<small>Adding replaces the saved connection for ${label}.</small>
        <button @click=${() => this.reconnect(key)}>Reconnect previous · ${signalName(saved.lane, mode)} ${percent(saved.amount)}
          ${saved.range ? saved.range.min + '–' + saved.range.max + ' ×' + saved.range.scale + ' curve ' + saved.range.curve : 'relative'}</button>` : nothing}
      <div class="note">${name} alone · ${depth}% depth · ${display(key, quiet)} → ${display(key, peak)} at peak
        ${quiet === peak ? html`<small>${!depth ? 'Depth zero. Adjust shared depth separately.' : !amount ? 'Amount zero.' : 'No travel. Try the opposite sign or a wider range.'}</small>` : nothing}
        ${range ? html`<small>Silence can hold the first value, even after disconnecting.</small>` : nothing}
      </div>
      <control-path link .field=${key}></control-path>
      <small>${active ? '' : 'Preview · '}${low}–${high} · Base ${display(key, this.base[key])} · Live ${display(key, this.settings[key])}</small>
      ${targets.length ? html`<small>Macro moves ${targets.map(k => targetLabel(this.base, k)).join(', ')}.</small>` : nothing}
      <chain-lane .label=${label} .lane=${lane} @lane-change=${(e: CustomEvent<ChainLane | 0>) => this.edit({ lane: e.detail })}></chain-lane>
      <small>${score ? score.tip : sensor ? sensor.tip + (isTrigger(lane) && key === 'audioSynth' && amount > 0 ? ' Each trigger can play a new note.' : '')
        : lane ? signalName(lane, 'File') + ' with audio · ' + signalName(lane, 'Water') + ' with Water.' : 'Follow the full selected input.'}
        ${!score && !sensor && !mode ? ' Waiting for input.' : ''}</small>
      <div class="amount">
        <input type="range" id="amount" min="-100" max="100" step="1" aria-label=${'Sidechain amount · ' + label}
          .value=${String(value)} aria-valuetext=${percent(amount)}
          @input=${(e: Event) => this.edit({ amount: (e.currentTarget as HTMLInputElement).valueAsNumber / 100 })}>
        ${numberField('Amount %', value, -100, 100, 'Negative amounts reverse motion.', n => this.edit({ amount: n / 100 }), true)}
      </div>
      <route-range mic .param=${key} .range=${range} .depth=${depth}
        @edit-range=${(e: CustomEvent<RouteRange | null>) => this.edit({ range: e.detail ?? undefined })}></route-range>
      ${active ? html`<button @click=${() => this.unmap(key)}>Remove ${label} connection</button>` : nothing}
    </section>`
  }
  protected override render() {
    if (!this.editing) return this.list()
    return html`<div class="line"><button class="link" @click=${() => this.back()}>← Back to targets</button></div>
      ${this.picking ? this.picker() : nothing}
      ${this.selection ? this.editor(this.selection) : nothing}`
  }
}
customElements.define('input-targets', InputTargets)
