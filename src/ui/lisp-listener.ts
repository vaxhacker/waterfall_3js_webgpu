import { type Action, LispPanel } from './lisp-panel'
import type { StudioHost } from './lisp-studio'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import releases from '../releases.json' with { type: 'json' }
import type { SettingHold } from '../sim/drivers'
import type { EditHistory } from '../sim/edit-history'
import { eventLog } from '../sim/event-log'
import { outline } from '../sim/lisp'
import { closers, pairAt } from '../sim/lisp-parens'
import type { MeterReader } from '../sim/mixer'
import type { Settings } from '../sim/settings'
import type { AppId } from './app-directory'
import './ascii-picture'
import './command-log'
import type { CommandLog, Entry, Line } from './command-log'
import './command-prompt'
import type { CommandPrompt } from './command-prompt'
import type { SceneVisit } from './encascada/scene-visit'
import { emit } from './events'
import type { Field } from './fields'
import { waterfall } from './falls-text'
import { SceneLisp, type Answer, type AppView } from './scene-lisp'
import { KeepInView } from './keep-in-view'
import { examples } from './lisp-help'
import { allFields } from './lisp-names'
import { AnswerFeed, type LispAnswer } from './lisp-answer'
import type { GlideEdit } from './setting-glides'
import './size-grip'
import styles from './styles/lisp-listener.css'

const storageKey = 'waterfallsim.lisp.v1'
const prompt = 'WaterfallLISP>'
const kept = 200
const settingsCount = allFields().length.toLocaleString('en')

/** What people made, as text by name. */
function stored(): Map<string, string> | undefined {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return undefined
    return new Map(Object.entries(saved).filter((entry): entry is [string, string] => typeof entry[1] === 'string'))
  } catch { return undefined }
}
function save(all: ReadonlyMap<string, string>) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(all)))
    return true
  } catch { return false }
}
/** Whether the disk still has what this page knows, but for what its variables hold. */
function agrees(known: string, there: string | undefined) {
  try { return there === known || (there !== undefined && outline(there) === outline(known)) } catch { return false }
}
/** Before the first successful save, some definitions may still be in the
 * older format. Only migrate the copies that have not changed in another tab. */
const pending = new Map<string, string>()
/** Only this line's changes, because another tab may have saved its own. A line
 * that changes a variable changes the text of all that share it. Those it didn't
 * make itself stay as they are where another tab forgot or replaced them. */
function store(before: ReadonlyMap<string, string>, after: ReadonlyMap<string, string>, written: ReadonlySet<string>) {
  const gone = [...before.keys()].filter((name) => !after.has(name))
  const changed = [...after].filter(([name, source]) => written.has(name) || before.get(name) !== source)
  if (!gone.length && !changed.length) return
  const all = stored()
  if (!all) throw Error('I couldn’t read your saved definitions. Nothing changed.')
  for (const [name, original] of pending) {
    const migrated = before.get(name)
    if (migrated !== undefined && all.get(name) === original) all.set(name, migrated)
  }
  for (const name of gone) all.delete(name)
  for (const [name, source] of changed) if (written.has(name) || agrees(before.get(name) ?? '', all.get(name))) all.set(name, source)
  if (!save(all)) throw Error('I couldn’t save your definitions in this browser. Nothing changed. Press ↑ to try again.')
  pending.clear()
}

/** One conversation for the page. Closing or hiding the window keeps it. */
let lisp: SceneLisp | undefined
let entries: readonly Entry[] = []
let dismissed = false
let typed: readonly string[] = []
/** The scene or tour that the local names belong to. */
let opened: object | undefined
let cueOwner: object | undefined
let scene: object | undefined
let panelVisit: number | undefined
const panelLine = (line: Line) => line.shown?.kind === 'panel'
function language() {
  if (lisp) return lisp
  lisp = new SceneLisp(store)
  const all = stored() ?? new Map<string, string>()
  lisp.restore(all.values())
  // An older version wrote everything from one (let) into the text of each. Those
  // would bring each other back, so each gets a text of its own right away.
  for (const [name, source] of lisp.sources) {
    const original = all.get(name)
    if (original === undefined || original === source) continue
    pending.set(name, original)
    all.set(name, source)
  }
  if (pending.size && save(all)) pending.clear()
  return lisp
}

