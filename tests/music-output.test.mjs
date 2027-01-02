import assert from 'node:assert/strict'
import { getEventListeners } from 'node:events'
import { createRequire } from 'node:module'
import { resolveObjectURL } from 'node:buffer'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { createContext, Script } from 'node:vm'
import { build } from 'esbuild'

// The real MusicTransport, MusicProject and output lifecycle, reacting
// to Audio Settings on a model of a browser whose clock and speaker the test
// moves by hand. Only the mixer's own sound graph is left out.
const stubs = {
  'sound-studio': 'export const createStudio = 0, grainPitch = 0, grainShape = 0, joinLoop = 0, soundLibrary = 0',
  'sound-morph': `export class SoundMixer {
    strips = {}
    timing = { sources: 0, master: 0, returns: 0 }
    levels = { route() {}, jog: { recordScene() {} }, playbackWindow: (start, end) => { this.ctx.start = start; this.ctx.end = end } }
    constructor(ctx) { this.ctx = ctx; this.output = ctx.createGain() }
    input(bus) { return this.strips[bus] ??= this.ctx.createGain() }
    insert() { return undefined }
    schedule() {} settleBlend() {} retire() {} silence() {} close() {} updateScene() {} cancelTransition() {} submix() {}
  }`,
}
const studio = createRequire(resolve('src/package.json'))
const { outputFiles } = await build({
  stdin: { resolveDir: resolve('examples/mixer'), contents: `
    export { MusicTransport } from '@waterfallmusic/sdk/transport'
    export { MusicProject } from '@waterfallmusic/sdk/project'
    export { musicOutput } from '@waterfallmusic/sdk/output'
    export { onAudioKernelFailure } from '@waterfallsim/sdk/audio/kernel'
    export { playbackContext } from '@waterfallsim/studio/scene/audio-playback'
    export { bufferSizes, sampleRates } from '@waterfallsim/studio/scene/audio-preferences'
    export { choosePlayback, chooseSpeaker, onSpeakerFailure } from '@waterfallsim/studio/scene/audio-output'
    export { failLiveTakes, openLiveMonitor } from '@waterfallmusic/sdk/live-monitor'
    export { liveInput, padOutput } from '@waterfallmusic/sdk/live-input'
    export { generators, generatorDefaults } from '@waterfallmusic/sdk/generators/bank'
    export { Wf33Keys } from '@waterfallmusic/sdk/wf33-keys'
    export { PadInput } from '@waterfallmusic/sdk/devices/pad-input'
    export { pads } from '@waterfallmusic/sdk/devices/legowelt-pads'
    export { padNote, padSettings } from '@waterfallmusic/sdk/devices/pad-voice'
    export { devices, fresh } from '@waterfallmusic/sdk/constellation/bank'
    export { rememberReels, tapePanel } from '@waterfallmusic/sdk/constellation/threeweirs'
    export { addStripDevice, stripDevices } from '@waterfallmusic/sdk/track-devices'
    export { MusicDocuments } from '@waterfallmusic/sdk/documents'
  ` },
  bundle: true, write: false, platform: 'node', format: 'iife', globalName: 'app', target: 'es2022', logLevel: 'error',
  loader: { '.css': 'text', '.svg': 'text', '.webp': 'empty', '.bin': 'empty', '.wgsl': 'text' },
  plugins: [{ name: 'music', setup(b) {
    b.onResolve({ filter: /^@waterfallsim\/studio\// }, ({ path }) => ({ path: studio.resolve(path) }))
    b.onLoad({ filter: /sim\/sound-(studio|morph)\.ts$/ }, ({ path }) => ({ contents: stubs[/sound-\w+(?=\.ts$)/.exec(path)[0]] }))
  } }],
})
const script = new Script(`${outputFiles[0].text}\napp`)
const settle = async () => { for (let i = 0; i < 8; i++) await new Promise(done => setImmediate(done)) }
const headphones = { id: 'headphones', label: 'Headphones' }
/** Move the clock and run the transport's 16 ms timer once. */
const tick = (w, seconds) => {
  w.at(seconds)
  for (const [run, ms] of [...w.timers]) if (ms === 16) run()
}
/** The first channel of whatever plays at this place of the output, in seconds. */
const heard = (w, seconds) => {
  const at = w.ctx.start + seconds
  const source = w.ctx.sources.findLast(({ buffer, when }) => buffer && when <= at + 1e-9)
  if (!source) return 0
  let place = source.offset + at - source.when
  if (source.loop && place >= source.loopEnd)
    place = source.loopStart + (place - source.loopStart) % (source.loopEnd - source.loopStart)
  return source.buffer.getChannelData(0)[Math.round(place * source.buffer.sampleRate)]
}

// Node keeps the after hook past the end of a test. Give it a separate
// closure so it can release the page and its bundled SDK once checked.
function closePageAfterTest(t, close) {
  t.after(() => {
    const cleanup = close
    close = undefined
    cleanup()
  })
}

/** One browser page. `device` is the rate of the sound card in Hz. `refuse`
 * throws for options the browser rejects. `gate` holds back speaker changes. */
function world(t, { device = 48000 } = {}) {
  const made = [], timers = new Map(), store = new Map(), page = { refuse() {}, gate: undefined, missing: new Set() }
  const param = () => ({ value: 1, setTargetAtTime() {}, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {} })
  class AudioBuffer {
    constructor({ length, sampleRate = 48000, numberOfChannels = 1 }) {
      Object.assign(this, { length, sampleRate, numberOfChannels, duration: length / sampleRate })
      this.data = Array.from({ length: numberOfChannels }, () => new Float32Array(length))
    }
    getChannelData(i) { return this.data[i] }
  }
  class AudioContext extends EventTarget {
    state = 'suspended'; currentTime = 0; sinkId = ''; destination = {}; sources = []
    // This page chooses to play pads block by block, unless a test gives it an audio thread.
    get bufferedInstruments() { return !page.worklet }
    constructor(options = {}) {
      super()
      page.refuse(options)
      if (page.worklet) this.audioWorklet = page.worklet
      this.options = options
      this.sampleRate = options.sampleRate ?? device
      made.push(this)
      // Chrome starts a new output by itself once the page has been clicked.
      setImmediate(async () => {
        await page.starting
        if (this.state === 'suspended') this.run()
      })
    }
    run() { this.state = 'running'; this.dispatchEvent(new Event('statechange')) }
    async resume() {
      await page.starting
      if (this.state === 'suspended') this.run()
    }
    async suspend() { this.state = 'suspended' }
    async close() { this.state = 'closed'; this.dispatchEvent(new Event('statechange')) }
    sinkRequests = []
    async setSinkId(id) {
      this.sinkRequests.push(id)
      await page.gate
      if (page.missing.has(id)) throw new DOMException('gone', 'NotFoundError')
      this.sinkId = id
    }
    createGain() { return { context: this, gain: param(), pan: param(), connect: node => node, disconnect() {} } }
    createAnalyser() { return { ...this.createGain(), getFloatTimeDomainData() {} } }
    createConstantSource() { return { ...this.createGain(), offset: param(), start() {}, stop() {} } }
    createStereoPanner() { return this.createGain() }
    createBuffer(numberOfChannels, length, sampleRate) { return new AudioBuffer({ numberOfChannels, length, sampleRate }) }
    createBufferSource() {
      const source = { ...this.createGain(), start: (when = 0, offset = 0) => { Object.assign(source, { when, offset, from: this.sinkId || 'default' }) }, stop() {} }
      this.sources.push(source)
      return source
    }
  }
  const window = Object.assign(new EventTarget(), {
    setInterval(run, ms) { timers.set(run, ms); return run }, setTimeout, clearTimeout,
  })
  const mediaDevices = { selectAudioOutput: async () => ({ deviceId: 'pad', label: 'Pad' }) }
  const context = createContext({
    AudioContext, AudioBuffer, EventTarget, Event, CustomEvent, DOMException, AbortController, console, structuredClone, performance,
    TextEncoder, TextDecoder, atob, btoa, URL, Blob, crypto, window, setTimeout, clearTimeout, queueMicrotask,
    clearInterval: run => timers.delete(run),
    navigator: { hardwareConcurrency: 32, mediaDevices },
    indexedDB: { open() { page.read = {}; return page.read } },
    localStorage: { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) },
  })
  const app = script.runInContext(context)
  // Only after loading. Lit takes any document it finds for a real one.
  context.document = Object.assign(new EventTarget(), { hidden: false })
  const listeners = () => ['change', 'speaker'].map(type => getEventListeners(app.musicOutput, type).length)
  const listening = listeners()
  const project = new app.MusicProject(), transport = new app.MusicTransport(project)
  closePageAfterTest(t, () => {
    transport.close()
    assert.deepEqual(listeners(), listening, 'a closed transport must stop listening')
    assert.equal(made.filter(ctx => ctx.state !== 'closed').length, 0, 'no output may stay open')
  })
  return {
    ...app, context, page, media: mediaDevices, made,
    buffer: seconds => new AudioBuffer({ length: seconds * 48000 }), timers, store, project, transport,
    get ctx() { return project.audio.context },
    /** The speakers in use when each sound of an output was started. */
    from: ctx => ctx.sources.filter(source => source.from).map(source => source.from),
    /** Move the audio clock to this many seconds after the song started sounding. */
    at(seconds) { project.audio.context.currentTime = project.audio.context.start + seconds },
    /** A short fixed pulse for note 36. Use the real transport and MIDI timing. */
    pulse() {
      project.receive('Wf33', 1)
      project.receiver.render = () => {
        const { sequence } = project
        const sound = new AudioBuffer({ length: Math.ceil(sequence.seconds * 48000), numberOfChannels: 2 })
        for (const { seconds, bytes } of sequence.messages()) {
          if (bytes[0] !== 0x90 || bytes[1] !== 36 || !bytes[2]) continue
          const start = Math.round(seconds * 48000)
          sound.getChannelData(0).fill(0.5, start, start + 4800)
        }
        return sound
      }
    },
    /** The level this long after the output in use began the song. */
    level(seconds) {
      const [source] = project.audio.context.sources, { loopStart, loopEnd, buffer } = source
      let at = source.offset + seconds
      if (at >= loopEnd) at = loopStart + (at - loopStart) % (loopEnd - loopStart)
      return buffer.getChannelData(0)[Math.round(at * buffer.sampleRate)]
    },
  }
}

test('an output closed during resume preserves the cue and completed loops for the next Play', async t => {
  const w = world(t), { transport } = w
  await transport.play()
  w.at(w.project.sequence.seconds + .5)
  const place = () => [+transport.position.toFixed(6), transport.rounds]
  const old = w.ctx
  const opening = Promise.withResolvers()
  w.page.starting = opening.promise
  w.musicOutput.set({ rate: 44100 })
  await settle()
  const next = w.ctx
  assert.notEqual(next, old)
  assert.equal(next.state, 'suspended')
  await next.close()
  await settle()
  assert.equal(transport.describe().state, 'paused')
  assert.match(transport.error, /Playback device disconnected/)
  assert.deepEqual(w.from(next), [])
  assert.deepEqual(place(), [.5, 1])
  w.page.starting = undefined
  await transport.play()
  assert.ok(transport.playing, transport.error)
  assert.equal(w.ctx.sampleRate, 44100)
  opening.resolve()
  await settle()
  assert.deepEqual(place(), [.5, 1])
})

test('a new buffer or rate reopens a playing song at the same place', async t => {
  const w = world(t)
  await w.transport.play()
  const first = w.ctx
  w.at(0.825)
  w.musicOutput.set({ buffer: 512 })
  await settle()
  assert.notEqual(w.ctx, first)
  assert.equal(first.state, 'closed')
  assert.deepEqual([w.transport.playing, w.transport.error, +w.transport.position.toFixed(6)], [true, '', 0.825])
  assert.equal(w.ctx.options.latencyHint, 512 / 48000)
})

test('changes while stopped or paused open nothing and apply to the next Play', async t => {
  const w = world(t)
  w.musicOutput.set({ rate: 44100 })
  assert.equal(w.made.length, 0)
  await w.transport.play()
  assert.equal(w.ctx.sampleRate, 44100)
  w.at(0.5)
  w.transport.pause()
  w.musicOutput.set({ rate: 48000, buffer: 256 })
  await settle()
  assert.deepEqual([w.made.length, w.transport.describe().state, w.transport.position], [1, 'paused', 0.5])
  await w.transport.play()
  assert.equal(w.ctx.sampleRate, 48000)
})

test('Play applies a new rate or buffer even if the host already opened sound', async t => {
  for (const choice of [{ rate: 44100 }, { buffer: 1024 }]) {
    const w = world(t)
    await w.project.audio.resume()
    const first = w.ctx
    w.musicOutput.set(choice)
    assert.equal(w.ctx, first, 'leave the idle host alone until Play')
    await w.transport.play()
    assert.equal(first.state, 'closed')
    assert.equal(w.ctx.sampleRate, choice.rate ?? 48000)
    if (choice.buffer) assert.equal(w.ctx.options.latencyHint, choice.buffer / 48000)
    assert.ok(w.transport.playing)
  }
})

test('a speaker change alone keeps the open output on the next Play', async t => {
  const w = world(t)
  await w.project.audio.resume()
  const first = w.ctx
  w.musicOutput.set({ speaker: headphones })
  await w.transport.play()
  assert.equal(w.ctx, first)
  assert.equal(first.sinkId, 'headphones')
})

test('quick changes during startup leave one output, and Pause still wins', async t => {
  const w = world(t)
  const start = w.transport.play()
  w.musicOutput.set({ buffer: 512 })
  w.musicOutput.set({ rate: 44100 })
  await start
  await settle()
  assert.deepEqual([w.transport.playing, w.ctx.sampleRate, w.made.filter(ctx => ctx.state !== 'closed').length], [true, 44100, 1])
  w.musicOutput.set({ buffer: 1024 })
  w.transport.pause()
  await settle()
  assert.deepEqual([w.transport.describe().state, w.made.filter(ctx => ctx.state !== 'closed').length], ['paused', 0])
})

test('nothing is heard before the saved speaker is in use', async t => {
  const w = world(t), hold = () => { let open; w.page.gate = new Promise(done => { open = done }); return open }
  w.pulse()
  w.project.sequence.setStep(1, 1, { note: 36, velocity: 96, gate: 100 })
  w.project.clips.loadBuffer(0, w.buffer(0.1), true)
  w.musicOutput.set({ speaker: headphones })
  let open = hold()
  const song = w.transport.play()
  await settle()
  assert.deepEqual([w.transport.starting, w.ctx.state, w.from(w.ctx)], [true, 'running', []])
  open()
  await song
  assert.ok(w.from(w.ctx).length)
  assert.ok(w.from(w.ctx).every(speaker => speaker === 'headphones'))
  w.transport.stop()

  open = hold()
  const preview = w.project.clips.play(0, () => {}), ctx = w.made.at(-1)
  await settle()
  assert.deepEqual(w.from(ctx), [])
  open()
  await preview
  assert.deepEqual(w.from(ctx), ['headphones'])
  w.project.clips.stop()
})

test('a speaker chosen while the output starts is waited for too', async t => {
  const w = world(t)
  w.pulse()
  w.project.sequence.setStep(1, 1, { note: 36, velocity: 96, gate: 100 })
  w.project.clips.loadBuffer(0, w.buffer(0.1), true)
  for (const [name, play, stop] of [
    ['song', () => w.transport.play(), () => w.transport.stop()],
    ['clip', () => w.project.clips.play(0, () => {}), () => w.project.clips.stop()],
  ]) {
    let running, open
    w.musicOutput.set({ speaker: undefined })
    w.page.starting = new Promise(done => { running = done })
    w.page.gate = undefined
    const playing = play(), ctx = w.made.at(-1)
    // The output is on its way, still to the default speaker.
    await settle()
    w.page.gate = new Promise(done => { open = done })
    w.musicOutput.set({ speaker: headphones })
    running()
    await settle()
    assert.deepEqual(w.from(ctx), [], name)
    open()
    await playing
    assert.ok(w.from(ctx).length, name)
    assert.ok(w.from(ctx).every(speaker => speaker === 'headphones'), name)
    stop()
  }
})

test('a speaker chosen while a kept take loads gets the first note', async t => {
  const w = world(t), slot = w.fresh('glaciermill')
  w.pulse()
  w.project.sequence.setStep(1, 1, { note: 36, velocity: 96, gate: 100 })
  w.project.setConstellation({ glaciermill: { ...slot, on: true, patch: { ...slot.patch, take: 1, kept: 42 } } })
  const playing = w.transport.play()
  await settle()
  assert.equal(w.ctx.state, 'running')
  assert.ok(w.page.read, 'the rack is waiting on storage')
  let connect
  w.page.gate = new Promise(done => { connect = done })
  w.musicOutput.set({ speaker: headphones })
  // Remove the waiting device. Only the pulse should play when the read finishes.
  w.project.setConstellation({})
  w.page.read.onblocked()
  await settle()
  assert.deepEqual([w.transport.starting, w.from(w.ctx)], [true, []])
  connect()
  await playing
  assert.deepEqual([...new Set(w.from(w.ctx))], ['headphones'])
})

test('previews that are playing move to a new speaker, with or without a song', async t => {
  const w = world(t)
  w.project.clips.loadBuffer(0, w.buffer(0.1), true)
  await w.project.clips.play(0, () => {})
  const preview = w.made.at(-1)
  w.musicOutput.set({ speaker: headphones })
  await settle()
  assert.equal(preview.sinkId, 'headphones')
  w.musicOutput.set({ speaker: undefined })
  await settle()
  assert.equal(preview.sinkId, '')

  // Only a choice of speaker tries one that refused before.
  w.page.missing.add('headphones')
  w.musicOutput.set({ speaker: headphones })
  await settle()
  w.page.missing.clear()
  w.musicOutput.set({ buffer: 512 })
  await settle()
  assert.deepEqual([preview.sinkId, preview.state, preview.sinkRequests.at(-1)], ['', 'suspended', 'headphones'])
  w.musicOutput.set({ speaker: headphones })
  await settle()
  assert.equal(preview.sinkId, 'headphones')
  w.project.clips.stop()
})

test('an unavailable speaker blocks the first note and Play retries the saved route', async t => {
  const w = world(t)
  w.pulse()
  w.project.sequence.setStep(1, 1, { note: 36, velocity: 96, gate: 100 })
  w.page.missing.add('headphones')
  w.musicOutput.set({ speaker: headphones })
  await w.transport.play()
  assert.match(w.transport.error, /selected speaker is unavailable/)
  assert.equal(w.transport.playing, false)
  assert.deepEqual(w.from(w.made[0]), [])
  assert.deepEqual(w.made[0].sinkRequests, ['headphones'])
  assert.equal(w.musicOutput.value.speaker.id, 'headphones')
  w.page.missing.clear()
  await w.transport.play()
  assert.ok(w.transport.playing, w.transport.error)
  assert.deepEqual([...new Set(w.from(w.ctx))], ['headphones'])
})

test('Play before an unplugged speaker is back keeps the paused place and its rounds', async t => {
  const w = world(t), { transport } = w
  w.musicOutput.set({ speaker: headphones })
  await transport.play()
  const place = () => [+transport.position.toFixed(6), transport.rounds]
  w.page.missing.add('headphones')
  w.ctx.sinkId = ''
  w.ctx.dispatchEvent(new Event('sinkchange'))
  await settle()
  // Half a second into the second round.
  tick(w, w.project.sequence.seconds + 0.5)
  assert.match(transport.error, /selected speaker is unavailable/)
  assert.deepEqual(place(), [0.5, 1])
  for (const again of [1, 2]) {
    await transport.play()
    assert.equal(transport.playing, false)
    assert.match(transport.error, /selected speaker is unavailable/)
    assert.deepEqual(place(), [0.5, 1], 'try ' + again)
  }
  w.page.missing.clear()
  await transport.play()
  assert.ok(transport.playing, transport.error)
  assert.deepEqual(place(), [0.5, 1])
})

test('a refused speaker cannot strand Play waiting for suspend', async t => {
  const w = world(t)
  let connect
  w.page.gate = new Promise(done => { connect = done })
  w.page.missing.add('headphones')
  w.musicOutput.set({ speaker: headphones })
  const start = w.transport.play()
  await settle()
  const { ctx } = w
  assert.equal(ctx.state, 'running')
  ctx.suspend = () => new Promise(() => {})
  connect()
  await settle()
  assert.equal(w.transport.starting, false)
  await start
  assert.match(w.transport.error, /selected speaker is unavailable/)
  assert.deepEqual([ctx.state, w.from(ctx)], ['closed', []])
  w.page.missing.clear()
  await w.transport.play()
  assert.ok(w.transport.playing, w.transport.error)
  assert.equal(w.ctx.sinkId, 'headphones')
})

test('a lost output during recorder preparation blocks the first note and keeps the cue', async t => {
  for (const failure of ['close', 'error']) {
    const w = world(t)
    w.pulse()
    await w.transport.play()
    tick(w, .5)
    w.transport.pause()
    let release
    w.transport.prepareRecording = () => new Promise(done => { release = done })
    const playing = w.transport.play()
    await settle()
    const { ctx } = w
    if (failure === 'close') await ctx.close()
    else ctx.dispatchEvent(new Event('error'))
    release()
    await playing
    assert.equal(w.transport.playing, false, failure)
    assert.match(w.transport.error, /Playback device disconnected/)
    assert.deepEqual(w.from(ctx), [])
    assert.ok(Math.abs(w.transport.position - .5) < 1e-9)
    w.transport.prepareRecording = undefined
    await w.transport.play()
    assert.ok(w.transport.playing, w.transport.error)
    assert.ok(Math.abs(w.transport.position - .5) < 1e-9)
    w.transport.stop()
  }
})

test('an externally closed running output pauses at the last audible place', async t => {
  const w = world(t)
  await w.transport.play()
  await w.ctx.close()
  tick(w, .5)
  assert.equal(w.transport.playing, false)
  assert.match(w.transport.error, /Playback device disconnected/)
  assert.ok(Math.abs(w.transport.position - .5) < 1e-9)
})

test('Stop still works while the speaker never answers', async t => {
  const w = world(t)
  w.pulse()
  w.page.gate = new Promise(() => {})
  w.musicOutput.set({ speaker: headphones })
  const start = w.transport.play()
  await settle()
  w.transport.stop()
  await start
  assert.deepEqual([w.transport.describe().state, w.made[0].state, w.from(w.made[0])], ['stopped', 'closed', []])
})

/** An audio thread where the Master limiter loads only when the test says so. Each output
 * of the page asks again, because a module belongs to one context. All others, such as the
 * rooms that every Play prepares, load at once. */
function slowLimiter(w) {
  const asked = []
  w.page.worklet = {
    async addModule(url) {
      if (!(await resolveObjectURL(url).text()).includes('cascade-master-limiter')) return
      const load = Promise.withResolvers()
      asked.push(load)
      return load.promise
    },
  }
  /** Waits until the page has asked this many times, and has come to rest then. */
  asked.reach = async count => {
    for (let i = 0; i < 1000 && asked.length < count; i++) await new Promise(done => setImmediate(done))
    await settle()
    assert.equal(asked.length, count)
  }
  return asked
}

/** Holds the timers of 30 s, the time that an effect may take to start. */
function startLimits(w) {
  const limits = new Map(), { setTimeout: later, clearTimeout: forget } = w.context
  w.context.setTimeout = (run, ms, ...rest) => {
    if (ms !== 30_000) return later(run, ms, ...rest)
    const id = {}
    limits.set(id, run)
    return id
  }
  w.context.clearTimeout = id => { if (!limits.delete(id)) forget(id) }
  return {
    get running() { return limits.size },
    expire() {
      for (const [id, run] of [...limits]) {
        limits.delete(id)
        run()
      }
    },
  }
}

test('a limiter that never answers ends Play and the opening of a live desk by name', async t => {
  const w = world(t), { transport } = w, asked = slowLimiter(w), limits = startLimits(w)
  w.pulse()
  w.project.tune({ audioLimiterBypass: 0 })
  const playing = transport.play()
  await asked.reach(1)
  assert.deepEqual([transport.starting, limits.running], [true, 1])
  limits.expire()
  await playing
  assert.equal(transport.playing || transport.starting, false)
  assert.match(transport.error, /^Limiter is unavailable on /)
  assert.equal(w.made[0].state, 'closed')
  const refused = assert.rejects(w.openLiveMonitor(w.project), /Limiter is unavailable on Master/)
  await asked.reach(2)
  assert.equal(limits.running, 1)
  limits.expire()
  await refused
  assert.equal(w.project.audio.state, 'off')
})

test('the limit of the limiter ends with its answer, and when Stop closes the output', async t => {
  const w = world(t), { transport } = w, asked = slowLimiter(w), limits = startLimits(w)
  w.pulse()
  w.project.tune({ audioLimiterBypass: 0 })
  const playing = transport.play()
  await asked.reach(1)
  assert.equal(limits.running, 1)
  asked[0].resolve()
  await playing
  assert.ok(transport.playing, transport.error)
  assert.equal(limits.running, 0)
  transport.stop()
  const stopped = transport.play()
  await asked.reach(2)
  assert.equal(limits.running, 1)
  transport.stop()
  await stopped
  await settle()
  assert.deepEqual([limits.running, transport.error], [0, ''])
})

test('the first note waits for a Master limiter that is on, and for nothing when it is off', async t => {
  const w = world(t), { transport } = w, asked = slowLimiter(w)
  w.pulse()
  w.project.sequence.setStep(1, 1, { note: 36, velocity: 96, gate: 100 })
  await transport.play()
  assert.ok(transport.playing, transport.error)
  assert.equal(asked.length, 0, 'a limiter that is off loads nothing')
  transport.stop()
  w.project.tune({ audioLimiterBypass: 0 })
  const playing = transport.play()
  await asked.reach(1)
  // No cue is set and no player is booked while the path through the limiter is closed.
  assert.deepEqual([transport.starting, w.ctx.start, w.from(w.ctx)], [true, undefined, []])
  asked[0].resolve()
  await playing
  assert.ok(transport.playing, transport.error)
  assert.ok(w.ctx.start > w.ctx.currentTime)
  assert.ok(w.from(w.ctx).length)
})

test('Stop works while the limiter loads, and a late load starts nothing', async t => {
  const w = world(t), { transport } = w, asked = slowLimiter(w)
  w.pulse()
  w.project.tune({ audioLimiterBypass: 0 })
  const playing = transport.play()
  await asked.reach(1)
  transport.stop()
  await playing
  asked[0].resolve()
  await settle()
  assert.deepEqual([transport.describe().state, transport.error, w.made[0].state, w.from(w.made[0])],
    ['stopped', '', 'closed', []])
})

test('a limiter that cannot load stops Play by name and keeps the place, unless it was switched off', async t => {
  const w = world(t), { transport } = w, asked = slowLimiter(w)
  w.pulse()
  await transport.play()
  tick(w, .5)
  transport.pause()
  w.project.tune({ audioLimiterBypass: 0 })
  const refused = transport.play()
  await asked.reach(1)
  const { ctx } = w
  asked[0].reject(Error('refused'))
  await refused
  assert.equal(transport.playing || transport.starting, false)
  assert.match(transport.error, /^Limiter is unavailable on /)
  assert.deepEqual(w.from(ctx), [])
  assert.ok(Math.abs(transport.position - .5) < 1e-9)
  const playing = transport.play()
  await asked.reach(2)
  w.project.tune({ audioLimiterBypass: 1 })
  asked[1].reject(Error('refused'))
  await playing
  assert.ok(transport.playing, transport.error)
  assert.ok(Math.abs(transport.position - .5) < 1e-9)
})

test('another speaker takes over without reopening the song', async t => {
  const w = world(t)
  await w.transport.play()
  const { ctx } = w
  w.at(0.4)
  w.musicOutput.set({ speaker: headphones })
  await settle()
  assert.deepEqual([w.ctx === ctx, ctx.sinkId, w.made.length], [true, 'headphones', 1])
  // The newest of several quick choices wins, whatever becomes of the others.
  w.page.missing.add('gone')
  w.musicOutput.set({ speaker: { id: 'gone', label: 'Gone' } })
  w.musicOutput.set({ speaker: { id: 'desk', label: 'Desk' } })
  await settle()
  assert.equal(ctx.sinkId, 'desk')
  w.musicOutput.set({ speaker: { id: 'gone', label: 'Gone' } })
  await settle()
  assert.deepEqual([ctx.sinkId, ctx.state, ctx.sinkRequests.includes('')], ['desk', 'suspended', false])
  tick(w, 0.5)
  assert.equal(w.transport.playing, false)
  assert.match(w.transport.error, /selected speaker is unavailable/)
})

test('an output error without a refused speaker still reports a disconnected device', async t => {
  const w = world(t)
  await w.transport.play()
  w.ctx.dispatchEvent(new Event('error'))
  tick(w, 0.5)
  assert.equal(w.transport.playing, false)
  assert.equal(w.transport.error, 'Playback device disconnected')
})

test('a refused size or rate falls back to Auto and the song goes on', async t => {
  const w = world(t)
  for (const [refused, choice] of [
    [o => o.sampleRate === 44100, { rate: 44100 }],
    [o => o.latencyHint === 0, { rate: undefined, buffer: 128 }],
  ]) for (const Failure of [TypeError, class extends DOMException { constructor() { super('no', 'NotSupportedError') } }]) {
    w.page.refuse = options => { if (refused(options)) throw new Failure('no') }
    w.musicOutput.set({ rate: undefined, buffer: undefined })
    await w.transport.play()
    await settle()
    w.transport.seek(0.5)
    await settle()
    w.musicOutput.set(choice)
    await settle()
    assert.deepEqual([w.transport.playing, w.transport.error, w.transport.position], [true, '', 0.5])
    assert.deepEqual([w.ctx.options.latencyHint, w.ctx.sampleRate], [0.024, 48000])
  }
})

test('a change just after the end does not start a finished song again', async t => {
  const w = world(t)
  w.transport.loop = false
  await w.transport.play()
  w.ctx.currentTime = w.ctx.end + 0.005
  w.musicOutput.set({ buffer: 512 })
  await settle()
  assert.deepEqual([w.transport.describe().state, w.made.length], ['stopped', 1])
})

test('a loop keeps the note that was delayed past its end', async t => {
  const w = world(t)
  w.pulse()
  const { sequence } = w.project
  // The last sixteenth, a quarter of a second late, lands in the next pass.
  sequence.setStep(1, 16, { note: 36, velocity: 96, delayMs: 250, gate: 100 })
  await w.transport.play()
  const span = sequence.seconds
  const expected = w.level(span + 0.15)
  assert.ok(expected > 0.1)
  // Twice, so the count of finished passes has to add up.
  for (const buffer of [512, 1024]) {
    w.at(buffer === 512 ? span + 0.05 : span)
    w.musicOutput.set({ buffer })
    await settle()
    assert.ok(Math.abs(w.transport.position - 0.05) < 1e-9)
    assert.equal(w.level(0.1), expected)
  }
  // A seek starts over: the note has not played yet, so it can't be late.
  w.transport.seek(0.05)
  await settle()
  assert.equal(w.level(0.1), 0)
})

test('ringing notes carry on through a new output and the edits after it', async t => {
  /** The loudest sample in the tenth of a second after `from`, in a voice's own time. */
  const peak = ({ buffer, offset, loopStart, loopEnd }, from) => {
    let top = 0
    for (let i = 0; i < 4800; i++) {
      let at = offset + from + i / 48000
      if (at >= loopEnd) at = loopStart + (at - loopStart) % (loopEnd - loopStart)
      top = Math.max(top, Math.abs(buffer.getChannelData(0)[Math.round(at * 48000)] ?? 0))
    }
    return top
  }
  // With a longer track beside it the pattern repeats inside one pass of the song.
  for (const [bars, loop] of [[1, true], [2, true], [2, false]]) {
    const w = world(t), { project, transport } = w, { sequence } = project, name = `${bars} bars, loop ${loop}`, bar = 2
    const voice = () => w.ctx.sources.findLast(({ buffer }) => buffer)
    sequence.setStep(1, 16, { note: 60, velocity: 110, gate: 100 })
    sequence.editChain(1, { add: 'glassfin' })
    if (bars > 1) sequence.setStep(2, 1, { velocity: 1, bar: bars })
    assert.equal(sequence.seconds, bars * bar)
    transport.loop = loop
    await transport.play()
    assert.equal(transport.error, '')
    const ringing = peak(voice(), bar + 0.05)
    assert.ok(ringing > 0.001, name + ': the note rings into the next bar')
    assert.ok(peak(voice(), 0.05) < ringing / 100, name + ': the first bar has nothing before it')
    w.at(bar + 0.05)
    w.musicOutput.set({ buffer: 1024 })
    await settle()
    assert.ok(Math.abs(peak(voice(), 0) - ringing) < ringing / 100, name + ': reopened')

    // An edit elsewhere leaves the notes that sound alone, 32 ms later.
    const reopened = voice(), later = peak(reopened, 0.02)
    w.at(0.02)
    sequence.setTrack(9, { transpose: 1 })
    await new Promise(done => setTimeout(done, 60))
    assert.equal(voice(), reopened, name + ': edited elsewhere')
    // An edit of the same track renders them again. This note is too soft to count.
    sequence.setStep(1, 9, { note: 60, velocity: 1, gate: 5 })
    // A slow render waits one more turn for the device clock before it places the edit.
    for (let wait = 0; wait < 50 && voice() === reopened; wait++) await new Promise(done => setTimeout(done, 20))
    assert.notEqual(voice(), reopened)
    assert.ok(Math.abs(peak(voice(), 0) - later) < later / 100, name + ': edited')

    // A seek opens clean, as it always did.
    transport.seek(0.05)
    await settle()
    assert.ok(peak(voice(), 0) < ringing / 100, name + ': after a seek')
    transport.stop()
  }
})

test('a part that repeats stays in place and keeps repeating', async t => {
  const w = world(t)
  w.pulse()
  const { sequence } = w.project, sixteenth = 15 / sequence.tempo
  // Only step 5 sounds. The part from 5 to 8 repeats after the first run.
  sequence.setStep(1, 5, { note: 36, velocity: 96, gate: 100 })
  w.transport.setLoopRange({ start: 4, length: 4 })
  await w.transport.play()
  /** The level at this place of a pass, whichever player has it. */
  const heard = seconds => {
    const at = w.ctx.start + seconds
    const source = w.ctx.sources.findLast(({ buffer, when }) => buffer && when <= at + 1e-9)
    let place = source.offset + at - source.when
    if (source.loop && place >= source.loopEnd)
      place = source.loopStart + (place - source.loopStart) % (source.loopEnd - source.loopStart)
    return source.buffer.getChannelData(0)[Math.round(place * 48000)]
  }
  // Two jumps on, and then once more in the new output.
  let gone = 17 * sixteenth
  for (const buffer of [512, 1024]) {
    w.at(gone)
    assert.ok(Math.abs(w.transport.position - 5 * sixteenth) < 1e-9, 'before ' + buffer)
    w.musicOutput.set({ buffer })
    await settle()
    assert.deepEqual([w.transport.playing, w.transport.error], [true, ''])
    assert.ok(Math.abs(w.transport.position - 5 * sixteenth) < 1e-9, 'after ' + buffer)
    // Step 5 comes back after three more, and again after four.
    for (const steps of [3, 7]) assert.ok(heard(steps * sixteenth + 0.02) > 0.1, 'step 5 in ' + steps)
    assert.equal(heard(1.5 * sixteenth), 0)
    w.at(4 * sixteenth)
    assert.ok(Math.abs(w.transport.position - 5 * sixteenth) < 1e-9, 'it jumped')
    gone = 4 * sixteenth
  }
  // The whole song again, from there on.
  w.transport.setLoopRange()
  w.at(8 * sixteenth)
  assert.ok(Math.abs(w.transport.position - 9 * sixteenth) < 1e-9)
})

test('the song can get another tempo or loop range right after a new output', async t => {
  const w = world(t), { sequence } = w.project
  await w.transport.play()
  const span = sequence.seconds
  w.at(2 * span + 0.25)
  w.musicOutput.set({ buffer: 512 })
  // Chosen while the output opens, so finished passes no longer count. Six steps
  // do not fit into them a whole number of times.
  w.transport.setLoopRange({ start: 0, length: 6 })
  await settle()
  assert.deepEqual([w.transport.playing, +w.transport.position.toFixed(6)], [true, 0.25])
  w.transport.setLoopRange()
  w.at(span + 0.5)
  w.musicOutput.set({ buffer: 1024 })
  await settle()
  const place = w.transport.position, { tempo } = sequence
  assert.ok(place < span)
  // An undo replaces the score under the running clock. The passes at the old
  // tempo are no whole number of new ones.
  assert.ok(w.transport.revise(true, undefined, false, () => { sequence.clock(tempo * 1.25, 16); return true }))
  assert.ok(Math.abs(w.transport.position - place / 1.25) < 1e-9)
  w.at(0.1)
  assert.ok(Math.abs(w.transport.position - place / 1.25 - 0.1) < 1e-9)
})

test('a loop range that is gone again before the new output plays loses no delayed note', async t => {
  for (const dropped of ['while it opens', 'while the rack prepares']) {
    const w = world(t), { transport } = w, { sequence } = w.project, name = 'dropped ' + dropped
    w.pulse()
    sequence.clock(120, 16)
    // Step 16 begins at 1.875 s. A quarter of a second later it falls into the next pass, at 2.125 s.
    sequence.setStep(1, 16, { note: 36, delayMs: 250, velocity: 100, gate: 100 })
    // Two notes inside the range, more than the rack prepares in one turn.
    sequence.setStep(1, 3, { note: 39, velocity: 100, gate: 50 })
    sequence.setStep(1, 4, { note: 40, velocity: 100, gate: 50 })
    const struck = []
    w.devices.stackshack.create = () => ({
      update() {}, close() {}, pulse() {},
      trigger: (_, { time }, note) => struck.push([note, +(time - w.ctx.start).toFixed(3)]),
    })
    // The first look at a note says there is work, and the second does it.
    let preparing = false
    const known = new Set()
    w.devices.stackshack.prepare = (_ctx, _patch, _pulse, note, ask) => {
      if (!preparing || known.has(note)) return false
      if (!ask) known.add(note)
      return true
    }
    w.project.setConstellation({ stackshack: { ...w.fresh('stackshack'), on: true, channel: 1 } })
    await transport.play()
    assert.equal(transport.error, '')
    tick(w, 2.02)
    let open
    w.page.starting = new Promise(done => { open = done })
    w.musicOutput.set({ buffer: 512 })
    transport.setLoopRange({ start: 0, length: 6 })
    if (dropped === 'while it opens') transport.setLoopRange()
    else preparing = true
    // Hold back the turn in which the rack goes on preparing.
    const turns = []
    const { setTimeout: later } = w.context
    if (preparing) w.context.setTimeout = run => { turns.push(run) }
    let now = 0
    if (preparing) t.mock.method(performance, 'now', () => now += 13)
    struck.length = 0
    open()
    await settle()
    if (dropped !== 'while it opens') {
      assert.ok(transport.starting && turns.length, name + ': the rack is preparing')
      transport.setLoopRange()
      while (turns.length) { turns.shift()(); await settle() }
      w.context.setTimeout = later
      t.mock.restoreAll()
    }
    assert.deepEqual([transport.playing, transport.error], [true, ''], name)
    assert.ok(Math.abs(transport.position - 0.02) < 1e-9, name)
    tick(w, 0.06)
    // The song goes on at 2.02 s, so the note is 0.105 s away.
    assert.ok(heard(w, 0.13) > 0.1, name + ': the pulse')
    assert.ok(struck.some(([note, at]) => note === 36 && at === 0.105), name + ': the rack')
    transport.stop()
  }
})

for (const moving of [false, true]) test(`a page that turned with a jump stays turned in a new output${moving ? ', while the clock runs on' : ''}`, async t => {
  const w = world(t), { transport, project } = w, { sequence } = project
  sequence.clock(120, 16)
  sequence.setStep(2, 1, { velocity: 1, bar: 4 })
  const patch = w.generatorDefaults(w.generators.onedrop)
  const use = extra => sequence.setGenerator(1, { active: 'onedrop', patches: { onedrop: { ...patch, ...extra } } })
  use({})
  // Each bar of the synth holds its lowest note as a level, so the page can be read.
  project.receive('Wf33', 1)
  project.receiver.render = () => {
    const bar = 2, sound = new w.context.AudioBuffer({ numberOfChannels: 2, length: sequence.seconds * 48000 })
    for (let i = 0; i < sequence.bars; i++) {
      const notes = sequence.messages().filter(({ bytes, seconds }) => bytes[0] === 144 && Math.floor(seconds / bar + 1e-9) === i)
      sound.getChannelData(0).fill(Math.min(...notes.map(({ bytes }) => bytes[1])), i * bar * 48000, (i + 1) * bar * 48000)
    }
    return sound
  }
  // Step 25 to 40, so the song jumps at 5 s, in the middle of a bar.
  transport.setLoopRange({ start: 24, length: 16 })
  await transport.play()
  tick(w, 3)
  const old = heard(w, 3)
  use({ cue: 2, armed: 8, boundary: 16 })
  for (const seconds of [3.97, 4.01]) tick(w, seconds)
  await new Promise(done => setTimeout(done, 60))
  tick(w, 4.96)
  const next = heard(w, 5.01)
  assert.notEqual(next, old)
  // After the jump, and before the timer has noticed it.
  if (!moving) w.at(5.005)
  else {
    // The audio thread goes on under the page. Its first look is just before the
    // jump and every later one just after it, a render quantum of 128 samples on.
    const edge = w.ctx.start + 5, quantum = 128 / 48000
    let looks = 0
    Object.defineProperty(w.ctx, 'currentTime', { get: () => looks++ ? edge + quantum / 2 : edge - quantum / 2 })
  }
  w.musicOutput.set({ buffer: 512 })
  await settle()
  assert.equal(transport.error, '')
  // The timer already runs in the 55 ms before the sound, and prepares a page that is still due.
  for (const seconds of [-0.039, -0.023, -0.007, 0.012]) tick(w, seconds)
  assert.equal(heard(w, 0.012), next)
})

test('a page queued past the end of a song stays queued', async t => {
  const w = world(t), { transport } = w, { sequence } = w.project
  sequence.clock(120, 16)
  transport.loop = false
  const patch = w.generatorDefaults(w.generators.onedrop)
  const use = extra => sequence.setGenerator(1, { active: 'onedrop', patches: { onedrop: { ...patch, ...extra } } })
  use({})
  await transport.play()
  tick(w, 1)
  use({ cue: 2, armed: 8, boundary: 16 })
  const before = JSON.stringify(sequence.generator(1))
  // The song ended at 2 s. The timer has not noticed it yet.
  w.at(2.005)
  w.musicOutput.set({ buffer: 512 })
  await settle()
  assert.deepEqual([transport.playing, transport.position], [false, 0])
  assert.equal(JSON.stringify(sequence.generator(1)), before)
})

test('a new output right after the loop range moved plays on', async t => {
  const w = world(t), { transport } = w, { sequence } = w.project
  sequence.clock(120, 16)
  // The rack reads the notes that sound at the start.
  sequence.setStep(1, 5, { note: 36, velocity: 100, time: 2, gate: 100 })
  w.devices.trailglass.create = () => ({ update() {}, close() {}, pulse() {}, trigger() {} })
  w.project.setConstellation({ trailglass: { ...w.fresh('trailglass'), on: true, channel: 1 } })
  transport.setLoopRange({ start: 4, length: 4 })
  await transport.play()
  // The range would jump at 1 s. A longer one takes over 16 ms after it is chosen.
  tick(w, 0.99)
  transport.setLoopRange({ start: 4, length: 6 })
  w.at(0.995)
  assert.ok(Math.abs(transport.position - .995) < 1e-9, String(transport.position))
  const { position } = transport
  w.musicOutput.set({ buffer: 512 })
  await settle()
  assert.deepEqual([transport.playing, transport.error], [true, ''])
  assert.ok(Math.abs(transport.position - position) < 1e-9)
})

test('a range that is dropped before another change still counts its rounds', async t => {
  for (const change of ['tempo', 'pause', 'buffer']) {
    const w = world(t), { transport } = w, { sequence } = w.project
    w.pulse()
    sequence.clock(120, 16)
    // It begins at 1.875 s and sounds in the next pass, 0.125 s after its start.
    sequence.setStep(1, 16, { note: 36, delayMs: 250, velocity: 100, gate: 100 })
    await transport.play()
    tick(w, 2.02)
    let open
    w.page.starting = new Promise(done => { open = done })
    w.musicOutput.set({ buffer: 512 })
    transport.setLoopRange({ start: 0, length: 6 })
    transport.setLoopRange()
    await settle()
    if (change === 'tempo') sequence.clock(125, 16)
    if (change === 'buffer') w.musicOutput.set({ buffer: 1024 })
    if (change === 'pause') {
      transport.pause()
      transport.playOn()
    }
    open()
    await settle()
    assert.deepEqual([transport.playing, transport.error], [true, ''], change)
    // Within the 100 ms of the sample at either tempo.
    assert.ok(heard(w, 0.14) > 0.1, change)
    transport.stop()
  }
})

test('a cued song that gets shorter starts without a round before it', async t => {
  const w = world(t), { transport } = w, { sequence } = w.project
  w.pulse()
  sequence.clock(120, 24)
  // After a round of 16 steps it would sound 0.125 s into the next one.
  sequence.setStep(1, 16, { note: 36, delayMs: 250, velocity: 100, gate: 100 })
  transport.cue(16)
  sequence.clock(120, 16)
  await transport.play()
  assert.deepEqual([transport.error, transport.position], ['', 0])
  assert.equal(heard(w, 0.15), 0)
})

test('a jump during a start adds no round to a song that gets shorter', async t => {
  const w = world(t), { transport } = w, { sequence } = w.project
  w.pulse()
  sequence.clock(120, 16)
  sequence.setStep(1, 16, { note: 36, delayMs: 250, velocity: 100, gate: 100 })
  sequence.setStep(2, 1, { velocity: 1, bar: 2 })
  await transport.play()
  tick(w, 0.1)
  let open
  w.page.starting = new Promise(done => { open = done })
  // The last step of two bars. Then the second bar goes, before the output is open.
  transport.cue(31)
  sequence.setStep(2, 1, { velocity: 1, bar: 1 })
  open()
  await settle()
  assert.deepEqual([transport.playing, transport.error, +transport.position.toFixed(6)], [true, '', 1.875])
  // It is the first round of the two seconds. In a second one an echo of the first would sound.
  assert.equal(+transport.elapsed.toFixed(6), 1.875)
})

test('undo during a start carries delayed notes only from bars that played', async t => {
  for (const start of ['play', 'seek', 'reopen']) {
    const w = world(t), { transport } = w, { sequence } = w.project
    w.pulse()
    sequence.clock(120, 16)
    // This hit falls 125 ms into bar two. Undo will remove that bar.
    sequence.setStep(1, 16, { note: 36, delayMs: 250, velocity: 100, gate: 100 })
    sequence.setStep(2, 1, { velocity: 1, bar: 2 })
    if (start === 'play') transport.cue(16)
    else {
      await transport.play()
      tick(w, start === 'reopen' ? 2.02 : 0.1)
    }
    let open
    w.page.starting = new Promise(done => { open = done })
    if (start === 'play') void transport.play()
    else if (start === 'seek') transport.cue(16)
    else w.musicOutput.set({ buffer: 512 })
    await settle()
    assert.ok(transport.starting, start)
    assert.ok(transport.revise(true, undefined, false, () => {
      sequence.setStep(2, 1, { velocity: 1, bar: 1 })
      return true
    }))
    open()
    await settle()
    assert.deepEqual([transport.playing, transport.error], [true, ''], start)
    const continued = start === 'reopen'
    assert.equal(+transport.position.toFixed(6), continued ? 0.02 : 0, start)
    assert.equal(+transport.elapsed.toFixed(6), continued ? 2.02 : 0, start)
    if (continued) assert.ok(heard(w, 0.15) > 0.1, start)
    else assert.equal(heard(w, 0.15), 0, start)
    transport.stop()
  }
})

test('a new output in a loop range has no rounds of the whole song', async t => {
  const w = world(t), { transport } = w, { sequence } = w.project
  w.pulse()
  sequence.clock(120, 16)
  sequence.setStep(1, 16, { note: 36, delayMs: 250, velocity: 100, gate: 100 })
  transport.setLoopRange({ start: 0, length: 4 })
  await transport.play()
  // The range has jumped once. Then Loop goes off while the output opens.
  tick(w, 0.52)
  let open
  w.page.starting = new Promise(done => { open = done })
  w.musicOutput.set({ buffer: 512 })
  transport.loop = false
  open()
  await settle()
  assert.deepEqual([transport.playing, +transport.position.toFixed(6)], [true, 0.02])
  assert.equal(heard(w, 0.13), 0)
})

test('a note rings on when the song gets shorter while the output opens', async t => {
  const w = world(t), { transport } = w, { sequence } = w.project
  sequence.clock(120, 16)
  sequence.setStep(1, 16, { note: 60, velocity: 110, gate: 100 })
  sequence.editChain(1, { add: 'glassfin' })
  // Two bars, of which the second one goes.
  sequence.setStep(2, 1, { velocity: 1, bar: 2 })
  await transport.play()
  tick(w, 2.05)
  const loudest = from => Math.max(...Array.from({ length: 480 }, (_, i) => Math.abs(heard(w, from + i / 4800))))
  const before = loudest(2.05)
  assert.ok(before > 0.001)
  let open
  w.page.starting = new Promise(done => { open = done })
  w.musicOutput.set({ buffer: 512 })
  await settle()
  sequence.setStep(2, 1, { velocity: 1, bar: 1 })
  open()
  await settle()
  assert.deepEqual([transport.playing, +transport.position.toFixed(6)], [true, 0.05])
  assert.ok(Math.abs(loudest(0) - before) < before / 50, `${loudest(0)} instead of ${before}`)
})

for (const edited of [false, true]) test(`Shift+Space goes on from a pause while the output is replaced${edited ? ', at a new tempo' : ''}`, async t => {
  const w = world(t), { transport, project: { sequence } } = w
  sequence.clock(120, 16)
  await transport.play()
  w.at(0.17)
  transport.pause()
  await transport.play()
  w.at(0.6)
  let place = transport.position, open
  w.page.starting = new Promise(done => { open = done })
  w.musicOutput.set({ buffer: 512 })
  await settle()
  assert.ok(transport.starting)
  if (edited) {
    sequence.clock(125, 16)
    place *= 120 / 125
  }
  transport.pause()
  open()
  await settle()
  transport.playOn()
  await settle()
  assert.ok(transport.playing)
  assert.ok(Math.abs(transport.position - place) < 1e-9, `${transport.position} instead of ${place}`)
})

test('an undo that makes the song shorter plays on while the output starts, or ends it past the new end', async t => {
  for (const place of [1.35, 2.35]) for (const first of [true, false]) {
    const w = world(t), { transport } = w, { sequence } = w.project
    sequence.clock(120, 24)
    transport.loop = false
    let open
    if (first) transport.seek(place)
    else {
      await transport.play()
      w.at(place)
    }
    w.page.starting = new Promise(done => { open = done })
    if (first) void transport.play()
    else w.musicOutput.set({ buffer: 512 })
    await settle()
    assert.ok(transport.starting)
    // Three seconds become two.
    assert.ok(transport.revise(false, undefined, false, () => { sequence.clock(120, 16); return true }))
    open()
    await settle()
    if (place > 2) {
      // Without Loop nothing comes after the end, as in a song that already sounds.
      assert.deepEqual([transport.describe().state, transport.position, transport.error], ['stopped', 0, ''])
      continue
    }
    assert.deepEqual([transport.playing, transport.error], [true, ''])
    assert.ok(Math.abs(transport.position - 1.35) < 1e-9, String(transport.position))
    assert.ok(Math.abs(w.ctx.end - w.ctx.start - 0.65) < 1e-9, 'it ends with the song')
    transport.stop()
  }
})

test('Play tries the speaker again on an output that is already open', async t => {
  const w = world(t)
  await w.project.audio.resume()
  const { ctx } = w
  w.page.missing.add('headphones')
  w.musicOutput.set({ speaker: headphones })
  await settle()
  assert.equal(ctx.sinkId, '')
  // Plugged in again.
  w.page.missing.clear()
  await w.transport.play()
  assert.deepEqual([w.ctx === ctx, ctx.sinkId], [true, 'headphones'])
})

async function pageTurn(t) {
  const w = world(t), { sequence } = w.project
  sequence.clock(120, 16)
  // Four bars, of which the second one starts another page.
  sequence.setStep(2, 1, { velocity: 1, bar: 4 })
  assert.equal(sequence.bars, 4)
  const patch = { ...w.generatorDefaults(w.generators.onedrop), cue: 2, armed: 8, boundary: 16 }
  await w.transport.play()
  w.at(1)
  sequence.setGenerator(1, { active: 'onedrop', patches: { onedrop: patch } })
  // The song takes the edit over a moment later. Pages turn after that.
  await new Promise(done => setTimeout(done, 60))
  for (const seconds of [1.99, 2.01]) {
    w.at(seconds)
    for (const [run, ms] of w.timers) if (ms === 16) run()
  }
  assert.ok(sequence.hasPlayedBars(), 'the page turned in the middle of the song')
  return w
}

for (const edit of ['clock', 'revise']) test(`a tempo change while the new output opens preserves the earlier page until a seek (${edit})`, async t => {
  const w = await pageTurn(t), { sequence } = w.project
  const pitches = () => sequence.laps(() => sequence.messages())[0]
    .filter(event => event.bytes[0] === 0x90 && event.seconds < 240 / sequence.tempo)
    .map(event => event.bytes[1])
  const first = pitches()
  w.at(2.5)
  let open
  w.page.starting = new Promise(done => { open = done })
  w.musicOutput.set({ buffer: 512 })
  await settle()
  assert.ok(w.transport.starting)
  if (edit === 'clock') sequence.clock(125, 16)
  else assert.ok(w.transport.revise(true, undefined, false, () => { sequence.clock(125, 16); return true }))
  open()
  await settle()
  assert.ok(w.transport.playing)
  assert.ok(Math.abs(w.transport.position - 2.4) < 1e-9)
  assert.ok(sequence.hasPlayedBars())
  assert.deepEqual(pitches(), first)
  w.transport.seek(0)
  await settle()
  assert.equal(sequence.hasPlayedBars(), false)
  assert.notDeepEqual(pitches(), first)
})

test('bars played before a page turned keep their notes in a new output', async t => {
  const w = await pageTurn(t), { sequence } = w.project
  const notes = () => JSON.stringify(sequence.laps(() => sequence.messages())[0])
  const before = notes()
  w.at(2.5)
  w.musicOutput.set({ buffer: 512 })
  await settle()
  assert.ok(Math.abs(w.transport.position - 2.5) < 1e-9)
  assert.equal(notes(), before)
  // Pause and Play start over, on the page in view.
  w.transport.pause()
  await w.transport.play()
  assert.notEqual(notes(), before)
})

for (const rate of [32000, 44100, 48000, 88200, 96000]) test('visible rack survives a 4096-frame output clock at ' + rate, async t => {
  const w = world(t)
  w.musicOutput.set({ rate, buffer: 4096 })
  const hits = []
  w.devices.stackshack.create = () => ({
    update() {}, close() {}, pulse() {},
    trigger(_patch, frame) {
      assert.ok(frame.time >= w.ctx.currentTime - 1e-9)
      hits.push(frame.time)
    },
  })
  const s = w.project.sequence
  s.clock(240, 16)
  for (let step = 1; step <= 16; step++) s.setStep(1, step, { velocity: 100 })
  w.project.setConstellation({ stackshack: { ...w.fresh('stackshack'), on: true, channel: 1 } })
  await w.transport.play()
  assert.equal(w.transport.error, '')
  const { ctx } = w
  const batch = 4096 / rate
  const ticks = Math.ceil((ctx.start + 4) / batch)
  for (let k = 1; k <= ticks; k++) tick(w, k * batch - ctx.start)
  const booked = hits.filter(time => time < ctx.start + 4 - 1e-8)
  assert.equal(booked.length, 64)
  for (let i = 0; i < booked.length; i++) assert.ok(Math.abs(booked[i] - ctx.start - i / 16) < 1e-8)
})

test('a modulated rack can refill between paints without asking for a whole panel', async t => {
  const w = world(t)
  const { project, transport } = w
  const roots = []
  w.devices.stackshack.create = () => ({
    update(_patch, root) { roots.push(root) },
    close() {}, pulse() {}, trigger() {},
  })
  project.setConstellation({ stackshack: { ...w.fresh('stackshack'), on: true, channel: 1 } })
  project.sequence.setStep(1, 1, { note: 48, velocity: 100 })
  project.connect('audioWf33X', 1, true)
  await transport.play()
  assert.equal(transport.error, '')
  const panel = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(project), 'live').get
  let reads = 0
  Object.defineProperty(project, 'live', { configurable: true, get() { reads++; return panel.call(this) } })
  for (let i = 0; i < 32; i++) tick(w, i * .016)
  const root = roots.at(-1)
  assert.ok(root > 0)
  project.hold({ audioRoot: project.readLive('audioRoot') / 2 })
  // Publish the new tuning at one tick, then refill against that value.
  tick(w, .512)
  tick(w, .528)
  assert.equal(roots.at(-1), root / 2)
  assert.equal(reads, 0)
  assert.equal(project.live.audioRoot, project.readLive('audioRoot'))
  assert.equal(reads, 1)
  transport.stop()
})

