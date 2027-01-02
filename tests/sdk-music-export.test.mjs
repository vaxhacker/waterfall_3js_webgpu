import { resolveObjectURL } from 'node:buffer'
import { runInNewContext } from 'node:vm'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { build } from 'esbuild'
import { deferred } from './deferred.mjs'
import { ownElements } from './midi/shared-process.mjs'
import { bundle, Device, Sound } from './transport/sound-desk.mjs'

// Exercise the real export snapshot, score rendering and playback clock.
// The device and offline mixer share an in-memory patch bay.
const studio = createRequire(resolve('src/package.json'))
const { outputFiles } = await build({
  stdin: {
    contents: `
      export { addDevice, addStripDevice, stripDevices, studioApp } from '@waterfallmusic/sdk/track-devices'
      export { MusicProject } from '@waterfallmusic/sdk/project'
      export { MusicTransport, renderSong, renderStrips, exportSong } from '@waterfallmusic/sdk/transport'
      export { ownSounds, soundShelf } from '@waterfallsim/studio/scene/held-sound'
      export { createInsert } from '@waterfallsim/studio/scene/insert'
      export * as four from '@waterfallmusic/sdk/four-routing'
      export { exportAudio } from '@waterfallmusic/sdk/export-window'
      export { generators, generatorDefaults } from '@waterfallmusic/sdk/generators/bank'
      export { devices, fresh } from '@waterfallmusic/sdk/constellation/bank'
    `,
    resolveDir: resolve('examples/mixer'),
  },
  plugins: [{
    name: 'test-mixer',
    setup(builder) {
      builder.onResolve({ filter: /^@waterfallsim\/studio\/scene\/sound-morph$/ }, ({ path }) =>
        ({ path, namespace: 'mixer' }))
      builder.onLoad({ filter: /.*/, namespace: 'mixer' }, () => ({
        contents: 'export class SoundMixer { constructor(ctx) { return ctx } }',
      }))
      builder.onResolve({ filter: /^@waterfallsim\/studio\// }, ({ path }) => ({ path: studio.resolve(path) }))
    },
  }],
  loader: { '.css': 'text', '.svg': 'text', '.webp': 'dataurl', '.bin': 'dataurl', '.wgsl': 'text' },
  bundle: true, write: false, platform: 'node', format: 'esm', banner: ownElements,
  footer: { js: '//# sourceURL=music-export.js' },
})
const { ownSounds, soundShelf, four, addDevice, addStripDevice, stripDevices, studioApp, trackDevices, MusicProject, MusicTransport, renderSong, renderStrips, exportSong, exportAudio, generators, generatorDefaults, devices, fresh, createInsert } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

function audioBuffer(t) {
  const old = globalThis.AudioBuffer
  globalThis.AudioBuffer = class {
    constructor({ length, sampleRate, numberOfChannels }) {
      Object.assign(this, { length, sampleRate, numberOfChannels })
      this.data = Array.from({ length: numberOfChannels }, () => new Float32Array(length))
    }
    getChannelData(side) { return this.data[side] }
  }
  t.after(() => { if (old) globalThis.AudioBuffer = old; else delete globalThis.AudioBuffer })
}

class Clock {
  currentTime = 0
  constructor(numberOfChannels, length, sampleRate) { Object.assign(this, { numberOfChannels, length, sampleRate }) }
  createGain() {
    return {
      context: this,
      gain: {
        value: 1, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {},
        setTargetAtTime(value) { this.value = value },
      },
      connect(node) { this.to = node; return node },
      disconnect() { delete this.to },
    }
  }
  createBufferSource() { return { ...this.createGain(), start() {}, stop() {} } }
  createStereoPanner() { return { ...this.createGain(), pan: this.createGain().gain } }
  createWaveShaper() { return this.createGain() }
  inputs = new Map()
  input(bus) {
    if (!this.inputs.has(bus)) this.inputs.set(bus, { bus })
    return this.inputs.get(bus)
  }
  submix() {}
  updateScene() {}
  playbackWindow() {}
  schedule() {}
  close() {}
  async resume() {}
  async suspend(time) { this.currentTime = time }
  async startRendering(level = 0) {
    const sound = new Sound(this)
    if (level) for (const side of sound.sides) side.fill(level)
    return sound
  }
}

test('export and Play use the same owner mix and never send MIDI to the autonomous voice', async t => {
  const { song, transport } = desk(t)
  const heard = []
  t.mock.method(devices.foreverfalls, 'create', (_, outlet) => ({
    update() {}, close() {},
    trigger() { assert.fail('owner is not a note subscription') },
    pulse(_patch, frame) {
      let node = outlet, level = 1, pan = 0
      while (node.to) {
        level *= node.gain.value
        if (node.pan) pan = node.pan.value
        node = node.to
      }
      heard.push({ bus: node.bus, level, pan, step: frame.step })
    },
  }))
  song.sequence.setStep(16, 1, { note: 70, velocity: 127 })
  song.sequence.setChannel(16, { pan: 0, expression: 64 })
  song.sequence.hold([{ channel: 16, field: 'volume', value: 40 }])
  song.routeAudio(16, 'Bells')
  song.setConstellation({ foreverfalls: { ...fresh('foreverfalls'), on: true, level: 100 } })
  addDevice(song, 16, 'constellation:foreverfalls')
  await renderSong(song, .1)
  assert.deepEqual(heard, [{ bus: 'Bells', level: 40 * 64 / 127 ** 2, pan: -1, step: 0 }])
  const bounce = heard.splice(0)
  await transport.play()
  assert.equal(transport.error, '')
  assert.deepEqual(heard, bounce)
})

function desk(t) {
  const { window, OfflineAudioContext } = globalThis
  globalThis.window = globalThis
  globalThis.OfflineAudioContext = Clock
  t.after(() => {
    if (window) globalThis.window = window
    else delete globalThis.window
    if (OfflineAudioContext) globalThis.OfflineAudioContext = OfflineAudioContext
    else delete globalThis.OfflineAudioContext
  })
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] })
  const song = new MusicProject()
  const ctx = new Clock()
  ctx.context = ctx
  const audio = song.audio
  song.audio = ctx
  const transport = new MusicTransport(song)
  t.after(() => { transport.close(); song.close() })
  return { song, transport, ctx, audio }
}

function pendingFreeze(t) {
  const { song } = desk(t)
  const live = { sampleRate: 48000 }
  ownSounds(live, () => song.scene)
  const shelf = soundShelf(live, 'prismist')
  const request = shelf.capture(() => {})
  const rendered = []
  globalThis.OfflineAudioContext = class extends Clock {
    async startRendering() {
      rendered.push(soundShelf(this, 'prismist').read())
      return super.startRendering(.5)
    }
  }
  return { song, request, shelf, rendered }
}

test('export keeps the recording requested at Freeze even after an immediate thaw', async t => {
  const { song, request, shelf, rendered } = pendingFreeze(t)
  const bounce = renderSong(song, .1)
  await setImmediate()
  assert.equal(rendered.length, 0)
  const sound = request.finish({ parts: [Float32Array.of(.125)] })
  assert.ok(sound)
  shelf.drop()
  await bounce
  assert.deepEqual(rendered, [sound])
  assert.equal(shelf.read(), undefined)
})

test('thaw, cancellation and a missing Freeze reply cannot deliver silence or block a retry', async t => {
  const { song, request, shelf, rendered } = pendingFreeze(t)
  const controller = new AbortController()
  const cancelled = renderSong(song, .1, undefined, { signal: controller.signal })
  controller.abort()
  await assert.rejects(cancelled, { name: 'AbortError' })
  const expired = renderSong(song, .1)
  t.mock.timers.tick(2001)
  await assert.rejects(expired, /Freeze/)
  const stale = renderSong(song, .1)
  shelf.drop()
  await assert.rejects(stale, /Freeze/)
  assert.equal(rendered.length, 0)
  request.finish({ parts: [Float32Array.of(.5)] })
  assert.equal(shelf.read(), undefined)
  await renderSong(song, .1)
  assert.deepEqual(rendered, [undefined])
})

