export const levels = ['Error', 'Warning', 'Information'] as const
export type Level = (typeof levels)[number]

export interface LoggedEvent {
  readonly id: number
  readonly level: Level
  /** The part of the app it came from. */
  readonly source: string
  readonly message: string
  readonly detail: string
  readonly at: number
  /** The first time, for an event that came several times in a row. */
  readonly since: number
  readonly count: number
}

/** An event that repeats within this time counts up in place of a new line. */
const together = 60_000
const longest = 4000
const clip = (text: string) => (text.length > longest ? `${text.slice(0, longest)}…` : text)

function valid(event: unknown): event is LoggedEvent {
  if (!event || typeof event !== 'object') return false
  const { id, level, source, message, detail, at, since, count } = event as Record<string, unknown>
  return levels.includes(level as Level) && [source, message, detail].every((text) => typeof text === 'string') &&
    [id, at, since, count].every(Number.isFinite)
}

/** What happened in this tab, oldest first. It only keeps events. Those who
 * notice something add it, and nothing here leaves the page.
 *
 * @fires change after every event, and when the log is cleared
 */
export class EventLog extends EventTarget {
  private list: readonly LoggedEvent[] = []
  private serial = 0

  constructor(private readonly capacity = 1000) {
    super()
  }
  get events() {
    return this.list
  }
  add(level: Level, source: string, message: string, detail = '', at = Date.now()) {
    const last = this.list.at(-1)
    if (last && last.level === level && last.source === source && last.message === message && at - last.at < together)
      this.list = [...this.list.slice(0, -1), { ...last, at, count: last.count + 1, detail: clip(detail) || last.detail }]
    else
      this.list = [...this.list.slice(1 - this.capacity), { id: ++this.serial, level, source, message: clip(message), detail: clip(detail), at, since: at, count: 1 }]
    this.dispatchEvent(new Event('change'))
  }
  clear() {
    this.list = []
    this.dispatchEvent(new Event('change'))
  }
  /** The newest events as text, for `restore` after a reload. */
  save(count = 300) {
    return JSON.stringify(this.list.slice(-count))
  }
  /** Put the events of an earlier page in front of the ones here. */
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
    this.dispatchEvent(new Event('change'))
  }
}

/** The log of this tab. */
export const eventLog = new EventLog()
