import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setImmediate as soon } from 'node:timers/promises'
import { deferred } from './deferred.mjs'
import { bundle, Sound } from './transport/sound-desk.mjs'

// An offline render in Firefox can't be suspended. Here is one that behaves as measured
// there. It runs in steps of 512 frames. What the page does to the graph, and what it
// posts, gets through between two steps. Nothing gets through during one, so a processor
// that sleeps holds up all of the render. The processor itself is the real one.
const { MusicProject, RenderPace, renderPauses, RenderSlip, renderSong, renderStrips, addDevice, addStripDevice, stripDevices, fresh, audioModule, ChainFollower } = await bundle(`
  export { audioModule } from '@waterfallsim/sdk/audio/module'
  export { ChainFollower } from '@waterfallsim/studio/scene/sidechain'
  export { fresh } from '@waterfallmusic/sdk/constellation/bank'
  export { addDevice, addStripDevice, stripDevices } from '@waterfallmusic/sdk/track-devices'
  export { MusicProject } from '@waterfallmusic/sdk/project'
  export { renderSong, renderStrips } from '@waterfallmusic/sdk/transport'
  export { RenderPace, renderPauses, RenderSlip } from '@waterfallmusic/sdk/render-pauses'
`)
const rate = 48000, step = 512
const later = ms => new Promise(done => setTimeout(done, ms))

/** The render, and `level`, a gain that the page changes and that the file consists of. */
class Firefox {
  currentTime = 0
  sampleRate = rate
  processors = new Map()
  nodes = []
  /** What the page did to the graph since the last step, in order. */
  changes = []
  level = 0
  modules = []
  listeners = []
  constructor(channels, length) {
    Object.assign(this, { channels, length, destination: {} })
    this.audioWorklet = { addModule: async url => {
      const source = await (await fetch(url)).text()
      this.modules.push(source)
      // Names that a processor finds in its own world. Its sleep adds to this step.
      new Function('registerProcessor', 'AudioWorkletProcessor', 'Atomics', 'currentFrame', 'sampleRate', source.replaceAll('currentFrame', 'currentFrame()'))(
        (name, processor) => this.processors.set(name, processor),
        class { constructor() { this.port = Firefox.port } },
        { wait: (_, __, ___, ms) => { this.slept += ms } },
        () => this.frame ?? 0,
        rate,
      )
    } }
  }
  set(value) { this.changes.push(() => { this.level = value }) }
  addEventListener(_, listener) { this.listeners.push(listener) }
  take() {
    for (const change of this.changes.splice(0)) change()
    for (const node of this.nodes) for (const { data, sent } of node.posted.splice(0)) {
      if (data === 'received' && this.silent) continue
      node.taken.push({ data, sent, frame: this.frame ?? 0 })
      node.inner.onmessage({ data })
    }
  }
  async startRendering() {
    const sound = new Float32Array(this.length)
    for (this.frame = 0; this.frame < this.length;) {
      this.take()
      this.slept = 0
      for (const end = this.frame + step; this.frame < end; this.frame += 128) {
        sound.fill(this.level, this.frame, this.frame + 128)
        const ear = new Float32Array(128).fill(this.level)
        for (const node of this.nodes) {
          const sides = [new Float32Array(128), new Float32Array(128)]
          node.processor.process(node.taps.map(on => on ? [ear, ear.map(x => x / 2)] : []), [sides], { count: Float32Array.of(node.count) })
          node.heard.push(...sides[0])
        }
      }
      if (this.slept) await later(this.slept)
      else await soon()
    }
    for (const listener of this.listeners) listener()
    return { length: this.length, sampleRate: rate, numberOfChannels: 2, getChannelData: () => sound }
  }
}
class WorkletNode {
  posted = []
  /** What the processor got, with the frames where it was sent and where it came, and its
   * left side. */
  taken = []
  heard = []
  count = 0
  constructor(ctx, name, { numberOfInputs = 1, processorOptions }) {
    this.name = name
    this.taps = Array(numberOfInputs).fill(false)
    const page = { close() {}, postMessage: data => { this.posted.push({ data: structuredClone(data), sent: ctx.frame ?? 0 }) } }
    this.port = page
    this.inner = { postMessage: data => { const copy = structuredClone(data); setImmediate(() => page.onmessage({ data: copy })) } }
    Firefox.port = this.inner
    this.processor = new (ctx.processors.get(name))({ numberOfInputs, processorOptions })
    const node = this
    this.parameters = new Map([['count', { set value(value) { ctx.changes.push(() => { node.count = value }) } }]])
    ctx.nodes.push(this)
    // Before the start the processors get their messages at once, and in Chrome whenever
    // the render stands.
    const post = page.postMessage
    page.postMessage = data => { post(data); if (ctx.frame === undefined || ctx.suspend) setImmediate(() => ctx.take()) }
  }
  connect() {}
  disconnect() {}
}
/** Milliseconds pass with the turns of the event loop, so a busy machine can't make a render slip. */
function firefox(t) {
  const { AudioWorkletNode } = globalThis
  globalThis.AudioWorkletNode = WorkletNode
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  let turn = setImmediate(function pass() {
    t.mock.timers.tick(1)
    turn = setImmediate(pass)
  })
  t.after(() => {
    clearImmediate(turn)
    if (AudioWorkletNode) globalThis.AudioWorkletNode = AudioWorkletNode
    else delete globalThis.AudioWorkletNode
  })
}
const tapOn = {
  connect(node, _, input) { node.taps[input] = true },
  disconnect(node, _, input) {
    if (!node.taps[input]) throw Error("Trying to disconnect from a node we're not connected to")
    node.taps[input] = false
  },
}

