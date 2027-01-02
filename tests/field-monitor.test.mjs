import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: ['src/sim/field-monitor.ts'],
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
})
const { createFieldMonitor } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('Field reports the noise substitute without inventing a recording position', () => {
  const monitor = createFieldMonitor({ currentTime: 0 })
  assert.deepEqual(monitor.read(), { state: 'loading' })
  monitor.loaded(undefined)
  assert.deepEqual(monitor.read(), { state: 'fallback' })
})

test('Field analyses each clip on demand, skips the folded head and follows each cue clock', () => {
  const ctx = { currentTime: 1 }
  const a = createFieldMonitor(ctx)
  const b = createFieldMonitor(ctx)
  const tracks = [[1, -1, 0.5, 0, -0.5, -0.25], [-1, 1, -0.5, 0.75, 0.25, 0]]
  let reads = 0
  const clip = {
    start: 0.5,
    buffer: {
      numberOfChannels: 2, sampleRate: 4, length: 6, duration: 1.5,
      getChannelData(c) { reads++; return tracks[c] },
    },
  }
  a.loaded(clip)
  ctx.currentTime = 2.75
  b.loaded(clip)
  assert.equal(reads, 0)
  const first = a.read()
  assert.deepEqual([...first.peaks], [-0.5, 0.5, 0, 0.75, -0.5, 0.25, -0.25, 0])
  assert.equal(first.duration, 1)
  assert.equal(first.position, 0.75)
  assert.equal(b.read().position, 0)
  assert.equal(first.peaks, b.read().peaks)
  ctx.currentTime = 19.25
  assert.equal(a.read().position, 0.25)
  assert.equal(b.read().position, 0.5)
  assert.equal(reads, 2)
})

const { outputFiles: extras } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      'audio/kernel', 'sim/audio-render', 'sim/rivet-kits', 'sim/audio-module', 'sim/field-library', 'sim/field-design', 'sim/field-player', 'sim/field-mic-design', 'sim/field-room', 'sim/config', 'sim/settings',
      'sim/modulation', 'sim/mixer', 'ui/instrument-catalog', 'ui/mixer-address',
    ].map(name => `export * from './src/${name}'`).join('\n'),
  },
  platform:'node', format:'esm', bundle:true, write:false, minify:true, target:'es2022',
  define: { AudioWorkletNode: 'FieldDriver' },
  banner: { js: 'class FieldDriver { constructor(ctx,id,options) { return ctx.processor(id,options) } }' },
})
const m = await import(`data:text/javascript;base64,${Buffer.from(extras[0].contents).toString('base64')}`)

test('legacy scenes keep their exact Fg2 loop and new controls save on Field alone', () => {
  const legacy = { ...m.defaults }
  const changed = { ...m.preset(0), audioFieldTake: 3, audioFieldIn: 15, audioFieldOut: 73,
    audioFieldAttack: 32, audioFieldRelease: 16, routes: { audioFieldOut: 3 } }
  for (const key of Object.keys(m.fieldDials.controls)) {
    delete legacy[key]
    assert.equal(m.instrumentFor(key), 'field')
    assert.ok(m.assignable(key))
    assert.deepEqual(m.mixerAddress(key), { track:'Field', device:'Source' })
  }
  assert.deepEqual(m.validateSettings(legacy), m.defaults)
  const patch = m.presetPatch(0, changed)
  const read = m.validateSettings(m.restorePatch(0, JSON.parse(JSON.stringify(patch)), () => Error('bad')))
  for (const key of [...Object.keys(m.fieldDials.controls), 'routes', 'audioApollo', 'audioGrains'])
    assert.deepEqual(read[key], changed[key], key)
  assert.throws(() => m.validateSettings({ ...changed, audioFieldTake: m.fieldRecordings.length }))
})

