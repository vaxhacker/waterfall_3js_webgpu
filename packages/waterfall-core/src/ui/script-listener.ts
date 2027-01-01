import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import type { Action } from '@waterfallsim/studio/ui/script-panel'
import type { StudioHost } from '@waterfallsim/studio/ui/script-studio'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import type { EditHistory } from '@waterfallsim/studio/scene/edit-history'
import { eventLog } from '@waterfallsim/studio/scene/event-log'
import { closers, pairAt } from '@waterfallsim/studio/ui/script-prompt'
import type { MeterReader } from '@waterfallsim/studio/scene/mixer'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { AppId } from '@waterfallsim/studio/ui/app-directory'
import '@waterfallsim/studio/ui/ascii-picture'
import '@waterfallsim/studio/ui/command-log'
import '@waterfallsim/studio/ui/command-appearance'
import type { Appearance } from '@waterfallsim/studio/ui/command-appearance'
import { styleMap } from 'lit/directives/style-map.js'
import type { Line } from '@waterfallsim/studio/ui/script-shown'
import '@waterfallsim/studio/ui/movable-tabs'
import type { TabRequest } from '@waterfallsim/studio/ui/tab-group'
import { schemes, type ScriptSession, ScriptTerminals } from '@waterfallsim/studio/ui/script-terminals'
import { inputLimit, type CommandPrompt } from '@waterfallsim/studio/ui/command-prompt'
import type { SceneVisit } from '@waterfallsim/studio/ui/encascada/scene-visit'
import { emit } from '@waterfallsim/studio/ui/events'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { waterfall } from '@waterfallsim/studio/ui/falls-text'
import type { Answer, AppView } from '@waterfallsim/studio/ui/scene-script'
import { KeepInView } from '@waterfallsim/studio/ui/keep-in-view'
import { examples } from '@waterfallsim/studio/ui/script-help'
import { allFields } from '@waterfallsim/studio/ui/script-names'
import { AnswerFeed, type ScriptAnswer } from '@waterfallsim/studio/ui/script-answer'
import type { GlideEdit } from '@waterfallsim/studio/ui/setting-glides'
import '@waterfallsim/studio/ui/size-grip'
import styles from './styles/script-listener.css'

const prompt = 'WS>'
const settingsCount = allFields().length.toLocaleString('en')

/** Only answers show these. They look for themselves what is new, so the prompt
 * is not drawn again with every picture of the scene. */
const followed = {
  visit: { attribute: false },
  hostApp: { attribute: false }, live: { attribute: false }, pins: { attribute: false }, sceneName: { attribute: false }, running: { type: Boolean },
  readTime: { attribute: false }, meters: { attribute: false }, sampleRate: { attribute: false },
}

/** Connect the WaterfallScript REPL to the scene.
 *
 * @fires glide-settings settings to move over time, with any immediate changes in the same edit
 * @fires stop-glides the settings to leave where they are, or all of them
 * @fires open-app the app to open
 * @fires close-app the app to close
 */
export class WaterfallScriptListener extends LitElement {
  static override styles = styles
  static override properties = {
    ...followed, session: { attribute: false }, settings: { attribute: false }, readOpened: { attribute: false }, history: { attribute: false }, moving: {}, readOpenApps: { attribute: false }, noHdr: { attribute: false }, preview: { type: Boolean }, revision: { state: true }, editing: { state: true },
  }
  /** Supply the same object before mounting a replacement view to reopen its
   * terminals. Standalone listeners and previews start with private state. */
  declare session: ScriptSession | undefined
  private readonly local: ScriptSession = {}
  private get state() { return this.preview ? this.local : this.session ?? this.local }
  private get terminals() {
    const state = this.state
    state.terminals ??= new ScriptTerminals()
    return state.terminals
  }
  declare hostApp: StudioHost | undefined
  /** The saved values of the scene being edited. */
  declare settings: Settings
  /** The scene as it is right now, with everything that moves it. */
  declare live: Settings | undefined
  declare pins: readonly Field[]
  declare sceneName: string | undefined
  declare visit: object | undefined
  declare running: boolean
  declare readTime: (() => number) | undefined
  /** Set while there is sound. */
  declare meters: MeterReader | undefined
  declare sampleRate: number | undefined
  /** Stands for the scene or tour that was opened last. */
  declare readOpened: (() => object) | undefined
  declare history: EditHistory | undefined
  declare moving: AppView['moving']
  declare readOpenApps: (() => ReadonlySet<AppId>) | undefined
  /** Why HDR can't be turned on here, when it can't. */
  declare noHdr: string | undefined
  declare preview: boolean
  private declare editing: boolean
  private declare revision: number
  private readonly sight = new KeepInView(this, '.screen', 'command-prompt')
  private readonly feed = new AnswerFeed()

