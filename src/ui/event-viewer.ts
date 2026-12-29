import { html, LitElement, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { ProgressController } from '@waterfallsim/studio/achievements/progress'
import { eventLog, levels, sources, type EventLog, type Level, type LoggedEvent } from '@waterfallsim/studio/scene/event-log'
import { emit } from '@waterfallsim/studio/ui/events'
import { eventMark } from '@waterfallsim/studio/ui/event-mark'
import { clockTime, eventText, findEvents, fullTime, shortTime } from '@waterfallsim/studio/ui/event-words'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import '@waterfallsim/studio/ui/link-button'
import '@waterfallsim/studio/ui/row-table'
import type { TableColumn } from '@waterfallsim/studio/ui/row-table'
import '@waterfallsim/studio/ui/search-field'
import '@waterfallsim/studio/ui/size-grip'
import styles from './styles/event-viewer.css'

interface Line extends Omit<LoggedEvent, 'id'> {
  readonly id: string
}
const plural = { Error: 'Errors', Warning: 'Warnings', Information: 'Information' } as const

const columns: readonly TableColumn<Line>[] = [
  { id: 'level', name: 'Level', value: ({ level }) => levels.indexOf(level), cell: ({ level }) => html`${eventMark(level)}<span part="word"> ${level}</span>` },
  { id: 'time', name: 'Time', value: ({ at }) => at, cell: ({ at }) => html`<time datetime=${new Date(at).toISOString()}>${shortTime(at)}</time>`, down: true },
  { id: 'source', name: 'Source', value: ({ source }) => source },
  { id: 'message', name: 'Event', value: ({ message }) => message, wide: true,
    cell: ({ message, count }) => html`${message}${count > 1 ? html` <small>× ${count}</small>` : nothing}` },
]

/** The log of this tab: what the app did, what went wrong and what the
 * browser console was told. It reads the log and changes nothing else.
 * Dressed as the one in Windows NT 4.0, in any theme. */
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
  private readonly achieved = new ProgressController(this)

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
  /** The log of this tab. Achievements also lists what was unlocked on earlier visits. */
  private get events(): readonly LoggedEvent[] {
    const { events } = this.log
    if (this.source !== 'Achievements') return events
    const logged = new Set(events.filter(({ source }) => source === this.source).map(({ message }) => message))
    return [...this.achieved.progress.events().filter(({ message }) => !logged.has(message)), ...events]
  }
  private nothing() {
    const { log, source, query } = this
    if (query || this.events.some((event) => !source || event.source === source)) return 'No events match.'
    if (source === 'Achievements') return 'No achievements unlocked yet.'
    return log.events.length ? `No events from ${source} yet.` : 'Nothing has happened yet.'
  }
  private toggle(level: Level) {
    const off = new Set(this.off)
    if (!off.delete(level)) off.add(level)
    this.off = off
  }
  private details(event: LoggedEvent) {
    const { level, source, message, detail, at, since, count } = event
    return html`<article aria-label="Selected event">
      <dl>
        <div><dt>Time:</dt><dd>${count > 1 ? `${clockTime(since)} to ${clockTime(at)}, ${count} times` : fullTime(at)}</dd></div>
        <div><dt>Source:</dt><dd>${source}</dd></div>
        <div><dt>Type:</dt><dd>${level}</dd></div>
      </dl>
      <copy-value label="Copy this event" .item=${eventText(event)}></copy-value>
      <h3>Description:</h3>
      <div class="field" tabindex="0" role="group" aria-label="Description"><p>${message}</p>${detail ? html`<pre>${detail}</pre>` : nothing}</div></article>`
  }
  protected override render() {
    const { log, events, off, source, query, preview } = this
    const found = findEvents(events, { source, query })
    const shown = found.filter(({ level }) => !off.has(level))
    const selected = shown.find(({ id }) => String(id) === this.selected)
    // Every category, and any that an earlier version of the app logged.
    const names = [...new Set<string>([...sources, ...log.events.map((event) => event.source)])].sort()
    return html`<header>
        <div class="levels" role="group" aria-label="Levels">${levels.map((level) => html`<button type="button" aria-pressed=${!off.has(level)}
          aria-label=${`${plural[level]}, ${found.filter((event) => event.level === level).length}`} data-tip=${plural[level]} @click=${() => this.toggle(level)}>
          ${eventMark(level)}${found.filter((event) => event.level === level).length}</button>`)}</div>
        <select aria-label="Source" .value=${source} @change=${(e: Event) => { this.source = (e.currentTarget as HTMLSelectElement).value }}>
          <option value="">All sources</option>${names.map((name) => html`<option value=${name} ?selected=${name === source}>${name}</option>`)}</select>
        <search-field label="Search events" .value=${query} @search-change=${(e: CustomEvent<string>) => { this.query = e.detail }}></search-field>
        ${preview || !shown.length ? nothing : html`<copy-value label="Copy the events shown" .item=${shown.map(eventText).join('\n')}></copy-value>`}
        ${preview || !log.events.length ? nothing : html`<button type="button" class="clear" @click=${() => log.clear()}>Clear</button>`}
      </header>
      <div class="table">${shown.length ? html`<row-table label="Events" sort="time" down .columns=${columns} .selected=${this.selected}
          .rows=${shown.map((event): Line => ({ ...event, id: String(event.id) })).reverse()}
          @select-row=${(e: CustomEvent<string>) => { this.selected = e.detail }}></row-table>`
        : html`<p role="status">${this.nothing()}</p>`}</div>
      ${selected && !preview ? this.details(selected) : nothing}
      <footer>${preview ? nothing : html`<button type="button" data-tip="Download this tab’s recent edits, audio state, event counts and frame timings as JSON."
        @click=${() => emit(this, 'export-debug', undefined)}>Export debug</button>`}<span>${shown.length === events.length ? `${shown.length} events` : `${shown.length} of ${events.length} events`}</span>${preview ? nothing : html`<size-grip></size-grip>`}</footer>`
  }
}
customElements.define('event-viewer', EventViewer)
