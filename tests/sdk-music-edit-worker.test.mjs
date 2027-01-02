// The real embedded WF-33 worker with delivery under the test clock's control.
import assert from 'node:assert/strict'
import { sameBuffer } from './transport/pcm.mjs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'
import { bundle, desk, rate } from './transport/sound-desk.mjs'

const api = await bundle(`
  export { channelRenderer } from '@waterfallmusic/sdk/devices/audio'
  export { MusicProject } from '@waterfallmusic/sdk/project'
  export { EditRenderer } from '@waterfallmusic/sdk/edit-renderer'
  export { MusicTransport, renderParts } from '@waterfallmusic/sdk/transport'
`)
const studio = createRequire(resolve('src/package.json'))
const worker = await build({
  stdin: { contents: "import '@waterfallmusic/sdk/edit-worker'", resolveDir: resolve('examples/mixer') },
  plugins: [{
    name: 'studio-exports',
    setup(builder) {
      builder.onResolve({ filter: /^@waterfallsim\/studio\// }, ({ path }) => ({ path: studio.resolve(path) }))
    },
  }],
  bundle: true, format: 'iife', minify: true, write: false, target: 'es2022',
})
const source = worker.outputFiles[0].text

// Even a terminated worker can have delivered a message to the event loop.
// Save those callbacks so the tests can deliberately dispatch them out of order.
function install(t, instruments = false) {
  const jobs = []
  const saved = ['Worker', 'document'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)])
  t.after(() => {
    for (const [key, descriptor] of saved)
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else delete globalThis[key]
  })
  globalThis.document = { getElementById: id =>
    (id === 'wf33-edit-worker' || (instruments && id === 'music-channel-worker')) && { textContent: source } }
  const render = api.channelRenderer()
  globalThis.Worker = class {
    closed = false
    postMessage(data) {
      if (data.padTakes) return
      const request = structuredClone(data)
      const { id, length } = request
      const reply = data => this.onmessage({ data })
      jobs.push({
        worker: this,
        request,
        reply,
        voices() {
          reply({ id, parts: request.jobs.map(render) })
        },
        // The same three-frame test click as the local receiver in sound-desk.
        clicks() {
          const left = new Float32Array(length)
          for (const note of request.part.notes) {
            const start = Math.round(note.start * rate)
            left.fill(note.velocity, start, start + 3)
          }
          reply({ id, left, right: new Float32Array(length) })
        },
      })
    }
    terminate() { this.closed = true }
  }
  return jobs
}

const dry = parts => parts.voices.find(part => part.source === 'Wf33').buffer

test('the isolated worker and the local WF-33 produce identical stereo samples and releases', async t => {
  const { song, s, transport, ctx, run } = desk(t, api)
  song.receiver.render.mock.restore()
  s.clock(133, 8)
  s.setStep(1, 1, { note: 49, velocity: 85 })
  s.setStep(1, 4, { note: 64, velocity: 106, delayMs: 25 })
  s.setStep(1, 8, { note: 70, velocity: 90 })
  await transport.play()
  assert.equal(transport.playing, true, transport.error)
  const jobs = install(t)
  const self = {}
  runInNewContext(source, { self })
  for (let program = 0; program < 4; program++) {
    s.setChannel(1, { program, pan: [0, 64, 83, 127][program], volume: 89 + program })
    song.receiver.tuneA(436 + program)
    run(ctx.currentTime + 0.08)
    assert.equal(jobs.length, program + 1)
    const { request, reply } = jobs[program]
    const previous = dry(transport.rendered)
    // Public renders are synchronous and never borrow the playing buffer.
    const local = dry(api.renderParts(song, true))
    assert.notEqual(local, previous)
    assert.equal(jobs.length, program + 1)
    self.postMessage = (message, options) => reply(structuredClone(message, options))
    self.onmessage({ data: request })
    const result = dry(transport.rendered)
    assert.notEqual(result, previous)
    assert.equal(result.length, local.length)
    assert.equal(result.sampleRate, local.sampleRate)
    for (const side of [0, 1]) {
      const expected = local.getChannelData(side)
      const samples = result.getChannelData(side)
      const difference = samples.findIndex((value, i) => !Object.is(value, expected[i]))
      assert.equal(difference, -1, 'first differing frame on side ' + side)
    }
  }
})