/** Count the stops in `level`, as a song does with its lanes. `busy` is how long the page needs. */
async function play(ctx, pace, { every = 1024, busy = () => 0, work = () => {}, follows = false } = {}) {
  const pauses = await renderPauses(ctx, 1, pace, undefined, follows), meter = pauses.meter(tapOn), peaks = [], times = []
  // 155 ms of history, as the follower of the mix asks for.
  const ears = pauses.ears?.(ctx, tapOn, .155), followed = []
  const drive = async () => {
    let next = pauses.at(every)
    for (let frame = every, n = 1; frame < ctx.length; frame += every, n++) {
      await next
      times.push(Math.round(ctx.currentTime * rate))
      peaks.push([...meter.peaks()])
      if (ears) followed.push(ears.meters.map(ear => {
        const samples = new Float32Array(ears.samples.length)
        ear.getFloatTimeDomainData(samples)
        return samples
      }))
      if (busy(n)) await later(busy(n))
      await work(n)
      ctx.set(n)
      if (frame + every < ctx.length) next = pauses.at(frame + every)
      await pauses.resume()
    }
  }
  const [sound] = await Promise.all([pauses.start(), drive()])
  await pauses.settled()
  // A track's tap closes first and takes its connections with it.
  meter.disconnect()
  meter.disconnect()
  ears?.disconnect()
  ears?.disconnect()
  return { sound: sound.getChannelData(0), peaks, times, ears, followed }
}

for (const missing of ['shared memory', 'permission to wait']) {
  test('offline rendering refuses missing ' + missing + ' before the first frame', async t => {
    firefox(t)
    const ctx = new Firefox(2, 8192)
    if (missing === 'shared memory') {
      t.mock.method(WebAssembly, 'Memory', class { constructor() { throw Error('No shared memory') } })
    } else {
      ctx.audioWorklet.addModule = async url => {
        const source = await (await fetch(url)).text()
        const denied = { wait() { throw Error('Waiting is disabled') } }
        new Function('Atomics', 'AudioWorkletProcessor', 'registerProcessor', source)(denied, class {}, () => {})
      }
    }
    await assert.rejects(renderPauses(ctx, 1, new RenderPace()), /shared WebAssembly memory.*Atomics.wait/)
    assert.equal(ctx.frame, undefined)
    assert.equal(ctx.nodes.length, 0)
  })
}

