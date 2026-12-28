import { focusedKey } from '../controls/focused-key'
import { html, LitElement, nothing } from 'lit'
import { nothingNext, type Completion } from './completion'
import { emit } from './events'
import './match-list'
import styles from './styles/command-prompt.css'

/** The matches that are open: the line they were found in, and the one that
 * stands in it now, or -1. */
interface Menu {
  readonly found: Completion
  readonly line: string
  readonly at: number
}
/** A prompt may be shared among many histories. Keep the selection and the
 * unsent line underneath a recalled command, never an open completion menu. */
export interface PromptPosition {
  start: number
  end: number
  back: number
  draft: string
}
const touch = () => matchMedia('(pointer: coarse)').matches
/** A row for fingers holds this many matches. */
const few = 8
/** Never use maxlength. Pasting a long program could run a truncated prefix. */
export const inputLimit = 8192
/** Colors letters without taking the text apart, which would move the rest of it
 * by a hair. All prompts of a page share it. */
const pairs = typeof Highlight === 'undefined' ? undefined : new Highlight()
if (pairs) CSS.highlights.set('command-pair', pairs)
/** The text, with a class for the letters at some places. They count from where
 * the text starts. */
function colored(text: string, classes: ReadonlyMap<number, string>, start: number) {
  const places = [...classes.keys()].filter((at) => at >= start && at < start + text.length).sort((a, b) => a - b)
  let from = 0
  const parts = places.map((place) => {
    const at = place - start
    const before = text.slice(from, at)
    const [letter = ''] = text.slice(at)
    from = at + letter.length
    return html`${before}<span class=${classes.get(place)}>${letter}</span>`
  })
  return [...parts, text.slice(from)]
}

/** A place to type a command, for any language. It grows with the text, so
 * several pasted lines stay several lines. Shift+Enter starts a new one. The
 * owner supplies what completes the text and what was typed before.
 *
 * Tab completes as far as all matches agree, and then lists them. More Tabs
 * step through the list, Enter keeps the current one and Escape goes back.
 * Where nothing fits, and at an empty prompt, Tab leaves it.
 *
 * After the text it shows, faintly and in this order: the rest of the word that
 * Tab would take, what the text needs to be complete, and the hint. The first
 * two stand where they would be typed. None of it is in the text.
 *
 * @fires prompt-change the text after each edit
 * @fires prompt-enter a line, when Enter sends it
 * @fires prompt-stop Ctrl+C with nothing selected
 */
export class CommandPrompt extends LitElement {
  static override styles = styles
  static override properties = {
    prompt: {}, label: {}, value: {}, complete: { attribute: false }, closers: { attribute: false }, pair: { attribute: false }, hint: {}, earlier: { attribute: false }, readonly: { type: Boolean }, menu: { state: true }, caret: { state: true }, back: { state: true },
  }
  declare prompt: string
  declare label: string
  declare value: string
  /** What can come next at the caret. */
  declare complete: (line: string, caret: number) => Completion
  /** What the text still needs at its end, such as closing parentheses. */
  declare closers: (text: string) => string
  /** Two letters that belong together, one of them beside the caret. A place
   * after the text is in its closers. */
  declare pair: (text: string, caret: number) => readonly number[]
  /** What fits here, shown after the text. */
  declare hint: string
  /** Lines the up and down arrows bring back, oldest first. */
  declare earlier: readonly string[]
  declare readonly: boolean
  private declare menu: Menu | undefined
  /** -1 while something is selected. */
  private declare caret: number
  /** How many lines back the prompt is, and the text it left to go there. */
  private declare back: number
  private draft = ''
  /** The colored letters of the text. */
  private painted: readonly StaticRange[] = []