test('wave boundaries are sample-aligned at device rates and every fade remains bounded', () => {
  const original = m.fieldRegion(m.defaults)
  for (const rate of [16000, 22050, 32000, 44100, 48000, 96000, 192000]) {
    const clip = { start: .35, buffer: { length: rate * 24, sampleRate: rate } }
    const whole = m.fieldWindow(clip, original)
    assert.equal(whole.shaped, false)
    // 350 ms is a half-frame boundary at 22.05 kHz.
    assert.equal(whole.frames + Math.round(whole.offset * rate), clip.buffer.length)
    assert.ok(Math.abs(whole.duration - 23.65) * rate <= .500001)
    for (const [start, end, attack, release] of [[0, 80, 0, 0], [43, 74, 33, 12], [99, 1, 50, 50]]) {
      const region = m.fieldRegion({ audioFieldIn: start, audioFieldOut: end,
        audioFieldAttack: attack, audioFieldRelease: release })
      const cut = m.fieldWindow(clip, region)
      assert.ok(cut.duration > .23 && cut.duration < 23.65)
      assert.ok(cut.offset + cut.duration < 24.0001)
      assert.ok(cut.rate >= 8000)
      assert.equal(cut.frames / cut.rate, cut.duration)
      const samples = new Float32Array(cut.frames)
      m.fieldEnvelope(samples, cut.rate, region)
      assert.equal(samples[0], 0)
      assert.equal(samples.at(-1), 0)
      assert.ok(samples[samples.length >> 1] > .999)
      assert.ok(samples.every(x => Number.isFinite(x) && x >= 0 && x <= 1))
    }
  }
})

test('silent optional takes do not fetch and rapid changes cannot resurrect a stale decode', async () => {
  const ctx = { currentTime: 0 }
  let decodes = 0, drops = 0, starts = 0
  const downloads = []
  const shelf = {
    request(index) {
      let resolve
      const ready = new Promise(finish => { resolve = finish })
      downloads.push({ index, resolve })
      decodes++
      return { ready, release() { drops++ } }
    },
    listen(key, clip) {
      starts++
      return { clip, key, references: 1, started: ctx.currentTime, duration: 8, disconnect() {} }
    },
  }
  const gain = () => ({ connect() {}, gain: {} })
  const player = m.createFieldPlayer({ ctx, gain, set() {} }, shelf, gain(), gain())
  const selected = { ...m.defaults, audioFieldTake: 2, audioField: 70 }
  player.update({ ...selected, audioField: 0 })
  assert.equal(player.read(), undefined)
  assert.equal(decodes, 0)
  player.update(selected)
  const slow = player.ready
  for (let i = 0; i < 400; i++) {
    ctx.currentTime = i / 10000
    player.update({ ...selected, audioFieldTake: 3 })
  }
  assert.equal(drops, 1)
  assert.equal(decodes, 1, 'the sweep coalesces while device time is inside the edit window')
  ctx.currentTime = .1
  const live = { ...selected, audioFieldTake: 3 }
  player.update(live)
  const clip = { start: 0, buffer: { length: 8, numberOfChannels: 0, duration: 8, sampleRate: 1 } }
  downloads[1].resolve(clip)
  await player.ready
  downloads[0].resolve(clip)
  await slow
  assert.equal(player.read().take, 3)
  for (let i = 1; i < 36000; i++) {
    ctx.currentTime = .1 + i/60
    player.update(live)
  }
  assert.equal(starts, 1)
  assert.equal(decodes, 2)
  player.close()
  player.update(selected)
  assert.equal(decodes, 2)
})

test('all mic parameters belong to Field, survive sharing and default to dry on legacy scenes', () => {
  const legacy = { ...m.defaults }
  for (const key of m.micKeys) {
    delete legacy[key]
    assert.equal(m.instrumentFor(key), 'field')
    assert.ok(m.assignable(key))
    assert.deepEqual(m.mixerAddress(key), { track: 'Field', device: 'Source' })
  }
  assert.deepEqual(m.validateSettings(legacy), m.defaults)
  assert.equal(m.defaults.audioFieldRigEnable, 0)
  const changed = { ...m.preset(0), ...m.arrange(5), audioFieldMic8Aim: 75, audioFieldRigWet: 41, audioFieldRigResponse: 1,
    audioFieldRigSpace: 2, routes: { audioFieldMic3Height: 4, audioFieldRigWet: 2 } }
  const patch = JSON.parse(JSON.stringify(m.presetPatch(0, changed)))
  const read = m.validateSettings(m.restorePatch(0, patch, () => Error('bad')))
  for (const key of [...m.micKeys, 'routes', 'audioGrains', 'audioLevel', 'audioFieldTake']) assert.deepEqual(read[key], changed[key], key)
})