function padWorklet(t, worklet = true) {
  const w = world(t), nodes = [], lights = []
  const faults = []
  closePageAfterTest(t, w.onAudioKernelFailure(error => faults.push(error.message)))
  const dials = Object.fromEntries(w.pads.dials.map(({ key, value }) => [key, value]))
  const patch = { ...dials, ...w.pads.presets[0].patch }
  const events = new EventTarget()
  const face = { patch, tempo: 123, channel: 1, audition: { events, root: 442 } }
  const input = new w.PadInput()
  // Without a worklet this page asks for blocks, see its AudioContext. Any other page
  // without the program must fail, as the separate refusal test checks.
  if (worklet) {
    w.context.document.getElementById = id => id === 'music-pad-processor' && { textContent: 'module' }
    w.page.worklet = { addModule: async () => {} }
  }
  w.context.AudioWorkletNode = class {
    messages = []
    port = {
      postMessage: message => this.messages.push(structuredClone(message)),
      close: () => { this.closed = true },
    }
    emit(data) { this.port.onmessage?.({ data }) }
    constructor(ctx, name, options) {
      this.ctx = ctx
      this.name = name
      this.options = structuredClone(options)
      nodes.push(this)
    }
    connect(output) {
      this.output = output
      this.speaker = this.ctx.sinkId
      if (w.page.fault) queueMicrotask(() => this.onprocessorerror())
      else if (!w.page.silent) queueMicrotask(() => this.emit({ type: 'ready' }))
    }
    disconnect() { this.output = undefined }
  }
  const down = (key = 'pad') => input.down(face, w.padNote(patch, 0), 100, key,
    (pad, slice) => lights.push([key, pad, slice]))
  return { ...w, nodes, input, face, events, lights, down, faults }
}

