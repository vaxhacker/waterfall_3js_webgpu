import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `export * from './src/sim/audio-module'
      export { stripWorklet } from './src/sim/strip-worklet'`,
  },
  bundle: true, write: false, format: 'esm', platform: 'node',
})
const { audioModule, nextScene, sceneFailure, stripWorklet } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('audio modules load through one helper, which alone knows about pages opened as files', async () => {
  const files = (await readdir('src', { recursive: true })).filter(name => name.endsWith('.ts'))
  assert.ok(files.length > 500)
  const loaders = []
  for (const name of files) if ((await readFile(`src/${name}`, 'utf8')).includes('addModule')) loaders.push(name.replaceAll('\\', '/'))
  assert.deepEqual(loaders, ['sim/audio-module.ts'], 'Use audioModule() from src/sim/audio-module.ts')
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

test('bypassing a pending strip cancels only its activation and keeps the shared module', async t => {
  const original = globalThis.AudioWorkletNode
  t.after(() => {
    if (original === undefined) delete globalThis.AudioWorkletNode
    else globalThis.AudioWorkletNode = original
  })
  const starts = [], markers = [], messages = [], gains = []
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
  })
  const a = create({ context }), b = create({ context })
  const [, dry, wet] = gains
  a.update({ level: 1 }, true)
  b.update({ level: 2 }, true)
  const pending = a.ready
  a.update({ level: 0 }, true)
  b.update({ level: 3 }, true)
  await Promise.all([pending, b.ready])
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