function audioGraph() {
  const connections = new Map(), markers = [], modules = [], processors = []
  function make(kind, level = 1) {
    const output = []
    const node = {
      kind, gain: {
        value: level,
        cancelScheduledValues(time) { this.cancelled = time },
        setValueAtTime(value) { this.value = value },
      }, offset: { value: 0 },
      connect(to, from = 0, at = 0) { output.push({ to, from, at }); return to },
      disconnect(to) {
        for (let i = output.length - 1; i >= 0; i--) if (!to || output[i].to === to) output.splice(i, 1)
      },
    }
    connections.set(node, output)
    return node
  }
  const ctx = {
    state: 'running', currentTime: 0, destination: make('output'),
    audioWorklet: { async addModule(url) { modules.push(url) } },
    createChannelSplitter: () => make('split'),
    createChannelMerger: () => make('merge'),
    createConstantSource() {
      const node = Object.assign(make('marker'), { start() {}, stop() {} })
      markers.push(node)
      return node
    },
    processor(id, options) {
      const node = make('worklet')
      node.context = ctx
      node.messages = []
      node.id = id
      node.options = options
      node.port = { postMessage(message) { node.messages.push(message) }, close() { node.closed = true } }
      processors.push(node)
      return node
    },
  }
  const set = (param, value) => { param.value = value }
  const nodes = { ctx, gain: value => make('gain', value), set, initialize: set }
  const finish = () => { for (const node of markers.splice(0)) node.onended?.() }
  return { nodes, ctx, modules, processors, finish, edges: node => connections.get(node) }
}

test('stereo bypass loads no processor, quad folds by side and the recording strip has no feedback edge', async () => {
  const { nodes, ctx, modules, processors, finish, edges } = audioGraph()
  const target = nodes.gain(1)
  const room = m.createFieldRoom(nodes, target)
  room.update(m.defaults)
  const stereo = room.input(2), dry = edges(stereo)[0].to
  assert.equal(dry.gain.value, 1)
  assert.equal(modules.length, 0)
  const quad = room.input(4)
  assert.equal(quad.channelCount, 4)
  assert.equal(quad.channelInterpretation, 'discrete')
  const split = edges(quad)[0].to
  assert.deepEqual(edges(split).map(({ from, at }) => [from, at]), [[0, 0], [1, 1], [2, 0], [3, 1]])
  const fold = edges(edges(split)[0].to)[0].to
  assert.equal(fold.gain.value, .5)
  assert.equal(edges(fold)[0].to, dry)
  const s = { ...m.arrange(2), audioFieldRigMix: 50 }
  room.update(s)
  assert.equal(room.state(), 'loading')
  assert.equal(dry.gain.value, 0, 'a required room is silent until connected')
  await room.ready
  assert.equal(room.state(), 'active')
  const [work] = processors
  const wet = edges(work)[0].to
  assert.equal(work.options.numberOfInputs, 2)
  assert.deepEqual(work.options.outputChannelCount, [2])
  assert.equal(edges(quad)[1].to, work)
  assert.equal(edges(quad)[1].at, 1)
  assert.equal(edges(stereo)[1].at, 0)
  assert.equal(edges(wet)[0].to, target)
  assert.equal(edges(dry)[0].to, target)
  assert.equal(edges(target).length, 0)
  assert.ok(Math.abs(dry.gain.value - .5) < 1e-6)
  assert.equal(dry.gain.value + wet.gain.value, 1)
  work.port.onmessage({ data: new Float32Array(8).fill(.25) })
  room.update(m.defaults)
  assert.equal(dry.gain.value, 1)
  assert.equal(wet.gain.value, 0)
  ctx.currentTime = .05
  room.update(s)
  finish()
  assert.equal(room.state(), 'active', 'quick A/B cancels retirement')
  room.update(m.defaults)
  finish()
  assert.ok(work.closed)
  assert.equal(room.levels[0], 0)
  assert.equal(edges(stereo).length, 1)
  assert.equal(edges(quad).length, 1)
  room.update(s)
  await room.ready
  assert.equal(modules.length, 1)
  const cause = Error('process failed')
  const errors = [], remove = m.onAudioKernelFailure(error => errors.push(error))
  try { processors[1].onprocessorerror(cause) } finally { remove() }
  assert.equal(room.state(), 'unavailable')
  assert.equal(errors.length, 1)
  assert.match(errors[0].message, /Field Room.*processor stopped/)
  assert.equal(errors[0].cause, cause)
  assert.equal(dry.gain.value, 0)
  assert.equal(dry.gain.cancelled, ctx.currentTime)
  assert.equal(edges(stereo).length, 1)
  assert.equal(edges(quad).length, 1)
  room.update(m.defaults)
  assert.equal(dry.gain.value, 1, 'explicit bypass restores the direct recording')
  room.update(s)
  assert.equal(dry.gain.value, 0)
  assert.equal(processors.length, 2, 'no per-frame retry of a failed processor')
  room.close()
  assert.equal(edges(stereo).length, 0)
  assert.equal(edges(quad).length, 0)
})