  constructor() {
    super()
    this.preview = this.running = false
    this.pins = []
    this.editing = false
    this.revision = 0
  }
  private get app(): AppView {
    const { noHdr, history, moving } = this
    const instances = new Map([...this.feed.panels].map(([id, p]) => [id, p.view.panel.title]))
    return { instances, automation: this.hostApp?.automation, bindings: this.hostApp?.bindings?.read, clock: this.hostApp?.clock(), tours: this.hostApp?.tours, noHdr, history, moving, openApps: this.readOpenApps?.() ?? new Set(), events: eventLog.events }
  }
  private get prompt() {
    return this.renderRoot.querySelector<CommandPrompt>('command-prompt')
  }
  /** Opening a window puts the keyboard on its title. Here people came to type.
   * A window that comes back with the page leaves the keyboard alone. */
  protected override firstUpdated() {
    if (this.preview) return
    const active = this.terminals.selected
    if (active.position) void this.prompt?.restore(active.draft, active.position)
    setTimeout(() => {
      if (!this.isConnected || this.preview || active !== this.terminals.selected) return
      if (active.entries.length || active.draft) this.sight.restore(active.scroll)
      if (matchMedia('(pointer: coarse)').matches) return
      const root = this.getRootNode()
      const pane = root instanceof ShadowRoot ? root.host.closest('studio-window') : null
      if (pane?.matches(':focus-within')) this.prompt?.focus({ preventScroll: true })
    })
  }

  override connectedCallback() {
    super.connectedCallback()
    document.addEventListener('copy', this.tell, true)
  }
  override disconnectedCallback() {
    if (!this.preview && this.hasUpdated) this.remember()
    document.removeEventListener('copy', this.tell, true)
    super.disconnectedCallback()
  }
  /** What someone copies is what they see, not what an answer once was. */
  private readonly tell = () => {
    const log = this.renderRoot.querySelector('command-log')?.shadowRoot
    for (const answer of log?.querySelectorAll<ScriptAnswer>('script-answer') ?? []) answer.say(this.settings)
  }

  protected override shouldUpdate(changed: PropertyValues<this>) {
    const { settings: base, live: settings = base, pins, sceneName, running, readTime, meters, sampleRate } = this
    this.feed.hostApp = this.hostApp
    this.feed.publish({ base, settings, pins, sceneName, visit: this.visit, running, readTime, meters, sampleRate })
    return changed.has('visit') || [...changed.keys()].some((key) => !(key in followed))
  }
  protected override willUpdate() {
    if (!this.preview) this.catchUp()
  }
  private remember() {
    const active = this.terminals.selected
    active.position = this.prompt?.capture()
    active.scroll = this.sight.position
  }
  private async switchTab(request: TabRequest) {
    if (this.preview) return
    const previous = this.terminals.selected
    this.remember()
    this.terminals.apply(request)
    const active = this.terminals.selected
    this.revision++
    const activate = request.action === 'select' && request.activate
    if (previous === active) {
      if (activate) this.prompt?.focus({ preventScroll: true })
      return
    }
    this.editing = false
    // Keep one prompt and transcript mounted. Leaving a terminal disconnects
    // its embedded editors and releases any meter or panel subscriptions.
    await this.prompt?.restore(active.draft, active.position)
    await this.updateComplete
    await this.renderRoot.querySelector<LitElement>('command-log')?.updateComplete
    if (!this.isConnected || active !== this.terminals.selected) return
    this.sight.restore(active.scroll)
    if (activate || request.action === 'add' || request.action === 'reopen' || request.action === 'close')
      this.prompt?.focus({ preventScroll: true })
  }
  private readonly tabs = (event: CustomEvent<TabRequest>) => {
    if (event.target !== event.currentTarget) return
    event.stopPropagation()
    void this.switchTab(event.detail)
  }
  /** The scene can change before a click arrives, or with the window closed. */
  private catchUp() {
    return this.terminals.catchUp(this.readOpened?.() ?? this.visit, this.hostApp?.clock().owner)
  }