test('a render without suspend() stands still at the exact frame, for as long as the page is busy', async t => {
  firefox(t)
  for (const every of [1024, 512]) {
    const ctx = new Firefox(2, 8192), { sound, peaks, times } = await play(ctx, new RenderPace(), { every, busy: n => n % 3 ? 0 : 5 })
    assert.deepEqual(sound, Float32Array.from({ length: 8192 }, (_, i) => Math.floor(i / every)))
    const stops = Array.from({ length: 8192 / every - 1 }, (_, i) => i + 1)
    assert.deepEqual(times, stops.map(n => n * every))
    // The last 1024 frames before the stop, left and right.
    assert.deepEqual(peaks, stops.map(n => [n - 1, (n - 1) / 2]))
  }
})

test('a render that missed a stop is thrown away, and the next one waits long enough', async t => {
  firefox(t)
  // Nothing else would tell of a slip at the last stop.
  for (const at of [4, 7]) {
    const pace = new RenderPace(), busy = n => n === at ? 120 : 0
    const error = await play(new Firefox(2, 8192), pace, { busy }).then(assert.fail, e => e)
    assert.ok(error instanceof RenderSlip)
    pace.again(error)
    const { sound } = await play(new Firefox(2, 8192), pace, { busy })
    assert.deepEqual(sound, Float32Array.from({ length: 8192 }, (_, i) => Math.floor(i / 1024)))
  }
})

test('a render gives up after six slips, and at once for any other error', () => {
  const pace = new RenderPace()
  for (let i = 0; i < 5; i++) pace.again(new RenderSlip())
  assert.throws(() => pace.again(new RenderSlip()), RenderSlip)
  assert.throws(() => new RenderPace().again(Error('The EQ could not load')), /EQ/)
})

test('without suspend() every module is there before the first frame, also one that a lane needs later', async t => {
  firefox(t)
  const source = '/* opens at bar two */', load = audioModule(() => source)
  // One that this page does not have keeps nobody from rendering without it.
  const absent = audioModule(() => { throw Error('Not on this page') })
  const ctx = new Firefox(2, 8192), startRendering = ctx.startRendering
  let before = []
  ctx.startRendering = function () {
    before = [...this.modules]
    return startRendering.call(this)
  }
  // The audio thread sleeps at each stop, so nothing that is asked for there can load.
  const { sound } = await play(ctx, new RenderPace(), { work: () => load(ctx) })
  assert.equal(before.filter(text => text === source).length, 1)
  assert.deepEqual(ctx.modules, before)
  assert.equal(sound.at(-1), 7)
  assert.throws(() => absent(ctx), /Not on this page/)
})

test('a follower without suspend() reads all that its tap played up to the stop, as an analyser would', async t => {
  firefox(t)
  for (const every of [1024, 512]) {
    const { sound, ears, followed } = await play(new Firefox(2, 8192), new RenderPace(), { every, follows: true })
    // 155 ms at 48 kHz round up to 8192 samples. The newest 2048 are the 43 ms of a reading.
    assert.deepEqual([ears.samples.length, ears.start], [8192, 6144])
    assert.equal(followed.length, 8192 / every - 1)
    for (const [i, [left, right]] of followed.entries()) {
      const stop = (i + 1) * every, played = new Float32Array(8192)
      played.set(sound.subarray(0, stop), 8192 - stop)
      assert.deepEqual(left, played)
      assert.deepEqual(right, played.map(x => x / 2))
    }
  }
  // Without a follower there is no place for its tap.
  const plain = new Firefox(2, 8192)
  assert.equal((await play(plain, new RenderPace())).ears, undefined)
  assert.equal(plain.nodes[0].taps.length, 1)
})

