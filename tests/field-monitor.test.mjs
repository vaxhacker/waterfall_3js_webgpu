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
      'sim/field-library', 'sim/field-design', 'sim/field-player', 'sim/field-mic-design', 'sim/field-room', 'sim/config', 'sim/settings',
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
  const changed = { ...m.preset(0), ...m.arrange(5), audioFieldMic8Aim: 75, audioFieldRigDecay: 4.12,
    audioFieldRigSpace: 4, routes: { audioFieldMic3Height: 4, audioFieldRigDecay: 2 } }
  const patch = JSON.parse(JSON.stringify(m.presetPatch(0, changed)))
  const read = m.validateSettings(m.restorePatch(0, patch, () => Error('bad')))
  for (const key of [...m.micKeys, 'routes', 'audioGrains', 'audioLevel', 'audioFieldTake']) assert.deepEqual(read[key], changed[key], key)
})

function audioGraph() {
  const connections = new Map(), markers = [], modules = [], processors = []
  function make(kind, level = 1) {
    const output = []
    const node = {
      kind, gain: { value: level }, offset: { value: 0 },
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
      node.messages = []
      node.id = id
      node.options = options
      node.port = { postMessage(message) { node.messages.push(message) }, close() { node.closed = true } }
      processors.push(node)
      return node
    },
  }
  const nodes = { ctx, gain: value => make('gain', value), set(param, value) { param.value = value } }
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
  assert.equal(room.levels[7], .25)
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
  processors[1].onprocessorerror()
  assert.equal(room.state(), 'unavailable')
  assert.equal(dry.gain.value, 1)
  room.close()
  assert.equal(edges(stereo).length, 0)
  assert.equal(edges(quad).length, 0)
})

test('unsupported audio worklet leaves the exact direct gain and avoids repeated loads', async () => {
  const { nodes, ctx } = audioGraph()
  let loads = 0
  ctx.audioWorklet.addModule = async () => { loads++; throw Error('unavailable') }
  const room = m.createFieldRoom(nodes, nodes.gain(1))
  room.update(m.arrange(0))
  await room.ready
  for (let i = 0; i < 40; i++) room.update(m.arrange(1))
  assert.equal(room.state(), 'unavailable')
  assert.equal(loads, 1)
  room.close()
})

test('local quad wins a pending take, trims keep it, ejection releases it even on decode failure', async () => {
  const { nodes, ctx, finish, processors } = audioGraph()
  const settings = { ...m.defaults, ...m.arrange(2), audioFieldTake: 3, audioField: 70 }
  let cancelled = 0, disconnected = 0, old
  const takes = []
  const sample = take => ({ take, start: 0, buffer: {
    length: 8, sampleRate: 4, duration: 2, numberOfChannels: take < 0 ? 4 : 2,
    getChannelData(c) { return new Float32Array(8).fill(c / 4) },
  } })
  const pending = new Promise(done => { old = done })
  let first = true
  const shelf = {
    request() {
      const ready = first ? pending : Promise.resolve(undefined)
      first = false
      return { ready, release() { cancelled++ } }
    },
    async quad() { return sample(-1) },
    listen(key, clip) {
      takes.push(clip.take)
      return { clip, key, references: 1, started: ctx.currentTime, duration: 2, disconnect() { disconnected++ } }
    },
  }
  const substitute = nodes.gain(1)
  const player = m.createFieldPlayer(nodes, shelf, nodes.gain(1), substitute)
  const area = { decay: 2.3, cutoff: 5500, scatter: .7, predelay: .08 }
  player.update(settings, area)
  const previous = player.ready
  const source = player.read().source
  await source.load({ name: 'Forest.wav' }, 0)
  old(sample(3))
  await previous
  assert.equal(cancelled, 1)
  assert.equal(source.name, 'Forest.wav')
  assert.equal(player.read().peaks[1], .75)
  ctx.currentTime = .2
  player.schedule({ ...settings, audioFieldIn: 12 })
  assert.equal(source.area, area)
  assert.equal(processors[0].messages.at(-1).space.decay, area.decay)
  assert.deepEqual(takes, [-1, -1])
  source.restore()
  await player.ready
  finish()
  assert.equal(source.name, '')
  assert.equal(player.read().state, 'fallback')
  assert.equal(substitute.gain.value, 1)
  assert.equal(disconnected, 2)
  player.close()
  await assert.rejects(source.load({ name: 'Stale.wav' }, 0))
})

test('eject and take changes silence private quad before waiting for the next recording', async () => {
  for (const action of ['eject', 'switch']) {
    const { nodes, ctx, finish } = audioGraph()
    const settings = { ...m.defaults, audioFieldTake: 1, audioField: 80 }
    let resume
    const delayed = new Promise(resolve => { resume = resolve })
    const sample = take => ({ take, start: 0, buffer: {
      length: 8, sampleRate: 4, duration: 2, numberOfChannels: take < 0 ? 4 : 2,
      getChannelData() { return new Float32Array(8) },
    } })
    let reads = 0, gate, retired = 0
    const shelf = {
      request() { return { ready: reads++ ? delayed : Promise.resolve(sample(1)), release() {} } },
      async quad() { return sample(-1) },
      listen(key, clip, region, output) {
        if (clip.take < 0) gate = output.gain
        return { clip, key, references: 1, started: ctx.currentTime, duration: 2,
          disconnect() { if (clip.take < 0) retired++ } }
      },
    }
    const player = m.createFieldPlayer(nodes, shelf, nodes.gain(1), nodes.gain(0))
    player.update(settings)
    await player.ready
    const source = player.read().source
    await source.load({ name: 'Local.wav' }, 0)
    finish()
    assert.equal(gate.value, 1)
    ctx.currentTime = 1
    if (action === 'eject') source.restore()
    else player.update({ ...settings, audioFieldTake: 2 })
    assert.equal(source.name, '')
    assert.equal(gate.value, 0, action + ' fades the local file before the download resolves')
    finish()
    assert.equal(retired, 1)
    assert.equal(player.read().state, 'loading')
    const recorded = action === 'eject' ? 1 : 2
    resume(sample(recorded))
    await player.ready
    assert.equal(player.read().take, recorded)
    player.close()
    assert.equal(retired, 1)
  }
})

test('each optional recording has source and rights notices, a short preview and a bounded MP3', async () => {
  const { readFile, stat } = await import('node:fs/promises')
  const text = await readFile('public/THIRD-PARTY-NOTICES.txt', 'utf8')
  const previews = JSON.parse(await readFile('src/ui/field-previews.json', 'utf8'))
  assert.match(text, /creativecommons.org\/publicdomain\/zero\/1.0\//)
  assert.equal(m.fieldRecordings[0].file, 'water')
  const peaks = new Set()
  for (const { file, source } of m.fieldRecordings) {
    const trace = previews[file]
    assert.equal(Buffer.from(trace,'base64').length, 128)
    peaks.add(trace)
    assert.ok(text.includes(source), source)
    if (file === 'water') continue
    const path = `audio/field/${file}.mp3`
    const { size } = await stat(`public/${path}`)
    assert.ok(text.includes(path))
    assert.ok(size > 600000 && size < 700000)
  }
  assert.equal(peaks.size, m.fieldRecordings.length)
})