test('All Notes Off retires a stalled keyboard open before an immediate retry', async t => {
  const w = world(t)
  const channel = w.project.addMidiTrack()
  w.project.receive('Wf33', channel)
  w.project.routeAudio(channel, w.project.addAudioTrack())
  const live = w.liveInput(w.project)
  closePageAfterTest(t, () => live.stop())
  const resume = Promise.withResolvers()
  w.page.starting = resume.promise
  live.press(channel, 60, 100, 1)
  live.press(channel, 64, 100, 2)
  await settle()
  const first = w.ctx
  live.stop(1)
  assert.notEqual(first.state, 'closed')
  live.stop()
  assert.equal(w.project.audio.state, 'off')
  w.page.starting = undefined
  const retry = await w.openLiveMonitor(w.project)
  assert.notEqual(retry.ctx, first)
  resume.resolve()
  await settle()
  assert.equal(first.state, 'closed')
  assert.equal(retry.ctx.state, 'running')
  assert.equal(first.sources.length, 0)
  retry.close()
})

/** Give the outputs of a page the nodes that a live key needs. */
function playKeys(w) {
  const { prototype } = w.context.AudioContext
  const { createBufferSource } = prototype
  Object.assign(prototype, {
    createBiquadFilter() { return { ...this.createGain(), frequency: this.createGain().gain } },
    createBufferSource() {
      return Object.assign(createBufferSource.call(this), { detune: this.createGain().gain })
    },
  })
}