  private async enter(input: string, action?: Action) {
    if (this.preview || !this.isConnected) return
    if (this.catchUp() && action) { this.revision++; return }
    const active = this.terminals.selected
    const answer = this.terminals.enter(input, this.settings, this.app, action)
    this.revision++
    // A failed submission stays editable. A panel action leaves the draft alone.
    if (!action && (answer.errorOffset !== undefined || answer.lines.some(line => line.wrong)))
      void this.prompt?.put(input, answer.errorOffset ?? input.length)
    this.carryOut(answer)
    if (answer.pending) {
      await answer.pending
      if (!this.isConnected || active !== this.terminals.selected) return
      this.revision++
    }
    await this.updateComplete
    await this.renderRoot.querySelector<LitElement>('command-log')?.updateComplete
    if (!this.isConnected || active !== this.terminals.selected) return
    if (answer.focusPanel !== undefined)
      this.feed.panels.get(answer.focusPanel)?.scrollIntoView({ block: 'center' })
    else if (!action) this.sight.follow()
  }
  private carryOut({ visit, patch, glides, windows, travel, bye, playback, bindings, showBinding }: Answer) {
    if (bindings) this.hostApp?.bindings.save(bindings)
    if (playback) this.hostApp?.playback(playback)
    if (visit !== undefined) {
      emit<SceneVisit>(this, 'visit-scene', { index: visit })
      this.terminals.visited(this.readOpened?.())
    }
    const keys = Object.keys(patch)
    if (glides.size) emit<GlideEdit>(this, 'glide-settings', { glides, ...(keys.length && { now: patch }) })
    else if (keys.length) {
      emit(this, 'stop-glides', keys)
      emit(this, 'tune', patch)
    }
    if (travel) emit(this, travel.event, travel.detail)
    for (const [id, open] of windows) emit<AppId>(this, open ? 'open-app' : 'close-app', id)
    if (showBinding) void this.hostApp?.bindings.show(showBinding)
    if (bye) emit(this, 'dismiss', null)
  }
  private readonly complete = (line: string, caret: number) => this.terminals.selected.language.complete(line, caret, this.settings, this.app)
  /** A click anywhere continues typing, unless it pressed or selected something. */
  private readonly aim = (event: MouseEvent) => {
    if (event.composedPath().some(node => node instanceof HTMLElement && node.localName === 'script-panel')) return
    const pressed = event.composedPath().some((node) => node instanceof HTMLElement && node.matches('button, input, select, label'))
    // A selection inside a shadow root counts as collapsed, but has its text.
    if (!pressed && !document.getSelection()?.toString()) this.prompt?.focus({ preventScroll: true })
  }

  /** After turning a control one can simply type on. Its arrows and a space that
   * presses it stay its own, and so does a field for text. */
  private readonly typeOn = (event: KeyboardEvent) => {
    if (event.composedPath().some(node => node instanceof HTMLElement && node.localName === 'script-panel')) return
    const { key, ctrlKey, metaKey, altKey } = event, [on] = event.composedPath()
    const own = on instanceof HTMLInputElement ? on.type !== 'range' : !(on instanceof HTMLButtonElement)
    if (own || key.length !== 1 || key === ' ' || ctrlKey || metaKey || altKey || event.isComposing) return
    // Nor is it a shortcut of the page.
    event.stopPropagation()
    this.prompt?.focus({ preventScroll: true })
    this.sight.show()
  }
  private readonly draw = (lines: readonly Line[], last: boolean) =>
    html`<script-answer .lines=${lines} .feed=${this.feed} .fresh=${last}></script-answer>`