test('a browser with suspend() is asked directly', async () => {
  const calls = [], ctx = { sampleRate: rate, suspend: async t => { calls.push(t) }, resume: async () => { calls.push('resume') }, startRendering: async () => { calls.push('start') } }
  const pauses = renderPauses(ctx, 0, new RenderPace())
  // Without a promise in between, nothing starts later than it did.
  assert.equal(pauses.then, undefined)
  await Promise.all([pauses.at(1024), pauses.start(), pauses.resume()])
  assert.deepEqual(calls, [1024 / rate, 'start', 'resume'])
})

function songDesk(t, { slip = true } = {}) {
  firefox(t)
  const { OfflineAudioContext, AudioBuffer } = globalThis, renders = [], length = 4096
  t.after(() => {
    for (const [name, value] of Object.entries({ OfflineAudioContext, AudioBuffer }))
      if (value) globalThis[name] = value
      else delete globalThis[name]
  })
  globalThis.AudioBuffer = Sound
  const strip = () => ({ context: undefined, gain: { value: 1, setTargetAtTime() {}, setValueAtTime() {}, cancelScheduledValues() {}, linearRampToValueAtTime() {} }, connect: node => node, disconnect() {} })
  // The mixer of this bundle is the context itself. The song moves `level` with each scene.
  globalThis.OfflineAudioContext = class extends Firefox {
    output = strip()
    scenes = 0
    constructor(...args) { super(...args); renders.push(this) }
    createGain = strip
    createStereoPanner() { return Object.assign(strip(), { pan: strip().gain }) }
    createWaveShaper = strip
    input() { return this.output }
    submix() {}
    schedule() {}
    close() {}
    updateScene() { this.set(this.scenes++) }
    // The first time, a recording takes longer than the render waits for it.
    get ready() { return slip && this.scenes === 3 && renders.length === 1 ? later(120) : undefined }
  }
  const song = new MusicProject()
  t.after(() => song.close())
  return { song, renders, length }
}

test('a song renders in a browser without suspend(), and starts over after a slip', async t => {
  const { song, renders, length } = songDesk(t)
  const sound = await renderSong(song, length / rate)
  assert.equal(renders.length, 2)
  assert.deepEqual(sound.getChannelData(0), Float32Array.from({ length }, (_, i) => Math.floor(i / 1024)))
})

test('Loop Tavern and a controller that moves it arrive on time in Firefox', async t => {
  const { song, renders } = songDesk(t), length = 16384
  // Tide Glass turns the speed of the tape by CC 16 in the second sixteenth, 125 ms in.
  song.sequence.setStep(1, 1, { note: 60, velocity: 100 })
  song.sequence.editChain(1, { add: 'tideglass' })
  song.sequence.editChain(1, { configure: 'tideglass', patch: { route1: 17, base: 64, attack: 0, decay: 8, sustain: 0 } })
  addDevice(song, 1, 'constellation:looptavern')
  await renderSong(song, length / rate)
  // The mixer of this desk makes the first try slip, and the song starts over.
  assert.equal(renders.length, 2)
  const tape = renders[1].nodes.filter(node => node.name === 'wf-loop-tavern')
  assert.equal(tape.length, 1)
  const [{ taken, heard }] = tape
  // It starts at the first frame, without waiting for a stop.
  assert.deepEqual(taken.filter(({ data }) => typeof data === 'number'), [{ data: 0, sent: 0, frame: 0 }])
  assert.ok(heard.slice(0, 128).some(x => Math.abs(x) > 1e-5))
  // Every controller comes once, and ahead of its frame.
  const moves = taken.filter(({ data }) => data?.controls && 'frame' in data)
  assert.ok(moves.length > 10)
  for (const { data, frame } of moves) assert.ok(data.frame >= frame, `${data.frame} arrived at ${frame}`)
  assert.equal(new Set(moves.map(({ data }) => data.frame)).size, moves.length)
  // The page tells it the dials once, before the start.
  const dials = taken.filter(({ data }) => data?.patch)
  assert.deepEqual(dials.map(({ frame }) => frame), [0])
})