function twoStems(t, level = .25) {
  const { song } = desk(t)
  const a = song.addAudioTrack(), b = song.addAudioTrack()
  addDevice(song, song.addMidiTrack(), 'constellation:foreverfalls')
  t.mock.method(devices.foreverfalls, 'create', () => ({ update() {}, pulse() {}, close() {} }))
  song.setSend(a, 'A', -3)
  song.routeReturn('A', b)
  const passes = []
  globalThis.OfflineAudioContext = class extends Clock {
    submix(paths) { passes.push(paths) }
    async startRendering() {
      return super.startRendering(level)
    }
  }
  return { song, passes }
}

test('Stale strip and range choices still produce one WAV for the requested bars', async t => {
  const { song, passes } = twoStems(t)
  const old = { track: 'all', mixed: true, bits: 16, start: 1, seconds: .01 }
  const file = await exportAudio(song, old, 1)
  assert.equal(passes.length, 1)
  assert.equal(file.name, 'waterfallmusic.wav')
  assert.equal(file.blob.type, 'audio/wav')
  assert.equal(file.silent, false)
})

test('silence describes the saved samples at the chosen bit depth', async t => {
  const { song } = twoStems(t, .000012)
  for (const [bits, normalize, silent] of [[16, false, true], [16, true, false], [24, false, false], [32, false, false]]) {
    const file = await exportAudio(song, { bits, normalize, loop: false, dither: 'off' }, 1)
    const samples = new Uint8Array(await file.blob.arrayBuffer(), bits === 32 ? 58 : 44)
    assert.equal(samples.every(x => !x), silent)
    assert.equal(file.silent, silent)
  }
})

test('a representable quiet sample stays quiet when below the normalization floor', async t => {
  const { song } = twoStems(t, .000001)
  const file = await exportAudio(song, { bits: 32, normalize: true, loop: false }, 1)
  assert.equal(new DataView(await file.blob.arrayBuffer()).getFloat32(58, true), Math.fround(.000001))
  assert.equal(file.silent, false)
})

test('WAV length follows the bar count at each clock, including fractional frames', async t => {
  const { song } = desk(t)
  audioBuffer(t)
  globalThis.OfflineAudioContext = class extends Clock {
    async startRendering() {
      return new AudioBuffer({ length: this.length, sampleRate: this.sampleRate, numberOfChannels: 2 })
    }
  }
  song.addAudioTrack()
  for (const [tempo, length, bars] of [[120, 16, 2], [137, 7, 3], [180, 4, 1]]) {
    song.sequence.clock(tempo, length)
    const file = await exportAudio(song, { bits: 16 }, bars)
    const frames = Math.ceil(bars * length * 15 * 48000 / tempo - 1e-6)
    assert.equal(file.blob.size, 44 + frames * 4)
    assert.equal(file.name, 'waterfallmusic.wav')
  }
})

test('A blank, fractional or over-limit bar count cannot start a render', async t => {
  const { song } = desk(t)
  song.sequence.clock(120, 16)
  for (const count of [undefined, null, '3', 0, -1, .5, NaN, Infinity, 301])
    await assert.rejects(exportAudio(song, { bits: 16 }, count), /whole number of bars from 1 to 300/)
})

test('The internal buffer renderer still reaches a strip fed only by a return', async t => {
  const { song, passes } = twoStems(t)
  const buses = song.routedStrips()
  await renderStrips(song, buses, .01, { mixed: true }, () => {})
  assert.equal(passes.length, 2)
})

test('mixed files include each instrument once when a return plays through another track', async t => {
  const { song } = desk(t)
  const a = song.addAudioTrack(), b = song.addAudioTrack()
  for (const bus of [a, b]) {
    const n = song.addMidiTrack()
    song.sequence.editChain(n, { add: 'rainweir' })
    song.sequence.setStep(n, 1, { note: 48 + 7 * n, velocity: 100 })
    song.routeAudio(n, bus)
  }
  song.setSend(a, 'A', -6)
  song.routeReturn('A', b)
  song.setSend(b, 'B', -3)
  song.setSend('A', 'B', -3)
  const previous = globalThis.AudioBuffer
  globalThis.AudioBuffer = Sound
  t.after(() => {
    if (previous) globalThis.AudioBuffer = previous
    else delete globalThis.AudioBuffer
  })
  // Read the notes at the mixer inputs and the two ways the first note can reach B.
  // Keep the routing observations separate from the rendered audio.
  const routes = []
  globalThis.OfflineAudioContext = class extends Device {
    constructor(numberOfChannels, length, sampleRate) {
      super()
      Object.assign(this, { numberOfChannels, length, sampleRate })
    }
    submix(paths, _, feeds, returns) { this.paths = paths; this.returns = returns }
    updateScene(frame) { this.frame = frame }
    schedule() {}
    suspend() {}
    async startRendering() {
      const sounds = bus => this.listen(bus, 0, .02)[0].some(x => x)
      const sent = sounds(a) && this.frame.audioMixFallsTapeA > -60
      routes.push({
        first: sounds(a) && !this.paths[a],
        second: sounds(b) && !this.paths[b],
        through: sent && this.returns.TapeA?.to === b && !this.paths[b],
        across: sent && this.returns.TapeB?.levels.TapeA === -3,
      })
      return new Sound(this)
    }
  }
  const mix = async strips => {
    const files = []
    await renderStrips(song, strips, .02, { mixed: true }, (_, sound) => {
      assert.equal(sound.length, 960)
      files.push(routes.shift())
    })
    assert.equal(routes.length, 0)
    return files
  }
  const separate = [
    { first: true, second: false, through: true, across: true },
    { first: false, second: true, through: false, across: false },
  ]
  assert.deepEqual(await mix([a, b]), separate)
  // A single export of the receiving track includes everything mixed into it.
  assert.deepEqual(await mix([b]), [{ first: false, second: true, through: true, across: false }])
  // PX can open a send which looks closed when planning the export.
  song.setSend(a, 'A', -60)
  const pattern = song.sequence.pattern(1)
  pattern.on = true
  Object.assign(pattern.lanes[0], { key: 'audioMixFallsTapeA', low: -20, high: 0, muted: false })
  pattern.lanes[0].values.fill(100)
  song.sequence.setPattern(1, pattern)
  assert.deepEqual(await mix([a, b]), separate)
})

test('the SDK mix and the export window agree on 16-bit dither', async t => {
  const { song } = twoStems(t)
  const sdk = await exportSong(song, song.sequence.seconds)
  const desk = await exportAudio(song, { bits: 16, normalize: false, loop: false }, song.sequence.bars)
  assert.equal(sdk.silent, desk.silent)
  assert.equal(sdk.clipped, desk.clipped)
  assert.deepEqual(await sdk.blob.arrayBuffer(), await desk.blob.arrayBuffer())
})

test('closing the SDK export owner cancels rendering and terminates a pending WAV worker', async t => {
  const { song, passes } = twoStems(t)
  const closed = new AbortController()
  closed.abort()
  await assert.rejects(exportSong(song, .02, closed.signal), { name: 'AbortError' })
  assert.equal(passes.length, 0)

  const owner = new AbortController()
  let sent = 0, stopped = 0
  const old = globalThis.Worker
  t.after(() => { if (old) globalThis.Worker = old; else delete globalThis.Worker })
  globalThis.Worker = class {
    postMessage() {
      sent++
      queueMicrotask(() => {
        owner.abort()
        // A late invalid reply must not replace the reason for cancellation.
        this.onmessage({ data: null })
      })
    }
    terminate() { stopped++ }
  }
  await assert.rejects(exportSong(song, .02, owner.signal), { name: 'AbortError' })
  assert.equal(sent, 1)
  assert.equal(stopped, 1)
})

test('cancelling the mix stops before encoding', async t => {
  const { song, passes } = twoStems(t)
  const abort = new AbortController()
  abort.abort()
  await assert.rejects(exportAudio(song, { bits: 16 }, 1, { signal: abort.signal }), { name: 'AbortError' })
  assert.equal(passes.length, 0)
})

test('the progress bar leaves time to cancel WAV encoding after the render', async t => {
  const { song } = desk(t)
  audioBuffer(t)
  globalThis.OfflineAudioContext = class extends Clock {
    async startRendering() {
      return new AudioBuffer({ length: this.length, sampleRate: this.sampleRate, numberOfChannels: 2 })
    }
  }
  song.addAudioTrack()
  const job = new AbortController()
  let last = 0
  await assert.rejects(exportAudio(song, { bits: 24, normalize: true }, 2, {
    signal: job.signal,
    progress(done) {
      assert.ok(done >= last)
      last = done
      if (done > 0.951) job.abort()
    },
  }), { name: 'AbortError' })
  assert.ok(last > 0.95 && last < 1)
})