/** A track with the receiver, on a page whose outputs can also play live keys. */
function keyDesk(t) {
  const w = world(t)
  playKeys(w)
  const channel = w.project.addMidiTrack()
  w.project.receive('Wf33', channel)
  w.project.routeAudio(channel, w.project.addAudioTrack())
  const live = w.liveInput(w.project)
  closePageAfterTest(t, () => live.stop())
  return { ...w, channel, live, get ctx() { return w.ctx } }
}

test('the last taps before the mixer opens keep their distance, and older ones end unheard', async t => {
  const w = keyDesk(t), { live, channel } = w
  let now = 1000
  t.mock.method(performance, 'now', () => now)
  const resume = Promise.withResolvers()
  w.page.starting = resume.promise
  // Pressed at 0, 500 and 625 ms, each for 50 ms, and each in a turn of its own.
  for (const pause of [450, 75, 75]) {
    const up = live.press(channel, 60, 100, 0)
    now += 50
    up()
    now += pause
    await settle()
  }
  // Two keys of one poll go down at 750 ms and stay. The page takes 10 ms for the first.
  const up = live.press(channel, 67, 100, 0)
  now += 10
  live.press(channel, 71, 100, 0)
  now += 90
  resume.resolve()
  await settle()
  assert.equal(live.error, '')
  const { sources } = w.ctx
  assert.deepEqual(Array.from(sources, ({ when }) => Math.round(when * 1000)), [5, 130, 255, 255])
  // This one comes up before its turn. It still sounds for the 130 ms that it was down.
  now += 30
  up()
  await new Promise(done => setTimeout(done, 50))
  assert.equal(sources.length, 5)
  assert.equal(Math.round(sources[4].when * 1000), 385)
  assert.equal(Math.round(sources[4].offset * 1000), 130)
})

test('a key that comes while the first taps wait for their turn follows them in the same rhythm', async t => {
  const w = keyDesk(t), { live, channel } = w
  let now = 1000
  t.mock.method(performance, 'now', () => now)
  const resume = Promise.withResolvers()
  w.page.starting = resume.promise
  // Taps at 0 and 200 ms, and the mixer opens at 250 ms.
  for (const pause of [200, 50]) {
    live.press(channel, 60, 100, 0)()
    now += pause
    await settle()
  }
  resume.resolve()
  await settle()
  const starts = () => Array.from(w.ctx.sources, ({ when }) => Math.round(when * 1000))
  assert.deepEqual(starts(), [5, 205])
  // The third comes at 300 ms, when the second has not begun.
  now += 50
  w.ctx.currentTime = .05
  live.press(channel, 64, 100, 0)()
  await settle()
  assert.deepEqual(starts(), [5, 205, 305])
  // Nothing waits any more, so this one plays at once.
  now += 400
  w.ctx.currentTime = .45
  live.press(channel, 67, 100, 0)()
  await settle()
  assert.deepEqual(starts(), [5, 205, 305, 455])
})

test('a tap that would hold a new key back for too long ends, and the new key plays at once', async t => {
  const w = keyDesk(t), { live, channel } = w
  let now = 1000
  t.mock.method(performance, 'now', () => now)
  const resume = Promise.withResolvers()
  w.page.starting = resume.promise
  // A key goes down at 0 ms and stays. Taps follow at 400 and 700 ms, and the mixer opens at 1 s.
  live.press(channel, 48, 100, 0)
  for (const pause of [400, 300]) {
    now += pause
    await settle()
    live.press(channel, 60, 100, 0)()
  }
  now += 300
  await settle()
  resume.resolve()
  await settle()
  const { sources } = w.ctx
  const starts = () => Array.from(sources, ({ when }) => Math.round(when * 1000))
  assert.deepEqual(starts(), [5, 5, 305], 'taps 300 ms apart both play, and the held key at once')
  const stopped = []
  sources.forEach((source, index) => { source.stop = when => { if (when === undefined) stopped.push(index) } })
  // In its rhythm this key would sound 600 ms late.
  now += 10
  w.ctx.currentTime = .01
  live.press(channel, 64, 100, 0)()
  await settle()
  assert.deepEqual(starts(), [5, 5, 305, 15])
  assert.deepEqual(stopped, [2], 'only the tap that had not begun')
})

test('a tap that still waits for its turn ends when its player changes the layout', async t => {
  const w = keyDesk(t), { live, channel } = w
  let now = 1000
  t.mock.method(performance, 'now', () => now)
  const resume = Promise.withResolvers()
  w.page.starting = resume.promise
  for (const port of [0, 1]) {
    live.press(channel, 60, 100, port)()
    now += 100
    await settle()
  }
  resume.resolve()
  await settle()
  const { sources } = w.ctx
  assert.equal(sources.length, 2)
  const stopped = []
  for (const source of sources) {
    const { stop } = source
    source.stop = function (...args) {
      stopped.push(this)
      return stop?.apply(this, args)
    }
  }
  w.ctx.currentTime = sources[0].when + .05
  live.cancelPending(port => port === 1)
  assert.deepEqual(stopped.map(source => sources.indexOf(source)), [1])
  w.ctx.currentTime = sources[1].when + .05
  live.cancelPending(port => port === 0)
  assert.equal(stopped.length, 1, 'a tap that sounds already goes on')
})

test('keys end if the output does not start within five seconds, and the next one opens another', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const w = keyDesk(t), { live, channel } = w
  const resume = Promise.withResolvers()
  w.page.starting = resume.promise
  live.press(channel, 60, 100, 0)
  await settle()
  const first = w.ctx
  t.mock.timers.tick(3000)
  live.press(channel, 62, 100, 0)()
  t.mock.timers.tick(1999)
  assert.equal(live.error, '')
  t.mock.timers.tick(1)
  assert.match(live.error, /did not start/)
  await settle()
  assert.equal(first.state, 'closed')
  w.page.starting = undefined
  live.press(channel, 64, 100, 0)
  await settle()
  assert.equal(live.error, '')
  assert.equal(w.ctx.sources.length, 1)
  resume.resolve()
  await settle()
  assert.equal(first.sources.length, 0)
})

test('a key on an output that the system has stopped opens a new one', async t => {
  const w = keyDesk(t), { live, channel } = w
  live.press(channel, 60, 100, 0)()
  await settle()
  const first = w.ctx, { length } = first.sources
  assert.ok(length)
  await first.suspend()
  for (const pitch of [62, 64]) live.press(channel, pitch, 100, 0)()
  await settle()
  assert.equal(live.error, '')
  assert.equal(first.state, 'closed')
  assert.equal(first.sources.length, length, 'nothing waits on the clock that stands still')
  assert.equal(w.ctx.state, 'running')
  assert.equal(w.ctx.sources.length, 2)
})

test('a key opens a new output when a held pad keeps the one that the system has stopped', async t => {
  const w = padWorklet(t)
  playKeys(w)
  const channel = w.project.addMidiTrack()
  w.project.receive('Wf33', channel)
  w.project.routeAudio(channel, w.project.addAudioTrack())
  w.face.audition.output = stop => w.padOutput(w.project, channel, stop)
  const live = w.liveInput(w.project)
  closePageAfterTest(t, () => { w.input.stop(); live.stop() })
  w.down()
  await settle()
  const [{ ctx: first }] = w.nodes
  await first.suspend()
  live.press(channel, 60, 100, 0)
  await settle()
  assert.equal(live.error, '')
  assert.equal(first.state, 'closed')
  assert.ok(w.nodes[0].closed, 'the pad ends with its output')
  assert.deepEqual(w.faults, [])
  const { context } = w.project.audio
  assert.notEqual(context, first)
  assert.equal(context.state, 'running')
  assert.equal(context.sources.length, 1)
})

test('a key does not end a take on an output that the system has stopped', async t => {
  const w = keyDesk(t), { live, channel } = w
  const take = new AbortController()
  const recorder = await w.openLiveMonitor(w.project, take)
  await recorder.ctx.suspend()
  live.press(channel, 60, 100, 0)
  await settle()
  assert.notEqual(live.error, '')
  assert.equal(take.signal.aborted, false)
  // The page resumes its output when it can. The take goes on there.
  assert.equal(recorder.ctx.state, 'running')
  assert.equal(w.project.audio.context, recorder.ctx)
  recorder.close()
})

test('a pad on a desk that the system has stopped opens a new output', async t => {
  const w = padWorklet(t)
  const channel = w.project.addMidiTrack()
  w.project.routeAudio(channel, w.project.addAudioTrack())
  w.face.audition.output = stop => w.padOutput(w.project, channel, stop)
  closePageAfterTest(t, () => w.input.stop())
  w.down()
  await settle()
  const [first] = w.nodes
  assert.deepEqual(first.messages.map(({ type }) => type), ['down'])
  await first.ctx.suspend()
  w.down('next')
  await settle()
  assert.deepEqual(w.faults, [])
  assert.ok(first.closed)
  assert.equal(first.ctx.state, 'closed')
  assert.equal(w.nodes.length, 2)
  assert.equal(w.nodes[1].ctx.state, 'running')
  assert.deepEqual(w.nodes[1].messages.map(({ type }) => type), ['down'])
})

test('a timed out pad releases its stalled parked output and a fresh hit can start', async t => {
  const w = padWorklet(t)
  const channel = w.project.addMidiTrack()
  w.project.routeAudio(channel, w.project.addAudioTrack())
  w.face.audition.output = stop => w.padOutput(w.project, channel, stop)
  closePageAfterTest(t, () => w.input.stop())
  let expire
  const later = w.context.window.setTimeout
  w.context.window.setTimeout = (fn, ms) => {
    if (ms === 5000) { expire = fn; return 0 }
    return later(fn, ms)
  }
  const resume = Promise.withResolvers()
  w.page.starting = resume.promise
  w.down()
  await settle()
  const first = w.made.at(-1)
  expire()
  await settle()
  assert.equal(first.state, 'closed')
  assert.equal(w.project.audio.state, 'off')
  w.page.starting = undefined
  w.down('retry')
  await settle()
  assert.equal(w.nodes.length, 1, w.faults.join(', '))
  assert.notEqual(w.nodes[0].ctx, first)
  resume.resolve()
  await settle()
  assert.equal(w.nodes.length, 1)
  assert.equal(w.nodes[0].ctx.state, 'running')
})

for (const change of ['mute', 'unplug']) {
  test('a queued key follows a normal ' + change + ' without cancelling Four', async t => {
    const w = world(t)
    const channel = w.project.addMidiTrack()
    w.project.receive('Wf33', channel)
    w.project.routeAudio(channel, w.project.addAudioTrack())
    const take = new AbortController()
    const recorder = await w.openLiveMonitor(w.project, take)
    const live = w.liveInput(w.project)
    closePageAfterTest(t, () => { live.stop(); recorder.close() })
    const render = t.mock.method(recorder.ctx, 'createBuffer')
    live.press(channel, 60, 100, 0)
    if (change === 'mute') w.project.sequence.setChannel(channel, { mute: true })
    else w.project.routeAudio(channel, 'off')
    await settle()
    assert.equal(render.mock.callCount(), 0)
    assert.equal(take.signal.aborted, false)
    assert.equal(recorder.ctx.state, 'running')
  })
}

for (const [name, change] of Object.entries({
  Loop: w => { w.transport.loop = !w.transport.loop },
  tempo: w => { w.project.sequence.clock(w.project.sequence.tempo * 2) },
  'bar count': w => { w.project.sequence.setBars(w.project.sequence.bars * 2) },
})) {
  test('a live take over a paused song goes on when the ' + name + ' changes', async t => {
    const w = world(t)
    await w.transport.play()
    tick(w, 1)
    w.transport.pause()
    const { position } = w.transport, { tempo } = w.project.sequence
    assert.ok(position > 0)
    const take = new AbortController()
    const recorder = await w.openLiveMonitor(w.project, take)
    closePageAfterTest(t, () => recorder.close())
    change(w)
    await settle()
    assert.equal(recorder.ctx.state, 'running')
    assert.equal(w.project.audio.context, recorder.ctx)
    assert.equal(take.signal.aborted, false)
    // The song waits on the same beat.
    assert.ok(Math.abs(w.transport.position * w.project.sequence.tempo - position * tempo) < 1e-6)
  })
}

for (const state of ['stopped', 'paused']) {
  test('a live take over a ' + state + ' song goes on when the position moves, until Play', async t => {
    const w = world(t)
    if (state === 'paused') {
      await w.transport.play()
      tick(w, 1)
      w.transport.pause()
    }
    const take = new AbortController()
    const recorder = await w.openLiveMonitor(w.project, take)
    closePageAfterTest(t, () => recorder.close())
    const frames = t.mock.method(w.project.audio, 'updateScene')
    w.transport.seek(0.3)
    w.transport.cue(6)
    await settle()
    assert.equal(recorder.ctx.state, 'running')
    assert.equal(w.project.audio.context, recorder.ctx)
    assert.equal(take.signal.aborted, false)
    assert.equal(w.transport.place, 6)
    assert.equal(w.transport.describe().state, 'paused')
    // The mixer the take is recorded from follows the lanes to the new place.
    assert.deepEqual(frames.mock.calls.map(call => call.arguments[2]), [0.3, w.transport.position])
    await w.transport.play()
    assert.equal(w.transport.playing, true, w.transport.error)
    assert.equal(w.transport.place, 6)
    assert.equal(recorder.ctx.state, 'closed')
    assert.notEqual(w.project.audio.context, recorder.ctx)
  })
}

test('a parked keyboard failure cancels an active take and leaves the desk available', async t => {
  const w = world(t)
  const channel = w.project.addMidiTrack()
  w.project.receive('Wf33', channel)
  w.project.routeAudio(channel, w.project.addAudioTrack())
  const take = new AbortController()
  const recorder = await w.openLiveMonitor(w.project, take)
  const live = w.liveInput(w.project)
  closePageAfterTest(t, () => { live.stop(); recorder.close() })
  const other = new AbortController()
  const inputs = new Map([[w.project.addAudioTrack(), 1]])
  const separate = await w.openLiveMonitor(w.project, other, { inputs })
  closePageAfterTest(t, () => separate.close())
  const failure = new Script("Error('live buffer unavailable')").runInContext(w.context)
  const failed = t.mock.method(recorder.ctx, 'createBuffer', () => { throw failure })
  live.press(channel, 60, 100, 0)
  await settle()
  assert.equal(failed.mock.callCount(), 1, live.error)
  assert.equal(take.signal.aborted, true)
  assert.match(take.signal.reason, /live buffer unavailable/)
  assert.equal(other.signal.aborted, false)
  assert.equal(recorder.ctx.state, 'running')
})

test('a parked mixer opens its decks again after a broken sample, and gives up the take', async t => {
  const w = keyDesk(t), { live, channel } = w
  let sample = 0, confirm
  w.context.AudioContext.prototype.createAnalyser = function () {
    return { ...this.createGain(), getFloatTimeDomainData: data => data.fill(sample) }
  }
  const later = w.context.window.setTimeout
  // A break counts once it has been read twice, 100 ms apart.
  w.context.window.setTimeout = (run, ms) => {
    if (ms !== 100) return later(run, ms)
    confirm = run
    return 0
  }
  const take = new AbortController()
  const recorder = await w.openLiveMonitor(w.project, take)
  closePageAfterTest(t, () => recorder.close())
  live.press(channel, 60, 100, 0)
  await settle()
  assert.equal(live.voices.size, 1, live.error)

  // Like the real mixer. Without decks there are no inlets, and only a frame opens new ones.
  const { studio } = w.project.audio, inlet = studio.input.bind(studio)
  let decks = true, frames = 0
  t.mock.method(studio, 'input', bus => decks ? inlet(bus) : undefined)
  t.mock.method(studio, 'retire', () => { decks = false })
  t.mock.method(studio, 'updateScene', () => { decks = true; frames++ })
  const poll = () => {
    w.ctx.currentTime += 2
    for (const [run, ms] of [...w.timers]) if (ms === 2000) run()
    confirm?.()
    confirm = undefined
  }
  poll()
  assert.equal(frames, 0)
  sample = NaN
  poll()
  assert.equal(studio.retire.mock.callCount(), 1)
  assert.equal(frames, 1)
  assert.equal(take.signal.reason, 'Invalid sample in the mixer')
  assert.equal(live.voices.size, 0, 'the held key played into the old decks')
  sample = 0
  poll()
  assert.equal(frames, 1, 'once for each break')
  assert.equal(recorder.ctx.state, 'running')
  live.press(channel, 64, 100, 0)
  await settle()
  assert.equal(live.error, '')
  assert.equal(live.voices.size, 1)
})

