import { html, LitElement, type PropertyValues } from 'lit'
import releases from '../releases.json' with { type: 'json' }
import { controls, type Settings } from '../sim/settings'
import './ascii-picture'
import './command-log'
import type { Entry } from './command-log'
import './command-prompt'
import type { CommandPrompt } from './command-prompt'
import type { SceneVisit } from './encascada/scene-visit'
import { emit } from './events'
import { waterfall } from './falls-text'
import { SceneLisp, type Answer } from './scene-lisp'
import { SettingGlides } from './setting-glides'
import styles from './styles/lisp-listener.css'

const storageKey = 'waterfallsim.lisp.v1'
const prompt = 'WaterfallLISP>'
const kept = 200
/** Lines typed since the page opened. Closing the window keeps them. */
let typed: readonly string[] = []

function savedFunctions(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    return Array.isArray(saved) ? saved.filter((item) => typeof item === 'string') : []
  } catch { return [] }
}

/** WaterfallLISP: joins the prompt, the answers and the Lisp to the running scene. */
class LispListener extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false }, scene: {}, preview: { type: Boolean },
    entries: { state: true }, text: { state: true },
  }
  /** The saved values of the scene being edited. */
  declare settings: Settings
  declare scene: string
  declare preview: boolean
  private declare entries: readonly Entry[]
  private declare text: string
  private readonly lisp = new SceneLisp()
  private readonly glides = new SettingGlides(this)

  constructor() {
    super()
    this.preview = false
    this.entries = []
    this.text = ''
    this.lisp.restore(savedFunctions())
  }
  private get prompt() {
    return this.renderRoot.querySelector<CommandPrompt>('command-prompt')
  }
  /** Opening a window puts the keyboard on its title. Here people came to type.
   * A window that comes back with the page leaves the keyboard alone. */
  protected override firstUpdated() {
    if (this.preview || matchMedia('(pointer: coarse)').matches) return
    setTimeout(() => {
      const root = this.getRootNode()
      const pane = root instanceof ShadowRoot ? root.host.closest('studio-window') : null
      if (pane?.matches(':focus-within')) this.prompt?.focus({ preventScroll: true })
    })
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.get('scene') !== undefined) this.glides.stop()
  }

  private async enter(input: string) {
    if (typed.at(-1) !== input) typed = [...typed, input]
    const before = JSON.stringify(this.lisp.sources)
    const answer = this.lisp.run(input, this.settings)
    this.entries = [...this.entries, { input, lines: answer.lines }].slice(-kept)
    const after = JSON.stringify(this.lisp.sources)
    if (after !== before) try { localStorage.setItem(storageKey, after) } catch { /* Keep them until the window closes. */ }
    await this.carryOut(answer)
    await this.updateComplete
    this.prompt?.scrollIntoView({ block: 'nearest' })
  }
  private async carryOut({ visit, patch, glides, bye }: Answer) {
    if (visit !== undefined) {
      emit<SceneVisit>(this, 'visit-scene', { index: visit })
      // The new scene's values arrive with the next picture of the window.
      if (glides.size) await new Promise(requestAnimationFrame)
    }
    this.glides.release(patch)
    if (Object.keys(patch).length) emit(this, 'tune', patch)
    this.glides.start(glides, this.settings)
    if (bye) emit(this, 'dismiss', null)
  }
  private stop() {
    if (this.glides.stop()) this.entries = [...this.entries, { lines: [{ text: 'Stopped.' }] }]
  }
  /** A click anywhere continues typing, unless it pressed or selected something. */
  private readonly aim = (event: MouseEvent) => {
    const pressed = event.composedPath().some((node) => node instanceof HTMLButtonElement)
    if (!pressed && document.getSelection()?.isCollapsed !== false) this.prompt?.focus({ preventScroll: true })
  }

  protected override render() {
    const { rest, hint } = this.preview ? { rest: '', hint: '' } : this.lisp.suggest(this.text, this.settings)
    return html`<div class="screen" @click=${this.aim}>
      <ascii-picture .art=${waterfall} ?still=${this.preview}></ascii-picture>
      <p>WaterfallLISP ${releases[0]?.version}. ${Object.keys(controls).length.toLocaleString('en')} settings.<br>Type (help) for help, (bye) to quit.</p>
      <command-log .entries=${this.entries} .prompt=${prompt} @pick-line=${(e: CustomEvent<string>) => this.prompt?.put(e.detail)}></command-log>
      <command-prompt .prompt=${prompt} label="Lisp" .rest=${rest} .hint=${hint} .earlier=${typed} ?readonly=${this.preview}
        @prompt-change=${(e: CustomEvent<string>) => { this.text = e.detail }}
        @prompt-enter=${(e: CustomEvent<string>) => this.enter(e.detail)}
        @prompt-stop=${this.stop}></command-prompt>
    </div>`
  }
}
customElements.define('lisp-listener', LispListener)
