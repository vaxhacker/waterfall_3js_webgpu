import { html, LitElement, nothing } from 'lit'
import { adjustable, isCommand, label, route, slider, type Route, type Target } from '../controls/bindings'
import { Devices, keySource, sourceLabel } from '../controls/devices'
import type { Parameter, Settings } from '../sim/settings'
import { curve, editOutput, reading, transfer } from './binding-output'
import { searchSettings } from './catalog'
import { emit } from './events'
import { gamepad, keyboard, type Mirror } from './gamepad-mirror'
import { VisibleMeter } from './visible-meter'
import styles from './styles/bindings.css'

const percent = (value: number) => `${Math.round(value * 100)}%`
const count = (n: number) => n === 1 ? '1 output' : `${n} outputs`
const layoutName = (source: string) => source.startsWith('raw:') ? `Raw · ${sourceLabel(source)}` : sourceLabel(source)

export class BindingsStudio extends LitElement {
  static override styles = styles
  static override properties = { preview: { type: Boolean }, settings: { attribute: false }, live: { attribute: false } }
  declare preview: boolean
  declare settings: Settings
  declare live?: Settings
  private devices = new Devices(() => {})
  private selected = 'pad:b11'
  private sequence = 0
  private follow = true
  private all = false
  private held = ''
  // The standalone window and WaterfallLISP can show the same router.
  // Hiding a second view must leave the first one's Test session alone.
  private static readonly testers = new WeakMap<Devices, BindingsStudio>()
  private get monitoring() { return this.devices.testing && !this.preview }
  private resetting = false
  private moving = ''
  private search = ''
  private searchMatches: Parameter[] = []
  private filter = ''
  private draft?: Route
  private editing: readonly Route[] | undefined
  private index = -1
  private listening?: AbortController

