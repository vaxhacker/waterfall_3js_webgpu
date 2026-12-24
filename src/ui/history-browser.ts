import { html, LitElement, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import type { EditHistory } from '../sim/edit-history'
import { emit } from './events'
import { foundation } from './foundation'
import { icon } from './icons'
import { sheetRows, type SheetRow } from './sheet-rows'
import './search-field'
import './step-details'
import './step-sheet'
import './step-timeline'
import { amount } from './step-words'
import styles from './styles/history-browser.css'

/** Everything done in this session: the timeline, a sheet with a line for
 * every step, and the details of the selected one. The steps are in
 * EditHistory, and the app does the moving.
 *
 * @fires history-go the step to stand on
 * @fires history-morph the step to blend into
 * @fires history-move -1 to undo, 1 to redo
 * @fires history-clear forget every step
 */
export class HistoryBrowser extends LitElement {
  static override properties: PropertyDeclarations = {
    history: { attribute: false },
    preview: { type: Boolean, reflect: true },
    selected: { state: true },
    query: { state: true },
    revision: { state: true },
    leaving: { state: true },
  }
  static override styles = [...foundation, styles]
  declare history?: EditHistory
  /** A still picture for the Apps menu. */
  declare preview: boolean
  declare private selected: string
  declare private query: string
  declare private revision: number
  /** Clear waits for its second press. */
  declare private leaving: boolean
  private watched: EditHistory | undefined
  private at = -1
  private lines: readonly SheetRow[] = []

  constructor() {
    super()
    this.preview = this.leaving = false
    this.selected = this.query = ''
    this.revision = 0
  }
  private readonly receive = () => { this.revision++ }
  private watch(history: EditHistory | undefined) {
    this.watched?.removeEventListener('change', this.receive)
    this.watched = history
    history?.addEventListener('change', this.receive)
  }
  override connectedCallback() {
    super.connectedCallback()
    this.watch(this.history)
    this.receive()
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.watch(undefined)
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('history')) {
      this.watch(this.history)
      this.at = -1
    }
    const at = this.history?.line.at ?? 0
    // Follow Undo and new steps. Reading an older one stays undisturbed.
    if (at !== this.at) this.selected = String(at)
    this.at = at
    const { history, query } = this
    if (history && ['history', 'revision', 'query'].some((name) => (changed as Map<PropertyKey, unknown>).has(name))) this.lines = sheetRows(history, query)
  }
  private readonly pick = ({ type, detail }: CustomEvent<string>) => {
    this.selected = detail
    if (type === 'choose-row') emit(this, 'history-go', Number(detail))
  }
  private key(way: -1 | 1, possible: boolean) {
    const label = way < 0 ? 'Undo' : 'Redo'
    return html`<button type="button" class="square" aria-label=${label} data-tip=${label} aria-disabled=${!possible}
      @click=${() => possible && emit(this, 'history-move', way)}>${icon(way < 0 ? 'undo' : 'redo', 18)}</button>`
  }
  protected override render() {
    const { history, selected, query, lines } = this
    if (!history) return html`<p>The history starts with the scene.</p>`
    const step = Number(selected)
    return html`<header>
        ${this.key(-1, history.back() !== undefined)}${this.key(1, history.ahead() !== undefined)}
        <search-field label="Search steps" .value=${query} @search-change=${(e: CustomEvent<string>) => { this.query = e.detail }}></search-field>
        <small>${amount(history.size, 'step')}</small>
        ${history.size && !this.preview ? html`<button type="button" class="clear" @blur=${() => { this.leaving = false }} @click=${() => {
          if (this.leaving) emit(this, 'history-clear', null)
          this.leaving = !this.leaving
        }}>${this.leaving ? 'Clear all steps' : 'Clear'}</button>` : nothing}
      </header>
      ${this.preview ? nothing : html`<step-timeline .history=${history} .selected=${selected} .revision=${this.revision}
        @select-row=${this.pick} @choose-row=${this.pick}></step-timeline>`}
      <div class="sheet">${lines.length ? html`<step-sheet .rows=${lines} .selected=${selected} @select-row=${this.pick} @choose-row=${this.pick}></step-sheet>`
        : html`<p role="status">No steps found.</p>`}</div>
      ${this.preview ? nothing : html`<step-details .history=${history} .step=${history.step(step) ? step : 0} .revision=${this.revision}></step-details>`}`
  }
}
customElements.define('history-browser', HistoryBrowser)