function recordingStore(t, result) {
  const { indexedDB } = globalThis
  t.after(() => { if (indexedDB) globalThis.indexedDB = indexedDB; else delete globalThis.indexedDB })
  let read = false
  globalThis.indexedDB = {
    open() {
      const tx = { objectStore: () => ({ get: () => ({ result }) }) }
      const request = { result: { transaction: () => tx, close() {} } }
      void setImmediate().then(() => {
        request.onsuccess()
        read = true
        tx.oncomplete()
      })
      return request
    },
  }
  return () => read
}

/** An offline graph that renders one block of Three Weirs Circus, from silence. With more
 * than one on Main, `index` is the place of the one that is heard. */
function renderReels(index = 0) {
  globalThis.OfflineAudioContext = class extends Clock {
    tap() { return { node: this.createGain(), close() {} } }
    updateScene(frame) {
      this.stage ??= frame.hostedChains.Master[index].create(this.createGain())
      this.stage.update(true)
    }
    get ready() { return this.stage?.ready }
    get timing() { return { sources: 0, returns: 0, master: 512 / this.sampleRate } }
    close() { this.stage?.close() }
    createDelay() { return { ...this.createGain(), delayTime: {} } }
    createScriptProcessor() {
      this.processor = this.createGain()
      return this.processor
    }
    async startRendering() {
      const left = new Float32Array(512)
      this.processor.onaudioprocess({
        inputBuffer: { length: 512, getChannelData: () => new Float32Array(512) },
        outputBuffer: { getChannelData: side => side ? new Float32Array(512) : left },
      })
      const raw = new AudioBuffer({ length: this.length, sampleRate: this.sampleRate, numberOfChannels: 2 })
      raw.getChannelData(0).set(left, 512)
      return raw
    }
  }
}

test('an export hears the saved Three Weirs tape set from the first block', async t => {
  const { song } = desk(t)
  audioBuffer(t)
  const rack = fresh('threeweirs')
  song.setConstellation({ threeweirs: { ...rack, on: true, patch: { ...rack.patch, slot: 1 } } })
  const samples = new Float32Array(1024).fill(.25)
  recordingStore(t, Array(3).fill({ rate: 48000, left: samples, right: samples }))
  renderReels()
  const left = (await renderSong(song, .02)).getChannelData(0)
  assert.ok(left.some(x => Math.abs(x) > .001))
})

for (const repeated of [false, true]) test('an export hears a Three Weirs take that is newer than the tape set' +
  (repeated ? ' after removing the original insert' : ''), async t => {
  const { song } = desk(t)
  audioBuffer(t)
  const rack = fresh('threeweirs')
  // Only the first reel sounds. The set holds it, although Record is on.
  let patch = { ...rack.patch, slot: 1, record1: 1, level1: 100, level2: 0, level3: 0, delay1: 0 }
  let copy
  if (repeated) {
    const source = addStripDevice(song, 'Master', 'constellation:threeweirs')
    copy = addStripDevice(song, 'Master', 'constellation:threeweirs')
    stripDevices(song, 'Master').find(row => row.uid === source).remove()
  }
  const set = edit => {
    patch = { ...patch, ...edit }
    if (copy) song.editCopy(copy, slot => ({ ...slot, on: true, patch }))
    else song.setConstellation({ threeweirs: { ...rack, on: true, patch } })
  }
  set({})
  const samples = new Float32Array(1024).fill(.1)
  recordingStore(t, Array(3).fill({ rate: 48000, left: samples, right: samples }))
  renderReels()
  // The reel comes up from silence, so the last sample is the loudest.
  const heard = async () => Math.atanh(Math.max(...(await renderSong(song, .02)).getChannelData(0)))
  const saved = await heard()
  assert.ok(saved > .001)

  // Play the song. An audio context of a page has no startRendering.
  const node = () => ({ ...new Clock().createGain(), context: live })
  let script
  const live = {
    currentTime: 0, sampleRate: 48000, createGain: node, createDelay: () => ({ ...node(), delayTime: {} }),
    createScriptProcessor() {
      script = node()
      return script
    },
  }
  song.inserts.clock(live).begin(0)
  const stage = song.inserts.order.Master[0].create(node())
  stage.update(true)
  await stage.ready
  assert.ok(Math.abs(await heard() - saved) < 1e-6, 'the set is on the reels')
  set({ record1: 2 })
  stage.update(true)
  script.onaudioprocess({
    inputBuffer: { length: 512, getChannelData: () => new Float32Array(512).fill(.2) },
    outputBuffer: { getChannelData: () => new Float32Array(512) },
  })
  set({ record1: 0 })
  stage.update(true)
  const newer = await heard()
  assert.ok(Math.abs(newer / saved - 2) < .01, newer + ' after ' + saved)
  stage.close()
  assert.ok(Math.abs(await heard() - newer) < 1e-6, 'also after Stop')
  // Armed again, every reel would start over. The song still names its set.
  set({ record1: 1, record2: 2, record3: 2 })
  assert.ok(Math.abs(await heard() - saved) < 1e-6)
})

test('an export hears the take of each Three Weirs', async t => {
  const { song } = desk(t)
  audioBuffer(t)
  for (let i = 0; i < 2; i++) addStripDevice(song, 'Master', 'constellation:threeweirs')
  // Only the first reel sounds, and it loops what it recorded.
  const set = record1 => {
    const quiet = { record1, level1: 100, level2: 0, level3: 0, delay1: 0 }
    const { threeweirs } = song.constellation
    song.setConstellation({ threeweirs: { ...threeweirs, patch: { ...threeweirs.patch, ...quiet } } })
    song.editCopy('copy:1', copy => ({ ...copy, patch: { ...copy.patch, ...quiet } }))
  }
  set(1)
  const scripts = [], node = () => ({ ...new Clock().createGain(), context: live })
  const live = {
    currentTime: 0, sampleRate: 48000, createGain: node, createDelay: () => ({ ...node(), delayTime: {} }),
    createScriptProcessor: () => scripts[scripts.push(node()) - 1],
  }
  // The song has played for a while, so it has come through the first device to the second.
  song.inserts.clock(live).begin(-1)
  const stages = song.inserts.order.Master.map(place => place.create(node()))
  for (const stage of stages) stage.update(true)
  for (const [i, script] of scripts.entries()) script.onaudioprocess({
    inputBuffer: { length: 512, getChannelData: () => new Float32Array(512).fill([.1, .2][i]) },
    outputBuffer: { getChannelData: () => new Float32Array(512) },
  })
  set(0)
  for (const stage of stages) stage.update(true)
  for (const stage of stages) stage.close()
  const heard = []
  for (const i of [0, 1]) {
    renderReels(i)
    heard.push(Math.atanh(Math.max(...(await renderSong(song, .02)).getChannelData(0))))
  }
  assert.ok(heard[0] > .001)
  assert.ok(Math.abs(heard[1] / heard[0] - 2) < .01, heard + '')
})

test('Glacier Mill checks for a saved take before rendering even the first grain', async t => {
  const { song } = desk(t)
  const rack = fresh('glaciermill')
  song.setConstellation({ glaciermill: { ...rack, on: true, patch: { ...rack.patch, take: 1, kept: 1 } } })
  const read = recordingStore(t)
  const grains = []
  globalThis.OfflineAudioContext = class extends Clock {
    createChannelSplitter() { return this.createGain() }
    createAnalyser() { return this.createGain() }
    createWaveShaper() { return this.createGain() }
    createBiquadFilter() { return { ...this.createGain(), Q: {}, frequency: { setValueCurveAtTime() {} } } }
    createBuffer(_, length) {
      grains.push(read())
      return { getChannelData: () => new Float32Array(length) }
    }
  }
  await renderSong(song, .02)
  assert.ok(grains.length)
  assert.ok(grains.every(Boolean))
})