  constructor() {
    super()
    let previous = ''
    new VisibleMeter(this, 30, () => !this.preview, () => {
      const d = this.devices
      // Another open editor may have replaced this input's entire group.
      if (this.draft && this.editing !== d.routes[this.selected]) this.cancel()
      if (this.sequence !== d.sequence && this.follow && !this.listening && !this.resetting && !this.draft &&
          !this.moving && !this.all && this.keyboard === d.last.startsWith('key:')) this.selected = d.last
      this.sequence = d.sequence
      const next = JSON.stringify([d.revision, d.testing, d.status, d.last, ...d.levels, ...d.physical, ...this.routes.map(link => isCommand(link.target) ? d.signal(link) : d.envelope(link))])
      if (next !== previous) this.requestUpdate()
      previous = next
    }, () => this.stop())
  }

  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-bindings', (devices: Devices) => {
      this.devices = devices
      this.sequence = devices.sequence
    })
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.stop()
  }
  private get keyboard() { return this.selected.startsWith('key:') }
  private get routes() { return this.devices.routes[this.selected] ?? [] }
  private stop() {
    if (this.listening) this.cancel()
    if (BindingsStudio.testers.get(this.devices) === this) this.monitor()
    this.held = ''
  }
  private monitor() {
    if (this.listening) this.cancel()
    this.held = ''
    const d = this.devices
    if (d.testing) BindingsStudio.testers.delete(d)
    else BindingsStudio.testers.set(d, this)
    d.test(!d.testing)
    this.requestUpdate()
  }
  private cancel = () => {
    if (this.listening) {
      this.listening.abort()
      delete this.listening
      this.devices.learn = undefined
      this.devices.clear()
    }
    delete this.draft
    this.moving = this.search = ''
    this.resetting = false
    this.requestUpdate()
  }
  private pick = (id: string, follow = false) => {
    this.cancel()
    this.devices.tryInput('', 0)
    this.sequence = this.devices.sequence
    this.held = ''
    this.selected = id
    this.follow = follow
    this.all = false
    this.filter = ''
  }
  private capture = (source: string) => {
    const from = this.moving
    this.pick(source)
    if (source === from) return
    if (from) this.moving = from
    else if (!this.routes.length) this.edit(-1)
  }
  private learn = (from = '') => {
    this.cancel()
    this.moving = from
    this.all = false
    this.devices.clear()
    this.devices.learn = this.capture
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
      if (id && !e.repeat && id !== 'key:shift') this.capture(id)
    }, options)
    window.addEventListener('keyup', e => {
      if (e.key === 'Shift') this.capture('key:shift')
    }, options)
  }
  private edit(index: number) {
    this.follow = false
    this.index = index
    this.editing = this.devices.routes[this.selected]
    const suggestions: Target[] = ['+spray', '+mist', '+bloom', '+flow', '+wind', '+ripple']
    this.draft = this.routes[index] ?? route(suggestions.find(t => !this.routes.some(r => r.target === t)) ?? 'pause')
    this.requestUpdate()
  }
  private changed() {
    this.cancel()
    emit(this, 'bindings-change', null)
  }
  private apply(links: readonly Route[]) {
    if (this.draft && this.editing !== this.devices.routes[this.selected]) return this.cancel()
    this.devices.bind(this.selected, links, this.moving)
    this.changed()
  }
  private instructions(title: string, detail: string, confirm = '', action?: () => void) {
    return html`<section class="prompt" role="status">
      <strong>${title}</strong><span>${detail}</span>
      <div class="actions"><button @click=${this.cancel}>Cancel</button>
      ${action ? html`<button class="go" @click=${action}>${confirm}</button>` : nothing}</div>
    </section>`
  }

  private rack() {
    const d = this.devices
    const id = this.selected
    const live = this.live ?? this.settings
    const links = this.routes
    const level = d.level(id)
    if (this.listening) return this.instructions(this.moving ? `Move ${layoutName(this.moving)}` : 'Listening for input…',
      d.enabled ? 'Press a key or button, move a stick, or choose a control on the mirror.' : 'Press a key or choose a control on the mirror.')
    if (this.resetting) return this.instructions('Restore both layouts?', 'This replaces custom routes and restores the gamepad dead zone.',
      'Restore defaults', () => { d.reset(); this.pick('pad:b11', true); this.changed() })
    const from = d.routes[this.moving]
    if (from) {
      const names = (set: readonly Route[]) => set.map(link => label(link.target)).join(' · ')
      return this.instructions(`Move ${layoutName(this.moving)} to ${layoutName(id)}?`,
        `Move ${names(from)}.${links.length ? ` This replaces ${names(links)}.` : ''}`,
        links.length ? 'Replace' : 'Move', () => this.apply(from))
    }
    const draft = this.draft
    if (draft) return html`<div class="rack-head"><strong>${this.index < 0 ? 'New output' : 'Edit output'}</strong>
      <small>${layoutName(id)}</small></div>
      ${editOutput({
        link:draft, index:this.index, routes:links, base:this.settings, live, input:level, search:this.search, matches:this.searchMatches,
        update:(change, search) => {
          this.draft = {...draft, ...change}
          // Search the catalog only when the query changes, never on each meter tick.
          if (search !== undefined) {
            this.search = search
            this.searchMatches = searchSettings(search, this.settings).filter(adjustable).slice(0, 24)
          }
          this.requestUpdate()
        },
        remove:() => this.apply(links.filter((_, i) => i !== this.index)),
        cancel:this.cancel,
        save:() => this.apply(this.index < 0 ? [...links,draft] : links.map((link,i) => i === this.index ? draft : link)),
      })}`
    if (this.all) return this.matrix()
    return html`<div class="rack-head">
      <strong>${count(links.length)}</strong>
      <button @click=${() => { this.all = true; this.requestUpdate() }}>All routes</button>
    </div>
    <div class="outputs">
      ${links.map((link,i) => {
        const {target, amount, shape, mode, attack, release} = link
        const field = slider(target)
        const command = isCommand(target)
        const signal = d.signal(link)
        const type = field ? mode : command ? 'Press' : 'Motion'
        return html`<button class="output" aria-label=${`Edit ${label(target)}`} ?data-live=${!!signal}
          @click=${() => this.edit(i)}>
          <span class="cable"></span>
          <span class="graph">${curve(shape,command ? level : d.envelope(link))}<span>${shape}</span></span>
          <span class="details"><b>${label(target)}</b>
            <span>${type}${command ? ' · fires once' : ` · ${attack} / ${release} ms`}</span>
            ${field && this.settings ? reading(field,this.settings,live) : nothing}
          </span>
          <span class="amount"><b>${command ? '≥' : target.startsWith('-') ? '−' : ''}${amount}%</b>
            <small>${signal ? `${percent(signal)} out` : 'Edit'}</small></span>
          <span class="meter"><i style=${`width:${signal*100}%`}></i></span>
        </button>`
      })}
      ${links.length === 1 && links[0] ? transfer(links[0],level,d.signal(links[0])) : nothing}
      ${!links.length ? html`<p>This input is free. Connect it to a slider, camera movement or command.</p>` : nothing}
    </div>
    <div class="actions">
      ${links.length ? html`<button @click=${() => this.learn(id)}>Change input</button>` : nothing}
      <button class="go" @click=${() => this.edit(-1)}>+ Add output</button>
    </div>`
  }
  private matrix() {
    const filter = this.filter.toLowerCase().trim()
    const rows = Object.entries(this.devices.routes).filter(([id,links]) =>
      this.keyboard === id.startsWith('key:') && (!filter ||
      [layoutName(id),...links.map(link => label(link.target))].some(name => name.toLowerCase().includes(filter))))
    return html`<div class="rack-head"><strong>All routes</strong>
        <button @click=${() => this.pick(this.selected, this.follow)}>Back to outputs</button></div>
      <input type="search" aria-label="Filter bindings" placeholder="Filter by input or destination" .value=${this.filter}
        @input=${(e: InputEvent) => { this.filter = (e.target as HTMLInputElement).value; this.requestUpdate() }}>
      <div class="matrix">
        ${rows.map(([source, links]) => html`<button class="route" ?data-live=${!!this.devices.level(source)}
          @click=${() => this.pick(source)}>
          <b>${layoutName(source)}</b><span>→</span>
          <span>${links.map(link => label(link.target)).join(' · ')}</span>
        </button>`)}
        ${!rows.length ? html`<p>${filter ? 'No matching bindings.' : 'Use Learn to add a binding.'}</p>` : nothing}
      </div>`
  }

  private mirror() {
    const d = this.devices
    const selected = this.selected
    const level = d.level(selected)
    const mirror: Mirror = {
      selected,
      level:id => Math.max(d.physical.get(id) ?? 0, d.level(id), this.held === id ? 1 : 0),
      down:id => {
        if (this.listening) return this.capture(id)
        if (id !== selected || !this.draft) this.pick(id)
        this.held = id
        d.tryInput(id,1)
        this.requestUpdate()
      },
      up:id => {
        if (this.held !== id) return
        this.held = ''
        d.tryInput('',0)
        this.requestUpdate()
      },
      pick:id => this.listening ? this.capture(id) : this.pick(id),
    }
    const blocked = d.physical.has(selected) && !level
    return html`<div class="monitor">
      <div class="face">${this.keyboard ? keyboard(mirror) : gamepad(mirror)}</div>
      <div class="signal" ?data-live=${!!level}>
        <div class="source">
          <small>${blocked ? 'Release to arm' : this.monitoring ? 'Test input' : 'Input'}</small>
          <strong>${layoutName(selected)}</strong>
          <button aria-pressed=${this.follow} title="Select the last control used on this layout"
            ?disabled=${!!this.draft || !!this.listening || !!this.moving || this.resetting}
            @click=${() => {
              this.follow = !this.follow
              if (this.follow && d.last && this.keyboard === d.last.startsWith('key:')) this.pick(d.last,true)
              this.requestUpdate()
            }}>Follow</button>
          <b>${percent(level)}</b>
        </div>
        <div class="meter"><i style=${`width:${level*100}%`}></i></div>
        ${this.monitoring ? html`<div class="trial">Test level
          <input type="range" aria-label="Test level" min="0" max="100" .value=${String(Math.round(level*100))}
            @input=${(e: Event) => {
              this.follow = false
              d.tryInput(selected,(e.target as HTMLInputElement).valueAsNumber/100)
              this.requestUpdate()
            }}><button @click=${() => { d.tryInput('',0); this.requestUpdate() }}>Release</button></div>` :
          html`<small>${this.keyboard ? 'Choose a key or use Learn for other keys.' :
            'Select a control to see its outputs. Use Test to try it.'}</small>`}
      </div>
      ${this.keyboard ? nothing : html`<aside>
        <label><input type="checkbox" .checked=${d.enabled} @change=${() => {
          d.enabled = !d.enabled; d.save(); this.changed()
        }}> Enable gamepads</label>
        <label>Dead zone <input type="range" aria-label="Dead zone" min="5" max="50" .value=${String(Math.round(d.deadZone * 100))}
          @input=${(e: Event) => { d.deadZone = (e.target as HTMLInputElement).valueAsNumber / 100; this.requestUpdate() }}
          @change=${() => { d.save(); this.requestUpdate() }}> <b>${percent(d.deadZone)}</b></label>
      </aside>`}
    </div>`
  }

  protected override render() {
    const d = this.devices
    const status = this.keyboard ? 'Keyboard' : d.enabled ? d.status : 'Gamepads off'
    return html`<article ?inert=${this.preview}>
      <nav>
        <button aria-pressed=${!this.keyboard} @click=${() => this.pick('pad:b11', true)}>Gamepad</button>
        <button aria-pressed=${this.keyboard} @click=${() => this.pick('key:w', true)}>Keyboard</button>
        <span class="status" title=${status} ?data-live=${this.keyboard || (d.enabled && d.hasPad)}>
          ${this.monitoring ? 'Testing · Scene controls paused' : this.keyboard ? 'Keyboard active' : status}</span>
        <button class="test" aria-pressed=${this.monitoring} @click=${this.monitor}>${this.monitoring ? 'End test' : 'Test'}</button>
        <button class="go" ?disabled=${this.preview || !!this.listening} @click=${() => this.learn()}>+ Learn</button>
      </nav>
      <main>${this.mirror()}<div class="rack">${this.rack()}</div></main>
      <footer>
        <span>${d.saved ? 'Saved in this browser' : 'Storage unavailable · session only'}</span>
        <button @click=${() => { this.cancel(); this.resetting = true }}>Reset</button>
      </footer>
    </article>`
  }
}
customElements.define('bindings-studio', BindingsStudio)
