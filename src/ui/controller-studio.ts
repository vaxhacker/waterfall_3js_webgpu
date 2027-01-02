import { midiPanel } from '@waterfallsim/studio/ui/controllers/midi-panel'
import { keyed } from 'lit/directives/keyed.js'
import { identify, legends } from '@waterfallsim/studio/controls/controllers/catalog'
import { copyProgram, type Program } from '@waterfallsim/studio/controls/controllers/profiles'
import { setDial } from '@waterfallsim/studio/ui/controllers/pad-controls'
import type { PadRow } from '@waterfallsim/studio/ui/controllers/device-list'
import '@waterfallsim/studio/ui/controllers/device-list'
import '@waterfallsim/studio/ui/controllers/program-picker'
import { midiSource, plainInput } from '@waterfallsim/sdk/input/names'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { explorerChord, explorerCommands, type ExplorerAction } from '@waterfallsim/studio/controls/explorer-keys'
import { appCommands, assignableSource, scopes, type Scope } from '@waterfallsim/studio/controls/app-bindings'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import type { BindingView } from '@waterfallsim/studio/controls/profiles'
import { html, LitElement, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { isTrigger, hostName, type Target, type Route } from '@waterfallsim/studio/controls/bindings'
import { Devices, sourceLabel } from '@waterfallsim/studio/controls/devices'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { SceneBindings } from '@waterfallsim/studio/ui/binding-curve'
import { emit } from '@waterfallsim/studio/ui/events'
import type { MirrorInput } from '@waterfallsim/studio/ui/input-mirror'
import { rangeInput } from '@waterfallsim/sdk/controls/range'
import { sensePanel } from '@waterfallsim/studio/ui/sense-panel'
import { routeDigits } from '@waterfallsim/studio/ui/route-digits'
import { signalMeter, signalPercent } from '@waterfallsim/studio/ui/signal-meter'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import '@waterfallsim/studio/ui/binding-editor'
import '@waterfallsim/studio/ui/binding-outputs'
import '@waterfallsim/studio/ui/input-mirror'
import '@waterfallsim/studio/ui/shortcut-editor'
import shared from './styles/binding-controls.css'
import lcd from './styles/route-display.css'
import styles from './styles/bindings.css'

const saveLabels: Record<Devices['saveState'], string> = {
  defaults: 'Default controls',
  saved: 'Saved in this browser',
  unavailable: 'Storage unavailable · session only',
  unreadable: 'Unreadable layout · session only',
  changed: 'Layout changed · session only',
}
const empty: readonly Route[] = []
const count = (n: number, scene: boolean) => `${n} ${scene ? 'scene ' : ''}${n === 1 ? 'output' : 'outputs'}`
const layoutName = (source: string) => source.startsWith('raw:') ? `Raw · ${sourceLabel(source)}` : sourceLabel(source)

export class ControllerStudio extends LitElement {
  static override styles = [shared, lcd, styles]
  static override properties = { notePanel: { attribute: false }, router: { attribute: false }, preview: { type: Boolean }, settings: { attribute: false }, live: { attribute: false } }
  protected sceneFields?: SceneBindings
  declare notePanel?: (view: {
    disabled: boolean; revision: number; keyboard: boolean; midi?: number | undefined; port: number | undefined; buttons: readonly string[] | undefined
  }) => unknown
  declare router?: Devices
  declare preview: boolean
  declare settings: Settings
  declare live?: Settings
  private devices = new Devices(() => {})
  private selected = 'pad:b11'
  private previousInput?: Devices
  private sequence = 0
  private follow = true
  private all = false
  private scope: Scope | undefined
  // The standalone window and WaterfallScript can show the same router.
  // Hiding a second view must leave the first one's Test session alone.
  private static readonly testers = new WeakMap<Devices, ControllerStudio>()
  private get monitoring() { return this.devices.testing && !this.preview }
  private resetting = false
  private moving?: { source: string; routes: readonly Route[]; destination?: readonly Route[] }
  private filter = ''
  private port: number | undefined
  private feedbackOpen = false
  private senseOpen = false
  private speaker = ''
  private chooseSpeaker = (useDefault: boolean) => {
    this.speaker = 'Choosing…'
    this.requestUpdate()
    emit(this, 'choose-speaker', { useDefault, done: (status: string) => {
      this.speaker = status
      this.requestUpdate()
    } })
  }
  private editing?: { index: number; routes: readonly Route[] }
  private listening?: AbortController

  constructor() {
    super()
    let previous = ''
    new VisibleMeter(this, 30, () => !this.preview, () => {
      const d = this.devices
      const input = this.input
      if (this.trackInput(input) && this.follow && !this.listening && !this.resetting && !this.editing &&
          !this.moving && !this.all && this.follows(input.last)) this.selected = plainInput(input.last)
      const audio = this.port === undefined ? undefined : d.ports.sounds.get(this.port)
      const next = JSON.stringify([d.revision, d.midi.revision, input.ports.revision, audio?.status, audio?.active, audio?.busy,
        ...[...input.ports.connected].map(([i, output]) => [i, output.mode, input.padReadings(i)?.size]),
        ...(this.port === undefined ? [] : input.padReadings(this.port) ?? []), d.testing, d.monitor?.app, this.action, input.status, input.last, ...input.levels,
        d.triggers.status, d.triggers.busy, d.triggers.connected, d.triggers.strength,
        this.senseOpen && [!!d.triggers.input, d.triggers.haptics.status, d.take.recording, d.take.playing, d.take.duration.toFixed(1)],
        ...input.physical, ...this.routes.map(link => isTrigger(link.target) ? d.signal(link) : d.envelope(link))])
      if (next !== previous) this.requestUpdate()
      previous = next
    }, () => this.stop())
  }

  override connectedCallback() {
    super.connectedCallback()
    const attach = (devices: Devices) => {
      this.devices = devices
      if (devices.host) this.selected = Object.keys(devices.routes).find(id => id.startsWith('pad:')) ?? 'pad:b0'
      this.trackInput(this.input)
    }
    if (this.router) attach(this.router)
    else emit(this, 'get-bindings', attach)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.stop()
  }
  private get input() { return this.devices.monitor?.device ?? this.devices }
  private get action() { return this.devices.monitor?.assignments.get(this.selected) }
  // Each adapter counts its own presses. On a handoff, don't select its
  // last key again unless the player is still holding it.
  private trackInput(input: Devices) {
    const changed = this.previousInput === input ? this.sequence !== input.sequence : input.levels.has(input.last)
    this.previousInput = input
    this.sequence = input.sequence
    return changed
  }
  private get midi() { return midiSource(this.selected) }
  private get keyboard() { return this.selected.startsWith('key:') }
  private get program() { return this.devices.program(this.port) }
  private get routes() { return this.program.routes[this.selected] ?? empty }
  private get hardware() { return this.port === undefined ? undefined : this.input.ports.connected.get(this.port) }
  private source(id: string) { return this.input.displayId(id, this.port) }
  private follows(id: string) {
    const key = plainInput(id)
    if (this.midi?.port !== midiSource(key)?.port || this.keyboard !== key.startsWith('key:') || this.source(key) !== id) return false
    return this.port === undefined || this.input.padReadings(this.port)?.has(key)
  }
  private stop() {
    if (this.listening) this.cancel()
    if (ControllerStudio.testers.get(this.devices) === this) this.monitor()
  }
  private monitor() {
    if (this.listening) this.cancel()
    const d = this.devices
    if (d.testing) ControllerStudio.testers.delete(d)
    else ControllerStudio.testers.set(d, this)
    d.test(!d.testing)
    this.requestUpdate()
  }
  private cancel = () => {
    if (this.listening) {
      this.listening.abort()
      delete this.listening
    }
    delete this.editing
    delete this.moving
    this.resetting = false
    this.requestUpdate()
  }
  private pick = (id: string, follow = false) => {
    this.cancel()
    this.devices.tryInput('', 0)
    this.trackInput(this.input)
    this.senseOpen = false
    if (id.startsWith('key:') || midiSource(id)) this.port = undefined
    this.selected = id
    this.feedbackOpen = false
    this.follow = follow
    this.all = false
    this.filter = ''
  }
  /** Select on the full window. Leave pending edits and another view’s
   * Test session alone, including when the request arrived via WaterfallScript. */
  reveal({ source, test }: BindingView) {
    const d = this.devices
    if (this.preview || this.editing || d.learn || this.resetting || this.moving)
      return `Finish the current edit in ${appTitles.bindings} first.`
    if (d.testing && ControllerStudio.testers.get(d) !== this)
      return `End Test in the other ${appTitles.bindings} panel first.`
    this.scope = undefined
    this.port = undefined
    this.feedbackOpen = false
    this.pick(source)
    if (test !== undefined) {
      if (d.testing !== (test !== null)) this.monitor()
      if (test !== null) d.tryInput(source, test / 100)
    }
    return undefined
  }
  private capture = (source: string) => {
    if (!source.startsWith('key:') && source.includes('|')) {
      const port = Number(source.split('|')[1])
      if (port !== this.port && this.moving) return this.cancel()
      this.port = port
      source = plainInput(source)
    }
    if (this.port !== undefined && this.moving && (source.startsWith('key:') || midiSource(source))) return this.cancel()
    const move = this.moving
    this.pick(source)
    if (source === move?.source) return
    if (move) this.moving = { ...move, destination: this.routes }
    else if (!this.scope && !this.routes.length) this.edit(-1)
  }
  private learn = (from = '') => {
    this.cancel()
    this.feedbackOpen = false
    if (from) this.moving = { source: from, routes: this.routes }
    this.all = false
    this.listening = new AbortController()
    const options = { capture: true, signal: this.listening.signal }
    window.addEventListener('blur', this.cancel, { signal: this.listening.signal })
    window.addEventListener('pointerdown', e => {
      if (!e.composedPath().includes(this)) this.cancel()
    }, options)
    inputDispatcher.learn(this.devices, () => this.checkVisibility(), this.capture, this.cancel, options.signal, this.port)
  }
  private edit(index: number) {
    this.follow = false
    this.editing = { index, routes: this.routes }
    this.requestUpdate()
  }
  private changed(savedInput: string | null = null) {
    this.cancel()
    emit(this, 'bindings-change', savedInput)
  }
  private get stale() {
    if (this.moving) return this.moving.routes !== this.program.routes[this.moving.source] || this.moving.destination !== this.routes
    return !!this.editing && this.editing.routes !== this.routes
  }
  private apply(links: readonly Route[]) {
    // Another editor may have replaced either group before the next meter tick.
    if (this.stale) return this.requestUpdate()
    const added = links.some(link => !this.routes.some(old =>
      old.target === link.target && old.amount === link.amount && old.shape === link.shape &&
      old.attack === link.attack && old.release === link.release && old.mode === link.mode))
    this.devices.bind(this.selected, links, this.moving?.source, this.port)
    this.changed(added && this.devices.saved ? this.selected : null)
  }
  private instructions(title: string, detail: string, confirm = '', action?: () => void) {
    return html`<section class="prompt" role="status">
      <strong>${title}</strong><span>${detail}</span>
      <div class="actions"><button @click=${this.cancel}>Cancel</button>
      ${action ? html`<button class="go" @click=${action}>${confirm}</button>` : nothing}</div>
    </section>`
  }

  private nameFor(id: Target) {
    return this.devices.host ? hostName(id, this.devices.host) : this.sceneFields!.outputName(id, this.settings)
  }
  private rack() {
    const d = this.devices
    const id = this.selected
    const live = this.live ?? this.settings
    const links = this.routes
    const level = d.level(d.displayId(id, this.port))
    if (this.listening) return this.instructions(this.moving ? `Move ${layoutName(this.moving.source)}` : 'Listening for input…',
      'Press a key, move a gamepad or MIDI control, or select a source below.')
    if (this.resetting) return this.instructions('Restore default bindings?', 'This resets all controller slots, bindings, shortcuts and DualSense settings, and clears the current take. Saved presets stay available.',
      'Restore defaults', () => { d.reset(); this.chooseDevice('gamepad'); this.changed() })
    if (this.moving) {
      if (this.stale) return this.instructions('An input changed in another view.', 'Cancel and start the move again to review its current outputs.')
      const { source, routes: from } = this.moving
      const names = (set: readonly Route[]) => set.map(link => this.nameFor(link.target)).join(' · ')
      return this.instructions(`Move ${layoutName(source)} to ${layoutName(id)}?`,
        `Move ${names(from)}.${links.length ? ` This replaces ${names(links)}.` : ''}`,
        links.length ? 'Replace' : 'Move', () => this.apply(from))
    }
    if (this.editing) {
      const { index, routes } = this.editing
      return html`<div class="rack-head"><strong>${index < 0 ? 'New output' : 'Edit output'}</strong>
        <small>${layoutName(id)}</small></div>
        <binding-editor .sceneFields=${this.sceneFields} .targets=${d.host} .routes=${routes} .index=${index} .stale=${this.stale}
          .base=${this.settings} .live=${live} .input=${level}
          @cancel-binding=${this.cancel}
          @remove-binding=${() => this.apply(routes.filter((_, i) => i !== index))}
          @save-binding=${({ detail }: CustomEvent<Route>) =>
            this.apply(index < 0 ? [...routes, detail] : routes.map((link, i) => i === index ? detail : link))}>
        </binding-editor>`
    }
    if (this.scope) return this.shortcuts(this.scope)
    if (this.all) return this.matrix()
    return html`<div class="rack-head">
      <strong>${count(links.length, !!d.monitor)}</strong>
      <div class="actions">
        ${d.host ? nothing : html`<button @click=${() => { this.scope = scopes[0]; this.follow = false; this.requestUpdate() }}>App shortcuts</button>`}
        <button @click=${() => { this.all = true; this.requestUpdate() }}>All routes</button>
      </div>
    </div>
    ${!d.host && (id === 'key:arrowleft' || id === 'key:arrowright') ? html`<small>In tours this key changes stops.
      With no outputs it also browses scenes on the canvas.</small>` : nothing}
    <binding-outputs .sceneFields=${this.sceneFields} .targets=${d.host} .rows=${links.map((link, i) => {
        const active = d.links(d.displayId(id, this.port))?.[i] ?? link
        return { link, signal: d.signal(active), envelope: d.envelope(active) }
      })}
      .input=${level} .base=${this.settings} .live=${live}
      @edit-output=${(e: CustomEvent<number>) => this.edit(e.detail)}></binding-outputs>
    <div class="actions">
      ${links.length ? html`<button @click=${() => this.learn(id)}>Change input</button>` : nothing}
      <button class="go" @click=${() => this.edit(-1)}>+ Add output</button>
    </div>`
  }
  private shortcuts(scope: Scope) {
    const d = this.devices
    const source = this.selected
    const input = layoutName(source)
    const app = appTitles[scope]
    const actions = Object.entries(appCommands[scope])
    const assigned = d.apps.lookup(scope, source)
    const allowed = assignableSource(source)
    const save = (action?: string) => {
      if (!d.apps.assign(scope, source, action, assigned)) return this.requestUpdate()
      d.save()
      this.changed()
    }
    return html`<div class="rack-head"><strong>App shortcuts</strong>
      <button @click=${() => { this.scope = undefined; this.requestUpdate() }}>Back to outputs</button>
    </div>
    ${scopes.length === 1 ? html`<b>${app}</b>` : html`<select aria-label="App" .value=${scope}
      @change=${(e: Event) => { this.scope = (e.target as HTMLSelectElement).value as Scope; this.requestUpdate() }}>
      ${scopes.map(id => html`<option value=${id}>${appTitles[id]}</option>`)}
    </select>`}
    <small>Only while ${app} has focus. Select an input or use Learn.</small>
    <div class="assignment" role="status">
      <strong>${input}</strong>
      ${!allowed ? 'Reserved for navigation or modifiers.' : assigned
        ? html`<span>${actions.find(([id]) => id === assigned)?.[1]}</span>
          <button class="remove" @click=${() => save()}>Remove</button>`
        : 'Choose an action below.'}
    </div>
    ${allowed && this.routes.length ? html`<small>Scene outputs stay assigned outside ${app} ·
      ${this.routes.map(link => this.nameFor(link.target)).join(' · ')}</small>` : nothing}
    <div class="matrix">${actions.map(([id, title]) => {
      const sources = Object.entries(d.apps.layout[scope] ?? {}).filter(([, action]) => action === id)
      return html`<button class="route" aria-label="Assign ${input} to ${title}"
        ?disabled=${!allowed || !!assigned} ?data-live=${this.monitoring && assigned === id && d.level(source) >= .55}
        @click=${() => save(id)}>
        <b>${title}</b><span>←</span><span>${sources.map(([key]) => layoutName(key)).join(' · ') || 'Unassigned'}</span>
      </button>`
    })}</div>`
  }
  private matrix() {
    const filter = this.filter.toLowerCase().trim()
    const rows = Object.entries(this.program.routes).filter(([id,links]) =>
      this.midi?.port === midiSource(id)?.port && this.keyboard === id.startsWith('key:') && (!filter ||
      [layoutName(id),...links.map(link => this.nameFor(link.target))].some(name => name.toLowerCase().includes(filter))))
    return html`<div class="rack-head"><strong>All routes</strong>
        <button @click=${() => this.pick(this.selected, this.follow)}>Back to outputs</button></div>
      <input type="search" aria-label="Filter bindings" placeholder="Filter by input or destination" .value=${this.filter}
        @input=${(e: InputEvent) => { this.filter = (e.target as HTMLInputElement).value; this.requestUpdate() }}>
      <div class="matrix">
        ${repeat(rows, ([source]) => source, ([source, links]) => html`<button class="route" ?data-live=${!!this.devices.level(this.devices.displayId(source, this.port))}
          @click=${() => this.pick(source)}>
          <b>${layoutName(source)}</b><span>→</span>
          <span>${links.map(link => this.nameFor(link.target)).join(' · ')}</span>
        </button>`)}
        ${!rows.length ? html`<p>${filter ? 'No matching bindings.' : 'Use Learn to add a binding.'}</p>` : nothing}
      </div>`
  }

  private onMirror = ({ detail: { source, phase } }: CustomEvent<MirrorInput>) => {
    if (phase === 'release') this.devices.tryInput('', 0)
    else if (this.listening) return this.capture(source)
    else {
      if (phase === 'select' || source !== this.selected || !this.editing) this.pick(source)
      if (phase === 'press') this.devices.tryInput(this.source(source), 1)
    }
    this.requestUpdate()
  }
  private mirror() {
    const d = this.devices
    const selected = this.selected
    const input = this.input
    const readings = this.port === undefined ? input.physical : input.padReadings(this.port)
    const level = this.port === undefined || this.monitoring || readings?.has(selected) ? input.level(this.source(selected)) : 0
    const levels = this.port === undefined ? input.snapshot() : input.padSnapshot(this.port)
    for (const [id, value] of readings ?? []) levels.set(id, Math.max(levels.get(id) ?? 0, value))
    const blocked = readings?.has(selected) && !level
    const calibration = this.keyboard || this.midi ? nothing : this.controls(false)
    return html`<div class="monitor">
      ${this.notePanel ? this.notePanel({
        disabled: !!d.learn || d.testing || this.preview || !!this.moving || this.resetting,
        revision: d.revision, keyboard: this.keyboard, midi: this.midi?.port, port: this.port, buttons: this.hardware?.model.buttons,
      }) : nothing}
      ${this.notePanel ? nothing : calibration}
      ${this.midi ? midiPanel(d.midi, selected, levels, id => this.listening ? this.capture(id) : this.pick(id)) : html`<input-mirror .layout=${this.keyboard ? 'keyboard' : 'gamepad'}
        .buttons=${this.hardware?.model.buttons} .selected=${selected} .levels=${levels} @mirror-input=${this.onMirror}></input-mirror>`}
      <div class="signal" ?data-live=${!!level}>
        <div class="lcd display"><div class="source">
          <small>${blocked ? 'Release to arm' : this.monitoring ? 'Test input' : 'Input'}</small>
          <strong>${layoutName(selected)}</strong>
          <button aria-pressed=${this.follow} title="Select the last control used on this layout"
            ?disabled=${!!this.editing || !!this.listening || !!this.moving || this.resetting}
            @click=${() => {
              this.follow = !this.follow
              if (this.follow && input.last && this.follows(input.last)) this.pick(plainInput(input.last),true)
              this.requestUpdate()
            }}>Follow</button>
          <b class="digits">${routeDigits(signalPercent(level))}<span>${signalPercent(level)}</span></b>
        </div>
        ${signalMeter(`${layoutName(selected)} input`, level)}</div>
        ${this.monitoring ? html`<div class="trial">Test level
          ${rangeInput({ label: 'Test level', value: Math.round(level * 100), min: 0, max: 100, step: 1, unit: '%',
            tip: d.host ? 'Try this input without changing the project.' : 'Try this input without changing the scene.', change: value => {
              this.follow = false
              d.tryInput(this.source(selected), value / 100)
              this.requestUpdate()
            } })}
          <button @click=${() => { d.tryInput('',0); this.requestUpdate() }}>Release</button></div>` :
          html`<small>${d.monitor ? 'Scene outputs paused. Use Test to try them.' :
            this.keyboard ? 'Choose a key or use Learn for other keys.' :
            'Select a control to see its outputs. Use Test to try it.'}</small>`}
      </div>
      ${this.keyboard || this.midi ? nothing : html`<aside>
        <label><input type="checkbox" .checked=${d.enabled} @change=${() => {
          d.enabled = !d.enabled; d.save(); this.changed()
        }}> Enable gamepads</label>
        <button aria-pressed=${this.feedbackOpen} @click=${() => {
          this.cancel()
          this.feedbackOpen = !this.feedbackOpen
        }}>${this.feedbackOpen ? 'Bindings' : d.host?.haptics === false ? 'Sound cues' : 'Haptics & sound'}</button>
      </aside>`}
      ${this.notePanel ? calibration : nothing}
    </div>`
  }

  private readonly assignExplorer = (action: ExplorerAction, chord: string) => {
    const error = this.devices.explorer.assign(action, chord)
    if (!error) this.saveExplorer()
    return error
  }
  private saveExplorer() {
    this.devices.save()
    this.changed()
  }

  private chooseDevice = (choice: number | 'gamepad' | 'keyboard' | `midi:${number}`) => {
    this.scope = undefined
    this.port = typeof choice === 'number' ? choice : undefined
    if (typeof choice === 'string' && choice.startsWith('midi:')) {
      return this.pick(Object.keys(this.devices.routes).find(id => id.startsWith(choice + ':')) ?? choice + ':1:cc1', true)
    }
    this.pick(choice === 'keyboard' ? (this.devices.host ? 'key: ' : 'key:w') : this.devices.host?.notes ? 'pad:b0' : 'pad:b11', true)
  }

  private devicesList() {
    const { book } = this.devices
    const { connected } = this.input.ports
    const ports = new Set([...book.slots.keys(), ...connected.keys()])
    if (this.port !== undefined) ports.add(this.port)
    const rows: PadRow[] = [...ports].sort((a,b) => a - b).map(port => ({
      port, model:connected.get(port)?.model ?? identify(''), connected:connected.has(port),
      active:!!this.input.padReadings(port)?.size, title:this.devices.program(port).title,
    }))
    return html`<controller-list .padsFirst=${!!this.notePanel} .rows=${rows} .midi=${this.devices.midi.describe()} .current=${this.midi ? 'midi:'+this.midi.port : this.keyboard ? 'keyboard' : this.port ?? 'gamepad'}
      .removable=${this.port !== undefined && book.slots.has(this.port)}
      @pick-device=${(e: CustomEvent) => this.chooseDevice(e.detail)}
      @add-device=${() => {
        let port = 0
        while (ports.has(port)) port++
        this.devices.setProgram(port, this.devices.program())
        this.chooseDevice(port)
        this.changed()
      }}
      @remove-device=${({ detail }: CustomEvent<number>) => {
        this.devices.removeProgram(detail)
        this.chooseDevice('gamepad')
        this.changed()
      }}></controller-list>`
  }

  private presets() {
    const d = this.devices, p = this.program
    const model = this.hardware?.model
    return keyed(this.port, html`<controller-program .presets=${d.host?.presets} .program=${p} .saved=${new Map(d.book.saved)}
      .tip=${p.edited ? 'Edited layout · Save as a preset to keep a separate copy.' : model ? legends(model, p.tip) : p.tip}
      .disabled=${!!this.editing || !!this.listening || this.resetting || !!this.moving}
      @load-program=${({ detail }: CustomEvent<Program>) => {
        d.setProgram(this.port, detail)
        this.pick(d.host?.notes ? 'pad:b0' : 'pad:b7', true)
        this.changed()
      }}
      @save-program=${({ detail }: CustomEvent<string>) => {
        const preset = copyProgram({ ...this.program, title:detail, tip:'Saved controller layout', edited:false })
        d.book.saved.set(detail, preset)
        d.setProgram(this.port, preset)
        this.changed()
      }}
      @delete-program=${({ detail }: CustomEvent<string>) => {
        d.book.saved.delete(detail)
        d.save(true)
        this.changed()
      }}></controller-program>`)
  }

  private controls(feedback: boolean) {
    const d = this.devices, output = this.hardware, port = this.port
    const audio = port === undefined ? undefined : d.ports.sounds.get(port)
    const extended = !!output?.model.hid || port === undefined
    const hid = d.triggers.connected && (port === undefined || d.ports.owns(port))
    const status = hid ? d.triggers.haptics.active ? 'USB haptics' : 'DualSense feedback' :
      output?.mode === 'trigger-rumble' ? 'Grip and trigger rumble' :
      output?.mode ? 'Standard vibration' : output ? 'No rumble reported by this browser.' : 'Saved settings for gamepads'
    return keyed(port, html`<pad-controls .soundOnly=${d.host?.haptics === false} .external=${!!d.host} .program=${this.program} .feedback=${feedback}
      .extended=${extended} .status=${status} .canChoose=${!!output && !this.monitoring && !d.learn}
      .sound=${audio?.status} .soundOn=${!!audio?.active} .busy=${!!audio?.busy}
      @pad-dial-change=${({ detail }: CustomEvent) => {
        d.editProgram(port, p => setDial(p, detail.key, detail.value))
        this.requestUpdate()
      }}
      @pad-beat=${({ detail }: CustomEvent<boolean>) => {
        d.editProgram(port, p => { p.sense.beat = detail })
        this.requestUpdate()
      }}
      @pad-sound=${() => {
        if (port !== undefined) d.ports.toggleSound(port)
        this.requestUpdate()
      }}></pad-controls>`)
  }

  protected override render() {
    const d = this.devices
    const input = this.input
    const label = this.midi ? d.midi.status : this.keyboard ? 'Keyboard active' : !d.enabled ? 'Gamepads off' : this.port === undefined ? input.status :
      `Controller ${this.port + 1} · ${this.hardware?.id ?? 'Offline'}`
    const status = this.senseOpen ? (d.triggers.connected ? 'DualSense connected' : 'DualSense settings') :
      d.monitor ? `${d.monitor.app} · ${this.action ?? 'Unassigned'} · ${label}` : label
    const connected = this.senseOpen ? d.triggers.connected : this.midi ? d.midi.connected : this.keyboard || (d.enabled && input.hasPad)
    return html`<article ?inert=${this.preview}>
      <nav>
        ${d.host?.notes && (this.keyboard || this.midi) ? nothing : html`<button aria-pressed=${this.senseOpen} @click=${() => {
          this.cancel()
          this.senseOpen = !this.senseOpen
          if (this.senseOpen && (this.keyboard || this.midi)) this.selected = 'pad:b11'
          this.requestUpdate()
        }}>DualSense</button>`}
        <span class="status" title=${status} ?data-live=${connected}>
          ${this.monitoring ? (d.host ? 'Testing · Controls paused' : 'Testing · Scene controls paused') : status}</span>
        <button class="test" aria-pressed=${this.monitoring} @click=${this.monitor}>${this.monitoring ? 'End test' : 'Test'}</button>
        ${this.senseOpen ? nothing : html`<button class="go" ?disabled=${this.preview || !!this.listening}
          @click=${() => this.learn()}>+ Learn</button>`}
      </nav>
      <div class="workspace">${this.devicesList()}<div class="panel">
      ${this.senseOpen ? sensePanel(d, () => this.changed(), () => this.requestUpdate(), this.chooseSpeaker, this.speaker,
        this.hardware?.model.hid ? this.port : undefined) :
        html`${this.midi ? nothing : this.keyboard ? d.host && !d.host.explorerShortcuts ? nothing : html`<shortcut-editor scope="Explorer" .commands=${explorerCommands} .layout=${d.explorer.layout}
        .chord=${explorerChord} .assign=${this.assignExplorer} @learn-shortcut=${this.cancel}
        @reset-shortcuts=${() => { d.explorer.reset(); this.saveExplorer() }}>
        <p>For Explorer and its panels. Use Command for Ctrl on a Mac.</p>
      </shortcut-editor>` : this.presets()}
      <main>${this.mirror()}<div class="rack">${this.feedbackOpen && !this.keyboard ?
        this.controls(true) : this.rack()}</div></main>`}
      </div></div>
      <footer>
        <span>${saveLabels[d.saveState]}</span>
        <button @click=${() => { this.cancel(); this.feedbackOpen = this.senseOpen = false; this.resetting = true }}>Reset</button>
      </footer>
    </article>`
  }
}
customElements.define('controller-studio', ControllerStudio)

/** Install the same controller editor in a standalone Studio desktop. */
export function controllerApp(devices: Devices, speaker?: (useDefault: boolean) => Promise<string>,
  notePanel?: ControllerStudio['notePanel']): DesktopApp {
  type SpeakerRequest = CustomEvent<{ useDefault: boolean; done: (message: string) => void }>
  async function choose({ detail }: SpeakerRequest) {
    try {
      detail.done(speaker ? await speaker(detail.useDefault) : 'Audio output selection is unavailable.')
    } catch { detail.done('Unable to select that speaker.') }
  }
  return {
    id: 'bindings', title: appTitles.bindings, width: 1040, icon: 'keys',
    view: () => html`<controller-studio .router=${devices} .notePanel=${notePanel} @choose-speaker=${choose}></controller-studio>`,
  }
}