test('first Play prepares a static WF-33 on the worker and ignores a stopped job', async t => {
  const { song, s, transport } = desk(t, api)
  s.setStep(1, 1, { note: 60, velocity: 90 })
  const jobs = install(t)
  const start = transport.play()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(jobs.length, 1)
  assert.equal(song.receiver.render.mock.callCount(), 0)
  transport.stop()
  jobs[0].clicks()
  await start
  assert.equal(transport.playing, false)
  assert.equal(transport.rendered, undefined)
})

for (const first of ['receiver', 'instrument', 'stop', 'failure']) {
  test('Play submits independent workers together and waits for both, first ' + first, async t => {
    const { song, s, transport } = desk(t, api)
    s.clock(120, 4)
    s.setStep(1, 1, { note: 60, velocity: 80 })
    s.editChain(2, { add: 'legowelt' })
    s.setStep(2, 1, { note: 36, velocity: 110 })
    const jobs = install(t, true)
    const started = transport.play()
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(jobs.length, 2)
    const channel = jobs.find(job => job.request.jobs)
    const receiver = jobs.find(job => job.request.part)
    if (first === 'stop' || first === 'failure') {
      if (first === 'stop') transport.stop()
      else channel.worker.onerror({ preventDefault() {} })
      await started
      assert.ok(jobs.every(job => job.worker.closed))
      receiver.clicks()
      channel.voices()
      assert.equal(transport.playing, false)
      assert.equal(transport.rendered, undefined)
      if (first === 'failure') assert.ok(transport.error)
    } else {
      if (first === 'receiver') receiver.clicks()
      else channel.voices()
      await new Promise(resolve => setImmediate(resolve))
      assert.equal(transport.playing, false)
      assert.equal(transport.rendered, undefined)
      if (first === 'receiver') channel.voices()
      else receiver.clicks()
      await started
      assert.ok(transport.playing, transport.error)
      assert.equal(transport.rendered.voices.length, 2)
      assert.equal(dry(transport.rendered).getChannelData(0)[0], 80)
    }
    assert.equal(song.receiver.render.mock.callCount(), 0)
  })
}

test('a delayed stick sweep can sound mid-drag but cannot publish an older score', async t => {
  const { song, transport, s, jobs, run, refill } = await playing(t)
  const initial = dry(transport.rendered)
  song.tune({ audioWf33X: 20 })
  run(0.18)
  song.tune({ audioWf33X: 80 })
  jobs[0].clicks()
  assert.notEqual(dry(transport.rendered), initial)
  assert.equal(jobs[1].request.frame.x, 0.8)
  assert.equal(refill.mock.callCount(), 1)
  s.setStep(1, 1, { velocity: 95 })
  jobs[1].clicks()
  assert.equal(refill.mock.callCount(), 1)
  assert.equal(jobs[2].request.part.notes[0].velocity, 95)
  jobs[2].clicks()
  assert.equal(transport.rendered.revision, s.performanceVersion)
})

test('a dry WF-33 loop joins at the pattern boundary and keeps its release samples', t => {
  const { song, s } = desk(t, api)
  song.receiver.render.mock.restore()
  s.clock(120, 4)
  s.setStep(1, 4, { note: 60, velocity: 120, gate: 100 })
  const clean = dry(api.renderParts(song, false))
  const joined = dry(api.renderParts(song, true))
  const end = Math.round(s.seconds * rate)
  for (const side of [0, 1]) {
    const before = clean.getChannelData(side), after = joined.getChannelData(side)
    assert.ok(Math.abs(after[end - 1] - after[0]) < 1e-6)
    assert.deepEqual(after.subarray(end), before.subarray(end))
  }
})

async function playing(t) {
  const state = desk(t, api)
  const { s, transport, run } = state
  s.clock(120, 4)
  s.setStep(1, 1, { note: 60, velocity: 80, gate: 20 })
  await transport.play()
  assert.equal(transport.playing, true, transport.error)
  run(0.12)
  const jobs = install(t)
  const refill = t.mock.method(transport, 'refill')
  return { ...state, jobs, refill }
}

