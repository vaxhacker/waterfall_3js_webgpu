import { eventLog, type Level } from '../sim/event-log'
import { version, versionLabel } from './release'

// Loaded before the rest of the app, so the log also has what goes wrong
// while it starts.

const storageKey = 'waterfallsim.events.v1'
/** A shorter wait is not worth a line. */
const stallMs = 250

function inWords(value: unknown): string {
  if (value instanceof Error) return value.message || value.name
  if (typeof value === 'string') return value
  try {
    return JSON.stringify(value) ?? String(value)
  } catch {
    return String(value)
  }
}
const stackOf = (values: readonly unknown[]) =>
  values.map((value) => (value instanceof Error ? value.stack : undefined)).filter(Boolean).join('\n\n')

/** Keep the events over a reload. "Try again" after a failure is one. */
function keepOverReload() {
  try {
    const text = sessionStorage.getItem(storageKey)
    if (text) eventLog.restore(text)
  } catch {
    // Without storage the log starts again.
  }
  let timer = 0
  const save = () => {
    clearTimeout(timer)
    timer = 0
    try {
      sessionStorage.setItem(storageKey, eventLog.save())
    } catch {
      // The log still works in this page.
    }
  }
  eventLog.addEventListener('change', () => {
    timer ||= window.setTimeout(save, 1000)
  })
  window.addEventListener('pagehide', save)
}

function watchConsole() {
  const ways: Record<'error' | 'warn' | 'info' | 'log', Level> = { error: 'Error', warn: 'Warning', info: 'Information', log: 'Information' }
  for (const [way, level] of Object.entries(ways) as [keyof typeof ways, Level][]) {
    const print = console[way].bind(console)
    console[way] = (...values: unknown[]) => {
      print(...values)
      const message = values.map(inWords).join(' ')
      // Whoever logged an event themselves may print it as well.
      if (message !== eventLog.events.at(-1)?.message) eventLog.add(level, 'Console', message, stackOf(values))
    }
  }
}

function watchFailures() {
  window.addEventListener('error', (event: Event) => {
    if (event instanceof ErrorEvent) {
      // The browser's way to say that a layout goes on in the next frame.
      if (event.message.startsWith('ResizeObserver loop')) return
      const place = event.filename ? `${event.filename}:${event.lineno}:${event.colno}` : ''
      return eventLog.add('Error', 'App', event.message, stackOf([event.error]) || place)
    }
    // A picture, script or style that did not load. These do not bubble.
    const target = event.target as Partial<HTMLImageElement & HTMLLinkElement> | null
    const address = target?.src || target?.href
    if (address) eventLog.add('Warning', 'Network', 'A file did not load', address)
  }, true)
  window.addEventListener('unhandledrejection', ({ reason }) =>
    eventLog.add('Error', 'App', inWords(reason), stackOf([reason])))
  window.addEventListener('offline', () => eventLog.add('Warning', 'Network', 'The connection was lost'))
  window.addEventListener('online', () => eventLog.add('Information', 'Network', 'The connection is back'))
}

interface LongFrame extends PerformanceEntry {
  readonly scripts?: readonly { readonly duration: number; readonly invoker: string; readonly sourceURL: string; readonly sourceFunctionName: string }[]
}
/** Chrome and Edge report how long the page stood still. Others do not. */
function watchStalls() {
  const types = globalThis.PerformanceObserver?.supportedEntryTypes ?? []
  const type = ['long-animation-frame', 'longtask'].find((name) => types.includes(name))
  if (!type) return
  let stalls: LongFrame[] = []
  const tell = () => {
    const worst = stalls.reduce((a, b) => (b.duration > a.duration ? b : a))
    const script = [...(worst.scripts ?? [])].sort((a, b) => b.duration - a.duration)[0]
    const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`
    const total = stalls.reduce((sum, { duration }) => sum + duration, 0)
    eventLog.add('Warning', 'Performance',
      stalls.length > 1 ? `The page stood still ${stalls.length} times, ${seconds(total)} in all` : `The page stood still for ${seconds(total)}`,
      script ? `Longest part: ${script.sourceFunctionName || script.invoker}, ${seconds(script.duration)}\n${script.sourceURL}` : '')
    stalls = []
  }
  new PerformanceObserver((list) => {
    const long = (list.getEntries() as LongFrame[]).filter(({ duration }) => duration >= stallMs)
    if (!long.length) return
    // A slow scene change stands still several times. Tell it as one event.
    if (!stalls.length) window.setTimeout(tell, 3000)
    stalls.push(...long)
  }).observe({ type, buffered: true })
}

keepOverReload()
eventLog.add('Information', 'App', version ? `WaterfallSim ${versionLabel} opened` : 'WaterfallSim opened', navigator.userAgent)
watchConsole()
watchFailures()
watchStalls()
