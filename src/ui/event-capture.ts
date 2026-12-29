import { report } from '@waterfallsim/studio/app/analytics'
import { asText, eventLog, logger, type Level } from '@waterfallsim/studio/scene/event-log'
import { version, versionLabel } from '@waterfallsim/studio/ui/release'

// Loaded before the rest of the app, so the log also has what goes wrong
// while it starts.

const storageKey = 'waterfallsim.events.v1'
/** A shorter wait is not worth a line. */
const stallMs = 250

const app = logger('App'), network = logger('Network'), performanceLog = logger('Performance')

const inWords = (value: unknown) => (value instanceof Error ? value.message || value.name : asText(value))
const stackOf = (values: readonly unknown[]) => values.filter((value) => value instanceof Error).map(asText).join('\n\n')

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

/** Many parts save something and carry on without. Say it once for all. */
function noteStorage() {
  const key = 'waterfallsim.events.check'
  try {
    localStorage.setItem(key, '1')
    localStorage.removeItem(key)
  } catch (error) {
    app.warn('This browser saves nothing here. Favorites, tours and progress last until the tab closes', error)
  }
}

function watchConsole() {
  const ways: Record<'error' | 'warn' | 'info' | 'log', Level> = { error: 'Error', warn: 'Warning', info: 'Information', log: 'Information' }
  for (const [way, level] of Object.entries(ways) as [keyof typeof ways, Level][]) {
    const print = console[way].bind(console)
    console[way] = (...values: unknown[]) => {
      print(...values)
      const message = values.map(inWords).join(' ')
      // Whoever logged an event themselves may print it as well.
      const last = eventLog.events.at(-1)
      if (last && last.source !== 'Console' && last.level === level && last.message === message) return
      eventLog.add({ level, source: 'Console', message, detail: stackOf(values) })
    }
  }
}

/** A picture, script or style that did not load. */
function noteFile({ target }: Event) {
  const { src, href } = target as { readonly src?: string; readonly href?: string | SVGAnimatedString }
  const address = src || (typeof href === 'string' ? href : href?.baseVal)
  if (address) network.warn('A file did not load', address)
}
/** Such an event does not bubble and never leaves its shadow root, so listen
 * in every root. */
function watchShadowRoots() {
  const attach = Element.prototype.attachShadow
  Element.prototype.attachShadow = function (init) {
    const root = attach.call(this, init)
    root.addEventListener('error', noteFile, true)
    return root
  }
}

function watchFailures() {
  window.addEventListener('error', (event: Event) => {
    if (event instanceof ErrorEvent) {
      // The browser's way to say that a layout goes on in the next frame.
      if (event.message.startsWith('ResizeObserver loop')) return
      report('js_error', performance.now())
      const place = event.filename ? `${event.filename}:${event.lineno}:${event.colno}` : ''
      return app.error(event.message, stackOf([event.error]) || place)
    }
    noteFile(event)
  }, true)
  watchShadowRoots()
  window.addEventListener('unhandledrejection', ({ reason }) => {
    report('rejection', performance.now())
    app.error(inWords(reason), stackOf([reason]))
  })
  window.addEventListener('offline', () => network.warn('The connection was lost'))
  window.addEventListener('online', () => network.info('The connection is back'))
}

interface LongFrame extends PerformanceEntry {
  /** What each task in it took beyond its first 50 ms. A `longtask` has none. */
  readonly blockingDuration?: number
  readonly scripts?: readonly { readonly duration: number; readonly invoker: string; readonly sourceURL: string; readonly sourceFunctionName: string }[]
}
/** How long the page was too busy to draw. A frame can also be long because
 * the page waited: in the background, or while the computer slept. */
const busyMs = ({ duration, blockingDuration = duration }: LongFrame) => Math.min(duration, blockingDuration && blockingDuration + 50)

/** Chrome and Edge report how long the page stood still. Others do not. */
function watchStalls() {
  const types = globalThis.PerformanceObserver?.supportedEntryTypes ?? []
  const type = ['long-animation-frame', 'longtask'].find((name) => types.includes(name))
  if (!type) return
  let stalls: LongFrame[] = []
  const tell = () => {
    const worst = stalls.reduce((a, b) => (busyMs(b) > busyMs(a) ? b : a))
    const script = [...(worst.scripts ?? [])].sort((a, b) => b.duration - a.duration)[0]
    const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`
    const total = seconds(stalls.reduce((sum, stall) => sum + busyMs(stall), 0))
    performanceLog.warn('The page stood still', [
      stalls.length > 1 ? `${stalls.length} times, ${total} in all` : `For ${total}`,
      ...(script ? [`Longest part: ${script.sourceFunctionName || script.invoker}, ${seconds(script.duration)}`, script.sourceURL] : []),
    ].join('\n'))
    stalls = []
  }
  new PerformanceObserver((list) => {
    const long = (list.getEntries() as LongFrame[]).filter((frame) => busyMs(frame) >= stallMs)
    if (!long.length) return
    // A slow scene change stands still several times. Tell it as one event.
    if (!stalls.length) window.setTimeout(tell, 3000)
    stalls.push(...long)
  }).observe({ type, buffered: true })
}

// Tests load the app's code without a page. There is nothing to catch there.
if ('addEventListener' in window && document.documentElement) {
  keepOverReload()
  noteStorage()
  app.info(version ? `WaterfallSim ${versionLabel} opened` : 'WaterfallSim opened', navigator.userAgent)
  watchConsole()
  watchFailures()
  watchStalls()
}
