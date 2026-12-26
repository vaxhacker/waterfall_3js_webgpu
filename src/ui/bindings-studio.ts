import { html, LitElement, nothing, svg } from 'lit'
import { adjustable, commands, label, movement, slider, type Target } from '../controls/bindings'
import { Devices, keySource, sourceLabel } from '../controls/devices'
import type { Parameter, Settings } from '../sim/settings'
import { searchSettings } from './catalog'
import { emit } from './events'
import { display } from './input-routing'
import './control-path'
import { VisibleMeter } from './visible-meter'
import styles from './styles/bindings.css'

const common: Parameter[] = ['spray', 'flow', 'mist', 'wind', 'ripple', 'bloom', 'audioLevel', 'macro1']

export class BindingsStudio extends LitElement {
  static override styles = styles
  static override properties = { preview: { type: Boolean }, settings: { attribute: false }, live: { attribute: false } }
  declare preview: boolean
  declare settings: Settings
  declare live?: Settings
  private devices = new Devices(() => {})
  private keyboard = false
  private editing = ''
  private moving = ''
  private monitoring = false
  private choice: Target = 'pause'
  private resetting = false
  private search = ''
  private filter = ''
  private listening?: AbortController

  constructor() {
    super()
    let previous = ''
    new VisibleMeter(this, 75, () => !this.preview, () => {
      const { status, last, levels } = this.devices
      const next = JSON.stringify([status, last, ...levels])
      if (next !== previous) this.requestUpdate()
      previous = next
    }, () => this.stop())
  }

  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-bindings', (devices: Devices) => { this.devices = devices })
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.stop()
  }
  private stop() {
    if (this.listening) this.cancel()
    if (this.monitoring) this.monitor()
  }
  private monitor() {
    this.cancel()
    this.monitoring = !this.monitoring
    this.devices.test(this.monitoring)
  }
  private cancel = () => {
    if (this.listening) {
      this.listening.abort()
      delete this.listening
      this.devices.learn = undefined
      this.devices.clear()
    }
    this.editing = this.moving = this.search = ''
    this.resetting = false
    this.requestUpdate()
  }
  private edit = (source: string) => {
    const from = this.listening ? this.moving : ''
    this.cancel()
    if (source !== from) this.moving = from
    this.filter = ''
    this.keyboard = source.startsWith('key:')
    this.editing = source
    this.choice = this.devices.routes[this.moving || source] ?? 'pause'
    void this.updateComplete.then(() => this.renderRoot.querySelector('select')?.focus())
  }
  private learn = (from = '') => {
    this.cancel()
    this.moving = from
    this.devices.clear()
    this.devices.learn = this.edit
    this.listening = new AbortController()
    const options = { capture: true, signal: this.listening.signal }
    window.addEventListener('blur', this.cancel, { signal: this.listening.signal })
    window.addEventListener('pointerdown', e => {
      if (!e.composedPath().includes(this)) this.cancel()
    }, options)
    window.addEventListener('keydown', e => {
      const [field] = e.composedPath()
      if (e.key === 'Tab' || !this.checkVisibility() || field instanceof HTMLInputElement ||
          field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement ||
          (field instanceof HTMLElement && field.isContentEditable)) return this.cancel()
      if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return
      e.preventDefault()
      e.stopImmediatePropagation()
      if (e.key === 'Escape') return this.cancel()
      const id = keySource(e)
      if (id && !e.repeat && id !== 'key:shift') this.edit(id)
    }, options)
    window.addEventListener('keyup', e => {
      if (e.key === 'Shift') this.edit('key:shift')
    }, options)
  }
  private changed() {
    this.cancel()
    emit(this, 'bindings-change', null)
  }
  private panel() {
    const d = this.devices
    if (this.listening) return html`<section role="status">${this.moving ? `Move ${sourceLabel(this.moving)}. ` : ''}Press a key${d.enabled ? ', button or stick direction' : ''}…
      <button @click=${this.cancel}>Cancel</button></section>`
    if (this.resetting) return html`<section>Restore both layouts and dead zone?
      <button @click=${this.cancel}>Cancel</button>
      <button class="go" @click=${() => { d.reset(); this.changed() }}>Restore defaults</button></section>`
    if (!this.editing) return nothing
    const old = d.routes[this.editing]
    const option = (key: Target) => html`<option value=${key} .selected=${key === this.choice}>${label(key)}</option>`
    const results = this.search ? searchSettings(this.search).filter(adjustable).slice(0, 16) : common
    const selected = slider(this.choice)
    const sliders = new Set(selected ? [selected, ...results] : results)
    return html`<section class="editor">
      ${this.moving ? html`Move ${sourceLabel(this.moving)} to` : nothing}
      <strong>${sourceLabel(this.editing)}</strong> ${old ? html`currently → ${label(old)}` : 'is unbound'}
      ${old && !this.moving ? html`<button @click=${() => this.learn(this.editing)}>Change input</button>` : nothing}
      <input type="search" placeholder="Find a slider, e.g. spray" aria-label="Find a slider" .value=${this.search}
        @input=${(e: InputEvent) => { this.search = (e.target as HTMLInputElement).value; this.requestUpdate() }}>
      ${this.search && !results.length ? html`<span>No matching sliders</span>` : nothing}
      <select aria-label="Destination" @change=${(e: Event) => {
        this.choice = (e.target as HTMLSelectElement).value as Target
        this.requestUpdate()
      }}>
        <optgroup label="Sliders · hold to adjust">${[...sliders].map(key => html`${option(`+${key}`)}${option(`-${key}`)}`)}</optgroup>
        <optgroup label="Motion · hold">${(Object.keys(movement) as Target[]).map(option)}</optgroup>
        <optgroup label="Commands · press">${(Object.keys(commands) as Target[]).map(option)}</optgroup>
      </select>
      ${selected ? html`<div class="destination">
        <control-path link .field=${selected} .scene=${this.settings}></control-path>
        ${this.settings ? html`<span>Saved ${display(selected, this.settings[selected])} · Live ${display(selected, (this.live ?? this.settings)[selected])}</span>` : nothing}
      </div>` : nothing}
      <div class="actions">
        ${old && !this.moving ? html`<button @click=${() => { d.bind(this.editing); this.changed() }}>Unbind</button>` : nothing}
        <button @click=${this.cancel}>Cancel</button>
        <button class="go" @click=${() => { d.bind(this.editing, this.choice, this.moving); this.changed() }}>${old ? 'Replace' : 'Bind'}</button>
      </div>
    </section>`
  }

  private pad() {
    const level = (channel: string) => this.devices.levels.get(`pad:${channel}`) ?? 0
    const axis = (n: number) => 10 * (level(`a${n}+`) - level(`a${n}-`))
    const points = [[166, 55], [180, 41], [152, 41], [166, 27], [44, 16], [166, 16],
      [44, 6], [166, 6], [89, 40], [121, 40], [71, 73], [139, 73],
      [44, 28], [44, 54], [31, 41], [57, 41], [105, 56]] as const
    return svg`<svg viewBox="0 0 210 112" aria-label="Standard controller" role="img">
      <path d="M45 15 Q22 15 16 42 L4 91 Q1 117 24 106 L54 81 Q105 97 156 81 L186 106 Q209 117 206 91 L194 42 Q188 15 165 15 L136 18 Q105 24 74 18 Z"/>
      ${points.map(([x,y], i) => {
        const active = level(`b${i}`)
        const color = active ? '#cefc78' : '#47707e'
        if (i >= 4 && i <= 7) return svg`<rect x=${x - 12} y=${y - 3} width="24" height="6" rx="3" fill=${color}/>`
        if (i === 10 || i === 11) {
          const a = i === 10 ? 0 : 2
          const dx = axis(a), dy = axis(a + 1)
          return svg`<circle cx=${x} cy=${y} r="17" fill="#0c1a21" stroke="#47707e"/>
            <circle cx=${x + dx} cy=${y + dy} r="9" fill=${dx || dy ? '#4ce4d5' : color}/>`
        }
        return svg`<circle cx=${x} cy=${y} r=${i < 4 ? 6 : 5} fill=${color}/>`
      })}
    </svg>`
  }
  protected override render() {
    const d = this.devices
    const query = this.filter.toLowerCase().trim()
    const rows = Object.entries(d.routes).filter(([id, target]) =>
      this.keyboard === id.startsWith('key:') && (!query || `${sourceLabel(id)} ${label(target)}`.toLowerCase().includes(query)))
    const id = d.last
    const level = d.levels.get(id) ?? 0
    const destination = d.routes[id]
    return html`<article ?inert=${this.preview}>
      <header>
        <div class="device">${this.keyboard ? html`<div class="keys">${['q','w','e','a','s','d'].map(k =>
          html`<kbd ?data-live=${d.levels.has(`key:${k}`)}>${k.toUpperCase()}</kbd>`)}</div>` : this.pad()}</div>
        <div class="monitor">
          <small>LAST INPUT ${level ? ` · ${Math.round(level * 100)}%` : ''}</small>
          <strong>${id ? sourceLabel(id) : 'Waiting for input'}</strong>
          <span>${destination ? `→ ${label(destination)}` : id ? 'Unbound' : 'Move a stick or press a key'}</span>
          <div class="meter"><i style=${`width:${level * 100}%`}></i></div>
        </div>
      </header>
      <nav>
        ${['Gamepad', 'Keyboard'].map((name, i) => html`<button aria-pressed=${this.keyboard === !!i}
          @click=${() => { this.cancel(); this.filter = ''; this.keyboard = !!i }}>${name}</button>`)}
        <button class="test" aria-pressed=${this.monitoring} @click=${this.monitor}>${this.monitoring ? 'End test' : 'Test'}</button>
        <button class="go" ?disabled=${this.preview || !!this.listening} @click=${() => this.learn()}>+ Learn</button>
      </nav>
      ${!this.keyboard ? html`<aside>
        <span>${d.enabled ? d.status : 'Gamepads off'}</span>
        <label><input type="checkbox" .checked=${d.enabled} @change=${() => {
          d.enabled = !d.enabled; d.save(); this.changed()
        }}> Enable</label>
        <label class="range">Dead zone <input type="range" min="5" max="50" .value=${String(d.deadZone * 100)}
          @input=${(e: Event) => { d.deadZone = +(e.target as HTMLInputElement).value / 100; this.requestUpdate() }}
          @change=${() => d.save()}> ${Math.round(100 * d.deadZone)}%</label>
      </aside>` : nothing}
      ${this.monitoring ? html`<section role="status">Testing inputs · Bindings are paused.
        ${id ? html`<button @click=${() => this.edit(id)}>Edit ${sourceLabel(id)}</button>` : nothing}
      </section>` : nothing}
      ${this.panel()}
      ${this.editing || this.listening || this.resetting ? nothing : html`
        <div class="filter"><input type="search" aria-label="Filter bindings" placeholder="Filter by input or destination"
          .value=${this.filter} @input=${(e: InputEvent) => {
            this.filter = (e.target as HTMLInputElement).value
            this.requestUpdate()
          }}></div>`}
      <div class="matrix">
        ${rows.map(([source, target]) => {
          const key = slider(target)
          const value = key && this.settings ? display(key, (this.live ?? this.settings)[key]) : ''
          const amount = d.levels.get(source) ?? 0
          return html`<button class="route" ?data-live=${!!amount} aria-pressed=${source === this.editing}
            @click=${() => this.edit(source)}>
            <span>${sourceLabel(source)}</span><b>→</b>
            <span>${label(target)} ${value}</span><small>${amount ? `${Math.round(amount * 100)}%` : 'Edit'}</small>
          </button>`
        })}
        ${!rows.length ? html`<p>${query ? 'No matching bindings.' : 'Use Learn to add a binding.'}</p>` : nothing}
      </div>
      <footer><span>${d.saved ? 'Saved in this browser' : 'Storage unavailable · session only'}</span>
        <button @click=${() => { this.cancel(); this.resetting = true }}>Reset</button></footer>
    </article>`
  }
}
customElements.define('bindings-studio', BindingsStudio)