test('a burst keeps the old player, coalesces stale work and books one audio and MIDI change', async t => {
  const { song, transport, s, jobs, run, refill, struck, clicks } = await playing(t)
  const before = transport.rendered
  const pump = t.mock.method(transport.rack, 'pump')
  s.setStep(1, 1, { velocity: 81 })
  run(0.18)
  assert.equal(jobs.length, 1)
  for (let velocity = 82; velocity <= 115; velocity++) s.setStep(1, 1, { velocity })
  run(0.32)
  assert.equal(jobs.length, 1)
  assert.equal(transport.rendered, before)
  assert.ok(pump.mock.calls.some(({ arguments: args }) => args[2]?.recallAt === Infinity))
  jobs[0].clicks()
  assert.equal(jobs.length, 2)
  assert.equal(jobs[1].request.part.notes[0].velocity, 115)
  jobs[0].clicks()
  assert.equal(transport.rendered, before)
  assert.equal(refill.mock.callCount(), 0)
  jobs[1].clicks()
  jobs[1].clicks()
  assert.equal(refill.mock.callCount(), 1)
  assert.equal(refill.mock.calls[0].arguments[2], true)
  assert.equal(transport.rendered.revision, s.performanceVersion)
  assert.equal(song.receiver.render.mock.callCount(), 1)
  run(0.7)
  assert.deepEqual(struck().map(([, level]) => level), [80, 115])
  assert.deepEqual(clicks(0.6).map(([, level]) => Math.round(level)), [80, 115])
  const kept = dry(transport.rendered)
  s.setStep(2, 1, { note: 63, velocity: 77 })
  run(0.79)
  assert.equal(jobs.length, 2)
  assert.equal(dry(transport.rendered), kept)
})

test('an undo while the worker is busy reuses the already playing dry part', async t => {
  const { song, s, transport, jobs, run } = await playing(t)
  const original = dry(transport.rendered)
  s.setStep(1, 1, { velocity: 106 })
  run(0.18)
  assert.equal(jobs.length, 1)
  s.setStep(1, 1, { velocity: 80 })
  jobs[0].clicks()
  assert.equal(jobs.length, 1)
  assert.equal(dry(transport.rendered), original)
  assert.equal(transport.rendered.revision, s.performanceVersion)
  assert.equal(song.receiver.render.mock.callCount(), 1)
})

test('the transfer budget rejects oversized or stateful parts before copying the scene', t => {
  const jobs = install(t)
  const edits = new api.EditRenderer()
  const song = { get performance() { return assert.fail('unexpected scene read') } }
  const hit = { start: 0, note: 60, duration: 0.25, velocity: 96 }
  const part = { volume: 127, expression: 127, pan: 64, program: 0, notes: [hit] }
  const input = { seconds: 1, patch: 'test', tempo: 120, loop: true, notes: part }
  assert.equal(edits.available, true)
  for (const update of [
    { seconds: 65 },
    { notes: { ...part, notes: Array(8193).fill(hit) } },
    { notes: { ...part, notes: [{ ...hit, age: 0.2 }] } },
    { notes: { ...part, expressionChanges: [{ seconds: 0.1, expression: 42 }] } },
  ]) assert.equal(edits.render(song, { ...input, ...update }, assert.fail), false)
  assert.equal(jobs.length, 0)
})

for (const [name, change] of [
  ['stop', ({ transport }) => transport.stop()],
  ['seek', ({ transport }) => transport.seek(0.2)],
  ['resize', ({ s }) => s.setBars(2)],
  ['loop change', ({ transport }) => transport.setLoopRange({ start: 0, length: 2 })],
  ['tempo', ({ s }) => s.clock(150, 4)],
  ['new song', ({ transport }) => transport.revise(true, undefined, true, () => true)],
  ['recall', ({ s }) => s.dispatchEvent(new Event('generator-recall'))],
]) {
  test('a retired WF-33 reply cannot cross a ' + name, async t => {
    const state = await playing(t)
    const { s, transport, jobs, run, refill } = state
    s.setStep(1, 1, { velocity: 100 })
    run(0.18)
    assert.equal(jobs.length, 1)
    change(state)
    assert.equal(jobs[0].worker.closed, true)
    const after = transport.rendered
    const calls = refill.mock.callCount()
    jobs[0].clicks()
    assert.equal(transport.rendered, after)
    assert.equal(refill.mock.callCount(), calls)
    transport.stop()
  })
}

for (const [failure, reason] of [
  ['blocked constructor', /Blocked/],
  ['blocked clone', /Clone denied/],
  ['missing Worker', /Workers are unavailable/],
  ['missing program', /Missing wf33-edit-worker/],
]) {
  test('a WF-33 ' + failure + ' pauses the edit without a local render', async t => {
    const { song, s, run, refill, transport } = await playing(t)
    const Worker = globalThis.Worker
    if (failure === 'missing Worker') globalThis.Worker = undefined
    else if (failure === 'missing program')
      globalThis.document.getElementById = id => id === 'waterfallmusic' ? { id } : null
    else if (failure === 'blocked clone') globalThis.Worker = class extends Worker {
      postMessage() { throw new DOMException('Clone denied', 'DataCloneError') }
    }
    else globalThis.Worker = class {
      constructor() { throw new DOMException('Blocked', 'SecurityError') }
    }
    s.setStep(1, 1, { velocity: 93 })
    run(0.18)
    assert.equal(transport.playing, false)
    assert.match(transport.error, /WF-33 worker failed/)
    assert.match(transport.error, reason)
    assert.equal(refill.mock.callCount(), 0)
    assert.equal(song.receiver.render.mock.callCount(), 1)
  })
}