// Firefox gives no answer while it renders, so here nobody waits for one on the way.
for (const when of ['on the way', 'after the last stop'])
  test('an export in Firefox fails when an instrument stops ' + when, async t => {
    // Isolate the stopped processor from the independent page-pause fault.
    const { song } = songDesk(t, { slip: false }), length = 16384
    song.setConstellation({ looptavern: { ...fresh('looptavern'), on: true } })
    globalThis.OfflineAudioContext = class extends globalThis.OfflineAudioContext {
      fail() { this.nodes.find(node => node.name === 'wf-loop-tavern').onprocessorerror() }
      updateScene() {
        super.updateScene()
        if (when === 'on the way' && this.scenes === 4) this.fail()
      }
      async startRendering() {
        const sound = await super.startRendering()
        if (when !== 'on the way') this.fail()
        return sound
      }
    }
    await assert.rejects(renderSong(song, length / rate), /Loop Tavern stopped during export/)
  })

/** Chrome stops a render by itself. A message takes a turn of the event loop, and gets
 * there only while the render stands. What the page does not wait for comes a stop late. */
const chrome = Context => class extends Context {
  stops = new Map()
  suspend(time) { return new Promise(there => this.stops.set(Math.round(time * rate), there)) }
  async resume() { this.go() }
  async startRendering() {
    for (this.frame = 0; this.frame < this.length; this.frame += 128) {
      this.currentTime = this.frame / rate
      const there = this.stops.get(this.frame)
      if (there) await new Promise(go => { this.go = go; there() })
      for (const node of this.nodes) {
        const sides = [new Float32Array(128), new Float32Array(128)]
        node.processor.process([[new Float32Array(128)]], [sides], {})
        node.heard.push(...sides[0])
      }
    }
    return new Sound({ length: this.length })
  }
}
/** A song in which an LFO turns the speed of Loop Tavern. */
function driven(t) {
  const desk = songDesk(t), { song } = desk
  globalThis.OfflineAudioContext = chrome(globalThis.OfflineAudioContext)
  const on = id => ({ ...fresh(id), on: true, level: 100 })
  song.setConstellation({ looptavern: on('looptavern'), eddyfield: { ...on('eddyfield'), destinations: ['looptavern/speed', '', '', ''] } })
  return desk
}

test('a setting that an LFO moves arrives before the render goes on', async t => {
  const { song, renders } = driven(t), length = 32768
  await renderSong(song, length / rate)
  assert.equal(renders.length, 1)
  const [{ taken }] = renders[0].nodes
  const moves = taken.filter(({ data, sent }) => data?.patch && sent)
  assert.ok(moves.length > 2)
  for (const { sent, frame } of moves) assert.equal(frame, sent)
  // With nothing new to send there is no question either.
  const asked = taken.filter(({ data, sent }) => data === 'received' && sent)
  const stops = new Set(taken.filter(({ data, sent }) => data !== 'received' && sent).map(({ sent }) => sent))
  assert.deepEqual(asked.map(({ sent }) => sent), [...stops])
  assert.ok(stops.size < length / 1024 - 1)
})

/** A desk with a steady mix, half as loud on the right. At each boundary it keeps what Glue
 * hears and where two of its dials stand. `loud` gives the level of each render, and `source`
 * is what Glue listens to, 1 for the whole mix and 2 for its bass. */