test('cancelling a render releases the mixer while a recording is still loading', async t => {
  const { song } = desk(t)
  const abort = new AbortController()
  const loading = deferred(), read = deferred()
  const closed = t.mock.method(Clock.prototype, 'close')
  globalThis.OfflineAudioContext = class extends Clock {
    get ready() {
      if (!this.currentTime) return Promise.resolve()
      loading.resolve()
      return read.promise
    }
  }
  const rendering = renderSong(song, .1, undefined, { signal: abort.signal })
  const stopped = assert.rejects(rendering, { name: 'AbortError' })
  await loading.promise
  abort.abort()
  await setImmediate()
  const released = closed.mock.callCount()
  read.resolve()
  await stopped
  assert.equal(released, 1)
})

/** A page whose frames bring their own audio classes, as in a browser. Like
 * Chrome it loads the empty document inside append(). A test can set `render`,
 * which runs when a pass starts and holds its end. */
function framedPage(t) {
  const before = globalThis.document
  const open = new Set(), seen = [], page = { open, seen, render() {} }
  t.after(() => { if (before) globalThis.document = before; else delete globalThis.document })
  // The page's own class must stay unused, or nothing would end its audio thread.
  globalThis.OfflineAudioContext = class { constructor() { assert.fail('a render in the page itself') } }
  globalThis.document = {
    createElement(name) {
      assert.equal(name, 'iframe')
      const frame = {
        style: {},
        loads: [],
        addEventListener(type, run) { assert.equal(type, 'load'); this.loads.push(run) },
        load() { for (const run of this.loads) run() },
        remove() { assert.ok(open.delete(this), 'removed once') },
      }
      // Arrays of another page fail instanceof here.
      const channel = runInNewContext('(length, level) => new Float32Array(length).fill(level)')
      frame.contentWindow = { OfflineAudioContext: class extends Clock {
        constructor(...given) { super(...given); seen.push(this) }
        async startRendering() {
          await page.render()
          const { length, sampleRate, numberOfChannels } = this
          const sides = Array.from({ length: numberOfChannels }, () => channel(length, .25))
          return { length, sampleRate, numberOfChannels, getChannelData: side => sides[side] }
        }
      } }
      return frame
    },
    body: { append(frame) { open.add(frame); frame.load() } },
  }
  return page
}

test('every render has a frame of its own, and the host gets a buffer of the page', async t => {
  const { song } = desk(t)
  audioBuffer(t)
  let most = 0
  const strips = [song.addAudioTrack(), song.addAudioTrack()]
  const page = framedPage(t), { open, seen } = page
  page.render = () => { most = Math.max(most, open.size) }
  for (let round = 1; round <= 3; round++) {
    const left = (await renderSong(song, .02)).getChannelData(0)
    assert.ok(left instanceof Float32Array)
    assert.ok(left.length && left.every(x => x === .25))
    await setImmediate()
    assert.equal(open.size, 0)
    assert.equal(seen.length, round)
  }
  const files = []
  await renderStrips(song, strips, .02, { mixed: true }, (bus, buffer) => files.push([bus, buffer.getChannelData(1)]))
  assert.deepEqual(files.map(([bus]) => bus), strips)
  assert.ok(files.every(([, right]) => right instanceof Float32Array && right[0] === .25))
  await setImmediate()
  assert.deepEqual([seen.length, open.size, most], [5, 0, 1])
})

test('a sandboxed host, which may not look into its frames, renders in the page itself', async t => {
  const { song } = desk(t)
  audioBuffer(t)
  const { open, seen } = framedPage(t), make = globalThis.document.createElement
  globalThis.document.createElement = name => {
    const frame = make(name)
    globalThis.OfflineAudioContext = frame.contentWindow.OfflineAudioContext
    frame.contentWindow = { get OfflineAudioContext() { throw new DOMException('Blocked', 'SecurityError') } }
    return frame
  }
  const left = (await renderSong(song, .02)).getChannelData(0)
  assert.ok(left.length && left.every(x => x === .25))
  assert.equal(seen.length, 1)
  assert.equal(open.size, 0)
})

test('a cancelled render keeps its frame until it has ended, a failed one gives it back', { timeout: 20000 }, async t => {
  const { song } = desk(t)
  audioBuffer(t)
  const abort = new AbortController(), ending = deferred()
  const page = framedPage(t), { open } = page
  page.render = () => { abort.abort(); return ending.promise }
  await assert.rejects(renderSong(song, .1, undefined, { signal: abort.signal }), { name: 'AbortError' })
  assert.equal(open.size, 1, 'the render is still running')
  ending.resolve()
  await setImmediate()
  assert.equal(open.size, 0)
  page.render = () => { throw Error('Lost') }
  await assert.rejects(renderSong(song, .1), /Lost/)
  await setImmediate()
  assert.equal(open.size, 0)
  // A failure before the render starts has nothing to wait for.
  t.mock.method(Clock.prototype, 'submix', () => { throw Error('No room') })
  await assert.rejects(renderSong(song, .1), /No room/)
  assert.equal(open.size, 0)
})

test('a frame that loads late is used only then, and one that never loads is removed', { timeout: 20000 }, async t => {
  const { song } = desk(t)
  audioBuffer(t)
  const page = framedPage(t), { open, seen } = page
  const { append } = document.body
  document.body.append = frame => { open.add(frame); globalThis.setImmediate(() => frame.load()) }
  assert.equal((await renderSong(song, .02)).getChannelData(0)[0], .25)
  await setImmediate()
  assert.deepEqual([seen.length, open.size], [1, 0])
  document.body.append = frame => { open.add(frame) }
  const stuck = assert.rejects(renderSong(song, .02), /did not open/)
  while (!open.size) await setImmediate()
  t.mock.timers.tick(10000)
  await stuck
  assert.deepEqual([seen.length, open.size], [1, 0])
  // The next export does not wait for the lost one.
  document.body.append = append
  await renderSong(song, .02)
  assert.equal(seen.length, 2)
})

test('aborting from the final progress callback still cancels the render', async t => {
  const { song } = desk(t)
  const abort = new AbortController()
  await assert.rejects(renderSong(song, .01, undefined, {
    signal: abort.signal, progress: done => { if (done === 1) abort.abort() },
  }), { name: 'AbortError' })
})

test('wrapped Rock Echo follows Pitch Pool mute and both kinds of release on every lap', t => {
  const { song } = desk(t)
  const s = song.sequence
  s.clock(120, 16)
  s.setGenerator(1, { active: 'pitchpool', patches: { pitchpool: generatorDefaults(generators.pitchpool) } })
  s.editChain(1, { add: 'rockecho' })
  s.editChain(1, { configure: 'rockecho', patch: { wrap: 1, dry: 1 } })
  const notes = () => s.laps(() => s.score(1).notes)
  const original = notes()
  assert.ok(original.length > 1 && original[0].length)
  const mute = () => s.holdGenerator(1, 'pitchpool', { hush: 1 })
  const release = mute()
  assert.deepEqual(notes().flat(), [])
  release()
  assert.deepEqual(notes(), original)
  mute()
  assert.deepEqual(notes().flat(), [])
  s.releaseHolds()
  assert.deepEqual(notes(), original)
})

test('a bounce keeps Pitch Pool Mute as heard when the export began', async t => {
  const { song } = desk(t)
  audioBuffer(t)
  const s = song.sequence
  s.clock(120, 16)
  s.setGenerator(1, { active: 'pitchpool', patches: { pitchpool: generatorDefaults(generators.pitchpool) } })
  song.receive('Wf33', 1)
  const saved = s.score(1).notes
  assert.ok(saved.length)
  const heard = []
  t.mock.method(Object.getPrototypeOf(song.receiver), 'render', function () {
    heard.push(this.sequence.score(1).notes)
    return new Sound({ length: this.sequence.seconds * 48000 })
  })
  const release = s.holdGenerator(1, 'pitchpool', { hush: 1 })
  assert.deepEqual(s.score(1).notes, [])
  const file = renderSong(song, s.seconds)
  release()
  await file
  assert.deepEqual(heard, [[]])
  assert.deepEqual(s.score(1).notes, saved)
})