  private readonly finishAppearance = () => {
    this.editing = false
    this.renderRoot.querySelector<HTMLButtonElement>('.palette')?.focus({ preventScroll: true })
  }
  private async fill(code: string) {
    await this.prompt?.put(code)
    this.sight.follow()
  }
  protected override render() {
    const { terminals } = this
    const active = terminals.selected
    const connected = !!this.hostApp?.automation
    const text = this.preview ? '' : active.draft
    const screen = html`<div class="screen" @click=${this.aim} @keydown=${inputDispatcher.focused(this.typeOn)}>
      <ascii-picture .art=${waterfall} ?still=${this.preview}></ascii-picture>
      <div class="about">
        <span>TypeScript sandbox</span><span>${settingsCount} settings</span>
        ${!this.preview && terminals.canAdd && terminals.closed ? html`<button type="button" class="restore"
          @click=${() => this.switchTab({ action: 'reopen' })}>Reopen ${terminals.closed.label}</button>` : nothing}
        <button type="button" ?disabled=${this.preview} @click=${() => this.fill('help()')}>help()</button>
      </div>
      ${this.preview || this.state.dismissed || active.entries.length || active.typed.length || text ? nothing : html`
        <div class="starter">
          <button type="button" @click=${() => this.fill(connected ? 'help("simulator")' : examples.column!)}
            >${connected ? 'Explore simulator commands' : 'Try a flow slider and Surge button'}</button>
          <button type="button" aria-label="Dismiss example" @click=${() => {
            this.state.dismissed = true
            this.revision++
            this.prompt?.focus()
          }}>×</button>
          <span>${connected ? 'Choose Run to see examples.' : 'Press Enter to build the panel.'}</span>
        </div>`}
      <command-log .entries=${this.preview ? [] : active.entries} .prompt=${prompt} .draw=${this.draw}
        @script-action=${({ detail }: CustomEvent<Action>) => this.enter(detail.code, detail)}
        @pick-line=${(e: CustomEvent<string>) => this.fill(e.detail)}></command-log>
      <command-prompt .prompt=${prompt} label="WaterfallScript" .value=${text} .showRun=${connected}
        .complete=${this.complete} .closers=${closers} .pair=${pairAt}
        .hint=${!text || text.length > inputLimit ? '' : active.language.hint(text, this.settings)}
        .earlier=${this.preview ? [] : active.typed} ?readonly=${this.preview}
        @prompt-change=${(e: CustomEvent<string>) => { if (!this.preview) { active.draft = e.detail; this.revision++ } }}
        @prompt-enter=${(e: CustomEvent<string>) => this.enter(e.detail)}
        @prompt-stop=${() => emit(this, 'stop-glides', null)}></command-prompt>
    </div>`
    const { scheme, opacity } = active.appearance
    const colors = schemes.find(item => item.name === scheme) ?? schemes[0]
    const surface = styleMap({
      '--terminal-paper': colors.background, '--command-accent': colors.accent,
      '--terminal-alpha': `${opacity}%`,
    })
    if (this.preview) return html`<div class="face" style=${surface}>${screen}</div>`
    return html`<div class="face" data-scheme=${colors.name} ?data-glass=${opacity < 100} style=${surface}>
      <movable-tabs closable label="Terminals" add-label="New terminal" .tabs=${terminals.items}
        .selected=${active.id} .edge=${terminals.edge} .full=${!terminals.canAdd} @tabs-request=${this.tabs}>
        <button slot="tools" type="button" class="palette" aria-label="Terminal appearance" title="Terminal appearance"
          aria-expanded=${this.editing} @click=${() => { this.editing = !this.editing }}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3a9 9 0 1 0 0 18c3 0 0-4 2-5.5 1.5-1 7 1.5 7-4.5 0-4-4-8-9-8Z" fill="none" stroke="currentColor" stroke-width="1.6"/>
            <circle cx="7.5" cy="12" r="1.4"/><circle cx="11" cy="8" r="1.4"/><circle cx="16" cy="9" r="1.4"/>
          </svg>
        </button>
        ${this.editing ? html`<command-appearance .schemes=${schemes} .scheme=${scheme} .opacity=${opacity}
          @appearance-change=${(e: CustomEvent<Appearance>) => { active.appearance = e.detail; this.revision++ }}
          @appearance-done=${this.finishAppearance}></command-appearance>` : nothing}
        ${screen}
      </movable-tabs><size-grip></size-grip>
    </div>`
  }
}
customElements.define('script-listener', WaterfallScriptListener)
