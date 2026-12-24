import { html, LitElement, nothing } from 'lit'
import { emit } from './events'
import styles from './styles/command-log.css'

/** One line of an answer. `fill` is what a click puts at the prompt. */
export interface Line {
  readonly text: string
  readonly note?: string
  readonly fill?: string
  readonly wrong?: boolean
  /** Words after the text, each with a click of its own. */
  readonly picks?: readonly { readonly text: string; readonly fill: string }[]
}
/** What was typed, and the answer to it. */
export interface Entry {
  readonly input?: string
  /** What that still needed at its end, and was read with. */
  readonly closers?: string
  readonly lines: readonly Line[]
}

/** Commands and their answers, oldest first.
 *
 * @fires pick-line the text to put at the prompt
 */
export class CommandLog extends LitElement {
  static override styles = styles
  static override properties = { entries: { attribute: false }, prompt: {} }
  declare entries: readonly Entry[]
  declare prompt: string

  constructor() {
    super()
    this.entries = []
    this.prompt = '>'
  }
  private line({ text, note, fill, wrong, picks }: Line) {
    const button = (kind: string, put: string, content: unknown) => html`<button type="button" class=${kind} @click=${() => emit(this, 'pick-line', put)}>${content}</button>`
    const body = html`<span>${text}</span>${note ? html`<span class="note">${note}</span>` : nothing}${
      picks ? html`<span class="picks">${picks.map((pick) => button('pick', pick.fill, pick.text))}</span>` : nothing}`
    const kind = wrong ? 'line wrong' : 'line'
    return fill ? button(kind, fill, body) : html`<div class=${kind}>${body}</div>`
  }
  protected override render() {
    return html`<div role="log" aria-label="Answers">${this.entries.map(({ input, closers, lines }) => html`<div class="entry">
      ${input ? html`<div class="input"><b>${this.prompt}</b> ${input}${closers ? html`<span class="closers">${closers}</span>` : nothing}</div>` : nothing}${lines.map((line) => this.line(line))}</div>`)}</div>`
  }
}
customElements.define('command-log', CommandLog)
