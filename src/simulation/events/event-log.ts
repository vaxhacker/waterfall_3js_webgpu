/** The app's event log. This file is the whole interface:
 *
 *     const log = logger('Sound')
 *     log.info('Sound on')
 *     log.warn('The system interrupted the sound')
 *     log.error('The sound engine stopped', error)
 *
 * What a caller can count on:
 * - Logging never throws, waits or changes the app. It works at any time,
 *   also before the app has started and after the graphics have failed.
 * - `eventLog.events` has the event as soon as the call returns.
 * - An event is never altered. One that repeats is replaced by a new object.
 * - Nothing leaves the page. A copy stays in the tab over a reload.
 *
 * What the log counts on:
 * - One event for one thing that happened, not one for every frame.
 * - A message says it in plain words, without names of code. It stays the
 *   same each time, so repeats can be counted. What differs goes in `detail`.
 * - No keys, passwords or contents of someone's files. People copy the log.
 *
 * docs/EVENTS.md explains how to choose a level and add a source.
 */

/** Something failed, something is worse than it should be, or something happened. */
export const levels = ['Error', 'Warning', 'Information'] as const
export type Level = (typeof levels)[number]

/** The parts of the app that log. Add a line here for a new one. */
export const sources = [
  'App', 'Graphics', 'Scene', 'Tour', 'Sound', 'Capture', 'Sharing', 'Achievements', 'Performance', 'ON AIR', 'Network',
  /** The lines that show over the picture for a moment. */
  'Message',
  /** What anything told the browser console. */
  'Console',
] as const
export type Source = (typeof sources)[number]

/** What a caller hands over. */
export interface NewEvent {
  readonly level: Level
  readonly source: Source
  /** One plain sentence without a full stop. */
  readonly message: string
  /** Anything that helps to find the cause. An error becomes its stack. */
  readonly detail?: unknown
  /** When it happened, if that was not now. */
  readonly at?: number
}

/** What the log keeps and readers get. */
export interface LoggedEvent {
  /** Counts up within a page. A reload numbers the kept events again. */
  readonly id: number
  readonly level: Level
  /** A source, or one that an earlier version of the app had. */
  readonly source: string
  readonly message: string
  /** Empty without one. */
  readonly detail: string
  /** The last time it happened. */
  readonly at: number
  /** The first time, for an event that came several times. */
  readonly since: number
  readonly count: number
}

/** An event that repeats within this time counts up in place of a new line. */
const together = 60_000
const longest = 4000
const clip = (text: string) => (text.length > longest ? `${text.slice(0, longest)}…` : text)
/** The details of a repeated event, each once. */
const joined = (known: string, more: string) =>
  !known || !more || `\n${known}\n`.includes(`\n${more}\n`) ? known || more : clip(`${known}\n${more}`)

/** Any value as text. It never throws, whatever it is given. */
export function asText(value: unknown): string {
  if (typeof value === 'string') return value
  if (value === undefined || value === null) return ''
  try {
    if (value instanceof Error) return value.stack || value.message || value.name
    return JSON.stringify(value) ?? String(value)
  } catch {
    try {
      return String(value)
    } catch {
      return 'A value that has no text'
    }
  }
}

function valid(event: unknown): event is LoggedEvent {
  if (!event || typeof event !== 'object') return false
  const { id, level, source, message, detail, at, since, count } = event as Record<string, unknown>
  return levels.includes(level as Level) && [source, message, detail].every((text) => typeof text === 'string') &&
    [id, at, since, count].every(Number.isFinite)
}

/** Keeps events, oldest first. Those who notice something add it. An event
 * that repeats moves to the end, so errors that take turns stay a line each.
 *
 * @fires change after events were added or cleared. Read `events` then. An
 * event that is logged by a listener is kept, but fires no change of its own,
 * so a listener that fails cannot go around in circles.
 */
export class EventLog extends EventTarget {
  private list: readonly LoggedEvent[] = []
  private serial = 0
  private telling = false

  constructor(private readonly capacity = 1000) {
    super()
  }
  get events() {
    return this.list
  }
  add({ level, source, message, detail, at = Date.now() }: NewEvent) {
    const name = clip(asText(message)), more = clip(asText(detail))
    const same = this.list.findLast((event) =>
      event.level === level && event.source === source && event.message === name && at - event.at < together)
    if (same)
      this.list = [...this.list.filter((event) => event !== same), { ...same, at, count: same.count + 1, detail: joined(same.detail, more) }]
    else
      this.list = [...this.list.slice(1 - this.capacity), { id: ++this.serial, level, source, message: name, detail: more, at, since: at, count: 1 }]
    this.tell()
  }
  clear() {
    this.list = []
    this.tell()
  }
  /** The newest events as text, for `restore` after a reload. */
  save(count = 300) {
    return JSON.stringify(this.list.slice(-count))
  }
  /** Put the events of an earlier page in front of the ones here. Text that
   * is not from `save` is ignored. */
  restore(text: string) {
    let kept: unknown
    try {
      kept = JSON.parse(text)
    } catch {
      return
    }
    if (!Array.isArray(kept)) return
    const all = [...kept.filter(valid), ...this.list].slice(-this.capacity)
    this.list = all.map((event, i) => ({ ...event, id: i + 1 }))
    this.serial = all.length
    this.tell()
  }
  private tell() {
    if (this.telling) return
    this.telling = true
    try {
      this.dispatchEvent(new Event('change'))
    } finally {
      this.telling = false
    }
  }
}

/** The log of this tab, the one that the Event Viewer shows. */
export const eventLog = new EventLog()

export interface Logger {
  /** Something failed: it stopped, or did not do what was asked. */
  error(message: string, detail?: unknown): void
  /** It goes on, but worse than it should: slower, or without a part. */
  warn(message: string, detail?: unknown): void
  /** Something worth knowing later happened as it should. */
  info(message: string, detail?: unknown): void
}
/** The way to log. Make one for each part of the app and keep it. */
export function logger(source: Source, log: EventLog = eventLog): Logger {
  const at = (level: Level) => (message: string, detail?: unknown) => log.add({ level, source, message, detail })
  return { error: at('Error'), warn: at('Warning'), info: at('Information') }
}