test('export opens on the next Play downbeat after Stop, then turns only later pages', async t => {
  const { song, transport, ctx } = desk(t)
  const s = song.sequence
  s.clock(120, 16)
  const set = (n, id, patch) => s.setGenerator(n, {
    active: id, patches: { [id]: { ...generatorDefaults(generators[id]), ...patch } },
  })
  set(1, 'roadbook', { auto: 1, lock: 0, density: 80 })
  set(2, 'onedrop', {})
  set(3, 'roadbook', { auto: 0 })
  await transport.play()
  assert.equal(transport.error, '')
  ctx.currentTime = .2
  t.mock.timers.tick(16)
  assert.equal(s.generator(1).patches.roadbook.armed, 1)
  set(2, 'onedrop', { cue: 2, armed: 1, boundary: 16 })
  transport.stop()

  const attacks = score => score.messages().filter(e => e.bytes[0] >> 4 === 9)
    .map(e => [e.seconds, ...e.bytes])
  audioBuffer(t)
  song.receive('Wf33', 1)
  const saved = s.describe()
  const shown = attacks(s)
  const laps = []
  // The export has a separate receiver. Observe both scores at the same point in playback.
  t.mock.method(Object.getPrototypeOf(song.receiver), 'render', function () {
    laps.push(attacks(this.sequence))
    return new Sound({ length: this.sequence.seconds * 48000 })
  })
  await renderSong(song, s.seconds * 3)
  assert.deepEqual(s.describe(), saved)
  assert.deepEqual(attacks(s), shown)
  const bounce = laps.splice(0)
  assert.equal(bounce.length, 3)
  await transport.play()
  assert.equal(transport.error, '')
  assert.equal(s.generator(2).patches.onedrop.cue, 0)
  const [opening] = laps
  for (const channel of [1, 2, 3]) {
    const part = list => list.filter(([, status]) => status === 143 + channel)
    assert.ok(part(opening).length)
    if (channel === 3) assert.deepEqual(part(opening), part(shown))
    else assert.notDeepEqual(part(opening), part(shown))
  }
  for (const page of bounce) {
    assert.deepEqual(page, attacks(s))
    s.advanceGenerators(.2)
    s.advanceGenerators(0)
  }
})

test('the export rack hears the resolved Root on its first and later frames', async t => {
  const { song } = desk(t)
  song.tune({ audioRoot: 110 })
  song.connect('audioRoot', 1, true)
  song.setConstellation({ tinharp: { ...fresh('tinharp'), on: true } })
  const updates = [], pulses = []
  t.mock.method(devices.tinharp, 'create', ctx => ({
    update(_patch, root) { updates.push([ctx.currentTime, root]) },
    close() {},
    pulse(_patch, frame) { pulses.push([ctx.currentTime, frame.root]) },
  }))
  await renderSong(song, .4, undefined, { start: 1 })
  assert.equal(updates[0][0], 0)
  assert.ok(new Set(updates.map(([, root]) => root)).size > 1)
  assert.ok(pulses.length > 1)
  for (const [time, root] of [...updates, ...pulses])
    assert.equal(root, song.frame(1 + time, true, true).audioRoot)
  assert.equal(song.live.audioRoot, 110, 'export leaves the original project at rest')
})

test('a muted modulator track moves a different track by the same amount in Play and export', async t => {
  const { song, transport } = desk(t)
  song.addMidiTrack()
  song.addMidiTrack()
  song.sequence.setChannel(2, { mute: true, volume: 0 })
  addDevice(song, 1, 'constellation:foreverfalls')
  addDevice(song, 2, 'constellation:eddyfield')
  const mod = song.constellation.eddyfield
  const destinations = [...mod.destinations]
  destinations[0] = 'foreverfalls/rate'
  song.setConstellation({ ...song.constellation, eddyfield: { ...mod, destinations } })
  const rates = []
  t.mock.method(devices.eddyfield, 'modulate', () => 1)
  t.mock.method(devices.foreverfalls, 'create', () => ({
    update() {}, close() {}, pulse(patch) { rates.push(patch.rate) },
  }))
  await renderSong(song, .1)
  const high = devices.foreverfalls.dials.find(d => d.key === 'rate').max
  assert.deepEqual(rates.splice(0), [high])
  await transport.play()
  assert.equal(transport.error, '')
  assert.deepEqual(rates, [high])
})

test('Studio bypass reaches the live and offline graph without deleting saved links', async t => {
  const { song, transport, ctx } = desk(t)
  const at = id => studioApp(song, id)
  const pan = 'audioMix' + song.addAudioTrack() + 'Pan'
  song.tune({ octopus: { source: 'octopusInput', targets: [{ key: pan, low: -50, high: 50, at: 50, home: 0, curve: 1 }] } })
  for (const bit of [1, 16]) song.connect('audioBells', bit, true)
  song.connect('octopusInput', 1, true)
  const masks = []
  const take = frame => masks.push([frame.routes.audioBells ?? 0, frame.octopus.targets.length, frame[pan]])
  t.mock.method(Clock.prototype, 'updateScene', take)
  ctx.updateScene = (_, frame) => take(frame)
  for (const [id, expected] of [['sensor', 1], ['lfo', 0], ['octopus', 0]]) {
    at(id).setBypassed(true)
    await renderSong(song, .01)
    const [offline] = masks.splice(0)
    assert.equal(offline[0], expected)
    assert.equal(offline[1], Number(id !== 'octopus'))
    await transport.play()
    assert.equal(transport.error, '')
    assert.deepEqual(masks[0], offline)
    transport.stop()
    masks.length = 0
  }
  assert.equal(song.settings.routes.audioBells, 17)
  assert.equal(song.settings.octopus.targets.length, 1)
})

test('a print keeps both edges of the bar and trims only stages before its tap', async t => {
  const { song } = desk(t)
  const bus = song.addAudioTrack()
  const rate = 48000, frames = 4800
  const worklet = globalThis.AudioWorkletNode
  globalThis.AudioWorkletNode = class {}
  t.after(() => { if (worklet) globalThis.AudioWorkletNode = worklet; else delete globalThis.AudioWorkletNode })
  song.tune({
    audioFxFallsGlueMix: 100, audioFxFallsGlueBypass: 0, audioFxFallsGlueLookahead: 2,
    audioTapeBypass: 0, audioTapeQuality: 1, audioTapeMix: 100,
  })
  audioBuffer(t)
  for (const [stage, delay] of [[undefined, 12 + 480 + 33], ['post', 480], ['mixer', 480], ['pre', 0]]) {
    globalThis.OfflineAudioContext = class extends Clock {
      tapSeconds(_, point) { return point === 'pre' ? 0 : this.timing.sources }
      timing = { sources: 480 / rate, returns: 12 / rate, master: 33 / rate }
      output = this.createGain()
      tap() { return { node: this.createGain(), close() {} } }
      async startRendering() {
        const raw = new AudioBuffer({ length: this.length, sampleRate: rate, numberOfChannels: 2 })
        for (const data of raw.data) {
          data[delay + 80] = .5
          data[delay + frames - 1] = -.25
        }
        return raw
      }
    }
    const b = await renderSong(song, frames / rate, stage ? { bus, stage } : undefined)
    assert.equal(b.length, frames)
    for (const side of [0, 1]) {
      const data = b.getChannelData(side)
      assert.equal(data.findIndex(x => x !== 0), 80, stage)
      assert.equal(data.at(-1), -.25)
    }
  }
})

