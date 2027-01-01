import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { asText, EventLog, eventLog, logger, sources } from './packages/waterfall-core/src/sim/event-log'
      export { EventWatch } from './packages/waterfall-core/src/ui/event-watch'
      export { eventText, findEvents } from './packages/waterfall-core/src/ui/event-words'
    `,
    resolveDir: process.cwd(),
  },
  platform: 'node', bundle: true, format: 'esm', write: false, target: 'es2022',
})
const { asText, EventLog, eventLog, logger, sources, EventWatch, eventText, findEvents } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const put = (log, level, source, message, detail, at) => log.add({ level, source, message, detail, at })
const messages = (log) => log.events.map(({ message }) => message)

test('an event that repeats counts up, and any other starts a line', () => {
  const log = new EventLog()
  let changes = 0
  log.addEventListener('change', () => changes++)
  put(log, 'Warning', 'Sound', 'Late', 'first', 1000)
  put(log, 'Warning', 'Sound', 'Late', '', 2000)
  assert.equal(log.events.length, 1)
  assert.deepEqual([log.events[0].count, log.events[0].since, log.events[0].at, log.events[0].detail], [2, 1000, 2000, 'first'])
  put(log, 'Error', 'Sound', 'Late', '', 3000)
  put(log, 'Error', 'Sound', 'Late', '', 90_000)
  assert.deepEqual(log.events.map(({ count }) => count), [2, 1, 1], 'another level or a minute later is another line')
  assert.equal(changes, 4)
})

test('errors that take turns stay a line each and do not push the cause out', () => {
  const log = new EventLog(10)
  put(log, 'Error', 'Graphics', 'Device lost', '', 0)
  for (let i = 0; i < 100; i++) put(log, 'Error', 'App', i % 2 ? 'No buffer' : 'No texture', '', 1000 + i)
  assert.deepEqual(log.events.map(({ message, count }) => [message, count]), [['Device lost', 1], ['No texture', 50], ['No buffer', 50]])
  assert.equal(log.events.at(-1).at, 1099, 'the last to happen is at the end')
})

test('a repeat adds its detail to the ones before, each once', () => {
  const log = new EventLog()
  for (const file of ['a/1.png', 'a/1.png2', 'a/1.png', '', 'a/2.png', 'a/1.png2']) put(log, 'Warning', 'Network', 'A file did not load', file, 1000)
  assert.deepEqual([log.events.length, log.events[0].count, log.events[0].detail], [1, 6, 'a/1.png\na/1.png2\na/2.png'])
  for (let i = 0; i < 1000; i++) put(log, 'Warning', 'Network', 'A file did not load', `b/${i}.png`, 1000)
  assert.ok(log.events[0].detail.startsWith('a/1.png\n') && log.events[0].detail.length < 4100, 'the first stay, and it does not grow for ever')
})

test('the log keeps the newest events and shortens a huge one', () => {
  const log = new EventLog(3)
  for (const name of ['a', 'b', 'c', 'd']) put(log, 'Information', 'App', name)
  assert.deepEqual(messages(log), ['b', 'c', 'd'])
  assert.equal(new Set(log.events.map(({ id }) => id)).size, 3)
  put(log, 'Error', 'App', 'x'.repeat(9000), 'y'.repeat(9000))
  assert.ok(log.events.at(-1).message.length < 4100 && log.events.at(-1).detail.length < 4100)
})

test('events return after a reload, in front of the new ones', () => {
  const before = new EventLog(), after = new EventLog()
  put(before, 'Error', 'Graphics', 'Device lost')
  put(after, 'Information', 'App', 'Opened')
  after.restore(before.save())
  assert.deepEqual(messages(after), ['Device lost', 'Opened'])
  put(after, 'Information', 'App', 'Next')
  assert.deepEqual(after.events.map(({ id }) => id), [1, 2, 3])
  for (const bad of ['', '{', 'null', '{"a":1}', '[1,null,{"id":1,"level":"Fatal"}]']) after.restore(bad)
  assert.equal(after.events.length, 3)
})

test('the filter needs every word, in any part of the event', () => {
  const log = new EventLog()
  put(log, 'Error', 'Graphics', 'Device lost', 'NVIDIA')
  put(log, 'Information', 'Scene', 'Opened Niagara Falls')
  const find = (query, source = '') => messages({ events: findEvents(log.events, { query, source }) })
  assert.deepEqual(find('nvidia lost'), ['Device lost'])
  assert.deepEqual(find('nvidia niagara'), [])
  assert.deepEqual(find('', 'Scene'), ['Opened Niagara Falls'])
  assert.match(eventText(log.events[0]), /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d {2}Error {2}Graphics {2}Device lost\n {4}NVIDIA$/)
})

test('the watch logs what changed in the app and nothing twice', () => {
  const log = new EventLog()
  const state = { ready: false, adapter: 'WebGPU · test', scene: 'Havasu Falls', tour: undefined, mix: false, sound: 'off', fit: 5, stream: 'idle', streamNote: '' }
  const watch = new EventWatch({ addController() {} }, () => ({ ...state }), log)
  const step = (patch) => {
    const from = log.events.length
    Object.assign(state, patch)
    watch.hostUpdated()
    watch.hostUpdated()
    return log.events.slice(from).map(({ message }) => message)
  }
  watch.starting('Starting graphics', 100)
  watch.starting('Loading terrain', 350)
  assert.deepEqual(step({}), [], 'nothing before the first picture')
  const [first, scene] = step({ ready: true })
  assert.match(first, /^First picture after/)
  assert.equal(scene, 'Opened Havasu Falls')
  assert.match(log.events[0].detail, /Starting graphics: 250 ms/)
  assert.deepEqual(step({ scene: 'Niagara Falls' }), ['Opened Niagara Falls'])
  assert.deepEqual(step({ sound: 'starting' }), [])
  assert.deepEqual(step({ sound: 'running' }), ['Sound on'])
  assert.deepEqual(step({ tour: 'One Heat' }), ['Started One Heat'])
  assert.deepEqual(step({ tour: 'Colourfast', mix: true }), ['Left One Heat', 'Started Colourfast', 'Started an A/B mix'])
  assert.deepEqual(step({ tour: undefined, mix: false }), ['Left Colourfast', 'Ended the A/B mix'])
  assert.deepEqual(step({ fit: 4 }), ['Auto fit lowered the quality'])
  assert.deepEqual(step({ stream: 'retrying' }), ['The connection broke. Reconnecting'])
  assert.equal(log.events.at(-1).level, 'Warning')
  watch.failed('Graphics device lost.')
  assert.deepEqual([log.events.at(-1).level, log.events.at(-1).detail], ['Error', 'WebGPU · test'])
})

test('a logger names its source and needs only a message', () => {
  const log = new EventLog()
  const { error, warn, info } = logger('Sound', log)
  info('Sound on')
  warn('Interrupted', 'by a call')
  error('Stopped', new TypeError('No device'))
  assert.deepEqual(log.events.map(({ level, source, message }) => [level, source, message]),
    [['Information', 'Sound', 'Sound on'], ['Warning', 'Sound', 'Interrupted'], ['Error', 'Sound', 'Stopped']])
  assert.deepEqual([log.events[0].detail, log.events[1].detail], ['', 'by a call'])
  assert.match(log.events[2].detail, /^TypeError: No device\n +at /, 'an error becomes its stack')
  const from = eventLog.events.length
  logger('App').info('Shared')
  assert.equal(eventLog.events.length, from + 1, 'without a log it uses the one of the tab')
  assert.equal(new Set(sources).size, sources.length)
})

test('logging never throws, whatever it is given', () => {
  const log = new EventLog(), circle = {}
  circle.self = circle
  const stubborn = { toJSON() { throw Error('no') }, toString() { throw Error('no') } }
  for (const detail of [undefined, null, 0, 1n, Symbol('s'), () => {}, circle, stubborn, { a: 1 }, new Error('')]) {
    log.add({ level: 'Error', source: 'App', message: 'Odd', detail })
    assert.equal(typeof log.events.at(-1).detail, 'string')
  }
  log.add({ level: 'Error', source: 'App', message: undefined })
  assert.equal(log.events.at(-1).message, '')
  assert.equal(asText({ a: 1 }), '{"a":1}')
})

test('readers see an event at once, never altered, and a listener cannot loop', () => {
  const log = new EventLog(), { info } = logger('App', log)
  let calls = 0
  log.addEventListener('change', () => {
    calls++
    assert.equal(log.events.at(-1).message, 'One')
    info('Logged by a listener')
  }, { once: false })
  info('One')
  assert.deepEqual([calls, messages(log)], [1, ['One', 'Logged by a listener']])
  const quiet = new EventLog()
  logger('App', quiet).info('Same')
  const list = quiet.events, first = list[0]
  logger('App', quiet).info('Same')
  assert.deepEqual([first.count, quiet.events[0].count, list.length], [1, 2, 1])
  assert.notEqual(quiet.events, list)
})

test('the page tells the log about the console, files and stalls', async (t) => {
  // The version comes with the window that shows it. That needs a real page.
  const noRelease = { name: 'no-release', setup({ onLoad }) { onLoad({ filter: /ui\/release\.ts$/ }, () => ({ contents: `export const version = '', versionLabel = ''` })) } }
  const { outputFiles } = await build({
    plugins: [noRelease],
    stdin: { contents: `import './packages/waterfall-core/src/ui/event-capture'; export { eventLog, logger } from './packages/waterfall-core/src/sim/event-log'`, resolveDir: process.cwd() },
    platform: 'node', bundle: true, format: 'esm', write: false, target: 'es2022',
  })
  // Just enough of a page for the capture, which starts as it loads.
  class Shadow extends EventTarget {}
  class Element {
    attachShadow() { return new Shadow() }
  }
  let stall, tell
  class PerformanceObserver {
    static supportedEntryTypes = ['long-animation-frame', 'longtask']
    constructor(notify) { stall = (...entries) => notify({ getEntries: () => entries }) }
    observe() {}
  }
  const window = Object.assign(new EventTarget(), { setTimeout: (run, ms) => { if (ms === 3000) tell = run; return 1 } })
  const storage = { getItem: () => null, setItem() {}, removeItem() {} }
  const page = { window, document: { documentElement: {} }, Element, PerformanceObserver, navigator: { userAgent: 'Test' }, ErrorEvent: class extends Event {}, localStorage: storage, sessionStorage: storage }
  const before = Object.fromEntries(Object.keys(page).map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]))
  const { log: print, info, warn, error } = console
  t.after(() => {
    Object.assign(console, { log: print, info, warn, error })
    for (const [name, was] of Object.entries(before)) was ? Object.defineProperty(globalThis, name, was) : delete globalThis[name]
  })
  for (const [name, value] of Object.entries(page)) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true })
  Object.assign(console, { log() {}, info() {}, warn() {}, error() {} })
  const { eventLog: log, logger: loggerOf } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
  const told = (act) => {
    log.clear()
    act()
    return log.events.map(({ level, source, message, detail, count }) => [level, source, message, detail, count])
  }

  await t.test('the console: every call counts, except one that prints what was just logged', () => {
    assert.deepEqual(told(() => { for (let i = 0; i < 100; i++) console.warn('Slow') }), [['Warning', 'Console', 'Slow', '', 100]])
    assert.deepEqual(told(() => { console.warn('Lost'); console.error('Lost') }), [['Warning', 'Console', 'Lost', '', 1], ['Error', 'Console', 'Lost', '', 1]])
    assert.deepEqual(told(() => { loggerOf('Graphics').warn('Lost'); console.error('Lost') }),
      [['Warning', 'Graphics', 'Lost', '', 1], ['Error', 'Console', 'Lost', '', 1]], 'an error is never dropped for a warning')
    assert.deepEqual(told(() => { loggerOf('Graphics').error('Lost'); console.error('Lost') }), [['Error', 'Graphics', 'Lost', '', 1]], 'logged and printed is one event')
  })

  await t.test('files that did not load, also in a shadow root', () => {
    const fail = (root, file) => {
      const event = new Event('error')
      Object.defineProperty(event, 'target', { value: file })
      root.dispatchEvent(event)
    }
    assert.deepEqual(told(() => {
      fail(window, { src: 'a.png' })
      fail(new globalThis.Element().attachShadow({ mode: 'open' }), { src: 'b.png' })
      fail(new globalThis.Element().attachShadow({ mode: 'open' }), { href: { baseVal: 'c.svg' } })
      fail(window, {})
    }), [['Warning', 'Network', 'A file did not load', 'a.png\nb.png\nc.svg', 3]])
  })

  await t.test('stalls: the same line each time, and only while the page was busy', () => {
    const slow = (...frames) => () => { tell = undefined; stall(...frames); tell?.() }
    assert.deepEqual(told(() => {
      slow({ duration: 400, blockingDuration: 350, scripts: [{ duration: 390, invoker: 'draw', sourceURL: 'app.js', sourceFunctionName: '' }] })()
      slow({ duration: 300, blockingDuration: 250 }, { duration: 700, blockingDuration: 650 })()
    }), [['Warning', 'Performance', 'The page stood still', 'For 0.4 s\nLongest part: draw, 0.4 s\napp.js\n2 times, 1.0 s in all', 2]], 'the numbers are in the detail')
    assert.deepEqual(told(slow({ duration: 5000, blockingDuration: 0 })), [], 'a wait is not a stall')
    assert.deepEqual(told(slow({ duration: 5000, blockingDuration: 450 })), [['Warning', 'Performance', 'The page stood still', 'For 0.5 s', 1]], 'only the busy part counts')
    assert.deepEqual(told(slow({ duration: 300 })), [['Warning', 'Performance', 'The page stood still', 'For 0.3 s', 1]], 'a long task has only its duration')
  })
})
