import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `export * from './packages/waterfall-core/src/sim/audio-module'
      export { audioNodes } from './packages/waterfall-core/src/sim/audio-nodes'
      export { stripWorklet } from './packages/waterfall-core/src/sim/strip-worklet'`,
  },
  bundle: true, write: false, format: 'esm', platform: 'node',
})
const { audioModule, audioNodes, nextScene, sceneFailure, stripWorklet } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('audio modules load through one helper, which alone knows about pages opened as files', async () => {
  const files = (await readdir('packages/waterfall-core/src', { recursive: true })).filter(name => name.endsWith('.ts'))
  assert.ok(files.length > 500)
  const loaders = []
  for (const name of files) if ((await readFile(`packages/waterfall-core/src/${name}`, 'utf8')).includes('addModule')) loaders.push(name.replaceAll('\\', '/'))
  assert.deepEqual(loaders, ['sim/audio-module.ts'], 'Use audioModule() from packages/waterfall-core/src/sim/audio-module.ts')
})

test('a module is loaded once per context, from a blob online and from its own text in a file', async () => {
  const source = "registerProcessor('é #%', class {})", urls = []
  const context = () => ({ audioWorklet: { async addModule(url) { urls.push(url) } } })
  const before = Object.getOwnPropertyDescriptor(globalThis, 'origin')
  try {
    for (const [origin, scheme] of [['https://thewaterfall.co', 'blob:'], ['null', 'data:']]) {
      Object.defineProperty(globalThis, 'origin', { value: origin, configurable: true })
      urls.length = 0
      let made = 0
      const load = audioModule(() => (made++, source)), first = context()
      await Promise.all([load(first), load(first)])
      await load(context())
      assert.deepEqual([made, urls.length], [2, 2])
      assert.ok(urls.every(url => url.startsWith(scheme)), urls[0])
    }
    assert.equal(await (await fetch(urls[0])).text(), source)
  } finally {
    if (before) Object.defineProperty(globalThis, 'origin', before)
    else delete globalThis.origin
  }
})

test('a refused module is asked for once in each scene, at a new address, until it loads', async () => {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'origin')
  // A page opened as a file, where the address is the code itself.
  Object.defineProperty(globalThis, 'origin', { value: 'null', configurable: true })
  try {
    let refused = true
    const urls = [], ctx = { audioWorklet: { async addModule(url) { urls.push(url); if (refused) throw Error('No') } } }
    const load = audioModule(() => 'code()'), other = { audioWorklet: { async addModule() {} } }
    for (let scenes = 1; scenes <= 3; scenes++) {
      for (let frame = 0; frame < 50; frame++) await assert.rejects(load(ctx))
      assert.equal(urls.length, scenes)
      await load(other)
      nextScene(ctx)
    }
    refused = false
    for (let i = 0; i < 3; i++) {
      await load(ctx)
      nextScene(ctx)
    }
    assert.equal(urls.length, 4)
    assert.equal(new Set(urls).size, 4, 'a browser can call an address that failed loaded')
    for (const url of urls) assert.match(await (await fetch(url)).text(), /^code\(\)/)
    await assert.rejects(load({}), TypeError)
  } finally {
    if (before) Object.defineProperty(globalThis, 'origin', before)
    else delete globalThis.origin
  }
})

test('an effect that failed waits for the next scene', () => {
  const ctx = {}, failure = sceneFailure(ctx)
  assert.equal(failure.lasts, false)
  failure.note()
  assert.equal(failure.lasts, true)
  nextScene({})
  assert.equal(failure.lasts, true)
  nextScene(ctx)
  assert.equal(failure.lasts, false)
})

test('a rejected glide leaves the previous target intact and the next frame can retry', () => {
  const ctx = { currentTime: 1 }, nodes = audioNodes(ctx)
  const events = []
  const gain = {
    setTargetAtTime(value, at, slope) {
      if (slope < 0) throw new RangeError('negative time constant')
      events.push([value, at, slope])
    },
  }
  nodes.initialize(gain, 1)
  assert.throws(() => nodes.set(gain, 0, -.01), RangeError)
  ctx.currentTime = 2
  nodes.set(gain, 0, .01)
  for (let i = 0; i < 60; i++) nodes.set(gain, 0, .01)
  assert.deepEqual(events, [[0, 2, .01]], 'only the accepted glide should be cached')
  assert.throws(() => nodes.set(gain, 1, -.01), RangeError)
  nodes.set(gain, 0, .01)
  assert.equal(events.length, 1, 'a rejected edit cannot restart the current fade')
})

