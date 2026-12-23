import { html, LitElement, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import type { EditHistory } from '../sim/edit-history'
import { emit } from './events'
import { foundation } from './foundation'
import { findSteps, historyRows } from './history-rows'
import { icon } from './icons'
import './search-field'
import './step-details'
import './step-list'
import { amount } from './step-words'
import styles from './styles/history-browser.css'

/** Everything done in this session, on every version. It arranges the list
 * and the details. The steps are in EditHistory, and the app does the moving.
 *
 * @fires history-go the step to stand on
 * @fires history-move -1 to undo, 1 to redo
 */
export class HistoryBrowser extends LitElement {
  static override properties: PropertyDeclarations = {
    history: { attribute: false },
    preview: { type: Boolean, reflect: true },
    open: { state: true },
    selected: { state: true },
    query: { state: true },
    revision: { state: true },
  }
  static override styles = [...foundation, styles]
  declare history?: EditHistory
  /** A still picture for the Apps menu. */
  declare preview: boolean
  declare private open: ReadonlySet<string>
  declare private selected: string
  declare private query: string
  declare private revision: number
  private watched: EditHistory | undefined
  private at = -1

  constructor() {
    super()
    this.preview = false
    this.open = new Set()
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
    if (changed.has('history')) this.watch(this.history)
    const at = this.history?.line.at ?? 0
    // Follow Undo and new steps. Reading an older one stays undisturbed.
    if (at !== this.at) this.selected = String(at)
    this.at = at
  }
  private readonly choose = ({ detail }: CustomEvent<string>) => {
    this.selected = detail
    if (!detail.startsWith('from-')) return emit(this, 'history-go', Number(detail))
    const open = new Set(this.open)
    if (!open.delete(detail)) open.add(detail)
    this.open = open
  }
  private key(way: -1 | 1, possible: boolean) {
    const label = way < 0 ? 'Undo' : 'Redo'
    return html`<button type="button" class="square" aria-label=${label} data-tip=${label} aria-disabled=${!possible}
      @click=${() => possible && emit(this, 'history-move', way)}>${icon(way < 0 ? 'undo' : 'redo', 18)}</button>`
  }
  protected override render() {
    const { history, selected, query } = this
    if (!history) return html`<p>The history starts with the scene.</p>`
    const rows = query.trim() ? findSteps(history, query) : historyRows(history, this.open)
    // A row for other steps has no details of its own. Show the step they part from.
    const step = Number(selected.replace('from-', ''))
    return html`<header>
        ${this.key(-1, history.back() !== undefined)}${this.key(1, history.ahead() !== undefined)}
        <search-field label="Search steps" .value=${query} @search-change=${(e: CustomEvent<string>) => { this.query = e.detail }}></search-field>
        <small>${amount(history.size, 'step')}</small>
      </header>
      <div class="panes">
        <div class="list">${rows.length ? html`<step-list .rows=${rows} .selected=${selected} ?loose=${!!query.trim()}
          @select-row=${(e: CustomEvent<string>) => { this.selected = e.detail }} @choose-row=${this.choose}></step-list>`
          : html`<p role="status">No steps found.</p>`}</div>
        ${this.preview ? nothing : html`<step-details .history=${history} .step=${history.step(step) ? step : 0} .revision=${this.revision}></step-details>`}
      </div>`
  }
}
customElements.define('history-browser', HistoryBrowser)