test('a parked mixer waits for the end of a long reverb, and a minute at most', async t => {
  const w = world(t)
  let level = 0, now = 0, next
  t.mock.method(performance, 'now', () => now)
  Object.assign(w.context.AudioContext.prototype, {
    createChannelSplitter() { return this.createGain() },
    createAnalyser() { return { ...this.createGain(), getFloatTimeDomainData: data => data.fill(level) } },
  })
  const later = w.context.window.setTimeout
  w.context.window.setTimeout = (run, ms) => {
    if (ms < 300) return later(run, ms)
    next = run
    return 0
  }
  const live = w.liveInput(w.project)
  closePageAfterTest(t, () => live.stop())
  const silent = async () => {
    const monitor = await w.openLiveMonitor(w.project)
    const { ctx } = monitor
    w.project.audio.studio.masterTap = () => ({ node: ctx.createGain(), close() {} })
    live.keep(monitor)
    return ctx
  }
  /** Seconds from the end of the usual hold to the closed mixer, after a tail of this length.
   * At speed 0 the clock of the device stands still. */
  const closes = async (tail, speed = 1) => {
    const ctx = await silent()
    for (let step = 0; step < 300; step++) {
      now = step * 300
      ctx.currentTime = speed * step * 0.3
      level = step * 0.3 < tail ? 0.001 : 0
      next()
      if (ctx.state === 'closed') return now / 1000
    }
    assert.fail('the mixer stayed open')
  }
  const near = async (tail, earliest) => {
    const seconds = await closes(tail)
    assert.ok(seconds >= earliest - 1e-6 && seconds < earliest + 0.7, tail + ' s closed after ' + seconds)
  }
  // Silence has to outlast the longest echo, 6 s, by a second.
  await near(0, 7)
  await near(20, 26.8)
  await near(Infinity, 60)
  // The clock of a faulty device stands still. The minute goes by the page.
  assert.equal(await closes(0, 0), 60)
  // BLKH0LE can hold a sound back for another 16 s.
  w.addStripDevice(w.project, 'Master', 'strip:BLKH0LE')
  const hole = w.stripDevices(w.project, 'Master').find(d => d.entry.key === 'strip:BLKH0LE')
  hole.settings.write({ audioHoleMix: 50, audioHolePre: 16000 })
  await near(0, 23)

  // All notes off does not wait.
  const ctx = await silent()
  level = 0.001
  next()
  assert.equal(ctx.state, 'running')
  live.stop()
  assert.equal(ctx.state, 'closed')

  // A device that refuses to listen is closed as well, and the page gets to know why.
  const deaf = await silent()
  let taps = 0
  w.project.audio.studio.masterTap = () => { taps++; return { node: deaf.createGain(), close() { taps-- } } }
  deaf.createAnalyser = () => { throw Error('no analyser') }
  assert.throws(() => next(), /no analyser/)
  assert.equal(deaf.state, 'closed')
  assert.equal(taps, 0, 'no tap stays on the mixer')
})

test('a complete take outlives a later keyboard failure, but not one that came first', async t => {
  const w = world(t)
  const first = new AbortController(), second = new AbortController()
  const done = await w.openLiveMonitor(w.project, first)
  const open = await w.openLiveMonitor(w.project, second)
  closePageAfterTest(t, () => { done.close(); open.close() })
  done.captured()
  w.failLiveTakes(w.project, done.ctx, 'key failed')
  assert.equal(first.signal.aborted, false)
  assert.equal(second.signal.aborted, true)
  open.captured()
  assert.equal(second.signal.reason, 'key failed')
  assert.equal(done.ctx.state, 'running')
})

test('a parked pad processor fault cancels the live take without retiring the other keys', async t => {
  const w = padWorklet(t)
  const channel = w.project.addMidiTrack()
  w.project.routeAudio(channel, w.project.addAudioTrack())
  const take = new AbortController()
  const recorder = await w.openLiveMonitor(w.project, take)
  const keys = await w.openLiveMonitor(w.project)
  const ctx = keys.ctx
  closePageAfterTest(t, () => { w.input.stop(); recorder.close(); keys.close() })
  w.face.audition.output = stop => w.padOutput(w.project, channel, stop)
  w.down()
  await settle()
  assert.equal(w.nodes.length, 1, w.faults.join(', '))
  assert.equal(take.signal.aborted, false)
  const separate = w.project.addAudioTrack()
  const group = w.project.addAudioTrack()
  w.project.routeStrip(w.project.destination(channel), group)
  const controllers = [separate, group, 'Master'].map(bus => ({
    inputs: new Map([[bus, 1]]), take: new AbortController(),
  }))
  for (const { take, inputs } of controllers) {
    const monitor = await w.openLiveMonitor(w.project, take, { inputs })
    closePageAfterTest(t, () => monitor.close())
  }
  const stale = w.nodes[0].onprocessorerror
  stale()
  assert.equal(take.signal.aborted, true)
  assert.match(take.signal.reason, /Drumwelt.*pad processor stopped/)
  assert.deepEqual(controllers.map(({ take }) => take.signal.aborted), [false, true, true])
  recorder.close()
  assert.equal(ctx.state, 'running')
  const retry = new AbortController()
  const another = await w.openLiveMonitor(w.project, retry)
  stale()
  assert.equal(retry.signal.aborted, false)
  another.close()
})

/** A song with an effect on a strip of its own. Keys play another strip. */
function recorderStrip(t, id, patch) {
  const w = world(t), { project, transport } = w
  const strip = project.addAudioTrack()
  w.addStripDevice(project, strip, 'constellation:' + id)
  const documents = new w.MusicDocuments(project, transport)
  const change = values => {
    const slot = project.constellation[id]
    project.setConstellation({ [id]: { ...slot, patch: { ...slot.patch, ...values } } })
  }
  change(patch)
  return {
    ...w, change,
    /** What a save would store now: the first sample of each recording. */
    saved: () => [...documents.sounds?.values() ?? []].map(({ parts }) => parts[0][0]),
    /** The effect on the output that is open now, as the mixer builds it there. */
    mount() {
      const { ctx } = w
      let script
      const node = () => ({ ...ctx.createGain(), delayTime: { value: 0 } })
      ctx.createDelay = node
      ctx.createScriptProcessor = () => script = node()
      const insert = project.inserts.order[strip][0].create(ctx.createGain())
      insert.update(true)
      let now = ctx.currentTime
      return {
        ...insert,
        /** Play this many seconds with this level coming in. The peak of what goes out. */
        run(seconds, level) {
          const block = new Float32Array(512).fill(level)
          let peak = 0
          for (const end = now + seconds; now < end; now += 512 / 48000) {
            ctx.currentTime = now
            for (const [timer, ms] of [...w.timers]) if (ms === 16) timer()
            const out = [new Float32Array(512), new Float32Array(512)]
            script.onaudioprocess({
              playbackTime: now + 512 / 48000,
              inputBuffer: { length: 512, getChannelData: () => block },
              outputBuffer: { getChannelData: side => out[side] },
            })
            peak = Math.max(peak, ...out[0].map(Math.abs))
          }
          return peak
        },
      }
    },
  }
}
/** Record this level while the song plays, and stop. */
async function recordSong(w, seconds, level) {
  await w.transport.play()
  assert.equal(w.transport.error, '')
  const effect = w.mount()
  effect.run(seconds, level)
  w.transport.stop()
  effect.close()
}

test('a live desk leaves the take of an armed reel alone', async t => {
  // One reel at its usual length of four steps. At 120 BPM it starts over every half second.
  const reel = { record1: 1, record2: 0, record3: 0, slot: 0, clock: 0, delay1: 0 }
  const w = recorderStrip(t, 'threeweirs', reel)
  await recordSong(w, 1.2, .25)
  assert.deepEqual(w.saved(), [.25])
  const take = () => w.rememberReels(w.project.scene).reels[0].take
  const kept = take()

  // Somebody plays another strip, and nothing comes in here.
  let keys = await w.openLiveMonitor(w.project), effect = w.mount()
  assert.equal(effect.run(1.2, 0), 0)
  const status = () => w.tapePanel(w.project.constellation.threeweirs.patch).readings[0]
  assert.equal(status().recording, undefined, 'It waits for the song')
  keys.close()
  effect.close()
  assert.equal(take(), kept, 'after the last note')

  // Also not if something does come in. Out of Record the reel turns with its take.
  keys = await w.openLiveMonitor(w.project)
  effect = w.mount()
  effect.run(1.2, -.5)
  w.change({ record1: 0 })
  effect.update(true)
  assert.ok(effect.run(.2, 0) > .01)
  assert.equal(take(), kept, 'after Disarm')
  assert.equal(status().recording, false)
  w.change({ record1: 1 })
  effect.update(true)
  effect.run(1.2, 0)

  // Play takes the output from the keys. The song then records as always.
  await w.transport.play()
  effect.close()
  assert.equal(take(), kept, 'after Play')
  keys.close()
  effect = w.mount()
  effect.run(1.2, .125)
  w.transport.stop()
  effect.close()
  assert.deepEqual(w.saved(), [.125])
})

test('a live desk plays the tape set of a song without giving up a newer take', async t => {
  const w = recorderStrip(t, 'threeweirs', { record1: 1, record2: 0, record3: 0, slot: 0, clock: 0, delay1: 0 })
  await recordSong(w, 1.2, .25)
  w.change({ slot: 1 })
  // The library of this page answers by hand. It checks for arrays of its own page.
  const PageArray = new Script('Float32Array').runInContext(w.context)
  const answer = async () => {
    const side = new PageArray(4800).fill(.5)
    const store = { get: () => ({ result: Array(3).fill({ rate: 48000, left: side, right: side }) }) }
    const tx = { objectStore: () => store }
    await settle()
    w.page.read.result = { transaction: () => tx, close() {} }
    w.page.read.onsuccess()
    tx.oncomplete()
    await settle()
  }
  const keys = await w.openLiveMonitor(w.project), effect = w.mount()
  await answer()
  assert.ok(effect.run(.2, 0) > .01)
  assert.deepEqual(w.saved(), [.25])
  // Load asks for it.
  w.tapePanel(w.project.constellation.threeweirs.patch).load()
  await answer()
  assert.deepEqual(w.saved(), [.5, .5, .5])
  keys.close()
  effect.close()
})

test('a live desk pins no silent page on a frozen Riffle', async t => {
  const w = recorderStrip(t, 'rifflelive', { lock: 1 })
  // The page is one bar. Another tempo asks for a new one.
  await recordSong(w, 4.5, .25)
  assert.deepEqual(w.saved(), [.25])
  w.project.sequence.clock(130)
  const keys = await w.openLiveMonitor(w.project), effect = w.mount()
  effect.run(4.5, 0)
  keys.close()
  effect.close()
  assert.deepEqual(w.saved(), [.25])
  await recordSong(w, 4.5, .125)
  assert.deepEqual(w.saved(), [.125])
})

test('a parked speaker refusal releases a held monitor even with other listeners', async t => {
  const w = world(t)
  const monitor = await w.openLiveMonitor(w.project)
  const { ctx } = monitor
  const calls = []
  const off = w.onSpeakerFailure(ctx, () => calls.push('removed'))
  const release = w.onSpeakerFailure(ctx, () => calls.push('shared'))
  off()
  w.page.missing.add(headphones.id)
  w.chooseSpeaker(ctx, headphones.id)
  await settle()
  assert.deepEqual(calls, ['shared'])
  assert.equal(ctx.state, 'closed')
  assert.equal(w.project.audio.state, 'off')
  release()
  monitor.close()
})

test('a parked desk rechecks the selected speaker after EQ preparation', async t => {
  const w = world(t)
  const switchTo = Promise.withResolvers()
  const frame = w.project.playbackFrame.bind(w.project)
  t.mock.method(w.project, 'playbackFrame', (...args) => {
    w.page.gate = switchTo.promise
    w.chooseSpeaker(w.project.audio.context, headphones.id)
    return frame(...args)
  }, { times: 1 })
  let ready = false
  const opening = w.openLiveMonitor(w.project).then(monitor => {
    ready = true
    return monitor
  })
  await settle()
  assert.equal(ready, false)
  switchTo.resolve()
  const monitor = await opening
  assert.equal(monitor.ctx.sinkId, headphones.id)
  monitor.close()
})

test('a parked desk waits for a limiter that was switched on while the speaker changed', async t => {
  const w = world(t), asked = slowLimiter(w), switchTo = Promise.withResolvers()
  const frame = w.project.playbackFrame.bind(w.project)
  // The speaker changes while the EQ prepares, so the desk waits for it last.
  t.mock.method(w.project, 'playbackFrame', (...args) => {
    w.page.gate = switchTo.promise
    w.chooseSpeaker(w.project.audio.context, headphones.id)
    return frame(...args)
  }, { times: 1 })
  let ready = false
  const opening = w.openLiveMonitor(w.project).then(monitor => {
    ready = true
    return monitor
  })
  await settle()
  assert.deepEqual([asked.length, ready], [0, false])
  w.project.tune({ audioLimiterBypass: 0 })
  switchTo.resolve()
  await asked.reach(1)
  assert.equal(ready, false)
  asked[0].resolve()
  const monitor = await opening
  assert.equal(monitor.ctx.sinkId, headphones.id)
  monitor.close()
})

test('a parked desk opens once its limiter has loaded, or names the limiter', async t => {
  const w = world(t), asked = slowLimiter(w)
  w.project.tune({ audioLimiterBypass: 0 })
  let ready = false
  const opening = w.openLiveMonitor(w.project).then(monitor => {
    ready = true
    return monitor
  })
  await asked.reach(1)
  assert.equal(ready, false)
  asked[0].resolve()
  const monitor = await opening
  monitor.close()
  const refused = assert.rejects(w.openLiveMonitor(w.project), /Limiter is unavailable on Master/)
  await asked.reach(2)
  asked[1].reject(Error('refused'))
  await refused
  assert.equal(w.project.audio.state, 'off')
})

test('WF-33 rechecks the selected speaker after its module loads', async t => {
  const w = world(t), keys = new w.Wf33Keys(w.project)
  keys.setTarget('preview')
  closePageAfterTest(t, () => keys.stop())
  const load = Promise.withResolvers(), switchTo = Promise.withResolvers()
  const outputs = []
  w.page.worklet = { addModule: () => load.promise }
  w.context.AudioWorkletNode = class {
    constructor(ctx) { this.ctx = ctx }
    port = { postMessage() {}, close() {} }
    connect() { outputs.push(this.ctx.sinkId) }
    disconnect() {}
  }
  keys.press('note:60', 100)
  await settle()
  w.page.gate = switchTo.promise
  w.musicOutput.set({ speaker: headphones })
  load.resolve()
  await settle()
  assert.deepEqual(outputs, [])
  switchTo.resolve()
  await settle()
  assert.deepEqual(outputs, [headphones.id])
})

test('pad worklet plays through the selected speaker and preserves gestures made during startup', async t => {
  // Use one clock for gestures and deadlines. The audio thread has no
  // processor to acknowledge while the module is still loading.
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const w = padWorklet(t)
  let now = 1000, load, switchTo
  t.mock.method(performance, 'now', () => now)
  const advance = ms => {
    now += ms
    t.mock.timers.tick(ms)
  }
  w.page.worklet.addModule = () => new Promise(resolve => { load = resolve })
  w.down()
  const ctx = w.made.at(-1)
  await settle()
  advance(40)
  w.input.up('pad')
  advance(20)
  w.down()
  w.input.warp(0, { warp: 1 }, 123)
  w.input.warp(0, { warp: 2 }, 123)
  // The user can pick a new speaker while the module loads.
  w.page.gate = new Promise(resolve => { switchTo = resolve })
  w.musicOutput.set({ speaker: headphones })
  load()
  await settle()
  assert.equal(ctx.sources.length, 0)
  assert.ok(w.nodes.every(node => node.messages.length === 0))
  ctx.currentTime = 2
  switchTo()
  await settle()
  const [node] = w.nodes
  assert.equal(node.name, 'music-pad')
  assert.equal(node.output, ctx.destination)
  assert.equal(node.options.processorOptions.root, 442)
  assert.equal(node.options.processorOptions.gain, 0.5)
  assert.deepEqual(node.options.outputChannelCount, [2])
  assert.equal(node.ctx.sinkId, 'headphones')
  assert.equal(ctx.sources.length, 0, 'the block queue is inactive')
  const [first, release, second, warp] = node.messages
  assert.deepEqual(node.messages.map(m => m.type), ['down', 'up', 'down', 'warp'])
  assert.deepEqual(node.messages.map(m => m.rev), [1, 2, 3, 4])
  assert.equal(first.key, release.key)
  assert.notEqual(first.key, second.key)
  assert.equal(first.scheduled, true)
  assert.equal(first.tempo, 123)
  assert.equal(first.at, 2)
  assert.equal(release.at, 2.04)
  assert.equal(second.at, 2.06)
  assert.equal(warp.settings.warp, 2)
  w.input.warp(0, { warp: 2 }, 123)
  assert.equal(node.messages.length, 4, 'repainting the same control sends nothing')
  w.input.warp(0, { warp: 3 }, 124)
  assert.equal(node.messages.at(-1).tempo, 124)
  assert.equal(w.padSettings(first.patch, 0).level, w.face.patch['p0.level'])
  assert.equal(first.patch['p1.level'], undefined)
  assert.equal(first.sounds.length, 1)
  assert.ok(first.sounds[0][1].left.length > 0)
  assert.equal(second.sounds.length, 0, 'the recording is already present')
  assert.deepEqual(w.lights, [])
  node.emit({ type: 'light', rev: first.rev, key: first.key, pad: 0, slice: 3, turn: 1 })
  node.emit({ type: 'ack', rev: first.rev, key: first.key })
  assert.deepEqual(w.lights, [['pad', 0, 3]])
  advance(100)
  ctx.currentTime = 2.1
  w.input.up('pad')
  assert.equal(node.messages.at(-1).at, 2.16, 'a delayed strike keeps the duration of its hold')
  w.down('live')
  assert.equal(node.messages.at(-1).scheduled, false)
  assert.equal(node.messages.at(-1).at, 2.1)
  w.input.up('live')
  assert.equal(node.messages.at(-1).at, 2.1)
  w.events.dispatchEvent(new Event('stop-preview'))
  assert.equal(node.messages.at(-1).type, 'stop')
  assert.equal(node.closed, true)
  assert.equal(node.output, undefined)
  assert.equal(ctx.state, 'closed')
})

test('a live pad sends a gated layer only when it first opens', async t => {
  const w = padWorklet(t)
  const patch = w.face.patch
  Object.assign(patch, { note0: 62, note4: 62, 'p0.sensitivity': 1, 'p4.sensitivity': 101 })
  w.down()
  await settle()
  const [node] = w.nodes
  const pads = () => node.messages.at(-1).sounds.map(([pad]) => pad)
  assert.deepEqual(pads(), [0])
  assert.equal(node.messages.at(-1).patch['p4.sensitivity'], 101)
  patch['p4.sensitivity'] = 100
  w.down('second')
  assert.deepEqual(pads(), [4])
  w.down('third')
  assert.deepEqual(pads(), [])
  w.input.stop()
})