test('Waterfall Four leaves every input unpatched until the mixer assigns it', async t => {
  const { song } = desk(t)
  const a = song.addAudioTrack(), b = song.addAudioTrack()
  const routes = () => four.fourRoutes(song)
  const patch = (bus, lane) => four.routeFour(song, bus, lane)
  assert.equal(routes().size, 0)
  assert.throws(() => patch(a, 5), RangeError)
  assert.throws(() => patch(a, 1.5), RangeError)
  assert.throws(() => patch('Master', 2), RangeError)
  let changes = 0
  const unsubscribe = four.onFourRoutes(song, () => changes++)
  assert.equal(patch(a, 2), true)
  assert.equal(patch(b, 4), true)
  const before = routes()
  assert.equal(patch(b, 2), false, 'a busy lane cannot steal the previous patch')
  assert.equal(patch(a, 2), true)
  assert.equal(patch('Master', 1), false, 'stereo cannot claim just the free left input')
  assert.deepEqual(routes(), new Map([[a, 2], [b, 4]]))
  assert.equal(changes, 2, 'refused and redundant patches do not notify')
  assert.equal(patch(a, 3), true)
  assert.equal(patch('Master', 1), true)
  assert.equal(patch(a, 1), false)
  assert.equal(patch(b, 2), false)
  assert.deepEqual(routes(), new Map([[a, 3], [b, 4], ['Master', 1]]))
  assert.deepEqual(before, new Map([[a, 2], [b, 4]]), 'the snapshot for a take is stable')
  await assert.rejects(four.startFour(song, routes(), 1, AbortSignal.abort(), () => {}), { name: 'AbortError' })
  unsubscribe()
  patch('Master', 0)
  assert.equal(patch(a, 1), true)
  assert.equal(patch('Master', 1), false, 'the left input is in use')
  assert.equal(patch(b, 2), true)
  assert.equal(changes, 4)
  song.removeAudioTrack(a)
  assert.equal(song.addAudioTrack(), a)
  assert.deepEqual(routes(), new Map([[b, 2]]), 'a replacement strip does not inherit its Tape To')
  patch(b, 0)
  assert.equal(routes().size, 0)
})

// Exercise the shipped worklet source, including quanta with no connected channels.
// Steady oscillators do not detect a recorder that collapses gaps in the clock.
test('Four counts silent quanta across page boundaries and commits only once after Stop', async t => {
  const { song, ctx, transport, audio: mixer } = desk(t)
  const a = song.addAudioTrack(), b = song.addAudioTrack()
  four.routeFour(song, a, 3)
  four.routeFour(song, b, 1)
  const previous = globalThis.AudioWorkletNode
  t.after(() => { if (previous) globalThis.AudioWorkletNode = previous; else delete globalThis.AudioWorkletNode })
  let Processor, worklet, stop, stops = 0, attached = 0, currentFrame = 0
  Object.assign(ctx, {
    state: 'running', sampleRate: 48000,
    addEventListener() {}, removeEventListener() {},
    tap() { attached++; return { node: ctx.createGain(), close: () => { attached-- } } },
    createChannelMerger: () => ctx.createGain(),
    audioWorklet: {
      async addModule(url) {
        runInNewContext(await resolveObjectURL(url).text(), {
          AudioWorkletProcessor: class { port = {} },
          get currentFrame() { return currentFrame },
          registerProcessor(name, implementation) { Processor = implementation },
        })
      },
    },
  })
  globalThis.AudioWorkletNode = class {
    constructor(context, name, options) {
      worklet = new Processor(options)
      worklet.port.postMessage = data => this.port.onmessage({ data })
      this.port = { close() {}, postMessage(data) {
        if (data !== 'stop') return
        stops++
        stop = () => worklet.port.onmessage({ data })
      } }
    }
  }
  const record = frames => four.startFour(song, four.fourRoutes(song), frames / 48000, new AbortController().signal, () => {})
  for (const size of [128, 256]) {
    ctx.renderQuantumSize = size
    const take = await record(10 * size + 41)
    const tone = value => new Float32Array(size).fill(value)
    for (let i = 0; i < 10; i++) {
      const input = i === 1 ? [tone(.5), tone(-.25)] : i === 9 ? [tone(.75)] : []
      assert.equal(worklet.process([input]), true)
    }
    assert.equal(worklet.process([[]]), false, 'even a trailing rest reaches the take limit')
    const tracks = await take.done
    const expected = Array.from({ length: 4 }, () => new Float32Array(10 * size + 41))
    expected[2].set(tone(.5), size)
    expected[0].set(tone(-.25), size)
    expected[2].set(tone(.75), 9 * size)
    assert.deepEqual(tracks, expected)
    assert.equal(attached, 0)
    const silent = await record(size)
    assert.equal(worklet.process([[]]), false)
    assert.ok((await silent.done).every(lane => lane.length === size && lane.every(x => !x)))
  }
  // The first punch is shorter than the silent lead. Keep the first
  // attack at its exact device frame, with no padding or loss at the end.
  const cue = 2640
  const first = await four.startFour(song, four.fourRoutes(song), 960 / 48000,
    new AbortController().signal, () => {}, cue / 48000)
  for (currentFrame = 0; currentFrame < cue + 960; currentFrame += 256) {
    const lane = Float32Array.from({ length: 256 }, (_, i) => currentFrame + i - cue + 1)
    worklet.process([[lane]])
  }
  const punched = await first.done
  assert.deepEqual(punched[2], Float32Array.from({ length: 960 }, (_, i) => i + 1))
  assert.ok(punched[0].every(x => x === 0))
  const partial = await record(48000)
  worklet.process([[new Float32Array(256).fill(.125)]])
  partial.stop()
  partial.stop()
  four.routeFour(song, a, 0)
  four.routeFour(song, b, 3)
  four.routeFour(song, a, 1)
  stop()
  const audio = await partial.done
  assert.equal(stops, 1)
  assert.equal(attached, 0)
  assert.deepEqual(audio[2], new Float32Array(256).fill(.125))
  assert.deepEqual(audio[0], new Float32Array(256))

  // Use the real transport and FallsAudio shutdown. A worklet can have an
  // unsent partial page when the user stops the song instead of the deck.
  const events = new EventTarget()
  ctx.addEventListener = events.addEventListener.bind(events)
  ctx.removeEventListener = events.removeEventListener.bind(events)
  let closes = 0
  ctx.close = async () => {
    closes++
    ctx.state = 'closed'
    events.dispatchEvent(new Event('statechange'))
  }
  song.audio = mixer
  const open = () => {
    ctx.state = 'running'
    mixer.enabled = true
    mixer.studio = { ctx, tap: () => ctx.tap(), close() {} }
  }
  for (const halt of [transport.stop, transport.pause]) {
    open()
    const before = closes
    const last = await record(48000)
    worklet.process([[new Float32Array(1024).fill(.25)]])
    worklet.process([[new Float32Array(256).fill(.75)]])
    halt()
    assert.equal(mixer.context, undefined, 'the mixer is immediately reusable')
    assert.equal(closes, before, 'the retiring context must wait for the recorder')
    last.stop()
    stop()
    const recorded = await last.done
    assert.deepEqual(recorded[0], new Float32Array(1280).fill(.25).fill(.75, 1024))
    assert.equal(attached, 0)
    await setImmediate()
    assert.equal(closes, before + 1)
    assert.equal(stops, before + 2, 'only one Stop sent per take')
  }

  open()
  const interrupted = await record(48000)
  worklet.process([[new Float32Array(1024).fill(.5)]])
  interrupted.stop()
  transport.stop()
  // A lost reply must neither strand the old device nor close the new one.
  const replacement = { state: 'running', close() { this.state = 'closed' } }
  mixer.studio = { ctx: replacement, close() {} }
  t.mock.timers.tick(1000)
  assert.equal(interrupted.incomplete, true)
  assert.deepEqual((await interrupted.done)[0], new Float32Array(1024).fill(.5))
  await setImmediate()
  assert.equal(closes, 3)
  assert.equal(attached, 0)
  assert.equal(replacement.state, 'running')
  assert.equal(mixer.context, replacement)
})


test('Four refuses a failed or late worklet before attaching a single mixer tap', async t => {
  const { song, ctx } = desk(t)
  const bus = song.addAudioTrack()
  four.routeFour(song, bus, 2)
  const previous = globalThis.AudioWorkletNode
  t.after(() => { if (previous) globalThis.AudioWorkletNode = previous; else delete globalThis.AudioWorkletNode })
  globalThis.AudioWorkletNode = class {}
  let attached = 0
  const start = (addModule, signal = new AbortController().signal) => {
    ctx.context = {
      state: 'running', sampleRate: 48000, audioWorklet: { addModule },
      createChannelMerger() { attached++; throw Error('late activation') },
    }
    return four.startFour(song, four.fourRoutes(song), 1, signal, () => {})
  }
  await assert.rejects(start(async () => { throw Error('module refused') }), /Four input failed to load.*module refused/)
  const delayed = deferred()
  const late = start(() => delayed.promise)
  t.mock.timers.tick(10001)
  await assert.rejects(late, /too long/)
  const abort = new AbortController()
  const cancelled = start(() => delayed.promise, abort.signal)
  abort.abort()
  await assert.rejects(cancelled, { name: 'AbortError' })
  delayed.resolve()
  await setImmediate()
  assert.equal(attached, 0)
})