test('a recording that plays goes on until its mics can take over, and one that begins with them waits', async t => {
  for (const offline of [false, true]) await t.test(offline ? 'export' : 'playback', async () => {
    const { nodes, ctx, processors, edges } = audioGraph()
    if (offline) ctx.startRendering = () => {}
    const glides = []
    nodes.set = (param, value, seconds) => { param.value = value; glides.push([param, value, seconds]) }
    ctx.currentTime = 1
    const room = m.createFieldRoom(nodes, nodes.gain(1))
    const dry = edges(room.input(2))[0].to
    room.update(m.defaults)
    room.update(m.arrange(0))
    room.update(m.arrange(0))
    assert.equal(room.state(), 'loading')
    assert.equal(dry.gain.value, 1)
    assert.deepEqual(glides, [])
    await room.ready
    // Both sides move in the same glide of 14 ms.
    const wet = edges(processors[0])[0].to
    assert.deepEqual(glides, [[dry.gain, 0, .014], [wet.gain, 1, .014]])
    const late = m.createFieldRoom(nodes, nodes.gain(1))
    const waiting = edges(late.input(2))[0].to
    late.update(m.arrange(0))
    assert.equal(waiting.gain.value, 0)
    for (const each of [room, late]) each.close()
  })
  const { nodes, ctx, edges } = audioGraph()
  ctx.currentTime = 1
  ctx.audioWorklet.addModule = async () => { throw Error('blocked') }
  const room = m.createFieldRoom(nodes, nodes.gain(1))
  const dry = edges(room.input(2))[0].to
  room.update(m.defaults)
  room.update(m.arrange(0))
  await room.ready
  assert.equal(room.state(), 'unavailable')
  assert.equal(dry.gain.value, 0, 'mics that failed leave the strip silent')
  room.close()
})

test('mic meter reads share a subscription, expire stale peaks and never wake a bypassed room', async () => {
  const { nodes, ctx, processors } = audioGraph()
  const room = m.createFieldRoom(nodes, nodes.gain(1))
  room.update(m.arrange(0))
  await room.ready
  const [work] = processors
  const requests = () => work.messages.filter(m => m === 'watch').length
  assert.equal(work.options.processorOptions.live, true)
  assert.equal(requests(), 0)
  const peaks = room.levels
  work.port.onmessage({ data: new Float32Array(8).fill(.25) })
  assert.equal(room.levels, peaks)
  assert.equal(room.levels[7], .25)
  assert.equal(requests(), 1)
  ctx.currentTime = .41
  assert.ok(room.levels.every(p => p === 0))
  assert.equal(requests(), 2)
  work.port.onmessage({ data: new Float32Array(8).fill(.5) })
  assert.equal(room.levels[7], .5)
  room.update(m.defaults)
  ctx.currentTime = 1
  assert.equal(room.levels[7], 0)
  assert.equal(requests(), 2)
  room.close()
})

