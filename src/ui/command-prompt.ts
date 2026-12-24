import { html, LitElement } from 'lit'
import { emit } from './events'
import styles from './styles/command-prompt.css'

/** A place to type a command, for any language. It grows with the text, so
 * several pasted lines stay several lines. Shift+Enter starts a new one. The
 * owner supplies what completes the text and what was typed before.
 *
 * @fires prompt-change the text after each edit
 * @fires prompt-enter a line, when Enter sends it
 * @fires prompt-stop Ctrl+C with nothing selected
 */
export class CommandPrompt extends LitElement {
  static override styles = styles
  static override properties = {
    prompt: {}, label: {}, value: {}, rest: {}, hint: {}, earlier: { attribute: false }, readonly: { type: Boolean },
  }
  declare prompt: string
  declare label: string
  declare value: string
  /** The rest of the word being typed. Tab accepts it. */
  declare rest: string
  /** What fits here, shown after the text. */
  declare hint: string
  /** Lines the up and down arrows bring back, oldest first. */
  declare earlier: readonly string[]
  declare readonly: boolean
  /** How many lines back the prompt is, and the text it left to go there. */
  private back = 0
  private draft = ''

  constructor() {
    super()
    this.prompt = '>'
    this.label = 'Command'
    this.value = this.rest = this.hint = ''
    this.earlier = []
    this.readonly = false
  }
  private get input() {
    return this.renderRoot.querySelector('textarea')
  }
  override focus(options?: FocusOptions) {
    this.input?.focus(options)
  }
  /** Replace the text and continue typing after it. */
  async put(text: string) {
    this.change(text)
    await this.updateComplete
    this.focus({ preventScroll: true })
    this.input?.setSelectionRange(text.length, text.length)
  }
  private change(text: string) {
    this.value = text
    emit(this, 'prompt-change', text)
  }
  private enter() {
    const text = this.value
    this.back = 0
    this.change('')
    if (text.trim()) emit(this, 'prompt-enter', text)
  }
  private recall(by: 1 | -1) {
    const back = this.back + by
    if (back < 0 || back > this.earlier.length) return
    if (!this.back) this.draft = this.value
    this.back = back
    void this.put(back ? this.earlier.at(-back) ?? '' : this.draft)
  }
  private key(event: KeyboardEvent) {
    // The arrows and letters belong to the prompt, not to whatever is behind it.
    if (event.key !== 'Escape') event.stopPropagation()
    if (event.isComposing || this.readonly) return
    const { selectionStart, selectionEnd } = event.currentTarget as HTMLTextAreaElement
    if (event.key === 'Enter' && !event.shiftKey) this.enter()
    // Between lines the arrows move the caret.
    else if (event.key === 'ArrowUp' && !this.value.slice(0, selectionStart).includes('\n')) this.recall(1)
    else if (event.key === 'ArrowDown' && !this.value.slice(selectionEnd).includes('\n')) this.recall(-1)
    else if (event.key === 'Tab' && !event.shiftKey && this.rest) void this.put(`${this.value}${this.rest} `)
    else if (event.key === 'c' && event.ctrlKey && selectionStart === selectionEnd) {
      void this.put('')
      emit(this, 'prompt-stop', null)
    } else return
    event.preventDefault()
  }
  protected override render() {
    const { rest, hint, value } = this
    return html`<label><b>${this.prompt}</b><span class="field">
      <textarea rows="1" aria-label=${this.label} .value=${value} ?readonly=${this.readonly}
        autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go"
        @input=${(e: InputEvent) => this.change((e.currentTarget as HTMLTextAreaElement).value)} @keydown=${this.key}></textarea>
      <span class="ghost" aria-hidden="true"><i>${value}</i>${rest || (hint ? ` ${hint}` : '\u200b')}</span>
    </span></label>`
  }
}
customElements.define('command-prompt', CommandPrompt)
