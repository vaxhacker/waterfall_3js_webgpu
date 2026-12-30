import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

// The page is published and served over HTTPS. Keep its fakes in this bundle.
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { ReleaseNotice } from './src/ui/release'
      export { nothing, ReactiveElement } from 'lit'
      export { Broadcast } from './src/ui/broadcast'
      export const page = { document, screen, location, navigator, window, network }
    `,
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  loader: { '.css': 'empty' },
  banner: {
    js: `
      const window = Object.assign(new EventTarget(), { setInterval: () => 1 })
      const navigator = { onLine: true }
      const network = { release: 'cccccccccccccccc', calls: [] }
      const fetch = async path => {
        network.calls.push(path)
        return { ok: true, json: async () => network.release, text: async () => 'name="cascade-version" content="' + network.release + '"' }
      }
      const AudioContext = class { constructor() { throw Error('Audio unavailable') } }
      const removeEventListener = () => {}
      const screen = { full: false }
      const matchMedia = query => ({ matches: query === '(display-mode: fullscreen)' && screen.full })
      const document = Object.assign(new globalThis.EventTarget(), {
        hidden: false, fullscreenElement: null,
        querySelector: name => name.includes('cascade-version') ? { content: 'aaaaaaaaaaaaaaaa' } : null,
      })
      const customElements = { define() {} }
      const sessionStorage = { setItem() {} }
      const location = {
        protocol: 'https:', href: 'https://falls.test/', search: '', hash: '', replaced: [],
        replace(url) { this.replaced.push(url) },
      }
    `,
  },
})
const { ReleaseNotice, Broadcast, nothing, ReactiveElement, page } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

test('an update leaves a waterfall in full screen alone and counts down afresh when it ends', () => {
  const { document, screen, location } = page
  const enter = {
    'a full-screen page': (on) => {
      document.fullscreenElement = on ? {} : null
      document.dispatchEvent(new Event('fullscreenchange'))
    },
    'the full screen of the browser': (on) => { screen.full = on },
  }
  for (const [name, full] of Object.entries(enter)) {
    location.replaced.length = 0
    const notice = new ReleaseNotice()
    notice.renderRoot = {}
    notice.scheduleUpdate = () => {}
    notice.snapshot = () => '{}'
    notice.lastCheck = Date.now()
    notice.connectedCallback()
    notice.next = 'bbbbbbbbbbbbbbbb'
    notice.seconds = 15
    for (let i = 0; i < 12; i++) notice.tick()
    assert.equal(notice.seconds, 3)
    assert.notEqual(notice.render(), nothing)
    full(true)
    for (let i = 0; i < 1000; i++) notice.tick()
    assert.deepEqual(location.replaced, [], `${name} is not reloaded`)
    assert.equal(notice.render(), nothing, 'nothing covers the picture')
    full(false)
    let seconds = 0
    while (!location.replaced.length && seconds < 30) {
      notice.tick()
      seconds++
      assert.notEqual(notice.render(), nothing)
    }
    assert.ok(seconds >= 14 && seconds <= 15, `there is time to press Later, not ${seconds} s`)
    assert.deepEqual(location.replaced, ['https://falls.test/index.html?cascade-update=bbbbbbbbbbbbbbbb'])
    notice.disconnectedCallback()
  }
})

test('an offline update waits for a fresh marker and page, including during a queued click', async () => {
  const { location, navigator, window, network } = page
  const notice = new ReleaseNotice()
  notice.renderRoot = {}
  notice.scheduleUpdate = () => {}
  Object.defineProperty(notice, 'isConnected', { value: true })
  notice.connectedCallback()
  try {
    let stored = 0
    notice.snapshot = () => { stored++; return '{}' }
    location.replaced.length = 0
    network.calls.length = 0
    notice.next = 'bbbbbbbbbbbbbbbb'
    notice.seconds = 1
    navigator.onLine = false
    notice.tick()
    notice.reload()
    assert.equal(stored, 0)
    assert.deepEqual(location.replaced, [])
    assert.equal(notice.next, '')
    navigator.onLine = true
    const interrupted = notice.check()
    window.dispatchEvent(new Event('offline'))
    await interrupted
    assert.equal(notice.next, '', 'an old request cannot reinstate a stale update')
    await notice.check()
    assert.ok(network.calls.at(-2).startsWith('version.json?'))
    assert.equal(network.calls.at(-1), 'index.html?cascade-update=' + network.release)
    assert.equal(notice.next, network.release)
    assert.equal(notice.seconds, 15)
    navigator.onLine = false
    notice.reload()
    assert.equal(stored, 0)
    assert.deepEqual(location.replaced, [])
  } finally {
    notice.disconnectedCallback()
    navigator.onLine = true
  }
})

test('automatic updates never discard an unsent WaterfallScript prompt', () => {
  const { location } = page
  const notice = new ReleaseNotice()
  location.replaced.length = 0
  notice.next = 'bbbbbbbbbbbbbbbb'
  notice.seconds = 1
  let draft = false
  notice.drafts = () => draft
  notice.snapshot = () => '{}'
  const oldButton = notice.render().values.find(value => typeof value === 'function')
  draft = true
  oldButton()
  for (let i = 0; i < 40; i++) notice.tick()
  assert.equal(notice.seconds, 15)
  assert.deepEqual(location.replaced, [])
  assert.ok(notice.render().values.includes('Discard drafts and reload'))
  const discard = notice.render().values.find(value => typeof value === 'function')
  notice.busy = () => true
  discard()
  assert.deepEqual(location.replaced, [], 'discarding a prompt cannot override an active recording')
  notice.busy = () => false
  draft = false
  for (let i = 0; i < 14; i++) notice.tick()
  assert.deepEqual(location.replaced, [])
  notice.tick()
  assert.equal(location.replaced.length, 1)
})

test('a failed draft save stops the countdown before the scene is stored and allows Retry', () => {
  const { document, location } = page
  location.replaced.length = 0
  const notice = new ReleaseNotice()
  notice.next = 'bbbbbbbbbbbbbbbb'
  notice.seconds = 1
  let snapshots = 0
  notice.snapshot = () => { snapshots++; return '{}' }
  document.addEventListener('cascade-before-update', (event) => event.preventDefault(), { once: true })
  notice.tick()
  assert.equal(notice.blocked, true)
  assert.equal(snapshots, 0)
  assert.deepEqual(location.replaced, [])
  notice.reload()
  assert.equal(snapshots, 1)
  assert.equal(location.replaced.length, 1)
})

test('an update waits out the broadcast and gives the host a fresh countdown after Stop', () => {
  const { location } = page
  location.replaced.length = 0
  const notice = new ReleaseNotice()
  const stream = new Broadcast(() => ({}))
  notice.broadcast = stream
  notice.snapshot = () => '{}'
  notice.next = 'bbbbbbbbbbbbbbbb'
  notice.seconds = 2
  stream.previewing = true
  notice.tick()
  assert.equal(notice.seconds, 1, 'preview alone leaves the countdown running')
  for (const state of ['connecting', 'live', 'retrying', 'live']) {
    stream.state = state
    for (let i = 0; i < 90; i++) notice.tick()
    assert.equal(notice.render(), nothing, `the card stays out of the shared tab while ${state}`)
    assert.equal(notice.seconds, 15)
    assert.deepEqual(location.replaced, [])
  }
  stream.state = 'idle'
  let editing = true
  notice.busy = () => editing
  notice.tick()
  assert.notEqual(notice.render(), nothing)
  assert.equal(notice.seconds, 15, 'other work still pauses the countdown')
  editing = false
  for (let i = 0; i < 14; i++) notice.tick()
  assert.deepEqual(location.replaced, [])
  notice.tick()
  assert.deepEqual(location.replaced, ['https://falls.test/index.html?cascade-update=bbbbbbbbbbbbbbbb'])
})

test('a click queued before Go live cannot reload the tab while connecting', () => {
  const { location } = page
  location.replaced.length = 0
  const notice = new ReleaseNotice()
  const stream = new Broadcast(() => ({}))
  notice.broadcast = stream
  notice.next = 'bbbbbbbbbbbbbbbb'
  notice.seconds = 1
  let snapshots = 0
  notice.snapshot = () => { snapshots++; return '{}' }
  assert.notEqual(notice.render(), nothing)
  stream.state = 'connecting'
  notice.reload()
  assert.equal(snapshots, 0)
  assert.deepEqual(location.replaced, [])
})

test('Go live hides a pending notice before the next timer tick, even for a brief connection', async () => {
  const notice = new ReleaseNotice()
  const stream = new Broadcast(() => ({}))
  notice.broadcast = stream
  notice.next = 'bbbbbbbbbbbbbbbb'
  notice.seconds = 1
  // Let Lit handle controller events and updates without mounting a DOM tree.
  notice.renderRoot = {}
  notice.update = ReactiveElement.prototype.update
  notice.connectedCallback()
  try {
    await notice.updateComplete
    assert.notEqual(notice.render(), nothing)
    stream.state = 'connecting'
    stream.dispatchEvent(new Event('change'))
    await notice.updateComplete
    assert.equal(notice.render(), nothing)
    stream.state = 'idle'
    stream.dispatchEvent(new Event('change'))
    await notice.updateComplete
    assert.notEqual(notice.render(), nothing)
    assert.equal(notice.seconds, 15)
  } finally {
    notice.disconnectedCallback()
  }
})

test('a stream leaves the release check until after Stop', () => {
  const notice = new ReleaseNotice()
  const stream = new Broadcast(() => ({}))
  notice.broadcast = stream
  let checks = 0
  notice.check = () => { checks++ }
  for (const state of ['connecting', 'live', 'retrying']) {
    stream.state = state
    notice.tick()
    assert.equal(checks, 0)
  }
  stream.state = 'idle'
  notice.tick()
  assert.equal(checks, 1)
})

test('a stream that fails before Lit paints still gives the host time to retry', async () => {
  const notice = new ReleaseNotice()
  const stream = new Broadcast(() => ({}))
  const states = []
  stream.view = 'window'
  stream.addEventListener('change', () => states.push(stream.state))
  notice.broadcast = stream
  notice.next = 'bbbbbbbbbbbbbbbb'
  notice.seconds = 1
  notice.snapshot = () => '{}'
  notice.renderRoot = {}
  notice.update = ReactiveElement.prototype.update
  page.location.replaced.length = 0
  notice.connectedCallback()
  try {
    await notice.updateComplete
    await stream.start('live_example')
    await notice.updateComplete
    assert.deepEqual(states, ['connecting', 'idle'])
    assert.equal(notice.seconds, 15)
    for (let i = 0; i < 14; i++) notice.tick()
    assert.deepEqual(page.location.replaced, [])
    notice.tick()
    assert.equal(page.location.replaced.length, 1)
  } finally {
    notice.disconnectedCallback()
  }
})