/** Only answers show these. They look for themselves what is new, so the prompt
 * is not drawn again with every picture of the scene. */
const followed = {
  hostApp: { attribute: false }, live: { attribute: false }, pins: { attribute: false }, sceneName: { attribute: false }, running: { type: Boolean },
  readTime: { attribute: false }, meters: { attribute: false }, sampleRate: { attribute: false },
}

/** WaterfallLISP: joins the prompt, the answers and the Lisp to the running scene.
 *
 * @fires glide-settings settings to move over time, with any immediate changes in the same edit
 * @fires stop-glides the settings to leave where they are, or all of them
 * @fires open-app the app to open
 * @fires close-app the app to close
 */
class LispListener extends LitElement {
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
    this.text = ''
    this.answers = entries
    for (const name of ['tune', 'map-lfo', 'route-amount', 'hold-setting', 'pin-setting', 'visit-scene'])
      this.addEventListener(name, this.checkPanel, { capture: true })
  }
  /** A native control can still send an edit after the shell changes scenes
   * but before Lit removes its panel. Plain setting answers keep following. */
  private readonly checkPanel = (event: Event) => {
    const panel = event.composedPath().find(node => node instanceof LispPanel)
    if (!panel) return
    // A slider releasing its hold must still be able to let go.
    if (event.type === 'hold-setting' && (event as CustomEvent<SettingHold>).detail.hold.value === undefined) return
    if (!panel.isConnected || this.feed.panels.get(panel.number) !== panel || this.catchUp()) event.stopPropagation()
  }
  private get app(): AppView {
    const { noHdr, history, moving } = this
    const instances = new Map([...this.feed.panels].map(([id, p]) => [id, p.view.panel.title]))
    return { instances, clock: this.hostApp?.clock(), tours: this.hostApp?.tours, noHdr, history, moving, openApps: this.readOpenApps?.() ?? new Set(), events: eventLog.events }
  }
  private get prompt() {
    return this.renderRoot.querySelector<CommandPrompt>('command-prompt')
  }
  /** Opening a window puts the keyboard on its title. Here people came to type.
   * A window that comes back with the page leaves the keyboard alone. */
  protected override firstUpdated() {
    if (this.preview) return
    setTimeout(() => {
      if (entries.length) this.sight.show()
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
    // Check before publishing a new scene to the controls in older answers.
    const retired = !this.preview && this.catchUp()
    this.feed.hostApp = this.hostApp
    this.feed.publish({ base, settings, pins, sceneName, running, readTime, meters, sampleRate })
    return retired || [...changed.keys()].some((key) => !(key in followed))
  }
  /** Replace the answer itself. Sleeping panels and closed windows can then
   * never remount an old button or an editor against the next scene. */
  private retirePanels(reason = 'Scene changed') {
    const last = entries.findLast(entry => entry.lines.some(panelLine))
    if (!last) return false
    const focused = [...this.feed.panels.values()].some(panel => panel.matches(':focus-within'))
    this.feed.panels.clear()
    // Leave the commands in place. One quiet line at the last panel covers
    // all the panels closed together. Subsequent cues add nothing to the log.
    let closed = 0
    entries = entries.map(entry => {
      if (!entry.lines.some(panelLine)) return entry
      const lines = entry.lines.filter(line => !panelLine(line))
      closed += entry.lines.length - lines.length
      if (entry === last) lines.push({ text: closed === 1 ? reason : `${reason} · ${closed} panels closed`, quiet: true })
      return { ...entry, lines }
    })
    this.renderRoot?.querySelector<CommandLog>('command-log')?.keepPlace()
    this.answers = entries
    // Keep the keyboard in Lisp only if the disappearing control had it.
    // On a phone this would summon the on-screen keyboard.
    if (focused && !matchMedia('(pointer: coarse)').matches) this.prompt?.focus({ preventScroll: true })
    return true
  }
  /** Local names go when something else was opened, also while this window was
   * closed. So look before every use, and don't wait to be told. */
  private catchUp() {
    const now = this.readOpened?.()
    const clock = this.hostApp?.clock()
    const cue = clock?.owner
    const moved = scene !== clock?.scene
    const stayedAfterTour = cueOwner && !cue && !moved && now === opened
    const changed = now !== opened || cue !== cueOwner || moved || panelVisit !== clock?.visit
    if (now && now !== opened) language().leave()
    else if (cueOwner && !cue) {
      // We may have missed a cue change while this window was closed.
      if (moved) language().nextCue()
      language().endTour()
    } else if (cue && cue !== cueOwner) language().nextCue()
    cueOwner = cue
    scene = clock?.scene
    panelVisit = clock?.visit
    opened = now
    return changed && this.retirePanels(stayedAfterTour ? 'Tour ended' : 'Scene changed')
  }

  private async enter(input: string, instance?: Action['state']) {
    this.catchUp()
    // A click can arrive before Lit removes a retired panel.
    if (instance && !entries.some(entry => entry.lines.some(({ shown }) =>
      shown?.kind === 'panel' && shown.state === instance))) return
    if (!instance && typed.at(-1) !== input) typed = [...typed, input]
    const running = language()
    const answer = running.run(input, this.settings, { ...this.app, instance })
    if (answer.visit !== undefined) this.retirePanels()
    entries = [...entries, { key: {}, input, closers: closers(input), lines: answer.lines }].slice(-kept)
    this.answers = entries
    this.carryOut(answer)
    await this.updateComplete
    await this.renderRoot.querySelector<LitElement>('command-log')?.updateComplete
    if (answer.focusPanel !== undefined)
      this.feed.panels.get(answer.focusPanel)?.scrollIntoView({ block: 'center' })
    else if (!instance) this.sight.follow()
  }
  private carryOut({ visit, patch, glides, windows, travel, bye, playback }: Answer) {
    if (playback) this.hostApp?.playback(playback)
    if (visit !== undefined) {
      emit<SceneVisit>(this, 'visit-scene', { index: visit })
      // The line left the old names behind itself. Those it has now are for this scene.
      opened = this.readOpened?.()
      const clock = this.hostApp?.clock()
      scene = clock?.scene
      panelVisit = clock?.visit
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
    if (bye) emit(this, 'dismiss', null)
  }
  private readonly complete = (line: string, caret: number) => language().complete(line, caret, this.settings, this.app)
  /** A click anywhere continues typing, unless it pressed or selected something. */
  private readonly aim = (event: MouseEvent) => {
    if (event.composedPath().some(node => node instanceof HTMLElement && node.matches('lisp-panel, .quiet'))) return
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

  protected override render() {
    return html`<div class="screen" @click=${this.aim} @keydown=${this.typeOn}>
      <ascii-picture .art=${waterfall} ?still=${this.preview}></ascii-picture>
      <p>WaterfallLISP ${releases[0]?.version}. ${settingsCount} settings.<br>Type (help) for help, (bye) to quit.</p>
      ${this.preview || dismissed || this.answers.length || this.text ? nothing : html`
        <div class="starter">
          <button @click=${() => this.prompt?.put(examples.column!)}>Try a flow slider and Surge button</button>
          <button aria-label="Dismiss example" @click=${() => {
            dismissed = true
            this.requestUpdate()
            this.prompt?.focus()
          }}>×</button>
          <span>Press Enter to build the panel.</span>
        </div>`}
      <command-log @lisp-action=${({ detail }: CustomEvent<Action>) => this.enter(detail.code, detail.state)} .entries=${this.preview ? [] : this.answers} .prompt=${prompt} .draw=${this.draw} @pick-line=${(e: CustomEvent<string>) => this.prompt?.put(e.detail)}></command-log>
      <command-prompt .prompt=${prompt} label="Lisp" .complete=${this.complete} .closers=${closers} .pair=${pairAt} .hint=${this.preview ? '' : language().hint(this.text, this.settings)} .earlier=${typed} ?readonly=${this.preview}
        @prompt-change=${(e: CustomEvent<string>) => { this.text = e.detail }}
        @prompt-enter=${(e: CustomEvent<string>) => this.enter(e.detail)}
        @prompt-stop=${() => emit(this, 'stop-glides', null)}></command-prompt>
    </div>
    ${this.preview ? nothing : html`<size-grip></size-grip>`}`
  }
}
customElements.define('lisp-listener', LispListener)
