import { html, LitElement, nothing } from 'lit'
import { emit } from './events'
import styles from './styles/command-log.css'

/** One line of an answer. `fill` is what a click puts at the prompt. */
export interface Line {
  readonly text: string
  readonly note?: string
  readonly fill?: string
  readonly wrong?: boolean
}
/** What was typed, and the answer to it. */
export interface Entry {
  readonly input?: string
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
  private line({ text, note, fill, wrong }: Line) {
    const body = html`<span>${text}</span>${note ? html`<span class="note">${note}</span>` : nothing}`
    return fill ? html`<button type="button" class="line" @click=${() => emit(this, 'pick-line', fill)}>${body}</button>`
      : html`<div class=${wrong ? 'line wrong' : 'line'}>${body}</div>`
  }
  protected override render() {
    return html`<div role="log" aria-label="Answers">${this.entries.map(({ input, lines }) => html`<div class="entry">
      ${input ? html`<div class="input"><b>${this.prompt}</b> ${input}</div>` : nothing}${lines.map((line) => this.line(line))}</div>`)}</div>`
  }
}
customElements.define('command-log', CommandLog)