test('Waterfall Four takes only armed live inputs, preserves Main stereo and releases taps', async t => {
  const { song, ctx } = desk(t)
  const [a, b] = [song.addAudioTrack(), song.addAudioTrack()]
  const connected = [], closed = []
  let recorder
  function tap(bus) {
    connected.push(bus)
    return { node: ctx.createGain(), close: () => closed.push(bus) }
  }
  Object.assign(ctx, {
    state: 'running', sampleRate: 48000,
    addEventListener() {}, removeEventListener() {},
    tap(bus, stage) { assert.equal(stage, 'mixer'); return tap(bus) },
    masterTap() { return tap('Master') },
    createChannelMerger() { return ctx.createGain() },
    createChannelSplitter(count) {
      assert.equal(count, 2)
      return { ...ctx.createGain(), connect(_, side, index) { assert.equal(index, side + 1) } }
    },
  })
  const previous = globalThis.AudioWorkletNode
  t.after(() => { if (previous) globalThis.AudioWorkletNode = previous; else delete globalThis.AudioWorkletNode })
  globalThis.AudioWorkletNode = class {
    constructor(context, name, options) {
      assert.equal(context, ctx)
      assert.equal(name, 'waterfall-four-input')
      assert.equal(options.numberOfOutputs, 0)
      this.inputs = options.processorOptions.channels
      this.port = {
        close() {},
        postMessage(message) {
          if (message === 'stop') this.onmessage({ data: { page: [], used: 0, done: true } })
        },
      }
      recorder = this
    }
  }
  const abort = new AbortController()
  let captured = 0
  const capture = routes => four.startFour(song, routes, 1, abort.signal, () => {}, 0, () => captured++)
  await assert.rejects(capture(four.fourRoutes(song)), /Tape To/)
  assert.deepEqual(connected, [])
  four.routeFour(song, a, 3)
  four.routeFour(song, b, 4)
  four.routeFour(song, 'Master', 1)
  const armed = new Map([[b, 4], ['Master', 1]])
  await assert.rejects(capture(armed), /requires AudioWorklet/)
  assert.deepEqual(connected, [])
  ctx.audioWorklet = { async addModule() {} }
  const take = await capture(armed)
  assert.deepEqual(connected, [b, 'Master'])
  assert.equal(recorder.inputs, 3)
  const length = 1024
  const packet = samples => recorder.port.onmessage({
    data: { page: samples.map(x => new Float32Array(length).fill(x)), used: length, done: false },
  })
  packet([.25, .5, -.5])
  packet([.125, -.25, .75])
  assert.equal(captured, 0)
  take.stop()
  assert.equal(captured, 1, 'announced at once, before the tape is made')
  const lanes = await take.done
  assert.deepEqual(lanes.map(x => x.length), Array(4).fill(2 * length))
  assert.deepEqual(lanes.map(x => x[0]), [.5, -.5, 0, .25])
  assert.deepEqual(lanes.map(x => x.at(-1)), [-.25, .75, 0, .125])
  assert.deepEqual(closed, connected)
  assert.equal(recorder.port.onmessage, null)

  for (const error of ['processor', 'port']) {
    const failed = await capture(armed)
    packet([.25, .5, -.5])
    if (error === 'processor') recorder.onprocessorerror()
    else recorder.port.onmessageerror()
    await assert.rejects(failed.done, /Try Record again/)
    assert.deepEqual(closed, connected)
    assert.equal(recorder.port.onmessage, null)
  }

  assert.equal(captured, 1, 'a failed take is never complete')
  const refused = await four.startFour(song, armed, 1, abort.signal, () => {}, 0, () => { throw Error('desk closed') })
  refused.stop()
  await assert.rejects(refused.done, /desk closed/)

  const cancelled = await capture(armed)
  packet([.25, .5, -.5])
  abort.abort()
  await assert.rejects(cancelled.done, { name: 'AbortError' })
  assert.deepEqual(closed, connected)
  assert.equal(recorder.port.onmessage, null)
  const unplugged = await four.startFour(song, armed, 1, new AbortController().signal, () => {})
  four.routeFour(song, a, 0)
  assert.ok(recorder.port.onmessage, 'unplugging an unrecorded input leaves the recorder alone')
  four.routeFour(song, b, 0)
  await assert.rejects(unplugged.done, /input disconnected/)
  assert.deepEqual(closed, connected)
  await assert.rejects(four.startFour(song, armed, 1, new AbortController().signal, () => {}), /Tape To/)
  assert.deepEqual(connected, Array(6).fill([b, 'Master']).flat())

  // A deleted strip ends the take like Stop. Both inputs were sound until then.
  four.routeFour(song, a, 3)
  four.routeFour(song, b, 4)
  const strips = new Map([[a, 3], [b, 4]])
  const kept = await four.startFour(song, strips, 1, new AbortController().signal, () => {})
  packet([.25, .5])
  song.removeAudioTrack(a)
  assert.equal(kept.finishing, true)
  assert.deepEqual((await kept.done).map(lane => [lane.length, lane[0]]), [[length, 0], [length, 0], [length, .25], [length, .5]])
  assert.deepEqual(closed, connected)
})

test('solo prints and paired stems fold the tail after their own compensated bar', async t => {
  const { song } = desk(t)
  const buses = [song.addAudioTrack(), song.addAudioTrack()]
  const rate = 48000, frames = 4800
  audioBuffer(t)
  class Stems extends Clock {
    constructor(channels, length, hz) {
      super(channels, length, hz)
      this.destination = { channelCount: channels }
      this.delays = channels === 2 ? [4141] : [0, 4096]
    }
    timing = { sources: 4096 / rate, returns: 12 / rate, master: 33 / rate }
    output = this.createGain()
    createChannelSplitter() { return this.createGain() }
    createChannelMerger() { return this.createGain() }
    tap() { return { node: this.createGain(), close() {} } }
    tapSeconds(bus) { return this.delays[buses.indexOf(bus)] / rate }
    ear = 0
    createAnalyser() {
      const pulse = frames + this.delays[Math.floor(this.ear++ / 2)] + 27
      return { getFloatTimeDomainData: data => {
        const age = Math.round(this.currentTime * rate) - pulse
        data.fill(0)
        if (age > 0 && age <= data.length && (this.delays.length === 1 || pulse === frames + 27)) data[data.length - age] = .25
      } }
    }
    async startRendering() {
      const raw = new AudioBuffer({ length: this.length, sampleRate: rate, numberOfChannels: this.destination.channelCount })
      raw.data.forEach((data, side) => {
        const start = this.delays[Math.floor(side / 2)]
        if (start) data[start - 1] = 1
        data[start + 80] = .5
        data[start + frames - 1] = -.125
        // Only the early tap rings. Waiting for the slowest one loses its tail.
        if (!side) data[start + frames + 27] = .25
      })
      return raw
    }
  }
  globalThis.OfflineAudioContext = Stems
  for (const mixed of [false, true]) {
    const heard = []
    await renderStrips(song, buses, frames / rate, { mixed, wrap: true }, (bus, buffer) => {
      assert.equal(buffer.length, frames)
      for (const side of [0, 1]) {
        const expected = new Float32Array(frames)
        expected[80] = .5
        expected[frames - 1] = -.125
        if (!side && (mixed || !heard.length)) expected[27] = .25
        assert.equal(buffer.getChannelData(side).findIndex((v, i) => v !== expected[i]), -1, bus)
      }
      heard.push(bus)
    })
    assert.deepEqual(heard, buses)
  }
})