  constructor() {
    super()
    this.prompt = '>'
    this.label = 'Command'
    this.value = this.hint = ''
    this.caret = this.back = 0
    this.complete = () => nothingNext
    this.closers = () => ''
    this.pair = () => []
    this.earlier = []
    this.readonly = false
  }
  private get input() {
    return this.renderRoot.querySelector('textarea')
  }
  override focus(options?: FocusOptions) {
    this.input?.focus(options)
  }
  capture(): PromptPosition {
    const { selectionStart: start, selectionEnd: end } = this.input ?? { selectionStart: this.value.length, selectionEnd: this.value.length }
    return { start, end, back: this.back, draft: this.draft }
  }
  /** Switch editors without emitting input or submitting the text. */
  async restore(value: string, position?: PromptPosition) {
    this.menu = undefined
    this.value = value
    this.back = position?.back ?? 0
    this.draft = position?.draft ?? ''
    const { start = value.length, end = value.length } = position ?? {}
    this.caret = start === end ? end : -1
    await this.updateComplete
    if (this.isConnected && value === this.value) this.input?.setSelectionRange(start, end)
  }
  /** Replace the text and continue typing after it. */
  async put(text: string, caret = text.length, back = 0) {
    this.back = back
    this.menu = undefined
    this.change(text, caret)
    await this.updateComplete
    if (!this.isConnected || this.value !== text) return
    this.focus({ preventScroll: true })
    this.input?.setSelectionRange(caret, caret)
  }
  private change(text: string, caret: number) {
    this.value = text
    this.caret = caret
    this.menu = this.menu || touch() ? this.look(text, caret) : undefined
    emit(this, 'prompt-change', text)
  }
  private look(line: string, caret: number): Menu | undefined {
    if (line.length > inputLimit || !line.trim()) return undefined
    const found = this.complete(line, caret)
    if (!found.options.length || (touch() && !found.typed)) return undefined
    return { found: touch() ? { ...found, options: found.options.slice(0, few) } : found, line, at: -1 }
  }
  /** Put this in place of the word at the caret. */
  private fill({ line, found }: Menu, text: string, to = found.to) {
    return this.put(line.slice(0, found.from) + text + line.slice(to), found.from + text.length)
  }
  private choose(menu: Menu, at: number, stay: boolean) {
    void this.fill(menu, menu.found.options[at]?.insert ?? '')
    this.menu = stay ? { ...menu, at } : undefined
  }
  /** Whether there was anything for Tab to do. */
  private tab(by: 1 | -1, caret: number) {
    const menu = this.menu ?? (by > 0 ? this.look(this.value, caret) : undefined)
    if (!menu) return false
    const { found: { agreed, options, typed, from }, at } = menu
    if (by > 0 && at < 0 && agreed) void this.fill(menu, agreed, options.length > 1 ? from + typed.length : undefined)
    else if (this.menu) this.choose(menu, at < 0 && by < 0 ? options.length - 1 : (at + by + options.length) % options.length, true)
    else this.menu = menu
    return true
  }
  private readonly type = (event: InputEvent) => {
    const { value, selectionEnd } = event.currentTarget as HTMLTextAreaElement
    this.back = 0
    this.change(value, selectionEnd)
  }
  private readonly follow = () => {
    const { input } = this
    if (!input) return
    const caret = input.selectionStart === input.selectionEnd ? input.selectionEnd : -1
    // The open menu replaces a particular word. Moving away invalidates it.
    if (caret !== this.caret) this.menu = undefined
    this.caret = caret
  }
  // Inside a component, Chrome tells only the document that the caret moved.
  override connectedCallback() {
    super.connectedCallback()
    document.addEventListener('selectionchange', this.follow)
  }
  override disconnectedCallback() {
    document.removeEventListener('selectionchange', this.follow)
    this.paint([])
    super.disconnectedCallback()
  }
  private paint(ranges: readonly StaticRange[]) {
    for (const range of this.painted) pairs?.delete(range)
    for (const range of ranges) pairs?.add(range)
    this.painted = ranges
  }
  private enter() {
    const text = this.value
    if (this.readonly || text.length > inputLimit) return
    this.focus({ preventScroll: true })
    this.draft = ''
    this.back = 0
    this.menu = undefined
    this.change('', 0)
    if (text.trim()) emit(this, 'prompt-enter', text)
  }
  private recall(by: 1 | -1) {
    const back = this.back + by
    if (back < 0 || back > this.earlier.length) return
    if (!this.back) this.draft = this.value
    const text = back ? this.earlier.at(-back) ?? '' : this.draft
    void this.put(text, text.length, back)
  }
  /** Use the same insertion on a touch screen and when continuing an open block. */
  private newLine() {
    const { input } = this
    if (!input || this.readonly || this.value.length >= inputLimit) return
    const { selectionStart, selectionEnd } = input
    const before = this.value.slice(0, selectionStart)
    const line = before.slice(before.lastIndexOf('\n') + 1)
    const more = ['(', '{', '['].includes(line.trimEnd().slice(-1))
    const indent = (line.match(/^[ \t]*/)?.[0] ?? '') + (more ? '  ' : '')
    const next = before + '\n' + indent
    void this.put(next + this.value.slice(selectionEnd), next.length)
  }
  private key(event: KeyboardEvent) {
    // A key can arrive before the browser sends selectionchange.
    this.follow()
    const { menu } = this
    // The arrows and letters belong to the prompt, not to whatever is behind it.
    if (event.key !== 'Escape' || menu || event.isComposing) event.stopPropagation()
    if (event.isComposing || this.readonly) return
    const { selectionStart, selectionEnd } = event.currentTarget as HTMLTextAreaElement
    const force = event.ctrlKey || event.metaKey
    // Within a selection or between lines the arrows belong to the editor.
    const history = !force && !event.shiftKey && !event.altKey && selectionStart === selectionEnd
    if (event.key === 'Enter' && force) this.enter()
    else if (menu && event.key === 'Escape') {
      void this.put(menu.line, menu.found.from + menu.found.typed.length)
      // On a phone putting the original text back offers matches again.
      this.menu = undefined
    } else if (menu && menu.at >= 0 && event.key === 'Enter' && !event.shiftKey) this.menu = undefined
    else if (event.key === 'Enter' && !event.shiftKey) {
      // Never submit suggested closing delimiters.
      if (this.value.length < inputLimit && this.closers(this.value)) this.newLine()
      else this.enter()
    } else if (history && event.key === 'ArrowUp' && !this.value.slice(0, selectionStart).includes('\n')) this.recall(1)
    else if (history && event.key === 'ArrowDown' && !this.value.slice(selectionEnd).includes('\n')) this.recall(-1)
    else if (event.key === 'Tab') {
      if (!this.tab(event.shiftKey ? -1 : 1, selectionEnd)) return
    } else if (event.key === 'c' && event.ctrlKey && selectionStart === selectionEnd) {
      this.back = 0
      this.draft = ''
      void this.put('')
      emit(this, 'prompt-stop', null)
    } else return
    event.preventDefault()
  }
  protected override updated() {
    const { value, caret } = this
    const text = this.renderRoot.querySelector('.ghost i')?.firstChild
    // A block caret has the color of the pair, and the letter in it would be gone.
    const covered = CSS.supports('caret-shape', 'block') ? caret : -1
    const places = value.length > inputLimit ? [] : this.pair(value, caret).filter((at) => at < value.length && at !== covered)
    this.paint(text ? places.map((at) => new StaticRange({ startContainer: text, startOffset: at, endContainer: text, endOffset: at + 1 })) : [])
  }
  protected override render() {
    const { hint, value, menu, caret } = this
    const long = value.length > inputLimit
    const { agreed, typed } = !long && value && !menu && caret === value.length ? this.complete(value, caret) : nothingNext
    const rest = agreed.toLowerCase().startsWith(typed.toLowerCase()) ? agreed.slice(typed.length) : ''
    const whole = value + rest
    const needed = long ? '' : this.closers(whole)
    // What needs a line of its own waits until there is one.
    const closers = needed.startsWith('\n') ? '' : needed
    const pair = long ? [] : this.pair(whole, caret)
    const classes = new Map(pair.map((at) => [at, at === caret ? 'pair under' : 'pair']))
    // The caret stands on what comes next.
    if (caret === value.length && !classes.has(caret)) classes.set(caret, 'under')
    // The copy breaks its lines where the field does only if the text ends by
    // itself. That takes the <wbr>, and something after a last empty line.
    // A tip could only repeat the name of the field, and would cover the log.
    return html`<label data-no-tips class=${long ? 'long' : ''}><b>${this.prompt}</b><span class="field">
      <textarea rows="1" aria-keyshortcuts="Control+Enter Meta+Enter" class=${pair.length ? 'paired' : ''} aria-label=${this.label} .value=${value} ?readonly=${this.readonly}
        autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go"
        @input=${this.type} @focus=${this.follow} @keydown=${focusedKey(this.key)} @selectionchange=${this.follow}></textarea>
      <span class="ghost" aria-hidden="true"><i .textContent=${long ? '' : value}></i><wbr><span class="after">${colored(rest, classes, value.length)}<span class="closers">${colored(closers, classes, whole.length)}</span>${hint && !rest ? ` ${hint}` : ''}\u200b</span></span>
    </span></label>
    ${long ? html`<div role="alert">Too long to run. ${value.length} characters exceed the ${inputLimit} limit.</div>` : nothing}
    <match-list .items=${menu?.found.options ?? nothingNext.options} .at=${menu?.at ?? -1} .heading=${menu?.found.loose ? `Nothing starts with “${menu.found.typed}”. Close:` : ''}
      @match-pick=${(e: CustomEvent<number>) => menu && this.choose(menu, e.detail, false)}></match-list>
    ${this.readonly ? nothing : html`<div class="tools">
      <button type="button" aria-label="Previous command" ?disabled=${this.back >= this.earlier.length} @click=${() => this.recall(1)}>↑</button>
      <button type="button" aria-label="Next command" ?disabled=${!this.back} @click=${() => this.recall(-1)}>↓</button>
      <button type="button" class="break" ?disabled=${value.length >= inputLimit} @click=${this.newLine}>New line</button>
      <span class="keys">${needed ? 'Ctrl/⌘+Enter runs the whole input' : 'Tab completes · Shift+Enter adds a line'}</span>
      <button type="button" class="run" ?disabled=${long || !value.trim()} @click=${this.enter}>Run</button>
    </div>`}`
  }
}
customElements.define('command-prompt', CommandPrompt)
