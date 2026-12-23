import { html, LitElement, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { eventLog, levels, type EventLog, type Level, type LoggedEvent } from '../sim/event-log'
import { clockTime, eventText, findEvents } from './event-words'
import { foundation } from './foundation'
import { icon } from './icons'
import './link-button'
import './row-table'
import type { TableColumn } from './row-table'
import './search-field'
import styles from './styles/event-viewer.css'

interface Line extends Omit<LoggedEvent, 'id'> {
  readonly id: string
}
const marks = { Error: 'failure', Warning: 'warning', Information: 'info' } as const
const plural = { Error: 'Errors', Warning: 'Warnings', Information: 'Information' } as const
const mark = (level: Level) => html`<i data-level=${level}>${icon(marks[level], 15)}</i>`

const columns: readonly TableColumn<Line>[] = [
  { id: 'level', name: 'Level', value: ({ level }) => levels.indexOf(level), cell: ({ level }) => html`<span part=${level}>${icon(marks[level], 15)}</span><span part="word"> ${level}</span>` },
  { id: 'time', name: 'Time', value: ({ at }) => at, cell: ({ at }) => html`<time datetime=${new Date(at).toISOString()}>${clockTime(at)}</time>`, down: true },
  { id: 'source', name: 'Source', value: ({ source }) => source },
  { id: 'message', name: 'Event', value: ({ message }) => message, wide: true,
    cell: ({ message, count }) => html`${message}${count > 1 ? html` <small>× ${count}</small>` : nothing}` },
]

/** The log of this tab: what the app did, what went wrong and what the
 * browser console was told. It reads the log and changes nothing else. */
export class EventViewer extends LitElement {
  static override properties: PropertyDeclarations = {
    log: { attribute: false },
    preview: { type: Boolean, reflect: true },
    off: { state: true },
    source: { state: true },
    query: { state: true },
    selected: { state: true },
  }
  static override styles = [...foundation, styles]
  declare log: EventLog
  /** A still picture for the Apps menu. */
  declare preview: boolean
  /** Levels that are switched off. */
  declare private off: ReadonlySet<Level>
  declare private source: string
  declare private query: string
  declare private selected: string
  private watched: EventLog | undefined

  constructor() {
    super()
    this.log = eventLog
    this.preview = false
    this.off = new Set()
    this.source = this.query = this.selected = ''
  }
  private readonly receive = () => this.requestUpdate()
  private watch(log: EventLog | undefined) {
    this.watched?.removeEventListener('change', this.receive)
    this.watched = log
    log?.addEventListener('change', this.receive)
  }
  override connectedCallback() {
    super.connectedCallback()
    this.watch(this.log)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.watch(undefined)
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('log') && this.isConnected) this.watch(this.log)
  }
  private toggle(level: Level) {
    const off = new Set(this.off)
    if (!off.delete(level)) off.add(level)
    this.off = off
  }
  private details(event: LoggedEvent) {
    const { level, source, message, detail, at, since, count } = event
    return html`<article aria-label="Selected event">
      <header>${mark(level)}<h3>${message}</h3><copy-value label="Copy this event" .item=${eventText(event)}></copy-value></header>
      <p>${level} · ${source} · ${count > 1 ? `${count} times, ${clockTime(since)} to ${clockTime(at)}` : clockTime(at)}</p>
      ${detail ? html`<pre>${detail}</pre>` : nothing}</article>`
  }
  protected override render() {
    const { log, off, source, query, preview } = this
    const found = findEvents(log.events, { source, query })
    const shown = found.filter(({ level }) => !off.has(level))
    const selected = shown.find(({ id }) => String(id) === this.selected)
    const sources = [...new Set(log.events.map((event) => event.source))].sort()
    return html`<header>
        <div class="levels" role="group" aria-label="Levels">${levels.map((level) => html`<button type="button" aria-pressed=${!off.has(level)}
          aria-label=${`${plural[level]}, ${found.filter((event) => event.level === level).length}`} data-tip=${plural[level]} @click=${() => this.toggle(level)}>
          ${mark(level)}${found.filter((event) => event.level === level).length}</button>`)}</div>
        <select aria-label="Source" .value=${source} @change=${(e: Event) => { this.source = (e.currentTarget as HTMLSelectElement).value }}>
          <option value="">All sources</option>${sources.map((name) => html`<option value=${name} ?selected=${name === source}>${name}</option>`)}</select>
        <search-field label="Search events" .value=${query} @search-change=${(e: CustomEvent<string>) => { this.query = e.detail }}></search-field>
        ${preview || !shown.length ? nothing : html`<copy-value label="Copy the events shown" .item=${shown.map(eventText).join('\n')}></copy-value>`}
        ${preview || !log.events.length ? nothing : html`<button type="button" class="clear" @click=${() => log.clear()}>Clear</button>`}
      </header>
      <div class="table">${shown.length ? html`<row-table label="Events" sort="time" down .columns=${columns} .selected=${this.selected}
          .rows=${shown.map((event): Line => ({ ...event, id: String(event.id) })).reverse()}
          @select-row=${(e: CustomEvent<string>) => { this.selected = e.detail }}></row-table>`
        : html`<p role="status">${log.events.length ? 'No events match.' : 'Nothing has happened yet.'}</p>`}</div>
      ${selected && !preview ? this.details(selected) : nothing}`
  }
}
customElements.define('event-viewer', EventViewer)