function following(t, native, { slip = false, loud = () => .5, source = 1 } = {}) {
  const desk = songDesk(t, { slip }), { renders } = desk
  const Context = native ? chrome(globalThis.OfflineAudioContext) : globalThis.OfflineAudioContext
  globalThis.OfflineAudioContext = class extends Context {
    followed = []
    loud = loud(renders.length)
    ears = 0
    node(more) {
      return {
        context: this, ...more,
        connect(to, _, input) { if (to.taps) to.taps[input] = true; return to },
        disconnect(to, _, input) { if (to?.taps) to.taps[input] = false },
      }
    }
    keyTap = this.node()
    createBiquadFilter() { return this.node({ Q: {}, frequency: { setTargetAtTime() {} } }) }
    createChannelSplitter() { return this.node() }
    createAnalyser() {
      const level = this.loud / ++this.ears
      return this.node({ getFloatTimeDomainData: samples => {
        samples.fill(0).fill(level, Math.max(0, samples.length - Math.round(this.currentTime * rate)))
      } })
    }
    updateScene(frame) {
      this.followed.push([this.readKey?.(source), frame.audioGlueThreshold, frame.audioGlueRange])
      super.updateScene()
      this.set(this.loud)
    }
  }
  return desk
}
/** Duck Main from the mix. The mix also turns two dials, and a layered lane holds one of
 * them at 4 dB, so that it only moves when the lane hears the mix as well. */
function follow(song) {
  song.tune({
    effectChains: { ...song.settings.effectChains, Master: ['Glue'] },
    audioGlueMix: 100, audioGlueSource: 1, audioGlueThreshold: -26, audioGlueRange: 20,
  })
  for (const key of ['audioGlueThreshold', 'audioGlueRange']) song.connect(key, 16, true)
  const pattern = song.sequence.pattern(1)
  pattern.on = true
  Object.assign(pattern.lanes[0], { key: 'audioGlueRange', low: 4, high: 12, glide: 0, muted: false, layered: true })
  pattern.lanes[0].values.fill(0)
  song.sequence.setPattern(1, pattern)
}

for (const native of [true, false])
  test('a file ducks and moves with the mix as playback does ' + (native ? 'with suspend()' : 'in Firefox, also after a slip'), async t => {
    const { song, renders } = following(t, native, { slip: !native })
    follow(song)
    const bounce = () => renderSong(song, 8192 / rate)
    // In Firefox the first try slips at its third boundary. Whoever starts the next one, it
    // must not know what the first one heard.
    await bounce().catch(error => {
      assert.ok(error instanceof RenderSlip, error.stack)
      return bounce()
    })
    assert.equal(renders.length, native ? 1 : 2)
    const { followed } = renders.at(-1)
    assert.ok(followed.length >= 8)
    // The follower of playback, one reading per 1024 frames. It starts from rest, and the
    // first reading has just half of its 2048 samples.
    const follower = new ChainFollower()
    for (const [n, [key, threshold, range]] of followed.entries()) {
      const power = Math.min(1, n / 2) * (.5 ** 2 + .25 ** 2) / 2
      const level = follower.sample(song.settings, Math.sqrt(power), .5, n && 1024 / rate)
      assert.ok(Math.abs(key - level) < 1e-9, `${key} at boundary ${n}, not ${level}`)
      if (n) assert.ok(threshold > -26 && range > 4, `the dials stand at ${threshold} and ${range}`)
      else assert.deepEqual([key, threshold, range], [0, -26, 4])
    }
    // The next export starts from rest again.
    await bounce()
    assert.deepEqual(renders.at(-1).followed, followed)
  })

for (const native of [true, false])
  test('a second Glue on a strip hears the bass of the mix in a file ' + (native ? 'with suspend()' : 'in Firefox'), async t => {
    const { song, renders } = following(t, native, { source: 2 })
    // The first one keeps its own key, so the settings of the song ask for no band.
    addStripDevice(song, 'Master', 'strip:Glue')
    const second = addStripDevice(song, 'Master', 'strip:Glue')
    assert.equal(song.copies[second].effect, 'Glue')
    stripDevices(song, 'Master').find(({ uid }) => uid === second).settings.write({ audioGlueMix: 100, audioGlueSource: 2 })
    await renderSong(song, 8192 / rate)
    assert.equal(renders.length, 1)
    // Nothing has sounded at the first boundary. A steady level belongs to the bass.
    const [, ...keys] = renders[0].followed.map(([key]) => key)
    assert.ok(keys.length >= 7)
    for (const [n, key] of keys.entries()) assert.ok(key > 0, `${key} at boundary ${n + 1}`)
  })