test('a refused Field Room mutes the recording and invalidates the entire export', async t => {
  const { nodes, ctx, edges } = audioGraph()
  ctx.startRendering = () => {}
  const cause = Error('blocked'), errors = []
  t.after(m.onAudioKernelFailure(error => errors.push(error)))
  let loads = 0
  ctx.audioWorklet.addModule = async () => { loads++; throw cause }
  const room = m.createFieldRoom(nodes, nodes.gain(1))
  const dry = edges(room.input(2))[0].to
  room.update(m.arrange(0))
  await room.ready
  for (let i = 0; i < 40; i++) room.update(m.arrange(1))
  assert.equal(room.state(), 'unavailable')
  assert.equal(loads, 1)
  assert.equal(dry.gain.value, 0)
  assert.equal(errors.length, 1)
  assert.match(errors[0].message, /Field Room.*startup failed/)
  assert.equal(errors[0].cause, cause)
  assert.throws(() => m.checkAudioRender(ctx), /Field Room stopped during export/)
  room.update(m.defaults)
  assert.equal(dry.gain.value, 1)
  assert.throws(() => m.checkAudioRender(ctx), /Field Room stopped during export/)
  room.close()
})

test('a late load rejection cannot mute a recording after explicit bypass', async t => {
  const { nodes, ctx, edges } = audioGraph()
  const errors = []
  t.after(m.onAudioKernelFailure(error => errors.push(error)))
  let reject
  ctx.audioWorklet.addModule = () => new Promise((_, fail) => { reject = fail })
  const room = m.createFieldRoom(nodes, nodes.gain(1))
  const dry = edges(room.input(2))[0].to
  room.update(m.arrange(0))
  assert.equal(dry.gain.value, 0)
  room.update(m.defaults)
  reject(Error('stale'))
  await room.ready
  assert.equal(room.state(), 'off')
  assert.equal(dry.gain.value, 1)
  assert.deepEqual(errors, [])
  room.close()
})

test('a late quad input failure retires the existing room without opening the direct fold', async t => {
  const { nodes, processors, edges } = audioGraph()
  const gain = nodes.gain
  nodes.gain = value => {
    const node = gain(value)
    const connect = node.connect
    node.connect = (to, ...ports) => {
      if (to === processors[0] && ports[1] === 1) throw cause
      return connect(to, ...ports)
    }
    return node
  }
  const room = m.createFieldRoom(nodes, nodes.gain(1))
  const dry = edges(room.input(2))[0].to
  const cause = Error('quad connection refused'), errors = []
  t.after(m.onAudioKernelFailure(error => errors.push(error)))
  room.update(m.arrange(0))
  await room.ready
  const [work] = processors
  room.input(4)
  assert.equal(room.state(), 'unavailable')
  assert.equal(dry.gain.value, 0)
  assert.equal(work.closed, true)
  assert.equal(errors[0].cause, cause)
  room.close()
})

test('a failed Field Room settings message disconnects the processor and keeps both recording paths silent', async t => {
  const { nodes, ctx, processors, edges } = audioGraph()
  const room = m.createFieldRoom(nodes, nodes.gain(1))
  const dry = edges(room.input(2))[0].to
  const errors = [], cause = Error('message refused')
  t.after(m.onAudioKernelFailure(error => errors.push(error)))
  room.update(m.arrange(0))
  await room.ready
  const [work] = processors
  work.port.postMessage = data => { if (data !== null) throw cause }
  ctx.currentTime += .1
  room.update(m.arrange(1))
  assert.equal(room.state(), 'unavailable')
  assert.equal(dry.gain.value, 0)
  assert.equal(work.closed, true)
  assert.equal(edges(work).length, 0)
  assert.equal(errors[0].cause, cause)
  room.close()
})