test('compact pad messages reconstruct remapped layers, hats and edits without stale defaults', async t => {
  const w = padWorklet(t)
  const patch = w.face.patch
  Object.assign(patch, { note0: 62, note4: 62, 'p0.level': 53, 'p4.pan': -17, 'p4.warpAnchor': 61.7 })
  w.down()
  await settle()
  const [node] = w.nodes
  const first = node.messages[0]
  assert.deepEqual(first.sounds.map(([pad]) => pad), [0, 4])
  assert.ok(Object.keys(first.patch).length < 16)
  assert.equal(first.patch['p4.group'], 1, 'hat choke is a real override')
  for (const pad of [0, 4]) assert.deepEqual(w.padSettings(first.patch, pad), w.padSettings(patch, pad))
  patch['p0.level'] = 100
  patch['p4.group'] = 0
  w.down('next')
  const next = node.messages.at(-1)
  assert.equal(next.patch['p0.level'], undefined)
  assert.equal(next.patch['p4.group'], undefined)
  assert.equal(next.sounds.length, 0)
  for (const pad of [0, 4]) assert.deepEqual(w.padSettings(next.patch, pad), w.padSettings(patch, pad))
  const settings = w.padSettings(patch, 4)
  w.input.warp(4, settings, 123)
  const warp = node.messages.at(-1)
  assert.equal(warp.settings.warpAnchor, 61.7)
  assert.equal(warp.settings.grainMs, settings.grainMs)
  assert.ok(Object.keys(warp.settings).every(key => key === 'grainMs' || key.startsWith('warp')))
  settings.level = 9
  w.input.warp(4, settings, 123)
  assert.equal(node.messages.at(-1), warp, 'a non-Warp redraw sends nothing')
  settings.warpAnchor = 52
  w.input.warp(4, settings, 123)
  assert.equal(node.messages.at(-1).settings.warpAnchor, 52, 'the earlier snapshot is independent')
  w.input.warp(4, { warp: settings.warp }, 123)
  assert.equal(node.messages.at(-1).settings.warpAnchor, undefined, 'omitted controls reset')
  w.input.stop()
})

test('pad worklet ignores stale idle and light messages and carries the slice across outputs', async t => {
  const w = padWorklet(t), timers = []
  const timer = w.context.window.setTimeout
  w.context.window.setTimeout = (fn, ms) => ms === 1000 ? timers.push(fn) : timer(fn, ms)
  w.down()
  await settle()
  const [first] = w.nodes
  const notify = first.port.onmessage
  first.emit({ type: 'light', rev: 1, pad: 0, slice: 0, turn: 1 })
  first.emit({ type: 'idle', rev: 1 })
  w.input.up('pad')
  assert.equal(first.messages.at(-1).type, 'up', 'a finished one-shot still gives its key back')
  w.down('next')
  first.emit({ type: 'idle', rev: 1 })
  assert.equal(timers.length, 1)
  timers[0]()
  assert.equal(first.ctx.state, 'running')
  const rev = first.messages.at(-1).rev
  first.emit({ type: 'light', rev, pad: 0, slice: 1, turn: 2 })
  first.emit({ type: 'idle', rev })
  timers[1]()
  assert.equal(first.ctx.state, 'closed')
  w.down('after')
  await settle()
  const second = w.nodes[1]
  assert.equal(second.options.processorOptions.turns[0], 2)
  assert.equal(second.messages[0].sounds.length, 1)
  notify({ data: { type: 'light', rev, pad: 0, slice: 7, turn: 3 } })
  assert.deepEqual(w.lights, [['pad', 0, 0], ['next', 0, 1]])
  second.onprocessorerror()
  assert.equal(second.ctx.state, 'closed')
  assert.match(w.faults[0], /Drumwelt.*processor stopped/)
  w.down('retry')
  await settle()
  assert.equal(w.nodes[2].options.processorOptions.turns[0], 2)
  assert.deepEqual(w.nodes[2].messages.map(m => m.type), ['down'])
  assert.equal(w.made.at(-1).sources.length, 0)
  w.input.stop()
})

test('pad worklet startup failure reports once and a cancelled load cannot play later', async t => {
  const w = padWorklet(t)
  let load
  w.page.worklet.addModule = () => new Promise(resolve => { load = resolve })
  w.down('stale')
  w.input.stop()
  w.page.worklet.addModule = async () => { throw Error('module unavailable') }
  w.down('retry')
  w.input.up('retry')
  load()
  await settle()
  assert.equal(w.nodes.length, 0)
  assert.deepEqual(w.lights, [])
  assert.equal(w.made.at(-1).sources.length, 0)
  assert.equal(w.made.at(-1).state, 'closed')
  assert.equal(w.faults.length, 1)
  assert.match(w.faults[0], /Drumwelt.*module load failed/)
  w.input.stop()
})

test('pad worklet timeout discards the strike and ignores a late module', async t => {
  const w = padWorklet(t)
  let load, expire
  const timer = w.context.window.setTimeout
  w.context.window.setTimeout = (fn, ms) => {
    if (ms === 5000) { expire = fn; return 0 }
    return timer(fn, ms)
  }
  w.page.worklet.addModule = () => new Promise(resolve => { load = resolve })
  w.down()
  w.input.up('pad')
  await settle()
  expire()
  await settle()
  assert.equal(w.made.at(-1).state, 'closed')
  assert.equal(w.made.at(-1).sources.length, 0)
  assert.match(w.faults[0], /Drumwelt.*timed out/)
  load()
  await settle()
  assert.deepEqual(w.lights, [])
  assert.equal(w.nodes.length, 0)
  w.input.stop()
})

test('a cold pad module may take longer than the reply deadline without losing a tap', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const w = padWorklet(t)
  let load, now = 1000
  t.mock.method(performance, 'now', () => now)
  w.page.worklet.addModule = () => new Promise(resolve => { load = resolve })
  w.down()
  await settle()
  now += 40
  t.mock.timers.tick(40)
  w.input.up('pad')
  now += 250
  t.mock.timers.tick(250)
  await settle()
  assert.deepEqual(w.faults, [])
  assert.equal(w.nodes.length, 0)
  load()
  await settle()
  assert.equal(w.nodes.length, 1)
  const [node] = w.nodes
  assert.deepEqual(node.messages.map(message => message.type), ['down', 'up'])
  assert.equal(Math.round((node.messages[1].at - node.messages[0].at) * node.ctx.sampleRate), 1920)
  assert.equal(node.ctx.sources.length, 0)
  w.input.stop()
})

test('a pad processor whose answer waits behind a busy page plays the tap and leaves the take alone', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const w = padWorklet(t)
  const channel = w.project.addMidiTrack()
  w.project.routeAudio(channel, w.project.addAudioTrack())
  w.face.audition.output = stop => w.padOutput(w.project, channel, stop)
  const take = new AbortController()
  const recorder = await w.openLiveMonitor(w.project, take)
  closePageAfterTest(t, () => { w.input.stop(); recorder.close() })
  w.page.silent = true
  w.down()
  await settle()
  t.mock.timers.tick(900)
  await settle()
  const [node] = w.nodes
  node.emit({ type: 'ready' })
  await settle()
  assert.deepEqual(w.faults, [])
  assert.equal(take.signal.aborted, false)
  assert.deepEqual(node.messages.map(({ type }) => type), ['down'])
})

test('a pad and a key that come while Play opens the mixer end without a fault', async t => {
  const w = padWorklet(t)
  const channel = w.project.addMidiTrack()
  w.project.receive('Wf33', channel)
  w.project.routeAudio(channel, w.project.addAudioTrack())
  w.face.audition.output = stop => w.padOutput(w.project, channel, stop)
  const live = w.liveInput(w.project)
  closePageAfterTest(t, () => { w.input.stop(); live.stop() })
  const play = async () => {
    w.down()
    live.press(channel, 60, 100, 0)
    await settle()
    w.input.up('pad')
    assert.deepEqual(w.faults, [])
    assert.equal(live.error, '')
    assert.equal(w.nodes.length, 0)
  }
  const resume = Promise.withResolvers()
  w.page.starting = resume.promise
  // Play begins with this, and the strips of the song come later.
  const opening = w.project.audio.resume()
  assert.equal(w.project.audio.state, 'starting')
  await play()
  resume.resolve()
  await opening
  w.project.audio.input = () => undefined
  await play()
  delete w.project.audio.input
  w.down('next')
  await settle()
  assert.deepEqual(w.faults, [])
  assert.deepEqual(w.nodes.map(({ messages }) => messages.length), [1], 'the next tap plays')
})

test('a pad that gives up on a slow desk leaves the take that waits for it alone', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const w = padWorklet(t)
  const channel = w.project.addMidiTrack()
  w.project.routeAudio(channel, w.project.addAudioTrack())
  w.face.audition.output = stop => w.padOutput(w.project, channel, stop)
  const resume = Promise.withResolvers()
  w.page.starting = resume.promise
  const take = new AbortController()
  const recording = w.openLiveMonitor(w.project, take)
  closePageAfterTest(t, () => w.input.stop())
  w.down()
  await settle()
  t.mock.timers.tick(5000)
  await settle()
  assert.match(w.faults[0], /Drumwelt.*timed out/)
  assert.equal(take.signal.aborted, false)
  resume.resolve()
  const recorder = await recording
  assert.equal(recorder.ctx.state, 'running')
  recorder.close()
})

test('a loaded pad processor must answer within the five seconds of its tap', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const w = padWorklet(t)
  w.page.silent = true
  w.down()
  await settle()
  const [node] = w.nodes
  assert.ok(node)
  t.mock.timers.tick(4999)
  await settle()
  assert.deepEqual(w.faults, [])
  t.mock.timers.tick(1)
  await settle()
  assert.equal(w.faults.length, 1)
  assert.match(w.faults[0], /Drumwelt.*startup timed out/)
  assert.equal(node.closed, true)
  assert.equal(node.output, undefined)
  assert.equal(node.ctx.sources.length, 0)
  node.emit({ type: 'ready' })
  await settle()
  assert.deepEqual(w.lights, [])
  assert.ok(!node.messages.some(message => message.type === 'down'))
})

test('pad worklet constructor error retires the press and disconnects the node', async t => {
  const w = padWorklet(t)
  w.page.fault = true
  w.down()
  await settle()
  const [node] = w.nodes
  assert.equal(node.closed, true)
  assert.equal(node.output, undefined)
  assert.deepEqual(w.lights, [])
  assert.match(w.faults[0], /Drumwelt.*startup failed/)
  assert.equal(node.ctx.sources.length, 0)
  w.input.stop()
})

test('pad worklet reports a failed Warp search, discards stale messages and retries only on demand', async t => {
  const w = padWorklet(t)
  w.down()
  await settle()
  const [first] = w.nodes
  const stale = first.port.onmessage
  first.emit({ type: 'error', message: 'Warp · WebAssembly SIMD search failed' })
  await settle()
  assert.equal(w.nodes.length, 1)
  assert.equal(first.ctx.state, 'closed')
  assert.equal(first.ctx.sources.length, 0)
  assert.match(w.faults[0], /Drumwelt.*Warp.*SIMD search failed/)
  w.down('next')
  await settle()
  stale({ data: { type: 'error', message: 'old fault' } })
  assert.equal(w.faults.length, 1)
  const next = w.nodes[1]
  assert.equal(next.ctx.state, 'running')
  assert.deepEqual(next.messages.map(m => m.type), ['down'])
  next.port.postMessage = () => { throw new DOMException('rejected', 'DataCloneError') }
  w.input.up('next')
  assert.equal(next.ctx.state, 'closed')
  assert.equal(next.closed, true)
  assert.match(w.faults[1], /Drumwelt.*command failed/)
  w.input.stop()
})

test('Drumwelt refuses a missing pad processor or AudioWorklet, packaged or in the desk of another host', async t => {
  const w = padWorklet(t)
  w.context.AudioWorkletNode = undefined
  w.down()
  assert.match(w.faults[0], /Drumwelt.*AudioWorklet/)
  for (const packaged of [true, false]) {
    w.context.document.getElementById = id => packaged && id === 'waterfallmusic' ? {} : null
    w.down()
    await settle()
    assert.match(w.faults.at(-1), /Drumwelt.*script missing/)
  }
  assert.equal(w.faults.length, 3)
  assert.equal(w.nodes.length, 0)
  assert.deepEqual(w.lights, [])
  assert.ok(w.made.every(ctx => ctx.state === 'closed' && !ctx.sources.length))
  w.input.stop()
})

test('a failed pad refill retires that preview and cannot affect the next press', async t => {
  const w = world(t), faults = []
  closePageAfterTest(t, w.onAudioKernelFailure(error => faults.push(error.message)))
  const patch = { preset: 0, 'p0.play': 2, 'p0.warp': 2, 'p0.warpBeats': 1 }
  const face = { patch, tempo: 120, audition: { events: new EventTarget(), root: 440 } }
  const input = new w.PadInput()
  const down = key => input.down(face, w.padNote(patch, 0), 127, key, () => {})
  down('first')
  await settle()
  const ctx = w.made.at(-1)
  const [first, late] = ctx.sources
  ctx.createBuffer = () => { throw Error('injected buffer failure') }
  ctx.currentTime = ctx.sources.at(-1).when
  first.onended()
  assert.equal(ctx.state, 'closed')
  assert.match(faults[0], /Drumwelt.*preview render failed/)
  down('retry')
  await settle()
  late.onended()
  assert.equal(faults.length, 1)
  assert.equal(w.made.at(-1).state, 'running')
  assert.ok(w.made.at(-1).sources.length > 0)
  input.stop()
})

test('a slow second render cannot split the first pad hit, and hard pans have headroom', async t => {
  const w = world(t)
  const dials = Object.fromEntries(w.pads.dials.map(({ key, value }) => [key, value]))
  const patch = { ...dials, ...w.pads.presets[0].patch, 'p0.pan': -100 }
  const face = { patch, tempo: 120, channel: 1, audition: { events: new EventTarget(), root: 440 } }
  const input = new w.PadInput()
  w.musicOutput.set({ speaker: headphones })
  let open
  w.page.gate = new Promise(done => { open = done })
  input.down(face, w.padNote(patch, 0), 127, 'kick', () => {})
  const ctx = w.made.at(-1)
  const create = ctx.createBuffer.bind(ctx)
  ctx.createBuffer = (...args) => {
    if (ctx.sources.length === 1) ctx.currentTime += 0.013
    return create(...args)
  }
  open()
  await settle()
  assert.ok(ctx.sources.length > 1)
  assert.equal(ctx.sources[0].when, 0.013)
  let peak = 0, next = ctx.sources[0].when
  for (const { buffer, when } of ctx.sources) {
    assert.equal(when, next)
    next += buffer.duration
    for (const x of buffer.getChannelData(0)) peak = Math.max(peak, Math.abs(x))
  }
  assert.ok(peak > 0.8 && peak < 0.95, 'dry preview should stay below the limiter knee')
  input.stop()
})

test('pad previews stay contiguous through busy frames and batched callbacks', async t => {
  const w = world(t)
  const dials = Object.fromEntries(w.pads.dials.map(({ key, value }) => [key, value]))
  const patch = { ...dials, ...w.pads.presets[0].patch, 'p1.play': 2, 'p1.sensitivity': 1 }
  const face = { patch, tempo: 120, channel: 1, audition: { events: new EventTarget(), root: 440 } }
  for (const rate of w.sampleRates) for (const size of w.bufferSizes) {
    w.musicOutput.set({ rate, buffer: size })
    const input = new w.PadInput()
    input.down(face, w.padNote(patch, 1), 100, 'held', () => {})
    await settle()
    const ctx = w.made.at(-1)
    assert.equal(ctx.sampleRate, rate)
    const frames = Math.round(rate * 0.008)
    assert.equal(ctx.sources[0].buffer.length, frames)
    assert.equal(ctx.sources[0].when, 0, 'no startup delay')
    assert.ok(ctx.sources.length * frames <= Math.max(size, .09 * rate) + 2 * frames, 'bounded queue')
    // A callback waits through a 43 ms paint as the audio clock advances
    // in complete batches. Also check regular delivery after each stall.
    const delayed = 1 + Math.floor(.043 * rate / size)
    let next = 0
    for (let i = 1; i <= 6; i++) {
      ctx.currentTime += (i % 2 ? delayed : 1) * size / rate
      while (next < ctx.sources.length) {
        const { buffer, when, onended } = ctx.sources[next]
        if (when + buffer.duration > ctx.currentTime) break
        next++
        onended()
      }
      const block = ctx.sources[next]
      assert.ok(block && block.when <= ctx.currentTime, 'no gap at ' + rate + ' Hz, ' + size + ' frames')
      assert.equal(Math.round(block.when * rate), next * block.buffer.length)
    }
    input.stop()
  }
})

test('repeated pad taps during a two-marker Warp edit survive paints out of phase with the audio clock', async t => {
  const w = world(t)
  const rate = 44100, size = 1024
  w.musicOutput.set({ rate, buffer: size })
  const patch = { preset: 0, 'p0.play': 2, 'p0.chop': 4, 'p0.voices': 8, 'p0.warp': 2, 'p0.warpBeats': 1,
    'p0.warpStyle': 2, 'p0.warpAnchor': 50, 'p0.warpTarget': 50, 'p0.crush': 60, 'p0.holdFrames': 4 }
  const face = { patch, tempo: 120, channel: 1, audition: { events: new EventTarget(), root: 440 } }
  const note = w.padNote(patch, 0), input = new w.PadInput()
  let hits = 0, edit = 0, next = 0
  const press = key => input.down(face, note, 127, key, () => hits++)
  press('held')
  await settle()
  const ctx = w.made.at(-1)
  for (let i = 1; i * size < rate * .58; i++) {
    ctx.currentTime = i * size / rate
    while (edit < 25 && edit / 60 <= ctx.currentTime) {
      const distance = 40 * edit++ / 24
      face.patch = { ...patch, 'p0.warpAnchor': 50 - distance, 'p0.warpTarget': 50 + distance }
      input.warp(0, w.padSettings(face.patch, 0), 120)
    }
    if (hits < 6 && ctx.currentTime >= (hits - 1) * .095) {
      press('tap')
      input.up('tap')
    }
    // A 35 ms paint can cover two successive callbacks at this rate.
    if (ctx.currentTime % .1 < .035) continue
    while (next < ctx.sources.length) {
      const { when, buffer, onended } = ctx.sources[next]
      if (when + buffer.duration > ctx.currentTime + 1e-9) break
      next++
      onended()
    }
  }
  assert.equal(hits, 6)
  assert.equal(edit, 25)
  let end = 0
  for (const { when, buffer } of ctx.sources) {
    assert.equal(when, end, 'no missing samples between consecutive blocks')
    end += buffer.duration
  }
  assert.ok(end >= ctx.currentTime)
  input.stop()
})

for (const device of ['pads', 'keys']) test('a slow second refill cannot delay a ready block on ' + device, async t => {
  const w = world(t)
  const dials = Object.fromEntries(w.pads.dials.map(({ key, value }) => [key, value]))
  const patch = { ...dials, ...w.pads.presets[0].patch, 'p1.play': 2, 'p1.sensitivity': 1 }
  const face = { patch, tempo: 120, channel: 1, audition: { events: new EventTarget(), root: 440 } }
  for (const rate of [44100, 48000, 96000]) {
    w.musicOutput.set({ rate, buffer: 128 })
    const input = device === 'pads' ? new w.PadInput() : new w.Wf33Keys(w.project)
    if (device === 'keys') input.setTarget('preview')
    if (device === 'pads') input.down(face, w.padNote(patch, 1), 100, 'held', () => {})
    else input.press('note:60', 100)
    await settle()
    const ctx = w.made.at(-1), n = ctx.sources.length
    assert.ok(n >= 3)
    const block = ctx.sources[0].buffer.duration
    const end = ctx.sources.at(-1).when + block
    // One block is still playing. While preparing the second replacement
    // the audio clock crosses the end of that block.
    ctx.currentTime = end - 256 / rate
    const create = ctx.createBuffer.bind(ctx)
    ctx.createBuffer = (...args) => {
      if (ctx.sources.length === n + 1) ctx.currentTime += 384 / rate
      return create(...args)
    }
    ctx.sources[0].onended()
    assert.ok(ctx.currentTime > end)
    assert.ok(ctx.sources.length >= n + 2)
    for (let i = n; i < ctx.sources.length; i++)
      assert.equal(ctx.sources[i].when, ctx.sources[i - 1].when + block, rate + ' Hz, block ' + i)
    input.stop()
  }
})