test('a retiring layer samples the clock once per update and stops polling after its fade', () => {
  let now = 1, reads = 0, connected = false
  const ctx = { get currentTime() { reads++; return now } }
  const source = { connect() { connected = true }, disconnect() { connected = false } }
  const layer = audioNodes(ctx).layer([source, {}])
  layer(true)
  for (let i = 0; i < 30; i++) {
    now = 1 + i / 60
    layer(false)
    assert.equal(connected, true)
  }
  now = 1.5
  layer(false)
  assert.equal(connected, false)
  layer(false)
  assert.equal(reads, 31)
})

test('bypassing a pending strip cancels only its activation and keeps the shared module', async t => {
  const original = globalThis.AudioWorkletNode
  t.after(() => {
    if (original === undefined) delete globalThis.AudioWorkletNode
    else globalThis.AudioWorkletNode = original
  })
  const starts = [], markers = [], messages = [], gains = [], edits = []
  let loads = 0, clockReads = 0
  class Wire {
    gain = { setTargetAtTime(value) { this.value = value } }
    connect(to) { return to }
    disconnect() {}
  }
  const context = {
    get currentTime() { clockReads++; return 2 },
    createGain() {
      const wire = new Wire()
      gains.push(wire.gain)
      return wire
    },
    createConstantSource() {
      const marker = Object.assign(new Wire(), { offset: {}, start() {}, stop() {} })
      markers.push(marker)
      return marker
    },
    audioWorklet: { async addModule() { loads++ } },
  }
  globalThis.AudioWorkletNode = class extends Wire {
    constructor(_ctx, _name, options) { super(); starts.push(options.processorOptions.level) }
    port = { postMessage: frame => messages.push(structuredClone(frame)), close() {} }
  }
  const create = stripWorklet({
    processor: 'test', source: () => '', readings: 1, heard: frame => frame.level > 0,
    message(before, next) {
      edits.push([before.level, next.level])
      return { level: next.level }
    },
  })
  const a = create({ context }), b = create({ context })
  const [, dry, wet] = gains
  a.update({ level: 1 }, true)
  b.update({ level: 2 }, true)
  const pending = a.ready
  a.update({ level: 0 }, true)
  // Automation can cross bypass many times during one slow module install.
  const waiting = new Set([pending])
  for (let i = 1; i <= 256; i++) {
    a.update({ level: i }, true)
    waiting.add(a.ready)
    a.update({ level: 0 }, true)
  }
  const reactivated = b.ready
  b.silence()
  assert.equal(b.ready, undefined)
  b.update({ level: 3 }, true)
  assert.equal(b.ready, reactivated)
  const removed = create({ context })
  removed.update({ level: 6 }, true)
  const closing = removed.ready
  removed.close()
  await Promise.all([pending, b.ready, closing])
  assert.equal(removed.ready, undefined)
  assert.equal(waiting.size, 1, 'one pending activation per strip until the module loads')
  assert.deepEqual(starts, [3], 'only the still active strip starts, with its latest frame')
  assert.equal(markers.length, 0)
  assert.equal(a.ready, undefined)
  assert.deepEqual([dry.value, wet.value], [1, 0])
  a.route(false)
  assert.deepEqual([dry.value, wet.value], [0, 0], 'a parallel return cannot add another dry signal')
  a.update({ level: 4 }, true)
  await a.ready
  assert.deepEqual(starts, [3, 4])
  assert.deepEqual([dry.value, wet.value], [0, 1])
  assert.equal(loads, 1)
  clockReads = 0
  for (let i = 0; i < 60; i++) {
    a.update({ level: 4 }, true)
    a.route(true)
  }
  assert.equal(clockReads, 0, 'a stable route needs no gain scheduling')
  a.update({ level: 5 }, true)
  assert.deepEqual(edits, [[4, 5]], 'build a delta only when a control changes')
  assert.deepEqual(messages, [{ level: 5 }])
  a.silence()
  assert.equal(a.running, true, 'an active strip still fades')
  assert.deepEqual([dry.value, wet.value], [1, 0])
  assert.equal(markers.length, 1)
  markers[0].onended()
  assert.equal(a.running, false)
  a.close()
  b.close()
})
