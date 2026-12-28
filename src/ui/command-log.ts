import { html, LitElement, nothing } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { repeat } from 'lit/directives/repeat.js'
import { emit } from './events'
import type { Shown } from './lisp-shown'
import styles from './styles/command-log.css'

/** One line of an answer. `fill` is what a click puts at the prompt. */
export interface Line {
  readonly text: string
  readonly note?: string
  readonly fill?: string
  readonly wrong?: boolean
  /** Words after the text, each with a click of its own. */
  readonly picks?: readonly { readonly text: string; readonly fill: string }[]
  /** What the line is about, if its owner can show that itself. */
  readonly shown?: Shown
}
/** What was typed, and the answer to it. */
export interface Entry {
  readonly input?: string
  readonly action?: string
  /** What that still needed at its end, and was read with. */
  readonly closers?: string
  readonly lines: readonly Line[]
}

/** The lines in order, and those that are about something shown together. */
function pieces(lines: readonly Line[]) {
  const all: (Line | Line[])[] = []
  for (const line of lines) {
    const last = all.at(-1)
    if (!line.shown) all.push(line)
    else if (Array.isArray(last)) last.push(line)
    else all.push([line])
  }
  return all
}

/** Commands and their answers, oldest first. Its owner can draw lines that are
 * about something. Without that they are text like the others.
 *
 * @fires pick-line the text to put at the prompt
 */
export class CommandLog extends LitElement {
  static override styles = styles
  static override properties = { entries: { attribute: false }, prompt: {}, draw: { attribute: false } }
  declare entries: readonly Entry[]
  declare prompt: string
  /** `last` for the newest answer. */
  declare draw: ((lines: readonly Line[], last: boolean) => unknown) | undefined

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
  private entry({ input, action, closers, lines }: Entry, last: boolean) {
    const { draw } = this
    return html`<div class="entry">
      ${action ? html`<div class="input"><b>▶</b> ${action}</div>` : nothing}
      ${input ? html`<div class="input"><b>${this.prompt}</b> ${input}${closers ? html`<span class="closers">${closers}</span>` : nothing}</div>` : nothing}${
        draw ? pieces(lines).map((piece) => Array.isArray(piece) ? draw(piece, last) : this.line(piece)) : lines.map((line) => this.line(line))}</div>`
  }
  protected override render() {
    const { entries } = this, newest = entries.at(-1)
    // An answer never changes. A long session draws only the new one.
    return html`<div role="log" aria-label="Answers">${repeat(entries, (entry) => entry, (entry) => guard([entry, this.prompt, this.draw], () => this.entry(entry, entry === newest)))}</div>`
  }
}
customElements.define('command-log', CommandLog)
