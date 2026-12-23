import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { ref, createRef } from 'lit/directives/ref.js'
import releases from '../releases.json' with { type: 'json' }
import { controls, type Parameter, type Settings } from '../sim/settings'
import './ascii-falls'
import { emit } from './events'
import type { SceneVisit } from './encascada/scene-visit'
import { snap } from './press-drag'
import { SceneLisp, type Answer, type Line } from './scene-lisp'
import styles from './styles/lisp-listener.css'

const storageKey = 'waterfallsim.lisp.v1'
const prompt = 'WaterfallLISP>'
const kept = 200
/** Lines typed since the page opened. Closing the window keeps them. */
const typed: string[] = []

interface Move {
  readonly from: number
  readonly to: number
  readonly start: number
  readonly length: number
}

/** A prompt for the running scene. */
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
  private declare entries: readonly { input: string; lines: readonly Line[] }[]
  private declare text: string
  private readonly lisp = new SceneLisp()
  private readonly field = createRef<HTMLInputElement>()
  private readonly moves = new Map<Parameter, Move>()
  private frame = 0
  private place = typed.length
  private draft = ''

  constructor() {
    super()
    this.preview = false
    this.entries = []
    this.text = ''
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
      if (Array.isArray(saved)) this.lisp.restore(saved.filter((item) => typeof item === 'string'))
    } catch { /* Start without them. */ }
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.stop()
  }
  /** Opening a window puts the keyboard on its title. Here people came to type.
   * A window that comes back with the page leaves the keyboard alone. */
  protected override firstUpdated() {
    if (this.preview || matchMedia('(pointer: coarse)').matches) return
    setTimeout(() => {
      const root = this.getRootNode()
      const pane = root instanceof ShadowRoot ? root.host.closest('studio-window') : null
      if (pane?.matches(':focus-within')) this.field.value?.focus({ preventScroll: true })
    })
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (!changes.has('scene') || changes.get('scene') === undefined) return
    this.stop()
    this.lisp.forgetChanges()
  }

  private async enter() {
    const input = this.text
    this.text = this.draft = ''
    if (!input.trim()) return
    if (typed.at(-1) !== input) typed.push(input)
    this.place = typed.length
    const before = JSON.stringify(this.lisp.sources)
    const answer = this.lisp.run(input, this.settings)
    this.entries = [...this.entries, { input, lines: answer.lines }].slice(-kept)
    const after = JSON.stringify(this.lisp.sources)
    if (after !== before) try { localStorage.setItem(storageKey, after) } catch { /* Keep them until the window closes. */ }
    await this.updateComplete
    this.field.value?.scrollIntoView({ block: 'nearest' })
    await this.carryOut(answer)
  }
  private async carryOut({ visit, patch, glides, bye }: Answer) {
    if (visit !== undefined) {
      emit<SceneVisit>(this, 'visit-scene', { index: visit })
      // The new scene's values arrive with the next picture of the window.
      if (glides.size) await new Promise(requestAnimationFrame)
    }
    for (const key of Object.keys(patch)) this.moves.delete(key as Parameter)
    if (Object.keys(patch).length) emit(this, 'tune', patch)
    const start = performance.now()
    for (const [key, { to, seconds }] of glides) this.moves.set(key, { from: this.settings[key], to, start, length: seconds * 1000 })
    if (this.moves.size && !this.frame) this.frame = requestAnimationFrame(this.move)
    if (bye) emit(this, 'dismiss', null)
  }
  /** All moving settings change together, once per picture. */
  private readonly move = (now: number) => {
    const patch: Partial<Record<Parameter, number>> = {}
    for (const [key, { from, to, start, length }] of this.moves) {
      const t = Math.min(1, Math.max(0, (now - start) / length))
      const [, low, high, step] = controls[key]
      patch[key] = t === 1 ? to : snap(from + (to - from) * t * t * (3 - 2 * t), low, high, step)
      if (t === 1) this.moves.delete(key)
    }
    emit(this, 'tune', patch)
    this.frame = this.moves.size ? requestAnimationFrame(this.move) : 0
  }
  private stop() {
    cancelAnimationFrame(this.frame)
    this.frame = 0
    const moving = this.moves.size > 0
    this.moves.clear()
    return moving
  }

  private put(text: string) {
    this.text = text
    const field = this.field.value
    if (!field) return
    field.value = text
    field.focus()
    field.setSelectionRange(text.length, text.length)
  }
  private recall(event: KeyboardEvent, by: 1 | -1) {
    const next = this.place + by
    event.preventDefault()
    if (next < 0 || next > typed.length) return
    if (this.place === typed.length) this.draft = this.text
    this.place = next
    this.put(typed[next] ?? this.draft)
  }
  private key(event: KeyboardEvent) {
    // The arrows and letters belong to the prompt, not to the scene behind it.
    const { key } = event
    if (key !== 'Escape') event.stopPropagation()
    if (event.isComposing) return
    const field = event.currentTarget as HTMLInputElement
    if (key === 'Enter') void this.enter()
    else if (key === 'ArrowUp') this.recall(event, -1)
    else if (key === 'ArrowDown') this.recall(event, 1)
    else if (key === 'Tab' && !event.shiftKey) {
      const { rest } = this.lisp.suggest(this.text, this.settings)
      if (!rest) return
      event.preventDefault()
      this.put(`${this.text + rest} `)
    } else if (key === 'c' && event.ctrlKey && field.selectionStart === field.selectionEnd) {
      event.preventDefault()
      const stopped = this.stop()
      this.put('')
      if (stopped) this.entries = [...this.entries, { input: '', lines: [{ text: 'Stopped.' }] }]
    }
  }
  private line({ text, note, fill, wrong }: Line) {
    const body = html`<span>${text}</span>${note ? html`<span class="note">${note}</span>` : nothing}`
    if (fill) return html`<button type="button" class="line" @click=${() => this.put(fill)}>${body}</button>`
    return html`<div class=${wrong ? 'line wrong' : 'line'}>${body}</div>`
  }

  protected override render() {
    const { rest, hint } = this.preview || !this.settings ? { rest: '', hint: '' } : this.lisp.suggest(this.text, this.settings)
    const version = releases[0]?.version ?? ''
    return html`<div class="screen" @click=${(event: MouseEvent) => {
      const target = event.composedPath()[0]
      if (!(target instanceof Element && target.closest('button')) && document.getSelection()?.isCollapsed !== false) this.field.value?.focus({ preventScroll: true })
    }}>
      <ascii-falls ?still=${this.preview}></ascii-falls>
      <p>WaterfallLISP ${version}. ${Object.keys(controls).length.toLocaleString('en')} settings.<br>Type (help) for help, (bye) to quit.</p>
      <div role="log" aria-label="Answers">${this.entries.map(({ input, lines }) => html`<div class="entry">
        ${input ? html`<div><b>${prompt}</b> ${input}</div>` : nothing}${lines.map((line) => this.line(line))}</div>`)}</div>
      <label class="entry ask"><b>${prompt}</b><span class="field">
        <input ${ref(this.field)} aria-label="Lisp" .value=${this.text} ?readonly=${this.preview}
          autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go"
          @input=${(event: InputEvent) => { this.text = (event.target as HTMLInputElement).value }} @keydown=${this.key}>
        ${rest || hint ? html`<span class="ghost" aria-hidden="true"><i>${this.text}</i>${rest || ` ${hint}`}</span>` : nothing}
      </span></label>
    </div>`
  }
}
customElements.define('lisp-listener', LispListener)