test('a single late end notification refills a partly drained pad queue', async t => {
  const w = world(t)
  const dials = Object.fromEntries(w.pads.dials.map(({ key, value }) => [key, value]))
  const patch = { ...dials, ...w.pads.presets[0].patch, 'p1.play': 2, 'p1.sensitivity': 1 }
  const face = { patch, tempo: 120, channel: 1, audition: { events: new EventTarget(), root: 440 } }
  w.musicOutput.set({ rate: 48000, buffer: 128 })
  const input = new w.PadInput()
  input.down(face, w.padNote(patch, 1), 100, 'held', () => {})
  await settle()
  const ctx = w.made.at(-1)
  const n = ctx.sources.length
  const duration = ctx.sources[0].buffer.duration
  const end = () => ctx.sources.at(-1).when + duration
  ctx.currentTime = 19 * 128 / 48000
  assert.ok(ctx.currentTime < end())
  ctx.sources[0].onended()
  ctx.currentTime = 25 * 128 / 48000
  assert.ok(end() >= ctx.currentTime, 'the surviving block must be followed by a full refill')
  assert.equal(ctx.sources.length, n + 6)
  ctx.sources[1].onended()
  assert.equal(ctx.sources.length, n + 6, 'the late callback was already accounted for')
  for (let i = 1; i < ctx.sources.length; i++)
    assert.equal(ctx.sources[i].when, ctx.sources[i - 1].when + duration)
  input.stop()
})

test('a late pad callback refills every expired block without waiting for the other callbacks', async t => {
  const w = world(t)
  const dials = Object.fromEntries(w.pads.dials.map(({ key, value }) => [key, value]))
  const patch = { ...dials, ...w.pads.presets[0].patch, 'p1.play': 2, 'p1.sensitivity': 1 }
  const face = { patch, tempo: 120, channel: 1, audition: { events: new EventTarget(), root: 440 } }
  const input = new w.PadInput()
  input.down(face, w.padNote(patch, 1), 100, 'held', () => {})
  await settle()
  const ctx = w.made.at(-1)
  const n = ctx.sources.length, block = ctx.sources[0].buffer.duration
  assert.ok(n > 1)
  // A long task has ended. Deliver just one ended callback, then allow
  // another two blocks to elapse before the old notifications catch up.
  ctx.currentTime = (n + 3) * block
  ctx.sources[0].onended()
  assert.equal(ctx.sources.length, n * 2)
  const start = ctx.currentTime
  ctx.currentTime += 2 * block
  for (let i = 1; i < n; i++) ctx.sources[i].onended()
  assert.equal(ctx.sources.length, n * 2, 'old notifications do not extend the queue')
  for (let i = 0; i < n; i++) assert.ok(Math.abs(ctx.sources[n + i].when - (start + i * block)) < 1e-9)
  ctx.sources[n].onended()
  assert.equal(ctx.sources.length, n * 2 + 2, 'the new callback replenishes both expired blocks')
  input.stop()
})

test('the pads of a device play through the chosen speaker', async t => {
  const w = world(t), events = new EventTarget()
  const dials = Object.fromEntries(w.pads.dials.map(({ key, value }) => [key, value]))
  const patch = { ...dials, ...w.pads.presets[0].patch }, note = w.padNote(patch, 0)
  const face = { patch, tempo: 120, channel: 1, audition: { events, root: 440 } }
  w.musicOutput.set({ speaker: headphones })
  let open
  w.page.gate = new Promise(done => { open = done })
  const input = new w.PadInput()
  // Let go before the speaker is ready: the strike is still heard.
  input.down(face, note, 100, 'a', () => {})
  input.up('a')
  await settle()
  const ctx = w.made.at(-1)
  assert.deepEqual(w.from(ctx), [])
  open()
  await settle()
  assert.deepEqual([...new Set(w.from(ctx))], ['headphones'])
  input.stop()
  assert.equal(ctx.state, 'closed')
  // What was played while it opened keeps its rhythm: three taps, 100 ms apart, that hold
  // their pad for a moment only. The strike before them is below the pad's threshold, so it
  // neither sounds nor opens the speaker.
  w.page.gate = new Promise(done => { open = done })
  let now = 1000
  const clock = t.mock.method(performance, 'now', () => now)
  const gated = { ...face, patch: { ...patch, 'p0.play': 1, 'p0.sensitivity': 80 } }, lit = []
  input.down(gated, note, 25, 'soft', () => lit.push('soft'))
  input.up('soft')
  for (let i = 0; i < 3; i++) {
    now += 100
    input.down(gated, note, 100, 'tap', () => lit.push('tap'))
    input.up('tap')
  }
  open()
  await settle()
  const replay = w.made.at(-1), peaks = []
  // Play the blocks one by one, as the browser would.
  for (let i = 0; i < replay.sources.length; i++) {
    const { buffer, when, onended } = replay.sources[i]
    peaks.push(buffer.getChannelData(0).reduce((top, x) => Math.max(top, Math.abs(x)), 0))
    replay.currentTime = when + buffer.duration
    onended()
  }
  clock.mock.restore()
  assert.deepEqual(lit, ['tap', 'tap', 'tap'])
  // Taps begin on the first block at or after the recorded time. Use the
  // rendered duration so a change in block size never changes the rhythm.
  const blockMs = replay.sources[0].buffer.duration * 1000
  // Dry previews leave 6 dB for overlapping hits.
  const begins = peaks.flatMap((peak, i) => (peak > 0.3 && !(peaks[i - 1] > 0.3) ? [i] : []))
  assert.deepEqual(begins, [0, 100, 200].map(ms => Math.ceil(ms / blockMs)))
  assert.equal(replay.state, 'closed')

  // A pad that is held through it sounds as long as it was held, whenever it is let go.
  // Pad 1 is silent here and pad 2 loops until its release.
  const looped = { ...face, patch: { ...patch, 'p0.level': 0, 'p1.play': 2, 'p1.sensitivity': 1, 'p1.release': 1 } }
  const second = w.padNote(patch, 1), loud = ({ buffer }) => buffer.getChannelData(0).some(x => Math.abs(x) > 0.01)
  for (const released of [334, 350, 398, 490]) {
    t.mock.method(performance, 'now', () => now)
    w.page.gate = new Promise(done => { open = done })
    w.musicOutput.set({ speaker: undefined })
    w.musicOutput.set({ speaker: headphones })
    now = 0
    input.down(looped, note, 100, 'silent', () => {})
    input.up('silent')
    now = 160
    input.down(looped, second, 100, 'held', () => {})
    now = 200
    open()
    await settle()
    const output = w.made.at(-1)
    let next = 0
    /** Let the blocks run out until this time. */
    const until = ms => {
      while (200 + blockMs * (next + 1) <= ms && next < output.sources.length) {
        const { buffer, when, onended } = output.sources[next++]
        now = 200 + blockMs * next
        output.currentTime = when + buffer.duration
        onended()
      }
      now = ms
    }
    until(released)
    input.up('held')
    // The same key again, on the silent pad. Its release must not end the one before.
    if (released === 334) {
      until(420)
      input.down(looped, note, 100, 'held', () => {})
      input.up('held')
    }
    until(1500)
    const blocks = output.sources.filter(loud).length
    assert.ok(Math.abs(blocks * blockMs - (released - 160)) <= 32, `held ${released - 160} ms, sounded ${blocks * blockMs} ms`)
    assert.equal(output.state, 'closed')
    t.mock.restoreAll()
  }
  // Struck while the others are still being replayed, it is heard at once, and in
  // place of what still waits. Even a tap that is over before the next block.
  t.mock.method(performance, 'now', () => now)
  w.page.gate = new Promise(done => { open = done })
  now = 0
  const order = []
  input.down(looped, note, 100, 'x', () => order.push('first'))
  now = 400
  input.down(looped, second, 100, 'y', () => order.push('late'))
  now = 500
  open()
  await settle()
  const blocks = w.made.at(-1).sources
  assert.ok(!blocks.some(loud))
  // Too soft for its pad, so the one that waits stays.
  input.down(gated, note, 25, 'soft', () => order.push('soft'))
  input.up('soft')
  /** Run the preview for this many milliseconds. */
  let done = 0
  const run = ms => {
    for (const end = done + Math.ceil(ms / blockMs); done < end && blocks[done]; done++) {
      now += blockMs
      w.made.at(-1).currentTime = blocks[done].when + blocks[done].buffer.duration
      blocks[done].onended()
    }
  }
  run(480)
  assert.deepEqual(order, ['first', 'late'])
  input.stop()
  order.length = 0

  // The same again with one that counts.
  w.page.gate = new Promise(done => { open = done })
  now = 0
  input.down(looped, note, 100, 'x', () => order.push('first'))
  now = 400
  input.down(looped, second, 100, 'y', () => order.push('late'))
  now = 500
  open()
  await settle()
  const taps = w.made.at(-1).sources
  input.down(gated, note, 100, 'z', () => order.push('new'))
  input.up('z')
  for (let i = 0; i * blockMs < 480 && taps[i]; i++) {
    now += blockMs
    w.made.at(-1).currentTime = taps[i].when + taps[i].buffer.duration
    taps[i].onended()
  }
  assert.deepEqual(order, ['first', 'new'])
  assert.ok(taps.some(loud), 'the quick tap sounds')
  input.stop()
  t.mock.restoreAll()
  // The default output starts the whole chord in this event loop turn.
  w.page.gate = undefined
  w.musicOutput.set({ speaker: undefined })
  input.down(face, note, 100, 'c', () => {})
  await Promise.resolve()
  assert.deepEqual([...new Set(w.from(w.made.at(-1)))], ['default'])
  input.stop()
  w.musicOutput.set({ speaker: headphones })
  // Stopped while it waits, it stays silent.
  w.page.gate = new Promise(done => { open = done })
  input.down(face, note, 100, 'b', () => {})
  input.stop()
  open()
  await settle()
  assert.deepEqual(w.from(w.made.at(-1)), [])
})

test('notes and clips stay together when the clock moves during a change', async t => {
  const w = world(t)
  await w.transport.play()
  const { ctx } = w, span = w.project.sequence.seconds
  let now = ctx.start + span - 0.001
  // Every look at the clock is one 128-frame block later.
  Object.defineProperty(ctx, 'currentTime', { get: () => now += 128 / 48000 })
  w.musicOutput.set({ buffer: 512 })
  await settle()
  const { origin, start } = w.transport.clock, phase = w.project.sequence.patternTime(start - origin)
  assert.ok(Math.abs(phase - w.transport.offset) < 1e-9, `${phase} and ${w.transport.offset}`)
})

test('dropouts at a chosen size stay out of what Auto remembers', async t => {
  const w = world(t)
  const lose = () => {
    w.ctx.playbackStats = { totalDuration: 1, underrunDuration: 0, underrunEvents: 0 }
    const watch = [...w.timers].filter(([, ms]) => ms === 2000).map(([run]) => run)
    assert.ok(watch.length)
    for (const run of watch) run()
    w.ctx.playbackStats = { totalDuration: 3, underrunDuration: 0.2, underrunEvents: 2 }
    w.ctx.currentTime += 2
    for (const run of watch) run()
  }
  /** Seconds WaterfallSim, on the same site, asks for next. */
  const next = () => { const ctx = w.playbackContext(); void ctx.close(); return ctx.options.latencyHint }
  w.musicOutput.set({ buffer: 128 })
  await w.transport.play()
  lose()
  assert.equal(next(), 0.024)
  w.transport.stop()
  w.musicOutput.set({ buffer: undefined })
  await w.transport.play()
  lose()
  assert.equal(next(), 0.08, 'Auto still learns from its own')
})

test('previews on Auto open just as they did without settings', async t => {
  const w = world(t, { device: 44100 })
  w.project.clips.loadBuffer(0, w.buffer(0.1), true)
  await w.project.clips.play(0, () => {})
  assert.deepEqual({ ...w.made.at(-1).options }, { sampleRate: 48000 })
  w.project.clips.stop()
  w.musicOutput.set({ rate: 44100, buffer: 1024 })
  await w.project.clips.play(0, () => {})
  assert.deepEqual({ ...w.made.at(-1).options }, { sampleRate: 44100, latencyHint: 1024 / 44100 })
  w.project.clips.stop()
})

test('a late answer from the controller speaker list never undoes a newer choice', async t => {
  const w = world(t)
  await w.transport.play()
  let answer
  w.media.selectAudioOutput = () => new Promise(done => { answer = done })
  const pick = w.choosePlayback(w.ctx, false, w.musicOutput)
  w.musicOutput.set({ speaker: headphones })
  answer({ deviceId: 'pad', label: 'Pad' })
  await pick
  await settle()
  assert.deepEqual([w.musicOutput.value.speaker.id, w.ctx.sinkId], ['headphones', 'headphones'])
})

test('controller speakers keep to the same order as the panel', async t => {
  const w = world(t), pick = useDefault => w.choosePlayback(w.ctx, useDefault, w.musicOutput, () => w.ctx)
  let open, answer
  w.pulse()
  w.project.sequence.setStep(1, 1, { note: 36, velocity: 96, gate: 100 })
  w.project.clips.loadBuffer(0, w.buffer(0.1), true)
  // Chosen while the song starts and slow to answer: nothing plays before it.
  w.page.starting = new Promise(done => { answer = done })
  const song = w.transport.play()
  await settle()
  w.page.gate = new Promise(done => { open = done })
  const first = pick(false)
  await settle()
  answer()
  await settle()
  assert.deepEqual(w.from(w.ctx), [])
  open()
  assert.equal(await first, 'Playing through Pad')
  await song
  assert.ok(w.from(w.ctx).length && w.from(w.ctx).every(speaker => speaker === 'pad'))

  // Opening the list again and closing it does not undo the switch before.
  w.page.gate = new Promise(done => { open = done })
  const back = pick(true)
  w.media.selectAudioOutput = async () => { throw new DOMException('closed', 'NotAllowedError') }
  assert.equal(await pick(false), 'Speaker selection cancelled.')
  open()
  await back
  assert.deepEqual([w.musicOutput.value.speaker, w.ctx.sinkId], [undefined, ''])

  // A new rate opens another output while the list is still open.
  w.page.gate = undefined
  w.media.selectAudioOutput = () => new Promise(done => { answer = done })
  const old = w.ctx, late = pick(false)
  w.musicOutput.set({ rate: 44100 })
  await settle()
  assert.notEqual(w.ctx, old)
  answer({ deviceId: 'pad', label: 'Pad' })
  await late
  await settle()
  assert.deepEqual([w.musicOutput.value.speaker.id, w.ctx.sinkId], ['pad', 'pad'])

  // The refusal stops the output that opened while the list was on screen.
  const failed = 'Could not switch speakers. Check the audio device.'
  w.musicOutput.set({ speaker: headphones })
  await settle()
  w.page.missing.add('pad')
  const refused = pick(false)
  w.musicOutput.set({ rate: 48000 })
  await settle()
  answer({ deviceId: 'pad', label: 'Pad' })
  assert.equal(await refused, failed)
  assert.deepEqual([w.musicOutput.value.speaker.id, w.ctx.sinkId, w.ctx.state], ['pad', 'headphones', 'suspended'])

  // Choosing it again once it is back tries it again.
  w.page.missing.clear()
  w.media.selectAudioOutput = async () => ({ deviceId: 'pad', label: 'Pad' })
  assert.equal(await pick(false), 'Playing through Pad')
  assert.equal(w.ctx.sinkId, 'pad')

  // The answer is about the output that plays in the end.
  w.musicOutput.set({ speaker: headphones })
  await settle()
  w.page.gate = new Promise(done => { open = done })
  const moved = pick(false)
  await settle()
  w.page.missing.add('pad')
  w.musicOutput.set({ rate: 44100 })
  open()
  assert.equal(await moved, failed)
  await settle()
  assert.equal(w.transport.playing, false)
  assert.match(w.transport.error, /selected speaker is unavailable/)
  assert.deepEqual(w.from(w.made.at(-1)), [])

  // A switch that never ends goes with the output it was for.
  w.page.missing.clear()
  w.page.gate = undefined
  w.musicOutput.set({ speaker: headphones })
  await w.transport.play()
  assert.ok(w.transport.playing, w.transport.error)
  w.page.gate = new Promise(() => {})
  const stuck = pick(false)
  await settle()
  w.page.gate = undefined
  w.musicOutput.set({ rate: 48000 })
  assert.equal(await stuck, 'Playing through Pad')

  // Back to the default works after it refused once.
  w.page.missing.clear()
  w.page.gate = undefined
  await pick(false)
  w.page.missing.add('')
  assert.equal(await pick(true), failed)
  assert.equal(w.ctx.sinkId, 'pad')
  w.page.missing.clear()
  assert.equal(await pick(true), 'Using the system default.')
  assert.equal(w.ctx.sinkId, '')

  // A newer choice in the panel wins over a switch that is still under way.
  w.page.gate = new Promise(done => { open = done })
  const slow = pick(true)
  w.musicOutput.set({ speaker: headphones })
  open()
  assert.equal(await slow, 'Speaker selection cancelled.')
  await settle()
  assert.deepEqual([w.musicOutput.value.speaker.id, w.ctx.sinkId], ['headphones', 'headphones'])
})

test('an open output without a song still follows the speaker', async t => {
  const w = world(t)
  await w.project.audio.resume()
  const { ctx } = w
  w.musicOutput.set({ speaker: headphones, buffer: 512 })
  await settle()
  assert.deepEqual([w.ctx === ctx, ctx.sinkId, w.made.length], [true, 'headphones', 1])
  w.project.audio.close()
})

test('a speaker picked for a controller is the same choice', async t => {
  const w = world(t)
  const pick = useDefault => w.choosePlayback(w.ctx, useDefault, w.musicOutput)
  w.musicOutput.set({ speaker: headphones })
  await w.transport.play()
  await pick(true)
  assert.equal(w.musicOutput.value.speaker, undefined)
  w.musicOutput.set({ buffer: 512 })
  await settle()
  assert.equal(w.ctx.sinkId, '', 'the next output must not go back to the headphones')
  await pick(false)
  w.musicOutput.set({ buffer: 1024 })
  await settle()
  assert.equal(w.ctx.sinkId, 'pad')
})

