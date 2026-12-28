import { inputDispatcher } from '../controls/input-dispatcher'
import type { Action } from './lisp-panel'
import type { StudioHost } from './lisp-studio'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import type { EditHistory } from '../sim/edit-history'
import { eventLog } from '../sim/event-log'
import { closers, pairAt } from './script-prompt'
import type { MeterReader } from '../sim/mixer'
import type { Settings } from '../sim/settings'
import type { AppId } from './app-directory'
import './ascii-picture'
import './command-log'
import type { Entry, Line } from './command-log'
import { inputLimit, type CommandPrompt } from './command-prompt'
import type { SceneVisit } from './encascada/scene-visit'
import { emit } from './events'
import type { Field } from './fields'
import { waterfall } from './falls-text'
import { SceneScript, type Answer, type AppView } from './scene-script'
import { KeepInView } from './keep-in-view'
import { examples } from './script-help'
import { allFields } from './lisp-names'
import { AnswerFeed, type LispAnswer } from './lisp-answer'
import type { GlideEdit } from './setting-glides'
import './size-grip'
import styles from './styles/lisp-listener.css'

const prompt = 'WS>'
const kept = 200
const settingsCount = allFields().length.toLocaleString('en')

/** This page owns the session. Reopening a window keeps the draft and history.
 * Previews share none of it and opening a window never executes stored code. */
let session: SceneScript | undefined
const language = () => session ??= new SceneScript()
let entries: readonly Entry[] = []
let typed: readonly string[] = []
let draft = ''
let dismissed = false
let opened: object | undefined
let cueOwner: object | undefined

/** Only answers show these. They look for themselves what is new, so the prompt
 * is not drawn again with every picture of the scene. */
const followed = {
  visit: { attribute: false },
  hostApp: { attribute: false }, live: { attribute: false }, pins: { attribute: false }, sceneName: { attribute: false }, running: { type: Boolean },
  readTime: { attribute: false }, meters: { attribute: false }, sampleRate: { attribute: false },
}

/** Connect the WaterfallScript REPL to the scene. Keep the permanent window ID.
 *
 * @fires glide-settings settings to move over time, with any immediate changes in the same edit
 * @fires stop-glides the settings to leave where they are, or all of them
 * @fires open-app the app to open
 * @fires close-app the app to close
 */