test('an export refuses a failed Avenue only if the file uses that insert', async t => {
  const { song } = desk(t)
  audioBuffer(t)
  const bus = song.addAudioTrack(), other = song.addAudioTrack()
  song.tune({ audioLimiterBypass: 1 })
  const key = 'strip:Avenue'
  addStripDevice(song, bus, key)
  const fixed = stripDevices(song, bus).at(-1)
  const before = globalThis.AudioWorkletNode
  t.after(() => { if (before) globalThis.AudioWorkletNode = before; else delete globalThis.AudioWorkletNode })
  let strip = bus, broken = true, later = false, crash = false, renders = 0
  globalThis.AudioWorkletNode = class {
    constructor(ctx) {
      Object.assign(this, ctx.createGain(), { port: { postMessage() {}, close() {} } })
      ctx.processor = this
    }
  }
  // Keep the real insert, its dry fallback and its ready promise in the test mixer.
  globalThis.OfflineAudioContext = class extends Clock {
    output = this.createGain()
    rack = createInsert(strip, this.createGain(), this.output, undefined, undefined, undefined, true, undefined, 'copy:1')
    audioWorklet = { async addModule() { if (broken) throw Error('module rejected') } }
    tap() { return { node: this.createGain(), close() {} } }
    tapSeconds() { return 0 }
    updateScene(frame) {
      const open = (!later || this.currentTime > 0) && !frame['audioMix' + strip + 'Mute']
      this.rack.update({ ...frame, effectChains: { [strip]: [] } }, 0, open)
    }
    get ready() { return this.rack.ready }
    close() { this.rack.close() }
    async startRendering() {
      renders++
      if (crash) this.processor.onprocessorerror()
      return new Sound({ length: this.length })
    }
  }
  const failed = /Waterfall Avenue is unavailable on Audio /
  await assert.rejects(renderSong(song, .01), failed)
  assert.equal(renders, 0, 'failed installation must stop the render before the first sample')
  await renderSong(song, .01, { bus, stage: 'pre' })
  await renderSong(song, .01, { bus: other, stage: 'post' })
  await renderStrips(song, [other], .01, { mixed: true }, () => {})
  await assert.rejects(renderSong(song, .01, { bus, stage: 'post' }), failed)
  song.routeStrip(bus, other)
  await assert.rejects(renderSong(song, .01, { bus: other, stage: 'pre' }), failed)
  song.tune({ ['audioMix' + bus + 'Mute']: 1 })
  await renderSong(song, .01)
  song.tune({ ['audioMix' + bus + 'Mute']: 0 })
  fixed.setBypassed(true)
  await renderSong(song, .01)
  addStripDevice(song, bus, key)
  await assert.rejects(renderSong(song, .01), failed, 'the copy still runs')
  strip = 'TapeA'
  addStripDevice(song, strip, key)
  song.setSend(bus, 'A', -3)
  song.routeReturn('A', other)
  song.renameReturn('A', 'Slap')
  const auxiliary = /Waterfall Avenue is unavailable on Return A · Slap/
  await assert.rejects(renderSong(song, .01, { bus: other, stage: 'pre' }), auxiliary)
  await renderSong(song, .01, { bus, stage: 'post' })
  strip = 'Master'
  addStripDevice(song, strip, key)
  const master = /Waterfall Avenue is unavailable on Master/
  await renderSong(song, .01, { bus, stage: 'post' })
  await assert.rejects(renderSong(song, .01), master)
  later = true
  await assert.rejects(renderSong(song, .04), master, 'first enabled after the first block')
  later = false
  broken = false
  await renderSong(song, .01)
  crash = true
  await assert.rejects(renderSong(song, .01), master, 'processor error in the final block')
})

test('an export ends on a lost strip effect only if the file uses that strip', async t => {
  const { song } = desk(t)
  audioBuffer(t)
  const bus = song.addAudioTrack(), other = song.addAudioTrack()
  let strip = bus, opens = 0
  // The mixer names the effect from this time on, in seconds.
  globalThis.OfflineAudioContext = class extends Clock {
    output = this.createGain()
    tap() { return { node: this.createGain(), close() {} } }
    tapSeconds() { return 0 }
    get failed() { return this.currentTime >= opens ? 'AUDIOWARMER' : undefined }
    get lost() { return strip === 'Master' ? this.failed : undefined }
    insert(id) { return { lost: id === strip ? this.failed : undefined } }
    async startRendering() { return new Sound({ length: this.length }) }
  }
  const failed = /^Error: AUDIOWARMER is unavailable on Audio /
  await assert.rejects(renderSong(song, .01), failed)
  await assert.rejects(renderSong(song, .01, { bus, stage: 'post' }), failed)
  await renderSong(song, .01, { bus, stage: 'pre' })
  await renderStrips(song, [other], .01, { mixed: true }, () => {})
  song.tune({ ['audioMix' + bus + 'Mute']: 1 })
  await renderSong(song, .01)
  song.tune({ ['audioMix' + bus + 'Mute']: 0 })
  opens = .001
  await assert.rejects(renderSong(song, .04), failed, 'first lost along the way')
  strip = 'Master'
  opens = 0
  await assert.rejects(renderSong(song, .01), /AUDIOWARMER is unavailable on Master/)
  await renderSong(song, .01, { bus, stage: 'post' })
})

test('a file fails when an EQ of the song cannot move, also one that a lane opens later', async t => {
  // It played at rest, up to 17 dB louder than the song, and nobody was told.
  const length = 8192
  // studio() also installs a worklet constructor for each offline graph.
  const before = ['AudioWorkletNode', 'OfflineAudioContext'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)])
  t.after(() => {
    for (const [key, was] of before) {
      if (was) Object.defineProperty(globalThis, key, was)
      else delete globalThis[key]
    }
  })
  let broken = false
  const { studio } = await import('./moving-graph.mjs'), nothing = () => {}
  const moving = await bundle(`
    export { MusicProject } from '@waterfallmusic/sdk/project'
    export { renderSong } from '@waterfallmusic/sdk/transport'
    export { createInsert } from '@waterfallsim/studio/scene/insert'`)
  // One Master rack takes the place of the whole mixer.
  globalThis.OfflineAudioContext = function (_, total, hz) {
    const { ctx, play } = studio(hz, () => [1, 0, 0, 0, 0]), install = ctx.audioWorklet.addModule
    ctx.audioWorklet.addModule = async url => { if (broken) throw Error('no'); return install(url) }
    ctx.createStereoPanner = () => Object.assign(ctx.createGain(), { pan: ctx.createGain().gain })
    ctx.createWaveShaper = () => ctx.createGain()
    const source = ctx.createGain(), output = ctx.createGain(), rack = moving.createInsert('Master', source, output, undefined, undefined, undefined, true)
    let reach, advance
    Object.assign(ctx, {
      length: total, output, submix: nothing, schedule: nothing, input: () => source, close: () => rack.close(),
      updateScene: s => rack.updateMaster(s, ['EQ']),
      suspend: () => new Promise(done => { reach = done }), resume: async () => advance(),
      async startRendering() {
        const x = Float32Array.from({ length: total }, (_, i) => .2 * Math.cos(2 * Math.PI * i / 64)), y = new Float32Array(total)
        for (let i = 0; i < total; i += 1024) {
          const part = x.subarray(i, i + 1024)
          y.set(play(source, output, [part, part])[0], i)
          if (i + 1024 < total) await new Promise(done => { advance = done; reach() })
        }
        return { length: total, sampleRate: hz, numberOfChannels: 2, getChannelData: () => y }
      },
    })
    Object.defineProperties(ctx, { ready: { get: () => rack.ready }, timing: { get: () => ({ sources: 0, returns: 0, master: rack.seconds }) } })
    return Object.setPrototypeOf(ctx, globalThis.OfflineAudioContext.prototype)
  }
  for (const later of [false, true]) {
    const song = new moving.MusicProject()
    t.after(() => song.close())
    song.sequence.clock(120, 16)
    song.tune({ audioLimiterBypass: 1, effectChains: { Master: ['EQ'], TapeA: [], TapeB: [] },
      audioEqCHz: 750, audioEqCThreshold: -60, audioEqCRange: later ? 0 : -24 })
    if (later) {
      // The second step opens the band, 125 ms after the start.
      const pattern = song.sequence.pattern(1)
      pattern.on = true
      Object.assign(pattern.lanes[0], { key: 'audioEqCRange', low: -24, high: 0, glide: 0, muted: false })
      pattern.lanes[0].values.fill(0)
      pattern.lanes[0].values[0] = 100
      song.sequence.setPattern(1, pattern)
    }
    broken = false
    await moving.renderSong(song, length / 48000)
    broken = true
    await assert.rejects(moving.renderSong(song, length / 48000), /The EQ could not load/, later ? 'from a lane' : 'from the start')
  }
})