for (const native of [true, false])
  test('a song that follows nothing renders as before, and a strip alone follows itself ' + (native ? 'with suspend()' : 'in Firefox'), async t => {
    const { song, renders } = following(t, native, { loud: n => .5 / n })
    const strips = [song.addAudioTrack(), song.addAudioTrack()]
    /** The reader of the keys, the analysers and the taps of the gate, for each strip. */
    const stems = async () => {
      const files = []
      renders.length = 0
      await renderStrips(song, strips, 8192 / rate, { mixed: true }, (bus, { length }) => files.push([bus, length]))
      assert.deepEqual(files, strips.map(bus => [bus, 8192]))
      return renders.map(({ readKey, ears, nodes }) =>
        [typeof readKey, ears, nodes.find(({ name }) => name === 'waterfall-render-pauses')?.taps.length])
    }
    const plain = ['undefined', 0, native ? undefined : 0]
    assert.deepEqual(await stems(), [plain, plain])
    follow(song)
    const follows = ['function', native ? 2 : 0, native ? undefined : 1]
    assert.deepEqual(await stems(), [follows, follows])
    const [first, second] = renders.map(({ followed }) => followed.at(-1)[0])
    assert.ok(first > second && second > 0, `${first} and ${second}`)
  })

test('an export without audio worklets ends instead of playing an instrument late', async t => {
  const { song } = driven(t)
  globalThis.OfflineAudioContext = class extends globalThis.OfflineAudioContext {
    audioWorklet = undefined
  }
  // It asks for the worklet and nothing else. A ScriptProcessor would fail here as well.
  await assert.rejects(renderSong(song, 4096 / rate), /addModule/)
})

for (const reason of ['cancel', 'timeout'])
  test('an export ends on ' + reason + ' when an instrument does not load', async t => {
    const { song, renders } = driven(t), ctrl = new AbortController(), length = 4096
    const Working = globalThis.OfflineAudioContext
    globalThis.OfflineAudioContext = class extends Working {
      audioWorklet = { addModule: () => new Promise(() => {}) }
    }
    const done = renderSong(song, length / rate, undefined, { signal: ctrl.signal })
    done.catch(() => {})
    while (!renders.length) await soon()
    for (let i = 0; i < 50; i++) await soon()
    if (reason === 'cancel') ctrl.abort()
    else t.mock.timers.tick(30_000)
    await assert.rejects(Promise.race([done, later(100)]), reason === 'cancel' ? { name: 'AbortError' } : /Loop Tavern does not load/)
    globalThis.OfflineAudioContext = Working
    assert.equal((await renderSong(song, length / rate)).length, length)
  })

for (const reason of ['cancel', 'timeout'])
  test('an export ends on ' + reason + ' when an instrument stops answering on the way', async t => {
    const { song, renders } = driven(t), ctrl = new AbortController(), length = 16384
    globalThis.OfflineAudioContext = class extends globalThis.OfflineAudioContext {
      updateScene() {
        super.updateScene()
        if (this.scenes === 4) this.silent = true
      }
    }
    const done = renderSong(song, length / rate, undefined, { signal: ctrl.signal })
    done.catch(() => {})
    while (!renders[0]?.silent) await soon()
    for (let i = 0; i < 50; i++) await soon()
    if (reason === 'cancel') ctrl.abort()
    else t.mock.timers.tick(30_000)
    await assert.rejects(Promise.race([done, later(100)]), reason === 'cancel' ? { name: 'AbortError' } : /Loop Tavern does not answer/)
    // The next export need not wait for this one.
    globalThis.OfflineAudioContext = Object.getPrototypeOf(globalThis.OfflineAudioContext)
    assert.equal((await renderSong(song, length / rate)).length, length)
  })