class WaterfallScriptListener extends LitElement {
  static override styles = styles
  static override properties = {
    ...followed, settings: { attribute: false }, readOpened: { attribute: false }, history: { attribute: false }, moving: {}, readOpenApps: { attribute: false }, noHdr: { attribute: false }, preview: { type: Boolean }, text: { state: true }, answers: { state: true },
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
  private declare text: string
  private declare answers: readonly Entry[]
  private readonly sight = new KeepInView(this, '.screen', 'command-prompt')
  private readonly feed = new AnswerFeed()

  constructor() {
    super()
    this.preview = this.running = false
    this.pins = []
    this.text = draft
    this.answers = entries
  }
  private get app(): AppView {
    const { noHdr, history, moving } = this
    const instances = new Map([...this.feed.panels].map(([id, p]) => [id, p.view.panel.title]))
    return { instances, bindings: this.hostApp?.bindings?.read, clock: this.hostApp?.clock(), tours: this.hostApp?.tours, noHdr, history, moving, openApps: this.readOpenApps?.() ?? new Set(), events: eventLog.events }
  }
  private get prompt() {
    return this.renderRoot.querySelector<CommandPrompt>('command-prompt')
  }
  /** Opening a window puts the keyboard on its title. Here people came to type.
   * A window that comes back with the page leaves the keyboard alone. */
  protected override firstUpdated() {
    if (this.preview) return
    setTimeout(() => {
      if (!this.isConnected) return
      if (entries.length || draft) this.sight.show()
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
    document.removeEventListener('copy', this.tell, true)
    super.disconnectedCallback()
  }
  /** What someone copies is what they see, not what an answer once was. */
  private readonly tell = () => {
    const log = this.renderRoot.querySelector('command-log')?.shadowRoot
    for (const answer of log?.querySelectorAll<LispAnswer>('lisp-answer') ?? []) answer.say(this.settings)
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
  /** Keep the transcript, releasing embedded editors and the closures they hold. */
  private retirePanels() {
    entries = entries.map(entry => {
      if (!entry.lines.some(line => line.shown?.kind === 'panel')) return entry
      const lines = entry.lines.map(line => line.shown?.kind === 'panel'
        ? { text: line.text, note: 'Panel closed on scene change.' } : line)
      return { ...entry, lines }
    })
    this.answers = entries
  }
  /** The scene can change while the window is closed or before a click reaches us. */
  private catchUp() {
    const now = this.readOpened?.() ?? this.visit
    const cue = this.hostApp?.clock().owner
    const changed = !!now && now !== opened
    if (!changed && cueOwner === cue) return false
    if (changed) language().leave()
    else if (!cue) language().endTour()
    else language().nextCue()
    cueOwner = cue
    opened = now
    this.retirePanels()
    return true
  }

  private async enter(input: string, action?: Action) {
    if (this.preview || !this.isConnected) return
    if (this.catchUp() && action) return
    const answer = language().run(input, this.settings, this.app, action?.callback)
    if (answer.reset) typed = []
    else if (!action && typed.at(-1) !== input) typed = [...typed, input].slice(-kept)
    if (answer.visit !== undefined) this.retirePanels()
    const entry = action?.label ? { action: action.label, lines: answer.lines } : { input, lines: answer.lines }
    entries = answer.clear || answer.reset ? [] : [...entries, entry].slice(-kept)
    this.answers = entries
    // A failed submission stays editable. A panel action leaves the draft alone.
    if (!action && (answer.errorOffset !== undefined || answer.lines.some(line => line.wrong)))
      void this.prompt?.put(input, answer.errorOffset ?? input.length)
    this.carryOut(answer)
    await this.updateComplete
    await this.renderRoot.querySelector<LitElement>('command-log')?.updateComplete
    if (answer.focusPanel !== undefined)
      this.feed.panels.get(answer.focusPanel)?.scrollIntoView({ block: 'center' })
    else if (!action) this.sight.follow()
  }
  private carryOut({ visit, patch, glides, windows, travel, bye, playback, bindings, showBinding }: Answer) {
    if (bindings) this.hostApp?.bindings.save(bindings)
    if (playback) this.hostApp?.playback(playback)
    if (visit !== undefined) {
      emit<SceneVisit>(this, 'visit-scene', { index: visit })
      opened = this.readOpened?.()
      cueOwner = undefined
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
  private readonly complete = (line: string, caret: number) => language().complete(line, caret, this.settings, this.app)
  /** A click anywhere continues typing, unless it pressed or selected something. */
  private readonly aim = (event: MouseEvent) => {
    if (event.composedPath().some(node => node instanceof HTMLElement && node.localName === 'lisp-panel')) return
    const pressed = event.composedPath().some((node) => node instanceof HTMLElement && node.matches('button, input, select, label'))
    // A selection inside a shadow root counts as collapsed, but has its text.
    if (!pressed && !document.getSelection()?.toString()) this.prompt?.focus({ preventScroll: true })
  }

  /** After turning a control one can simply type on. Its arrows and a space that
   * presses it stay its own, and so does a field for text. */
  private readonly typeOn = (event: KeyboardEvent) => {
    if (event.composedPath().some(node => node instanceof HTMLElement && node.localName === 'lisp-panel')) return
    const { key, ctrlKey, metaKey, altKey } = event, [on] = event.composedPath()
    const own = on instanceof HTMLInputElement ? on.type !== 'range' : !(on instanceof HTMLButtonElement)
    if (own || key.length !== 1 || key === ' ' || ctrlKey || metaKey || altKey || event.isComposing) return
    // Nor is it a shortcut of the page.
    event.stopPropagation()
    this.prompt?.focus({ preventScroll: true })
    this.sight.show()
  }
  private readonly draw = (lines: readonly Line[], last: boolean) =>
    html`<lisp-answer .lines=${lines} .feed=${this.feed} .fresh=${last}></lisp-answer>`

  private async fill(code: string) {
    await this.prompt?.put(code)
    this.sight.follow()
  }
  protected override render() {
    const text = this.preview ? '' : this.text
    return html`<div class="screen" @click=${this.aim} @keydown=${inputDispatcher.focused(this.typeOn)}>
      <ascii-picture .art=${waterfall} ?still=${this.preview}></ascii-picture>
      <div class="about">
        <span>TypeScript sandbox</span><span>${settingsCount} settings</span>
        <button type="button" ?disabled=${this.preview} @click=${() => this.fill('help()')}>help()</button>
      </div>
      ${this.preview || dismissed || this.answers.length || typed.length || text ? nothing : html`
        <div class="starter">
          <button type="button" @click=${() => this.fill(examples.column!)}>Try a flow slider and Surge button</button>
          <button type="button" aria-label="Dismiss example" @click=${() => {
            dismissed = true
            this.requestUpdate()
            this.prompt?.focus()
          }}>×</button>
          <span>Press Enter or Run to build the panel.</span>
        </div>`}
      <command-log .entries=${this.preview ? [] : this.answers} .prompt=${prompt} .draw=${this.draw}
        @lisp-action=${({ detail }: CustomEvent<Action>) => this.enter(detail.code, detail)}
        @pick-line=${(e: CustomEvent<string>) => this.fill(e.detail)}></command-log>
      <command-prompt .prompt=${prompt} label="WaterfallScript" .value=${text}
        .complete=${this.complete} .closers=${closers} .pair=${pairAt}
        .hint=${!text || text.length > inputLimit ? '' : language().hint(text, this.settings)}
        .earlier=${this.preview ? [] : typed} ?readonly=${this.preview}
        @prompt-change=${(e: CustomEvent<string>) => { this.text = draft = e.detail }}
        @prompt-enter=${(e: CustomEvent<string>) => this.enter(e.detail)}
        @prompt-stop=${() => emit(this, 'stop-glides', null)}></command-prompt>
    </div>
    ${this.preview ? nothing : html`<size-grip></size-grip>`}`
  }
}
customElements.define('lisp-listener', WaterfallScriptListener)