test('a same-tick two-pad chord starts together on the default preview output', async t => {
  const w = world(t)
  w.musicOutput.set({ rate: 48000, buffer: 4096 })
  const dials = Object.fromEntries(w.pads.dials.map(({ key, value }) => [key, value]))
  const patch = { ...dials, ...w.pads.presets[0].patch, 'p1.play': 2, 'p1.sensitivity': 1, 'p1.level': 0,
    'p0.sensitivity': 1, 'p0.level': 100 }
  const face = { patch, tempo: 120, channel: 1, audition: { events: new EventTarget(), root: 440 } }
  const input = new w.PadInput()
  try {
    input.down(face, w.padNote(patch, 1), 100, 'quiet', () => {})
    input.down(face, w.padNote(patch, 0), 127, 'kick', () => {})
    await settle()
    const ctx = w.made.at(-1)
    const first = ctx.sources[0]
    ctx.currentTime = first.when + first.buffer.duration
    first.onended()
    const attack = ctx.sources.find(s => s.buffer.getChannelData(0).some(x => Math.abs(x) > .01))
    assert.ok(attack)
    assert.equal(attack.when, first.when, 'the kick should be audible in the first block')
  } finally { input.stop() }
})

for (const device of ['pads', 'keys']) test('an explicit speaker retry lets the next strike sound on ' + device, async t => {
  const w = world(t)
  const dials = Object.fromEntries(w.pads.dials.map(({ key, value }) => [key, value]))
  const patch = { ...dials, ...w.pads.presets[0].patch, 'p1.play': 2, 'p1.sensitivity': 1 }
  const face = { patch, tempo: 120, channel: 1, audition: { events: new EventTarget(), root: 440 } }
  const input = device === 'pads' ? new w.PadInput() : new w.Wf33Keys(w.project)
  if (device === 'keys') input.setTarget('preview')
  const down = key => device === 'pads'
    ? input.down(face, w.padNote(patch, 1), 100, key, () => {})
    : input.press('note:60', 100)
  try {
    down('first')
    await settle()
    const before = w.made.at(-1)
    assert.equal(before.state, 'running')
    assert.ok(before.sources.length)
    w.page.missing.add('headphones')
    w.musicOutput.set({ speaker: headphones })
    await settle()
    assert.notEqual(before.state, 'running')
    w.page.missing.clear()
    w.musicOutput.set({ speaker: headphones })
    await settle()
    down('again')
    await settle()
    const after = w.made.at(-1)
    assert.equal(after.sinkId, 'headphones')
    assert.equal(after.state, 'running', 'a successful sink change alone does not resume a frozen preview')
    assert.ok(after.sources.length)
  } finally { input.stop() }
})

for (const stage of ['module', 'block']) {
  test('WF-33 requires a first rendered block and an explicit retry after a stalled ' + stage, async t => {
    const w = world(t), keys = new w.Wf33Keys(w.project)
    keys.setTarget('preview')
    closePageAfterTest(t, () => keys.stop())
    const deadlines = new Set()
    w.context.window.setTimeout = fn => { deadlines.add(fn); return fn }
    w.context.window.clearTimeout = fn => deadlines.delete(fn)
    const module = Promise.withResolvers()
    w.page.worklet = { addModule: () => module.promise }
    const nodes = []
    w.context.AudioWorkletNode = class {
      constructor() { nodes.push(this) }
      port = { postMessage() {}, close: () => { this.closed = true } }
      connect() {}
      disconnect() { this.disconnected = true }
    }
    keys.press('note:60', 100)()
    if (stage === 'block') module.resolve()
    await settle()
    const old = nodes[0]?.port.onmessage
    const first = w.made.at(-1)
    assert.equal(first.state, 'running')
    assert.equal(deadlines.size, 1)
    const [expire] = deadlines
    expire()
    assert.match(keys.message, stage === 'block' ? /WF-33.*did not start/ : /WF-33.*setup timed out/)
    assert.equal(first.state, 'closed')
    assert.equal(keys.held.size, 0)
    assert.equal(deadlines.size, 0)
    if (stage === 'block') assert.ok(nodes[0].closed && nodes[0].disconnected)
    module.resolve()
    await settle()
    assert.equal(w.made.at(-1), first)
    keys.press('note:61', 100)
    await settle()
    const [retry] = deadlines
    old?.({ data: 0 })
    old?.({ data: 1 })
    expire()
    assert.ok(deadlines.has(retry))
    nodes.at(-1).port.onmessage({ data: 0 })
    assert.equal(deadlines.size, 0)
    retry()
    assert.equal(keys.held.size, 1)
    assert.equal(w.made.at(-1).state, 'running')
  })
}

async function previewDesk(t) {
  const w = world(t), keys = new w.Wf33Keys(w.project)
  keys.setTarget('preview')
  closePageAfterTest(t, () => keys.stop())
  let Processor, node
  w.page.worklet = {
    async addModule(url) {
      const source = await resolveObjectURL(url).text()
      new Script(source).runInNewContext({
        sampleRate: 48000,
        registerProcessor(name, processor) {
          assert.equal(name, 'music-wf33-preview')
          Processor = processor
        },
        AudioWorkletProcessor: class {
          port = { postMessage: data => node.reply = data }
        },
      })
    },
  }
  w.context.AudioWorkletNode = class {
    constructor(_ctx, name, options) {
      assert.equal(name, 'music-wf33-preview')
      node = this
      this.processor = new Processor(structuredClone(options))
      this.port = { postMessage: data => this.processor.port.onmessage({ data: structuredClone(data) }), close() {} }
    }
    connect() {}
    disconnect() {}
    block() {
      const channels = [new Float32Array(128), new Float32Array(128)]
      this.processor.process([], [channels])
      return channels[0]
    }
  }
  const release = keys.press('note:60', 100)
  await settle()
  return { w, keys, release, get node() { return node } }
}

test('WF-33 bounds held worklet keys by the actual voice slots', async t => {
  const { keys, node, release } = await previewDesk(t)
  const ups = [release]
  for (let i = 1; i < 512; i++) {
    ups.push(keys.press('note:' + (48 + i % 24), 100))
    if (i % 64 === 0) node.block()
  }
  assert.equal(node.processor.keys.size, 28)
  assert.equal(node.processor.early.size, 0)
  const current = [...node.processor.keys.keys()]
  for (const [i, up] of ups.entries()) if (!current.includes(i + 1)) up()
  assert.deepEqual([...node.processor.keys.keys()], current)
  for (const id of current) ups[id - 1]()
  for (let i = 0; i < 400 && !node.reply; i++) node.block()
  assert.equal(node.processor.keys.size, 0)
  assert.equal(node.reply, 512)
})

test('WF-33 plays a held key on the audio thread through stick edits and a late idle reply', async t => {
  const { w, keys, release, node } = await previewDesk(t)
  assert.equal(w.made.at(-1).sources.length, 0)
  assert.ok(node.block().some(value => value !== 0))
  assert.equal(node.reply, 0)
  node.port.onmessage({ data: node.reply })
  w.project.tune({ audioWf33X: 100, audioWf33Path: 0 })
  for (let i = 0; i < 60; i++) node.block()
  assert.ok(node.processor.synth.stick[0] > 0.99)
  release()
  for (let i = 0; i < 400 && !node.reply; i++) node.block()
  assert.equal(node.reply, 1)
  keys.press('note:60', 100)()
  node.port.onmessage({ data: node.reply })
  const attack = node.block()
  assert.ok(attack.some(value => value !== 0))
  assert.equal(w.made.at(-1).state, 'running')
  // A tap that arrived in one message batch has 30 ms to speak, even
  // when the processor draws in 128-frame blocks.
  for (let i = 1; i < 11; i++) node.block()
  assert.equal(node.processor.keys.size, 1)
  node.block()
  assert.equal(node.processor.keys.size, 0)
})

for (const live of [false, true]) test('WF-33 retires a refused speaker and retries only on a new press, live=' + live, async t => {
  const w = world(t), keys = new w.Wf33Keys(w.project)
  keys.setTarget('preview')
  closePageAfterTest(t, () => keys.stop())
  const press = () => keys.press('note:60', 100)
  if (live) {
    press()
    await settle()
    assert.ok(w.made.at(-1).sources.length)
  }
  w.page.missing.add(headphones.id)
  w.musicOutput.set({ speaker: headphones })
  if (!live) press()
  await settle()
  const blocked = w.made.at(-1)
  assert.equal(blocked.state, 'closed')
  assert.equal(keys.held.size, 0)
  assert.match(keys.message, /selected speaker is unavailable/)
  if (!live) assert.equal(blocked.sources.length, 0)
  w.page.missing.clear()
  w.musicOutput.set({ speaker: headphones })
  await settle()
  assert.equal(w.made.at(-1), blocked)
  press()
  await settle()
  const next = w.made.at(-1)
  assert.notEqual(next, blocked)
  assert.equal(next.sinkId, headphones.id)
  assert.ok(next.sources.length)
  assert.equal(keys.held.size, 1)
  assert.doesNotMatch(keys.message, /unavailable/)
  keys.stop()
})

for (const worklet of [true, false]) test('a rejected live pad output releases its queue, worklet=' + worklet, async t => {
  const w = padWorklet(t, worklet)
  w.down()
  await settle()
  const blocked = w.made.at(-1)
  if (worklet) assert.ok(w.nodes[0].output)
  else assert.ok(blocked.sources.length)
  w.page.missing.add(headphones.id)
  w.musicOutput.set({ speaker: headphones })
  await settle()
  assert.equal(blocked.state, 'closed')
  assert.equal(w.nodes[0]?.output, undefined)
  for (const key of ['lights', 'held', 'waiting', 'queued']) assert.equal(w.input[key].size, 0, key)
  assert.equal(w.faults.length, 1)
  assert.match(w.faults[0], /Drumwelt.*selected speaker is unavailable/)
  w.page.missing.clear()
  w.musicOutput.set({ speaker: headphones })
  await settle()
  assert.equal(w.made.at(-1), blocked)
  w.down()
  await settle()
  const next = w.made.at(-1)
  assert.notEqual(next, blocked)
  assert.equal(next.sinkId, headphones.id)
  if (worklet) assert.ok(w.nodes.at(-1).output)
  else assert.ok(next.sources.length)
  w.input.stop()
})

test('a pad names a saved speaker that is gone, once for each press', async t => {
  const w = padWorklet(t)
  w.page.missing.add(headphones.id)
  w.musicOutput.set({ speaker: headphones })
  for (const count of [1, 2]) {
    w.down()
    w.input.up('pad')
    await settle()
    assert.equal(w.made.at(-1).state, 'closed')
    assert.equal(w.nodes.length, 0)
    assert.deepEqual(w.lights, [])
    assert.equal(w.faults.length, count)
    assert.match(w.faults.at(-1), /Drumwelt.*selected speaker is unavailable/)
  }
  w.input.stop()
})

test('a refused pad route disconnects even when the device never finishes suspending', async t => {
  const w = padWorklet(t, false)
  w.down()
  await settle()
  const ctx = w.made.at(-1)
  ctx.suspend = () => new Promise(() => {})
  const sources = [...w.input.queued.keys()]
  assert.ok(sources.length)
  w.page.missing.add(headphones.id)
  w.musicOutput.set({ speaker: headphones })
  await settle()
  assert.equal(ctx.state, 'closed')
  assert.ok(sources.every(s => s.onended === null))
  w.input.stop()
})

test('a speaker chosen while the recorder prepares gets the first note', async t => {
  const w = world(t)
  w.pulse()
  w.project.sequence.setStep(1, 1, { note: 36, velocity: 96, gate: 100 })
  let loaded, connect
  w.transport.prepareRecording = () => new Promise(done => { loaded = done })
  const playing = w.transport.play()
  await settle()
  w.page.gate = new Promise(done => { connect = done })
  w.musicOutput.set({ speaker: headphones })
  loaded()
  await settle()
  assert.deepEqual([w.transport.starting, w.from(w.ctx)], [true, []])
  connect()
  await playing
  assert.deepEqual([...new Set(w.from(w.ctx))], ['headphones'])
})

test('replacing a kept take before the cue waits for the new recording', async t => {
  const w = world(t), slot = w.fresh('glaciermill')
  w.pulse()
  w.project.sequence.setStep(1, 1, { note: 36, velocity: 96, gate: 100 })
  const pick = kept => w.project.setConstellation({
    glaciermill: { ...slot, on: true, patch: { ...slot.patch, take: 1, kept } },
  })
  pick(42)
  const playing = w.transport.play()
  await settle()
  const first = w.page.read
  assert.ok(first)
  pick(43)
  first.onblocked()
  await settle()
  assert.notEqual(w.page.read, first)
  assert.deepEqual([w.transport.starting, w.from(w.ctx)], [true, []])
  // This desk plays the pulse alone after the storage checks.
  w.project.setConstellation({})
  w.page.read.onblocked()
  await playing
  assert.ok(w.transport.playing && w.from(w.ctx).length)
})

test('a speaker chosen during cancelled WF-33 preparation still gets the first note', async t => {
  const w = world(t)
  w.pulse()
  w.project.sequence.setStep(1, 1, { note: 36, velocity: 96, gate: 100 })
  let cancel, connect
  const { edits } = w.transport
  Object.defineProperty(edits, 'available', { value: true })
  edits.render = (_song, _input, _ready, cancelled) => {
    cancel = cancelled
    return true
  }
  const playing = w.transport.play()
  await settle()
  assert.equal(typeof cancel, 'function')
  w.page.gate = new Promise(done => { connect = done })
  w.musicOutput.set({ speaker: headphones })
  cancel()
  await settle()
  assert.deepEqual([w.transport.starting, w.from(w.ctx)], [true, []])
  connect()
  await playing
  assert.deepEqual([...new Set(w.from(w.ctx))], ['headphones'])
})

test('a speaker refused during a stalled resume releases Play without waiting for the clock', async t => {
  const w = world(t)
  w.page.starting = new Promise(() => {})
  const playing = w.transport.play()
  await settle()
  const { ctx } = w
  assert.equal(ctx.state, 'suspended')
  w.page.missing.add('headphones')
  w.musicOutput.set({ speaker: headphones })
  await settle()
  assert.equal(w.transport.starting, false)
  await playing
  assert.match(w.transport.error, /selected speaker is unavailable/)
  assert.deepEqual([ctx.state, w.from(ctx)], ['closed', []])
  w.page.starting = undefined
  w.page.missing.clear()
  await w.transport.play()
  assert.ok(w.transport.playing, w.transport.error)
  assert.equal(w.ctx.sinkId, 'headphones')
})

for (const wait of ['speaker', 'recorder']) test('losing the output releases a stuck ' + wait + ' at the cue', async t => {
  const w = world(t)
  w.pulse()
  await w.transport.play()
  tick(w, .5)
  w.transport.pause()
  let release
  w.transport.prepareRecording = () => new Promise(done => { release = done })
  const playing = w.transport.play()
  await settle()
  const { ctx } = w
  if (wait === 'speaker') {
    w.page.gate = new Promise(() => {})
    w.musicOutput.set({ speaker: headphones })
    release()
    await settle()
    ctx.dispatchEvent(new Event('error'))
  } else await ctx.close()
  await settle()
  assert.equal(w.transport.starting, false)
  await playing
  assert.match(w.transport.error, /Playback device disconnected/)
  assert.deepEqual([ctx.state, w.from(ctx)], ['closed', []])
  assert.ok(Math.abs(w.transport.position - .5) < 1e-9)
  w.page.gate = undefined
  w.transport.prepareRecording = undefined
  await w.transport.play()
  assert.ok(w.transport.playing, w.transport.error)
  release()
  await settle()
  assert.ok(w.transport.playing)
  assert.ok(Math.abs(w.transport.position - .5) < 1e-9)
})

for (const notify of [true, false]) {
  test('WF-33 replaces a stopped preview clock on the next key, event=' + notify, async t => {
    const desk = await previewDesk(t)
    const first = desk.node
    first.block()
    first.port.onmessage({ data: 0 })
    const old = desk.w.made.at(-1)
    await old.suspend()
    if (notify) old.dispatchEvent(new Event('statechange'))
    desk.keys.press('note:65', 100)
    await settle()
    desk.release()
    assert.equal(old.state, 'closed')
    assert.notEqual(desk.node, first)
    assert.equal(desk.w.made.at(-1).state, 'running')
    assert.ok(desk.node.block().some(x => x !== 0))
    assert.equal(desk.node.processor.keys.size, 1)
  })

  for (const worklet of [true, false]) {
    test('Drumwelt replaces a stopped preview clock, event=' + notify + ', worklet=' + worklet, async t => {
      const w = padWorklet(t, worklet)
      w.down('first')
      await settle()
      const old = w.made.at(-1)
      old.state = 'interrupted'
      if (notify) old.dispatchEvent(new Event('statechange'))
      w.down('second')
      await settle()
      const next = w.made.at(-1)
      assert.equal(old.state, 'closed')
      assert.equal(next.state, 'running')
      assert.deepEqual([...w.input.held.keys()], ['second'])
      if (worklet) {
        assert.equal(w.nodes[0].output, undefined)
        assert.equal(w.nodes[1].messages.filter(m => m.type === 'down').length, 1)
      } else assert.ok(next.sources.length)
      w.input.stop()
    })
  }
}

test('WF-33 releases a dead command port even if shutdown also throws', async t => {
  const desk = await previewDesk(t)
  const old = desk.w.made.at(-1)
  const disconnected = t.mock.method(desk.node, 'disconnect')
  desk.node.port.postMessage = () => { throw Error('lost port') }
  desk.release()
  assert.equal(old.state, 'closed')
  assert.equal(disconnected.mock.callCount(), 1)
  assert.match(desk.keys.message, /command failed/)
  desk.keys.press('note:65', 100)
  await settle()
  assert.ok(desk.node.block().some(x => x !== 0))
})

for (const device of [44100, 48000, 96000]) {
  test('a buffered WF-33 tap gets the first 30 ms of a held key at ' + device, async t => {
    const w = world(t, { device })
    async function sound(tap) {
      const keys = new w.Wf33Keys(w.project)
      keys.setTarget('preview')
      const release = keys.press('note:60', 100)
      if (tap) release()
      await settle()
      const ctx = w.made.at(-1)
      const samples = []
      for (let i = 0; samples.length < device * .06; i++) {
        const { buffer, when, onended } = ctx.sources[i]
        samples.push(...buffer.getChannelData(0))
        ctx.currentTime = when + buffer.duration
        onended()
      }
      keys.stop()
      return samples
    }
    const tap = await sound(true), held = await sound(false)
    const difference = tap.findIndex((value, i) => value !== held[i])
    assert.ok(tap.some(x => Math.abs(x) > .0001))
    assert.ok(difference >= device * .03 && difference < device * .06, difference)
  })
}

test('a ready pad that never plays the first strike releases its speaker and permits a fresh press', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const w = padWorklet(t)
  w.down('first')
  await settle()
  const [first] = w.nodes
  const stale = first.port.onmessage
  assert.equal(first.messages[0].type, 'down')
  t.mock.timers.tick(4999)
  w.down('again')
  assert.deepEqual(w.faults, [])
  t.mock.timers.tick(1)
  await settle()
  assert.equal(first.closed, true)
  assert.equal(first.ctx.state, 'closed')
  assert.equal(w.faults.length, 1)
  assert.match(w.faults[0], /Drumwelt.*first strike/)
  w.down('new')
  await settle()
  const second = w.nodes[1]
  assert.deepEqual(second.messages.map(m => m.type), ['down'])
  const { rev } = second.messages[0]
  stale({ data: { type: 'error', message: 'old node' } })
  second.emit({ type: 'light', rev, pad: 0, slice: 0, turn: 1 })
  second.emit({ type: 'ack', rev })
  t.mock.timers.tick(6000)
  assert.equal(second.ctx.state, 'running')
  assert.deepEqual(w.lights, [['new', 0, 0]])
  assert.equal(w.faults.length, 1)
  w.input.stop()
})