for (const native of [true, false]) {
  test('cancel lets the old render finish before the retry allocates ' + (native ? 'with suspend()' : 'in Firefox'), async t => {
    const { song, renders, length } = songDesk(t)
    const finish = deferred(), ctrl = new AbortController()
    globalThis.OfflineAudioContext = class extends globalThis.OfflineAudioContext {
      constructor(...args) {
        super(...args)
        if (native) {
          this.suspend = async time => { this.currentTime = time }
          this.resume = async () => {}
        }
      }
      updateScene() {
        super.updateScene()
        if (this === renders[0] && this.scenes === 2) ctrl.abort()
      }
      async startRendering() {
        const sound = native ? new Sound({ length: this.length }) : await super.startRendering()
        if (this === renders[0]) await finish.promise
        return sound
      }
    }
    const first = renderSong(song, length / rate, undefined, { signal: ctrl.signal })
    await assert.rejects(Promise.race([first, later(1000)]), { name: 'AbortError' })
    const retry = renderSong(song, length / rate)
    const queued = new AbortController()
    const waiting = renderSong(song, length / rate, undefined, { signal: queued.signal })
    await later(20)
    queued.abort()
    await assert.rejects(Promise.race([waiting, later(100)]), { name: 'AbortError' })
    const allocated = renders.length
    finish.resolve()
    assert.equal((await retry).length, length)
    assert.equal(allocated, 1)
    assert.equal(renders.length, 2)
  })
}

for (const reason of ['timeout', 'cancel']) {
  test('Firefox can stop during module installation on ' + reason, async t => {
    const { song, renders, length } = songDesk(t)
    const pending = deferred(), loading = deferred(), ctrl = new AbortController()
    globalThis.OfflineAudioContext = class extends globalThis.OfflineAudioContext {
      constructor(...args) {
        super(...args)
        if (renders.length === 1) this.audioWorklet.addModule = () => {
          loading.resolve()
          return pending.promise
        }
      }
    }
    const first = renderSong(song, length / rate, undefined, { signal: ctrl.signal })
    await loading.promise
    if (reason === 'cancel') ctrl.abort()
    else t.mock.timers.tick(30_001)
    const expected = reason === 'cancel' ? { name: 'AbortError' } : /timed out/i
    try {
      await assert.rejects(Promise.race([first, later(100)]), expected)
      // No renderer started. The next attempt need not wait for this module.
      const retry = renderSong(song, length / rate)
      assert.equal((await Promise.race([retry, later(1000)])).length, length)
    } finally {
      pending.resolve()
    }
    assert.equal(renders[0].nodes.length, 0)
  })
}

for (const reason of ['processor', 'timeout', 'cancel']) {
  test('Firefox startup does not hang before frame zero on ' + reason, async t => {
    firefox(t)
    const ctx = new Firefox(2, 4096)
    const ctrl = new AbortController()
    const pauses = await renderPauses(ctx, 0, new RenderPace())
    const [gate] = ctx.nodes
    const pending = pauses.at(step)
    // Never acknowledge the first order. No frames, hence no complete event.
    gate.port.postMessage = () => {
      if (reason === 'processor') gate.onprocessorerror?.()
      if (reason === 'cancel') ctrl.abort()
    }
    const expected = reason === 'cancel' ? { name: 'AbortError' } : /processor|timed out/i
    const guard = later(35_000).then(() => 'hung')
    await assert.rejects(Promise.race([pauses.start(ctrl.signal), guard]), expected)
    await assert.rejects(Promise.race([pending, guard]), expected)
    assert.equal(ctx.frame, undefined)
  })
}
