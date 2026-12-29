import type { LoggedEvent } from '@waterfallsim/studio/scene/event-log'

export const clockTime = (at: number) =>
  new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })
const today = (at: number, now: number) => new Date(at).toDateString() === new Date(now).toDateString()
/** The time of an event, with the day unless it was today. */
export const fullTime = (at: number, now = Date.now()) =>
  today(at, now) ? clockTime(at) : `${new Date(at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}, ${clockTime(at)}`
/** The time of today's events, and the day of older ones. */
export const shortTime = (at: number, now = Date.now()) =>
  today(at, now) ? clockTime(at) : new Date(at).toLocaleDateString([], { month: 'short', day: 'numeric' })

const two = (n: number) => String(n).padStart(2, '0')
/** Local time that sorts and reads the same everywhere, for copied text. */
function stamp(at: number) {
  const d = new Date(at)
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`
}
export function eventText({ at, level, source, message, detail, count }: LoggedEvent) {
  const more = detail ? `\n${detail.replace(/^/gm, '    ')}` : ''
  return `${stamp(at)}  ${level}  ${source}  ${message}${count > 1 ? ` (${count} times)` : ''}${more}`
}

/** Events from one source, or from all with an empty one, that have every word. */
export function findEvents(events: readonly LoggedEvent[], { source, query }: { readonly source: string; readonly query: string }) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  return events.filter((event) => {
    if (source && event.source !== source) return false
    const text = `${event.level} ${event.source} ${event.message} ${event.detail}`.toLowerCase()
    return words.every((word) => text.includes(word))
  })
}