test('Glass rain is a built-in quad take and survives a saved mic scene', async t => {
  const take = m.fieldRecordings.findIndex(r => r.name === 'Glass rain')
  assert.equal(take, 5)
  const s = { ...m.preset(0), audioFieldTake: take, audioFieldRigEnable: 1 }
  const read = m.validateSettings(m.restorePatch(0, m.presetPatch(0, s), () => Error('bad patch')))
  assert.equal(read.audioFieldTake, take)
  assert.equal(read.audioFieldRigEnable, 1)
  assert.deepEqual(m.fieldRecordings.filter(r => r.channels === 4).map(r => r.file),
    ['glass-rain', 'odenwald', 'tay', 'thunder', 'bronx', 'sterling'])
  const files = []
  const before = globalThis.document
  globalThis.document = { getElementById: () => null }
  t.after(() => {
    if (before === undefined) delete globalThis.document
    else globalThis.document = before
  })
  t.mock.method(globalThis, 'fetch', async url => {
    files.push(url)
    return new Response(new Uint8Array([1, 2, 3]))
  })
  let channels = 2
  const ctx = { sampleRate: 48000, decodeAudioData: async () => ({ duration: 24, numberOfChannels: channels }) }
  const shelf = m.fieldLibrary(ctx, () => Promise.resolve(undefined), () => .35)
  assert.equal(await shelf.request(take).ready, undefined, 'do not treat collapsed audio as four speakers')
  channels = 4
  const clip = await shelf.request(take).ready
  assert.equal(clip.buffer.numberOfChannels, 4)
  assert.equal(clip.start, .35)
  assert.strictEqual(await shelf.request(take).ready, clip)
  assert.deepEqual(files, Array(2).fill('audio/field/glass-rain.ogg'))
  shelf.close()
})

