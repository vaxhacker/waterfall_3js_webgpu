import { html, LitElement, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import type { EditHistory } from '@waterfallsim/studio/scene/edit-history'
import type { Reopening, Sessions } from '@waterfallsim/studio/ui/edit-history-controller'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import type { EarlierSession } from '@waterfallsim/studio/ui/history-store'
import { icon } from '@waterfallsim/studio/ui/icons'
import { sheetRows, type SheetRow } from '@waterfallsim/studio/ui/sheet-rows'
import '@waterfallsim/studio/ui/search-field'
import '@waterfallsim/studio/ui/session-list'
import '@waterfallsim/studio/ui/size-grip'
import '@waterfallsim/studio/ui/step-details'
import '@waterfallsim/studio/ui/step-sheet'
import '@waterfallsim/studio/ui/step-timeline'
import { amount } from '@waterfallsim/studio/ui/step-words'
import styles from './styles/history-browser.css'

/** Everything done in this session: the timeline, a sheet with a line for
 * every step, and the details of the selected one. The steps are in
 * EditHistory, and the app does the moving. A list of earlier sessions joins
 * them if there are any, and shows the steps of one in the same place.
 *
 * @fires history-go the step to stand on
 * @fires history-morph the step to blend into
 * @fires history-reopen a step of an earlier session to go to
 * @fires history-move -1 to undo, 1 to redo
 * @fires history-clear forget every step
 */
export class HistoryBrowser extends LitElement {
  static override properties: PropertyDeclarations = {
    history: { attribute: false },
    sessions: { attribute: false },
    preview: { type: Boolean, reflect: true },
    selected: { state: true },
    query: { state: true },
    revision: { state: true },
    leaving: { state: true },
    earlier: { state: true },
    past: { state: true },
  }
  static override styles = [...foundation, styles]
  declare history?: EditHistory
  /** Where the earlier sessions are. */
  declare sessions?: Sessions | undefined
  /** A still picture for the Apps menu. */
  declare preview: boolean
  declare private selected: string
  declare private query: string
  declare private revision: number
  /** Clear waits for its second press. */
  declare private leaving: boolean
  declare private earlier: readonly EarlierSession[]
  /** The earlier session on show. */
  declare private past: { readonly id: string; readonly history: EditHistory } | undefined
  private asked = ''
  /** Ends the wait for other tabs. */
  private waiting: AbortController | undefined
  private watched: EditHistory | undefined
  private at = -1
  private lines: readonly SheetRow[] = []

  constructor() {
    super()
    this.preview = this.leaving = false
    this.selected = this.query = ''
    this.revision = 0
    this.earlier = []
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
    if (this.preview) return
    void this.list()
    // Other tabs may have done more.
    document.addEventListener('visibilitychange', this.list)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.watch(undefined)
    document.removeEventListener('visibilitychange', this.list)
    this.waiting?.abort()
  }
  private readonly list = async () => {
    if (document.hidden) return
    this.waiting?.abort()
    this.waiting = new AbortController()
    const { signal } = this.waiting
    const earlier = (await this.sessions?.list()) ?? []
    if (signal.aborted) return
    this.earlier = earlier
    if (!earlier.some(({ id }) => id === this.past?.id)) this.past = undefined
    const open = earlier.flatMap((session) => session.open ? session.id : [])
    // A tab that closes leaves an earlier session.
    if (open.length) this.sessions?.closed(open, signal).then(this.list, () => undefined)
  }
  /** Show a session, or this one again without an id. */
  private async open(id: string) {
    this.asked = id
    const history = id ? await this.sessions?.open(id) : undefined
    // Someone was faster than the disk.
    if (this.asked !== id) return
    this.past = history && { id, history }
    if (id && !history) await this.list()
  }
  private async forget(id: string) {
    await this.sessions?.remove(id)
    await this.list()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('history')) this.watch(this.history)
    const { past, query } = this, history = past?.history ?? this.history
    const names = changed as Map<PropertyKey, unknown>
    if (names.has('history') || names.has('past')) this.at = -1
    // Its second press is for the session it was pressed on.
    if (names.has('past')) this.leaving = false
    const at = history?.line.at ?? 0
    // Follow Undo and new steps. Reading an older one stays undisturbed.
    if (at !== this.at) this.selected = String(at)
    this.at = at
    if (history && ['history', 'past', 'revision', 'query'].some((name) => names.has(name))) this.lines = sheetRows(history, query, past ? 'Last' : 'Now')
  }
  private readonly pick = ({ type, detail }: CustomEvent<string>) => {
    this.selected = detail
    if (type !== 'choose-row') return
    if (this.past) this.reopen(Number(detail))
    else emit(this, 'history-go', Number(detail))
  }
  private reopen(step: number, blend = false) {
    if (this.past) emit<Reopening>(this, 'history-reopen', { history: this.past.history, step, blend })
  }
  /** The app takes a number for a step of this session. */
  private readonly go = (event: CustomEvent<number>) => {
    if (!this.past) return
    event.stopPropagation()
    this.reopen(event.detail, event.type === 'history-morph')
  }
  private key(way: -1 | 1, possible: boolean) {
    const label = way < 0 ? 'Undo' : 'Redo'
    return html`<button type="button" class="square" aria-label=${label} data-tip=${label} aria-disabled=${!possible}
      @click=${() => possible && emit(this, 'history-move', way)}>${icon(way < 0 ? 'undo' : 'redo', 18)}</button>`
  }
  protected override render() {
    const { history, selected, query, lines, past, earlier } = this
    const grip = this.preview ? nothing : html`<size-grip></size-grip>`
    if (!history) return html`<p>The history starts with the scene.</p>${grip}`
    const step = Number(selected), shown = past?.history ?? history, revision = past ? 0 : this.revision
    const elsewhere = earlier.some(({ id, open }) => open && id === past?.id)
    return html`<header>
        ${this.key(-1, history.back() !== undefined)}${this.key(1, history.ahead() !== undefined)}
        <search-field label="Search steps" .value=${query} @search-change=${(e: CustomEvent<string>) => { this.query = e.detail }}></search-field>
        <small>${amount(shown.size, 'step')}</small>
        ${shown.size && !this.preview && !elsewhere ? html`<button type="button" class="clear" @blur=${() => { this.leaving = false }} @click=${() => {
          if (this.leaving && past) void this.forget(past.id)
          else if (this.leaving) emit(this, 'history-clear', null)
          this.leaving = !this.leaving
        }}>${this.leaving ? 'Clear all steps' : 'Clear'}</button>` : nothing}
      </header>
      ${this.preview ? nothing : html`<step-timeline .history=${shown} .selected=${selected} .revision=${revision}
        @select-row=${this.pick} @choose-row=${this.pick}></step-timeline>`}
      <div class="sheet">${lines.length ? html`<step-sheet .rows=${lines} .selected=${selected} @select-row=${this.pick} @choose-row=${this.pick}></step-sheet>`
        : html`<p role="status">No steps found.</p>`}</div>
      ${this.preview ? nothing : html`<div class="below"><step-details .history=${shown} .step=${shown.step(step) ? step : 0} .revision=${revision} ?past=${!!past}
          @history-go=${this.go} @history-morph=${this.go}></step-details>
        ${earlier.length ? html`<session-list .history=${history} .revision=${this.revision} .sessions=${earlier} .selected=${past?.id ?? ''}
          @select-row=${(e: CustomEvent<string>) => this.open(e.detail)}></session-list>` : nothing}</div>`}
      ${grip}`
  }
}
customElements.define('history-browser', HistoryBrowser)