for (const [failure, reason] of [
  ['error', /stopped unexpectedly/],
  ['messageerror', /decode a reply/],
  ['malformed reply', /invalid audio/],
  ['timeout', /timed out/],
]) {
  test('a WF-33 worker ' + failure + ' pauses once and ignores late replies', async t => {
    const { song, s, jobs, run, refill, transport } = await playing(t)
    s.setStep(1, 1, { velocity: 95 })
    run(0.18)
    assert.equal(jobs.length, 1)
    const job = jobs[0]
    if (failure === 'error') job.worker.onerror(new Event('error'))
    else if (failure === 'messageerror') job.worker.onmessageerror(new Event('messageerror'))
    else if (failure === 'timeout') t.mock.timers.tick(10001)
    else job.reply({ id: job.request.id, left: new Float32Array(2) })
    assert.equal(job.worker.closed, true)
    assert.equal(transport.playing, false)
    assert.match(transport.error, reason)
    job.clicks()
    job.worker.onerror(new Event('error'))
    assert.match(transport.error, reason)
    assert.equal(transport.rendered, undefined)
    assert.equal(refill.mock.callCount(), 0)
    assert.equal(song.receiver.render.mock.callCount(), 1)
    s.setStep(1, 1, { velocity: 101 })
    run(0.28)
    assert.equal(jobs.length, 1)
    assert.equal(song.receiver.render.mock.callCount(), 1)
  })
}

for (const [name, configure] of [
  ['insert', ({ s }) => s.editChain(1, { add: 'bufferbend' })],
  ['dynamic patch', ({ song }) => song.connect('audioWf33X', 1, true)],
  ['multiple laps', ({ s }) => s.setStep(1, 4, { note: 65, velocity: 98, delayMs: 250 })],
  ['strip gate', ({ song, ctx }, t) => {
    t.mock.method(song.instruments, 'connect', () => ctx.createGain().gain)
    song.receive('Drums', 1)
  }],
]) {
  test('a WF-33 edit with ' + name + ' uses the complete synchronous graph', async t => {
    const state = await playing(t)
    const { s, song, jobs, run } = state
    configure(state, t)
    s.setStep(1, 1, { velocity: 96 })
    run(0.22)
    assert.equal(jobs.length, 0)
    assert.ok(song.receiver.render.mock.callCount() > 1)
  })
}

test('Drumwelt and WF-33 edits share one handover even when a pad changes during synthesis', async t => {
  const { song, s, transport, run } = desk(t, api)
  s.clock(120, 4)
  s.setStep(1, 1, { note: 60, velocity: 80, gate: 20 })
  s.editChain(2, { add: 'legowelt' })
  s.setStep(2, 1, { note: 36, velocity: 110 })
  await transport.play()
  assert.ok(transport.playing, transport.error)
  run(0.12)
  const jobs = install(t, true)
  const refill = t.mock.method(transport, 'refill')
  const before = transport.rendered
  const turn = level => s.editChain(2, { configure: 'legowelt', patch: { 'p0.level': level } })
  s.setStep(1, 1, { velocity: 93 })
  turn(51)
  run(0.18)
  assert.equal(jobs.length, 1)
  assert.deepEqual(jobs[0].request.jobs.map(j => j.channel), [2])
  jobs[0].voices()
  assert.equal(jobs.length, 2)
  assert.equal(jobs[1].request.part.notes[0].velocity, 93)
  turn(23)
  jobs[1].clicks()
  assert.equal(jobs.length, 3)
  assert.equal(refill.mock.callCount(), 0)
  assert.equal(transport.rendered, before)
  jobs[2].voices()
  assert.equal(jobs.length, 3, 'the finished receiver voice is still current')
  assert.equal(refill.mock.callCount(), 1)
  assert.equal(transport.rendered.revision, s.performanceVersion)
  assert.equal(song.receiver.render.mock.callCount(), 1)
  const pad = parts => parts.voices.find(part => part.channel === 2 && part.source === 'Synth').buffer
  const expected = pad(api.renderParts(song, true))
  sameBuffer(pad(transport.rendered), expected)
})