test('takes have short previews, bounded audio and either credits or a local generator', async () => {
  const { readFile, stat } = await import('node:fs/promises')
  const text = await readFile('public/THIRD-PARTY-NOTICES.txt', 'utf8')
  const previews = JSON.parse(await readFile('src/ui/field-previews.json', 'utf8'))
  assert.match(text, /creativecommons.org\/publicdomain\/zero\/1.0\//)
  assert.equal(m.fieldRecordings[0].file, 'water')
  const peaks = new Set()
  for (const { file, source, rear, channels, format = 'mp3' } of m.fieldRecordings) {
    const trace = previews[file]
    assert.equal(Buffer.from(trace,'base64').length, 128)
    peaks.add(trace)
    if (file === 'glass-rain') assert.ok((await stat(source)).isFile())
    else assert.ok(text.includes(source), source)
    if (rear) assert.ok(text.includes(rear), rear)
    if (file === 'water') continue
    const path = `audio/field/${file}.${format}`
    if (file !== 'glass-rain') assert.ok(text.includes(path), path)
    if (channels === 4) {
      const opus = await readFile(`public/${path}`)
      assert.ok(opus.length < 800000)
      const head = opus.indexOf('OpusHead')
      assert.ok(head > 0)
      assert.equal(opus[head + 9], 4)
      continue
    }
    const { size } = await stat(`public/${path}`)
    assert.ok(size > 600000 && size < 700000)
  }
  assert.equal(peaks.size, m.fieldRecordings.length)
})

test('a scene can start a field read early, cancel a skipped take and share the next read with playback', async t => {
  const before = globalThis.document
  globalThis.document = { getElementById: () => null }
  t.after(() => {
    if (before === undefined) delete globalThis.document
    else globalThis.document = before
  })
  const reads = []
  t.mock.method(globalThis, 'fetch', async (url, { signal }) => {
    reads.push(signal)
    return new Response(new Uint8Array([1]))
  })
  const ctx = { sampleRate: 48000, decodeAudioData: async () => ({ duration: 12, numberOfChannels: 2 }) }
  const shelf = m.fieldLibrary(ctx, () => Promise.resolve(undefined), () => 0)
  shelf.prefetch(1)
  shelf.prefetch(1)
  assert.equal(reads.length, 1)
  shelf.prefetch(2)
  assert.ok(reads[0].aborted)
  const player = shelf.request(2)
  shelf.prefetch(0)
  assert.equal(reads.length, 2)
  assert.ok(!reads[1].aborted)
  const clip = await player.ready
  assert.equal(clip.take, 2)
  assert.equal(await shelf.request(2).ready, clip)
  player.release()
  shelf.close()
})

for (const fault of ['offline', 'truncated']) {
  test(`Rivet · ${fault} samples fall back and retry only after a scene change`, async () => {
    const { nodes, ctx } = audioGraph()
    let requests = 0
    const bank = m.rivetTape(ctx, async file => {
      assert.equal(file, 'audio/rivet-kits.wav')
      requests++
      if (requests === 1 && fault === 'offline') throw Error('Offline')
      return { duration: requests === 1 ? 2 : 3 }
    })
    const a = m.rivetKits(nodes, bank), b = m.rivetKits(nodes, bank)
    a.update(0)
    assert.equal(requests, 0)
    a.update(1)
    b.update(2)
    assert.equal(a.ready, b.ready)
    await a.ready
    assert.equal(bank.tape, undefined)
    assert.equal(a.play(0, ctx.destination, 1, 1, 1, 1, 0), false)
    for (let i = 0; i < 60; i++) a.update(1)
    assert.equal(requests, 1)
    m.nextScene(ctx)
    a.update(1)
    b.update(2)
    await Promise.all([a.ready, b.ready])
    assert.equal(requests, 2)
    assert.equal(bank.tape.duration, 3)
    m.nextScene(ctx)
    b.update(1)
    assert.equal(requests, 2)
  })
}

test('Field Room ignores redundant frames, sends changed paths and retires with the IR indicator off', async () => {
  const { nodes, processors, ctx, finish } = audioGraph()
  const room = m.createFieldRoom(nodes, nodes.gain(1))
  const s = { ...m.arrange(0), audioFieldRigSpace: m.sceneIR, audioFieldRigWet: 50 }
  const area = { decay: 1, cutoff: 8000, scatter: .62, predelay: .02,
    atMic: x => [{ delay: .03, gain: .5, pan: x * 2 - 1 }] }
  room.update(s, area)
  assert.equal(room.impulse, false)
  await room.ready
  assert.equal(room.impulse, true)
  const [work] = processors
  const tick = (next, landscape = area) => { ctx.currentTime += .03; room.update(next, landscape) }
  tick(s)
  const before = work.messages.length
  tick({ ...s }, { ...area })
  assert.equal(work.messages.length, before)
  tick(s, { ...area, atMic: () => [{ delay: .31, gain: .25, pan: .7 }] })
  assert.equal(work.messages.length, before + 1)
  assert.equal(work.messages.at(-1).space.paths[0].delay, .31)
  tick({ ...s, audioFieldRigWet: 0 })
  assert.equal(room.impulse, false)
  tick(s)
  assert.equal(room.impulse, true)
  tick({ ...s, audioFieldRigEnable: 0 })
  assert.equal(room.impulse, false)
  finish()
  assert.equal(work.closed, true)
  room.close()
})

test('Rivet loads the drum samples once and keeps each deck’s kit independent', async () => {
  const { nodes, ctx } = audioGraph()
  const hits = [], requests = []
  const read = async file => { requests.push(file); return { file, duration: 3 } }
  const tapes = m.rivetTape(ctx, read)
  const gain = nodes.gain
  nodes.gain = level => {
    const out = gain(level)
    Object.assign(out.gain, { setValueAtTime() {}, linearRampToValueAtTime() {} })
    return out
  }
  const positions = []
  nodes.pan = () => {
    const pan = {}
    positions.push(pan)
    return Object.assign(gain(1), { pan })
  }
  ctx.createBufferSource = () => ({
    playbackRate: {}, connect() {},
    start(time, at, length) { hits.push({ file: this.buffer.file, rate: this.playbackRate.value, time, at, length }) },
    stop(end) { hits.at(-1).end = end },
  })
  const a = m.rivetKits(nodes, tapes), b = m.rivetKits(nodes, tapes)
  const drum = (deck, voice) => deck.play(voice, ctx.destination, 2, 1.5, .5, .7, -.35)
  a.update(0)
  b.update(0)
  assert.deepEqual(requests, [])
  a.update(1)
  b.update(2)
  assert.equal(drum(a, 0), false, 'synth covers the download')
  assert.equal(a.ready, b.ready)
  await b.ready
  assert.deepEqual(requests, ['audio/rivet-kits.wav'])
  for (const voice of [0, 1, 2]) {
    assert.equal(drum(a, voice), true)
    assert.equal(drum(b, voice), true)
  }
  assert.deepEqual(hits.map(hit => hit.at), [0, 1.5, .625, 2.125, 1.125, 2.625])
  assert.ok(hits.every(h => h.time === 2 && h.rate === 1.5 && h.end <= h.time + h.length / h.rate))
  assert.deepEqual(hits.map(h => h.end), [.29, .29, .22, .22, .095, .095].map(tail => 2 + tail * .5))
  assert.deepEqual(positions.map(pan => pan.value), [0, 0, 0, 0, -.35, -.35])
  a.update(0)
  assert.equal(drum(a, 0), false)
  assert.equal(drum(b, 0), true)
  assert.equal(requests.length, 1)
})

test('old sample layers drop out of saves, links, tours and routing without changing any other app', () => {
  const arm = key => ({ key, low: 0, high: 100, at: 50, home: 50, curve: 1 })
  const retired = { audioNightGlass: 76, audioNightBank: 1 }
  const old = { ...retired, audioField: 39, audioBreakKit: 2, audioDrift: 37, audioDetune: 8,
    routes: { audioNightGlass: 1, audioField: 4 }, routeAmounts: { audioNightGlass: { 1: .5 } },
    octopus: { source: 'octopusInput', targets: [arm('audioNightGlass'), arm('audioField')] } }
  const patch = { $mix: 1, ...old }
  const file = { ...m.defaults, ...old }
  delete file.audioChoirDrift
  delete file.audioChoirDetune
  delete file.audioCricketDistance
  delete file.audioCricketSeed
  // A relative edit of Hidden Sanctuary used seed 445 for both voices.
  // The full file and untitled stop use the original global defaults.
  for (const [restored, seed] of [[m.validateSettings(file), 271],
    [m.validateSettings(m.restorePatch(0, patch, () => Error('bad'))), 445],
    [{ ...m.defaults, ...m.readTourPatch(patch) }, 271]]) {
    assert.equal(restored.audioField, 39)
    assert.equal(restored.audioBreakKit, 2)
    assert.equal(restored.audioDrift, 37)
    assert.equal(restored.audioDetune, 8)
    assert.equal(restored.audioChoirDrift, m.defaults.audioChoirDrift)
    assert.equal(restored.audioChoirDetune, m.defaults.audioChoirDetune)
    assert.equal(restored.audioNatureSeed, seed)
    assert.equal(restored.audioCricketSeed, seed)
    assert.equal(restored.audioCricketDistance, m.defaults.audioCricketDistance)
    assert.deepEqual(restored.routes, { audioField: 4 })
    assert.deepEqual(restored.routeAmounts, {})
    assert.deepEqual(restored.octopus.targets, [arm('audioField')])
    for (const key of Object.keys(retired)) {
      assert.ok(!Object.hasOwn(restored, key))
      assert.ok(!Object.hasOwn(m.controls, key))
    }
  }
  assert.deepEqual(m.validateSettings({ ...file, octopus: { ...old.octopus, source: 'audioNightBank' } }).octopus, m.defaults.octopus)
  assert.throws(() => m.validateSettings({ ...file,
    octopus: { source: 'audioNightBank', targets: [arm('audioNightBanq')] } }))
  assert.throws(() => m.readTourPatch({ ...patch, audioNightBanq: 1 }))
})

test('sample choices round-trip and all original recording indexes stay in place', () => {
  assert.deepEqual(m.fieldRecordings.map(r => r.file), ['water', 'waterfall', 'forest', 'shore', 'canopy', 'glass-rain',
    'garden', 'spillway', 'cistern', 'breakwater', 'seran', 'keppel', 'bako', 'odenwald', 'tay',
    'thunder', 'bronx', 'sterling', 'bog', 'ghost-shore', 'relay'])
  const changed = { ...m.preset(0), audioFieldTake: 20, audioBreakKit: 2, audioChoirDrift: 17, audioChoirDetune: 23,
    audioCricketDistance: 13, audioCricketSeed: 822 }
  const patch = JSON.parse(JSON.stringify(m.presetPatch(0, changed)))
  const saved = m.validateSettings(m.restorePatch(0, patch, () => Error('bad')))
  for (const key of ['audioFieldTake', 'audioBreakKit', 'audioChoirDrift', 'audioChoirDetune', 'audioCricketDistance', 'audioCricketSeed']) assert.equal(saved[key], changed[key])
  assert.equal(m.instrumentFor('audioBreakKit'), m.instrumentFor('audioBeat'))
  assert.equal(m.defaults.audioBreakKit, 0)
  for (const key of ['audioChoirDrift', 'audioChoirDetune']) {
    assert.equal(m.instrumentFor(key), 'choir')
    assert.deepEqual(m.mixerAddress(key), { track: 'Choir', device: 'Source' })
  }
})
