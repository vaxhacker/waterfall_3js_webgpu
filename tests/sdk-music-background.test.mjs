// Exercise the scripts that actually ship inside Music, without a speaker.
// The worker gets structured-cloned jobs and the processor sees only the
// audio clock, its message port and per-quantum output arrays.
import assert from 'node:assert/strict'
import { sameSamples } from './transport/pcm.mjs'
import { gunzipSync } from 'node:zlib'
import { resolveObjectURL } from 'node:buffer'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { Worker } from 'node:worker_threads'
import { mixerPage } from '../build/host.mjs'
import { bundle, Sound } from './transport/sound-desk.mjs'

const page = await mixerPage('waterfallmusic')
const api = await bundle(`
  export { StepSequence } from '@waterfallmusic/sdk/sequence'
  export { BackgroundChannels, channelWidth } from '@waterfallmusic/sdk/devices/background'
  export { RenderPool } from '@waterfallmusic/sdk/render-pool'
  export { channelJobs, channelRenderer, renderDevices } from '@waterfallmusic/sdk/devices/audio'
  export { PadInput } from '@waterfallmusic/sdk/devices/pad-input'
  export { pads, PadPlayer } from '@waterfallmusic/sdk/devices/legowelt-pads'
  export { padSettings } from '@waterfallmusic/sdk/devices/pad-voice'
  export { patchFor } from '@waterfallmusic/sdk/devices/bank'
`)

function embedded(id) {
  const start = page.indexOf(`id="${id}"`)
  assert.ok(start > 0, `Missing ${id}`)
  const body = page.indexOf('>', start) + 1
  assert.match(page.slice(page.lastIndexOf('<', start), body), /<script .*type="text\/plain"/)
  const end = page.indexOf('</script>', body)
  assert.ok(end > body)
  const header = page.slice(page.lastIndexOf('<', start), body)
  return { textContent: page.slice(body, end), dataset: {
    compression: header.match(/data-compression="(.*?)"/)?.[1],
    recordings: header.match(/data-recordings="(.*?)"/)?.[1],
  } }
}

function globals(t, values) {
  values.document = { getElementById: embedded }
  const saved = Object.keys(values).map(key => [key, globalThis[key]])
  t.after(() => {
    for (const [key, value] of saved) {
      if (value === undefined) delete globalThis[key]
      else globalThis[key] = value
    }
  })
  Object.assign(globalThis, values)
}

test('both embedded workers reject unreadable input before a request number is available', () => {
  for (const id of ['wf33-edit-worker', 'music-channel-worker']) {
    const { textContent, dataset } = embedded(id)
    const source = dataset.compression ? gunzipSync(Buffer.from(textContent, 'base64')).toString() : textContent
    const replies = []
    const self = { postMessage: message => replies.push(message) }
    runInNewContext(source, { self })
    self.onmessageerror()
    assert.equal(replies.length, 1)
    assert.equal(replies[0].error, true)
    assert.equal(replies[0].input, true)
    assert.equal(self.onmessage, null)
  }
})

test('only a desk with at least eight logical processors opens a fourth channel lane', () => {
  assert.deepEqual([undefined, 1, 2, 3, 4, 7, 8, 64].map(api.channelWidth), [1, 1, 1, 2, 3, 3, 4, 4])
  for (const width of [0, -1, 1.5, Infinity]) assert.throws(() => api.channelRenderer(width), /width/)
})

test('only ordered channel progress extends a busy render, at most three times', async t => {
  let worker, error, sent, cancelled = 0
  const timers = []
  globals(t, {
    clearTimeout() {}, // Dispatch even cancelled callbacks explicitly below.
    window: { setTimeout(fn, delay) {
      assert.equal(delay, 30_000)
      timers.push(fn)
      return timers.length
    } },
    Worker: class {
      constructor() { worker = this }
      postMessage(request) {
        this.request = request
        if (request.id !== undefined) sent()
      }
      terminate() { this.closed = true }
      report(checkpoint, id = this.request.id) { this.onmessage({ data: { id, checkpoint } }) }
    },
  })
  const renderer = new api.BackgroundChannels(4)
  renderer.onFailure = e => { error = e }
  const start = async count => {
    // The shipped script is compressed. Begin the progress simulation only
    // once the worker has received this job, after its sample bank.
    const posted = new Promise(resolve => { sent = resolve })
    error = undefined
    const jobs = Array.from({ length: count }, () => ({}))
    assert.ok(renderer.render(jobs, () => assert.fail('partial render'), () => cancelled++))
    await posted
  }
  await start(16)
  assert.equal(worker.request.checkpoints, 3)
  assert.equal(worker.request.width, 4)
  worker.report(1, worker.request.id - 1)
  assert.equal(timers.length, 1)
  for (const checkpoint of [1, 2, 3]) {
    worker.report(checkpoint)
    timers[checkpoint - 1]() // A previously queued timer cannot retire the next interval.
    assert.equal(renderer.busy, true)
    assert.equal(cancelled, 0)
  }
  assert.equal(timers.length, 4)
  timers[3]()
  assert.match(error.message, /timed out/)
  assert.equal(worker.closed, true)
  assert.equal(cancelled, 1)
  for (const [count, reports] of [[1, [1]], [2, [1, 2]], [16, [1, 1]], [16, [2]], [16, [1, 2, 3, 4]]]) {
    await start(count)
    for (const value of reports) worker.report(value)
    assert.match(error.message, /invalid progress/)
    assert.equal(renderer.busy, false)
  }
  assert.equal(cancelled, 6)
  await start(4)
  worker.report(1)
  renderer.close()
  worker.report(2)
  timers.at(-1)()
  assert.equal(cancelled, 7)
  assert.ifError(error)
})

test('an unavailable decoder fails the job before launching a worker', async t => {
  let opened = 0
  globals(t, { window: globalThis, Worker: class { constructor() { opened++ } }, DecompressionStream: undefined })
  const renderer = new api.BackgroundChannels()
  const error = new Promise(resolve => { renderer.onFailure = resolve })
  assert.ok(renderer.render([{}], () => assert.fail('rendered a failed request')))
  assert.match((await error).message, /gzip decompression is unavailable/)
  assert.equal(renderer.busy, false)
  assert.equal(opened, 0)
})

test('lanes share an inflation, keep private workers and drop failed or abandoned loads', async t => {
  const streams = [], workers = [], errors = []
  globals(t, {
    window: globalThis,
    Worker: class {
      constructor() { workers.push(this) }
      postMessage(data) {
        if (data.rackTakes) this.bank = data.padTakes.length
      }
      terminate() {}
    },
    Response: class {
      blob() {
        const pending = Promise.withResolvers()
        streams.push(pending)
        return pending.promise
      }
    },
  })
  const script = embedded('music-channel-worker')
  document.getElementById = () => script
  const open = () => {
    const worker = new api.BackgroundChannels()
    worker.onFailure = e => errors.push(e.message)
    assert.ok(worker.render([{}], () => assert.fail('unexpected reply')))
    t.after(() => worker.close())
    return worker
  }
  const tick = () => new Promise(resolve => setImmediate(resolve))
  const [a, b, c] = [open(), open(), open()]
  assert.equal(streams.length, 1)
  a.close()
  delete script.dataset.recordings
  streams[0].resolve(new Blob(['']))
  await tick()
  assert.equal(workers.length, 2)
  assert.deepEqual(workers.map(w => w.bank), [0, 0], 'metadata belongs to the script that started loading')
  b.close()
  c.close()
  open()
  await tick()
  assert.equal(streams.length, 1)
  assert.ok(workers[2].bank > 0, 'legacy embed retains full recordings')
  script.textContent += ' '
  open().close()
  open()
  assert.equal(streams.length, 3, 'a new Play does not wait for a cancelled load')
  streams[1].reject(Error('retired'))
  streams[2].reject(Error('current'))
  await tick()
  assert.equal(errors.length, 1)
  assert.match(errors[0], /current/)
  open()
  assert.equal(streams.length, 4)
  streams[3].resolve(new Blob(['']))
  await tick()
  assert.equal(workers.length, 4)
})

test('an inflating request cannot create a worker or fault a newer request after Stop', async t => {
  const streams = []
  let opened = 0
  globals(t, {
    window: globalThis,
    Worker: class { constructor() { opened++ } },
    Response: class {
      blob() {
        const deferred = Promise.withResolvers()
        streams.push(deferred)
        return deferred.promise
      }
    },
  })
  const renderer = new api.BackgroundChannels()
  const faults = []
  renderer.onFailure = e => faults.push(e.message)
  const submit = () => assert.ok(renderer.render([{}], () => assert.fail('cancelled')))
  submit()
  renderer.close()
  submit()
  renderer.close()
  submit()
  streams[0].resolve(new Blob(['']))
  streams[1].reject(Error('old'))
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(renderer.busy, true)
  assert.deepEqual(faults, [])
  assert.equal(opened, 0)
  streams[2].reject(Error('current'))
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(renderer.busy, false)
  assert.equal(faults.length, 1)
  assert.match(faults[0], /current/)
})

test('a matching channel signature cannot hide lost samples or a bad loop boundary', t => {
  globals(t, { AudioBuffer: Sound })
  const sequence = new api.StepSequence()
  sequence.clock(137, 8)
  sequence.editChain(2, { add: 'legowelt' })
  sequence.setStep(2, 1, { note: 36, velocity: 110 })
  const jobs = api.channelJobs({ sequence, receiver: { tuning: 442, channel: 0 } }, true, [])
  assert.equal(jobs.length, 1)
  const part = api.channelRenderer()(jobs[0])
  const renderer = new api.BackgroundChannels()
  const accept = change => renderer.accept({ jobs }, { parts: [{ ...part, ...change }] })
  assert.equal(accept({})[0].buffer.length, part.left.length)
  assert.throws(() => accept({ left: part.left.slice(1), right: part.right.slice(1) }), /Invalid channel/)
  for (const change of [{ prefix: -1 }, { prefix: 0.5 }, { prefix: 1, opening: undefined },
    { opening: Infinity }, { opening: 1 / 48000 }])
    assert.throws(() => accept(change), /Invalid channel/)
})

test('a lane with no host seeds can still be cold for a borrowed channel', async t => {
  globals(t, {
    window: globalThis,
    Worker: class {
      terminate() {}
      postMessage({ id, jobs }) {
        if (!jobs) return
        const parts = jobs.map(({ channel, signature }) =>
          ({ channel, signature, left: new Float32Array(48), right: new Float32Array(48) }))
        queueMicrotask(() => this.onmessage({ data: { id, parts } }))
      }
    },
  })
  const lane = new api.BackgroundChannels()
  t.after(() => lane.close())
  const job = channel => ({ channel, signature: 's' + channel, seconds: .001, rounds: 1 })
  const send = (...jobs) => new Promise((resolve, reject) => {
    lane.onFailure = reject
    assert.ok(lane.render(jobs, resolve))
  })
  const a = job(1), b = job(2), c = job(3)
  assert.equal(lane.canReuse(a), false)
  const run = send(a, b)
  assert.equal(lane.canReuse(a), false, 'nothing heard from the worker yet')
  await run
  assert.ok(lane.canReuse(a) && lane.canReuse(b))
  assert.equal(lane.canReuse(c), false)
  assert.equal(lane.canReuse({ ...c, dry: [] }), false)
  lane.close()
  assert.equal(lane.canReuse(a), false)
  await send(c)
  assert.ok(lane.canReuse(c))
  assert.equal(lane.canReuse(a), false, 'a replacement has no old voices')
})

test('a replacement channel worker receives the dry seeds its predecessor owned', async t => {
  const seeds = []
  let fail = false
  globals(t, {
    window: globalThis,
    Worker: class {
      terminate() {}
      postMessage(request) {
        if (!request.jobs) return
        const { id, jobs: [job] } = request
        seeds.push(job.dry.length)
        const part = { channel: 1, signature: 'seed', left: new Float32Array(48), right: new Float32Array(48) }
        queueMicrotask(() => this.onmessage({ data: fail ? { id, error: true } : { id, parts: [part] } }))
      }
    },
  })
  const renderer = new api.BackgroundChannels()
  t.after(() => renderer.close())
  const dry = [['1/a', { passes: [{ left: new Float32Array(48), right: new Float32Array(48) }] }]]
  const job = { channel: 1, signature: 'seed', seconds: .001, rounds: 1, dry }
  const send = () => new Promise((resolve, reject) => {
    renderer.onFailure = reject
    assert.ok(renderer.render([job], resolve))
  })
  await send()
  await send()
  renderer.close()
  await send()
  fail = true
  await assert.rejects(send(), /could not render/)
  fail = false
  await send()
  assert.deepEqual(seeds, [1, 0, 1, 0, 1])
  assert.ok(job.dry === dry && dry[0][1].passes[0].left.length === 48)
})

test('the shipped channel worker transfers both drum passes and never reuses a stale effect edit', async t => {
  let transfers, failure
  const progress = [], banks = []
  class ChannelWorker {
    constructor(url) {
      // The CPU runner uses --input-type=module. The inline worker uses CommonJS.
      this.thread = new Worker(`
        const { parentPort, workerData } = require('node:worker_threads')
        globalThis.self = globalThis
        globalThis.postMessage = (data, options) => {
          const buffers = options?.transfer ?? options ?? []
          parentPort.postMessage({ data, transfers: buffers.length }, buffers)
        }
        workerData.text().then(source => {
          require('node:vm').runInThisContext(source)
          parentPort.on('message', data => self.onmessage({ data }))
        })
      `, { eval: true, execArgv: [], workerData: resolveObjectURL(url) })
      this.thread.on('message', reply => {
        if (reply.data.checkpoint) progress.push(reply.data.checkpoint)
        transfers = reply.transfers
        this.onmessage(reply)
      })
      this.thread.on('error', error => {
        failure = error
        this.onerror(error)
      })
    }
    postMessage(data) {
      const samples = data.jobs ? data.recordings : data
      banks.push(Object.keys(samples ?? {}).filter(key => samples[key].length))
      this.thread.postMessage(data)
    }
    terminate() { void this.thread.terminate() }
  }
  // The worker shares a CPU with the test runner. Allow slow starts under load.
  globals(t, { AudioBuffer: Sound, Worker: ChannelWorker, window: { setTimeout: fn => setTimeout(fn, 60000) } })
  const renderer = new api.BackgroundChannels()
  t.after(() => renderer.close())
  const render = jobs => new Promise((resolve, reject) => {
    renderer.onFailure = reject
    assert.ok(renderer.render(jobs, resolve))
  })

  const sequence = new api.StepSequence()
  const song = { sequence, receiver: { tuning: 442, channel: 0 } }
  // Start with synthesis, then send each kind of recording to the same
  // worker only on first use. Exercise a live change of a device's bank.
  const other = new api.StepSequence()
  const desk = { sequence: other, receiver: song.receiver }
  other.clock(120, 8)
  other.editChain(1, { add: 'glassfin' })
  other.setStep(1, 1, { note: 60, velocity: 101 })
  const compare = async () => {
    const jobs = api.channelJobs(desk, true, [])
    assert.equal(jobs.length, 1)
    const [answer] = await render(jobs)
    const [fresh] = api.renderDevices(desk, desk, [], true)
    for (const side of [0, 1])
      sameSamples(answer.buffer.getChannelData(side), fresh.buffer.getChannelData(side), 'late bank')
  }
  await compare()
  assert.deepEqual(banks, [['rackTakes'], []])
  other.editChain(1, { add: 'breakdeck' })
  await compare()
  assert.deepEqual(banks.at(-1), [])
  other.editChain(1, { configure: 'breakdeck', patch: { bank: 2 } })
  await compare()
  assert.deepEqual(banks.at(-1), ['breakTakes'])
  await compare()
  assert.deepEqual(banks.at(-1), [])
  sequence.clock(120, 8)
  sequence.setChannel(2, { pan: 31 })
  sequence.editChain(2, { add: 'legowelt' })
  sequence.editChain(2, { add: 'bufferbend' })
  sequence.editChain(2, { configure: 'legowelt', patch: {
    'p0.warp': 4, 'p0.warpRatio': 140, 'p1.play': 2, 'p1.release': 250,
  } })
  sequence.setStep(2, 1, { note: 36, velocity: 110 })
  sequence.setStep(2, 8, { note: 37, velocity: 100, gate: 100 })
  const edit = amount => sequence.editChain(2, { configure: 'bufferbend', patch: { amount } })
  edit(62)
  const jobs = api.channelJobs(song, true, [])
  assert.deepEqual(jobs.map(job => job.channel), [2])
  const [expected] = api.renderDevices(song, song, [], true)
  assert.ok(expected.opening > 0)
  const ready = render(jobs)
  edit(19)
  const [voice] = await ready
  assert.deepEqual(banks.at(-1), ['padTakes'])
  assert.ifError(failure)
  assert.equal(transfers, 2)
  assert.equal(voice.channel, 2)
  assert.equal(voice.opening, expected.opening)
  for (const side of [0, 1]) {
    const data = voice.buffer.getChannelData(side)
    assert.ok(data.some(x => Math.abs(x) > 1e-5))
    sameSamples(data, expected.buffer.getChannelData(side), `worker channel ${side}`)
  }
  const playback = () => api.renderDevices(song, song, [], true, undefined, [voice])[0]
  assert.notEqual(playback().buffer, voice.buffer, 'the edit superseded the in-flight job')
  edit(62)
  assert.equal(playback().buffer, voice.buffer, 'matching playback can install the result directly')

  assert.deepEqual(progress, [])
  const batch = await render(Array.from({ length: 5 }, () => jobs[0]))
  assert.deepEqual(progress, [1, 2, 3])
  assert.equal(transfers, 10)
  assert.equal(batch.length, 5)
  assert.deepEqual(banks.at(-1), [])
  for (const part of batch) for (const side of [0, 1])
    sameSamples(part.buffer.getChannelData(side), voice.buffer.getChannelData(side), `batch channel ${side}`)

  // A failed render must reject rather than complete with an empty voice list.
  await assert.rejects(render([{ ...jobs[0], processors: [] }]), /instruments worker failed/)
  assert.equal(renderer.busy, false)
  assert.equal(renderer.available, true)
  const [fresh] = await render(jobs)
  assert.deepEqual(banks.slice(-2), [['rackTakes'], ['padTakes']])
  assert.equal(transfers, 2)
  for (const side of [0, 1])
    sameSamples(fresh.buffer.getChannelData(side), voice.buffer.getChannelData(side), `retried channel ${side}`)
})

// Connect the real preview host to the bundled processor. Only the two ends
// of the browser port and the audio clock are simulated.
test('held pads play through a host stall, warp and a second strike from the same recording', async t => {
  const sampleRate = 48000, root = 442
  let Processor, node
  let frame = 0
  const lights = [], samples = []
  const port = {
    close() {},
    postMessage(message) {
      if (message.type === 'down') samples.push(message.sounds.length)
      node.port.onmessage({ data: structuredClone(message) })
    },
  }
  class AudioContext extends EventTarget {
    sampleRate = sampleRate
    get currentTime() { return frame / sampleRate }
    async resume() { this.state = 'running' }
    async close() { this.state = 'closed'; this.dispatchEvent(new Event('statechange')) }
    audioWorklet = {
      async addModule(url) {
        runInNewContext(await resolveObjectURL(url).text(), {
          sampleRate,
          get currentFrame() { return frame },
          registerProcessor(name, ctor) { assert.equal(name, 'music-pad'); Processor = ctor },
          AudioWorkletProcessor: class {
            port = { postMessage: data => queueMicrotask(() => port.onmessage?.({ data: structuredClone(data) })) }
          },
        })
      },
    }
  }
  class AudioWorkletNode {
    constructor(_ctx, name, options) {
      assert.equal(name, 'music-pad')
      this.port = port
      node = new Processor(structuredClone(options))
    }
    connect() {}
    disconnect() {}
  }
  const input = new api.PadInput()
  t.after(input.stop)
  globals(t, { AudioContext, AudioWorkletNode, window: globalThis })
  t.mock.timers.enable({ apis: ['setTimeout'] })
  t.mock.method(performance, 'now', () => frame * 1000 / sampleRate)
  const reference = new api.PadPlayer(sampleRate, root, undefined, 0.5)
  const patch = api.patchFor(api.pads, { 'p1.play': 2, 'p1.release': 30, 'p1.pan': 22 })
  const face = { tempo: 120, patch, audition: { root, events: new EventTarget() } }
  function down(key) {
    input.down(face, 37, 100, key, (pad, slice) => lights.push([pad, slice]))
    reference.down(patch, 120, key, { at: 0, length: 1, note: 37, velocity: 100 }, 1)
  }
  function up(key) {
    input.up(key)
    reference.up(key)
  }
  function render(ms) {
    const end = frame + sampleRate * ms / 1000
    const stereo = () => [new Float32Array(128), new Float32Array(128)]
    let audible = 0
    while (frame < end) {
      const out = stereo(), expected = stereo()
      node.process([], [out])
      reference.render(...expected)
      for (const side of [0, 1]) sameSamples(out[side], expected[side], `block ${frame}`)
      if (out[0].some(x => Math.abs(x) > 1e-6)) audible++
      frame += 128
    }
    return audible
  }

  down('a')
  for (let i = 0; i < 8 && !samples.length; i++) await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(samples, [1], 'the host sent the recording to the loaded worklet')
  assert.ok(render(116) > 1)
  // No messages reached the host during those audio callbacks.
  assert.deepEqual(lights, [])
  const settings = api.padSettings({ ...patch, 'p1.warp': 4, 'p1.warpRatio': 122 }, 1)
  input.warp(1, settings, 121)
  reference.warp(1, settings, 121)
  assert.ok(render(20) > 0)
  down('b')
  up('a')
  assert.ok(render(50) > 0)
  up('b')
  render(100)
  await Promise.resolve()
  assert.deepEqual(lights, [[1, 0], [1, 0]])
  assert.deepEqual(samples, [1, 0])
  input.stop()
  assert.equal(node.process([], [[new Float32Array(128), new Float32Array(128)]]), false)
})

function renderPool(width = 2, key = job => job) {
  const lanes = []
  const pool = new api.RenderPool(width, () => {
    const lane = {
      available: true,
      closed: false,
      render(jobs, finish) {
        assert.ok(!this.closed && !this.pending)
        this.pending = { jobs, finish }
        return true
      },
      complete() {
        const { jobs, finish } = this.pending
        this.pending = undefined
        finish(jobs.map(job => job.toUpperCase()))
      },
      close() { this.closed = true },
    }
    lanes.push(lane)
    return lane
  }, key)
  return { pool, lanes }
}

test('independent renders keep warm owners and return results in input order', () => {
  const { pool, lanes } = renderPool()
  const ready = []
  const done = parts => ready.push(parts)
  assert.equal(pool.render([], done), false)
  assert.equal(pool.render(['a', 'b', 'c'], done), true)
  assert.equal(lanes.length, 2)
  assert.equal(pool.render(['z'], done), false)
  lanes[1].complete()
  assert.deepEqual(lanes[1].pending.jobs, ['c'])
  lanes[1].complete()
  assert.deepEqual(ready, [])
  lanes[0].complete()
  assert.deepEqual(ready, [['A', 'B', 'C']])
  assert.equal(pool.busy, false)
  pool.render(['b'], done)
  assert.deepEqual(lanes[1].pending.jobs, ['b'])
  lanes[1].complete()
  assert.deepEqual(ready.at(-1), ['B'])
  pool.close()
  assert.ok(lanes.every(lane => lane.closed))
})

test('successive cold additions share the open renderers on the next edit', () => {
  const { pool, lanes } = renderPool()
  const done = () => {}
  pool.render(['a', 'b'], done)
  for (const lane of lanes) lane.complete()
  for (const key of ['c', 'd']) {
    pool.render([key], done)
    lanes.find(lane => lane.pending).complete()
  }
  const ready = []
  pool.render(['c', 'd'], parts => ready.push(...parts))
  assert.equal(lanes.filter(lane => lane.pending).length, 2)
  for (const lane of lanes.toReversed()) lane.complete()
  assert.deepEqual(ready, ['C', 'D'])
  pool.close()
})

function liveEdits(pool, jobs, cancel) {
  const ready = []
  let next
  const started = pool.render(jobs, parts => ready.push(parts), cancel, () => !!next, {
    refresh() {
      const jobs = next
      next = undefined
      return jobs
    },
    matches: (a, b) => a === b,
  })
  assert.equal(started, true)
  return { ready, revise(jobs) { next = jobs } }
}

test('a burst after serial warm-up lends queued keys but never a running replacement', () => {
  const { pool, lanes } = renderPool(2, job => job[0])
  for (const job of ['a0', 'b0', 'c0']) {
    pool.render([job], () => {})
    lanes[0].complete()
  }
  assert.equal(lanes.length, 1)
  const { ready, revise } = liveEdits(pool, ['a1', 'b1', 'c1'])
  // Cold rotation visits the new peer first. Leave a1 on its warm owner.
  assert.deepEqual(lanes.map(lane => lane.pending.jobs), [['a1'], ['b1']])
  revise(['a2', 'c2', 'b2'])
  lanes[1].complete()
  assert.deepEqual(lanes[1].pending.jobs, ['b2'])
  lanes[1].complete()
  assert.deepEqual(lanes[1].pending.jobs, ['c2'])
  revise(['a3', 'c3', 'b2'])
  lanes[1].complete()
  assert.deepEqual(lanes[1].pending.jobs, ['c3'])
  lanes[1].complete()
  assert.equal(lanes[1].pending, undefined)
  assert.deepEqual(lanes[0].pending.jobs, ['a1'])
  lanes[0].complete()
  assert.deepEqual(lanes[0].pending.jobs, ['a3'])
  assert.deepEqual(ready, [])
  lanes[0].complete()
  assert.deepEqual(ready, [['A3', 'C3', 'B2']])
  pool.render(['c4'], () => {})
  assert.deepEqual(lanes[1].pending.jobs, ['c4'], 'the last renderer keeps the warm key')
  lanes[1].complete()
  pool.close()
})

test('a busy batch keeps its warm seeds and lets a finished peer take transfer-free work', () => {
  const { pool, lanes } = renderPool(2, job => job[0])
  pool.render(['a0', 'b0', 'c0', 'd0'], () => {})
  lanes[0].complete() // warm c and d on the same renderer as a
  lanes[0].complete()
  lanes[0].complete()
  lanes[1].complete()
  lanes[1].canReuse = job => job === 'd1'
  const { ready } = liveEdits(pool, ['a1', 'b1', 'c1', 'd1'])
  lanes[1].complete()
  assert.deepEqual(lanes[1].pending.jobs, ['d1'])
  lanes[1].complete()
  assert.equal(lanes[1].pending, undefined)
  lanes[0].complete()
  assert.deepEqual(lanes[0].pending.jobs, ['c1'])
  lanes[0].complete()
  assert.deepEqual(ready, [['A1', 'B1', 'C1', 'D1']])
  pool.close()
})

test('replacing queued keys keeps their place while results follow the latest input order', () => {
  const { pool, lanes } = renderPool(2, job => job[0])
  const { ready, revise } = liveEdits(pool, ['a1', 'b1', 'd1', 'e1'])
  revise(['c2', 'e2', 'd2', 'a1', 'b1'])
  for (const job of ['d2', 'e2', 'c2']) {
    lanes[1].complete()
    assert.deepEqual(lanes[1].pending.jobs, [job])
  }
  lanes[1].complete()
  assert.deepEqual(ready, [])
  lanes[0].complete()
  assert.deepEqual(ready, [['C2', 'E2', 'D2', 'A1', 'B1']])
  pool.close()
})

test('continuous turns on a warm fader cannot starve an older unassigned channel', () => {
  const { pool, lanes } = renderPool(2, job => job[0])
  const { ready, revise } = liveEdits(pool, ['a1', 'b1', 'c1'])
  const fast = lanes[1]
  revise(['b2', 'c2', 'a1'])
  fast.complete()
  assert.deepEqual(fast.pending.jobs, ['b2'], 'the first warm turn still goes first')
  revise(['a1', 'b3', 'c3'])
  fast.complete()
  assert.deepEqual(fast.pending.jobs, ['c3'], 'serve the oldest key with its latest sound')
  revise(['c3', 'd4', 'a1', 'b4'])
  fast.complete()
  assert.deepEqual(fast.pending.jobs, ['b4'], 'the waiting warm turn is older than d4')
  fast.complete()
  assert.deepEqual(fast.pending.jobs, ['d4'])
  fast.complete()
  assert.deepEqual(ready, [])
  lanes[0].complete()
  assert.deepEqual(ready, [['C3', 'D4', 'A1', 'B4']])
  pool.close()
})

test('removing a waiting channel retires its place before the same key is added again', () => {
  const { pool, lanes } = renderPool(2, job => job[0])
  const { ready, revise } = liveEdits(pool, ['a1', 'b1', 'c1'])
  for (const [jobs, expected] of [
    [['c2', 'a1', 'b2'], 'b2'],
    [['a1', 'b3'], 'b3'],
    [['c4', 'a1', 'b4'], 'b4'],
    [['a1', 'b5', 'c5'], 'c5'],
  ]) {
    revise(jobs)
    lanes[1].complete()
    assert.deepEqual(lanes[1].pending.jobs, [expected])
  }
  lanes[1].complete()
  assert.deepEqual(lanes[1].pending.jobs, ['b5'])
  lanes[1].complete()
  lanes[0].complete()
  assert.deepEqual(ready, [['A1', 'B5', 'C5']])
  pool.close()
})

test('a replacement waits on its owner and undo can reuse the original job in flight', () => {
  const { pool, lanes } = renderPool(4, job => job[0])
  const { ready, revise } = liveEdits(pool, ['a1'])
  revise(['a2'])
  pool.wake()
  assert.equal(lanes.length, 1)
  revise(['b3', 'a1'])
  pool.wake()
  assert.deepEqual(lanes.map(lane => lane.pending.jobs), [['a1'], ['b3']])
  lanes[0].complete()
  assert.deepEqual(ready, [])
  lanes[1].complete()
  assert.deepEqual(ready, [['B3', 'A1']])
  pool.close()
})

test('duplicate live keys cannot split a job across workers or publish a partial replacement', () => {
  const { pool, lanes } = renderPool(4, job => job[0])
  const calls = []
  pool.onFailure = error => calls.push(error.message)
  assert.throws(() => liveEdits(pool, ['a0', 'a1']), /Duplicate live render key/)
  const { ready, revise } = liveEdits(pool, ['a1'], () => calls.push('cancel'))
  revise(['b2', 'b3'])
  pool.wake()
  assert.ok(lanes[0].closed)
  lanes[0].complete()
  assert.deepEqual(ready, [])
  assert.deepEqual(calls, ['Duplicate live render key', 'cancel'])
  assert.equal(pool.busy, false)
})

test('a newer edit drops unsent jobs and revalidates only completed renders', () => {
  const { pool, lanes } = renderPool()
  const ready = []
  let stale = false
  pool.render(['a', 'b', 'c', 'd'], parts => ready.push(parts), undefined, () => stale)
  stale = true
  lanes[1].complete()
  assert.equal(lanes[1].pending, undefined)
  assert.equal(pool.busy, true)
  lanes[0].complete()
  assert.deepEqual(ready, [['A', 'B']])
  assert.equal(pool.busy, false)
})

test('one failed renderer retires the whole batch before cancellation and ignores late replies', () => {
  const { pool, lanes } = renderPool()
  const calls = []
  pool.onFailure = e => calls.push(e.message)
  const start = () => pool.render(['a', 'b'], () => calls.push('finish'), () => calls.push('cancel'))
  start()
  lanes[0].onFailure(Error('lost lane'))
  assert.ok(lanes.every(lane => lane.closed))
  assert.deepEqual(calls, ['lost lane', 'cancel'])
  start()
  lanes[1].complete()
  assert.equal(pool.busy, true)
  pool.close()
  lanes[2].complete()
  lanes[3].complete()
  assert.deepEqual(calls, ['lost lane', 'cancel', 'cancel'])
})

test('workers pull unassigned keys and leave a busy owner its following jobs', () => {
  const { pool, lanes } = renderPool()
  const ready = []
  pool.render(['a', 'b', 'a', 'c'], parts => ready.push(parts))
  lanes[1].complete()
  assert.deepEqual(lanes[1].pending.jobs, ['c'])
  lanes[1].complete()
  assert.equal(lanes[1].pending, undefined)
  lanes[0].complete()
  assert.deepEqual(lanes[0].pending.jobs, ['a'])
  lanes[0].complete()
  assert.deepEqual(ready, [['A', 'B', 'A', 'C']])
})

test('a thrown render stops its peers and releases the pool before reporting failure', () => {
  const { pool, lanes } = renderPool()
  const errors = []
  pool.onFailure = error => {
    assert.equal(pool.busy, false)
    errors.push(error.message)
  }
  assert.equal(pool.available, true)
  lanes[0].render = () => { throw Error('renderer failed') }
  assert.ok(pool.render(['a', 'b'], () => assert.fail('unexpected handover')))
  assert.deepEqual(errors, ['renderer failed'])
  assert.ok(lanes.every(lane => lane.closed && !lane.pending))
})

test('a slow key can span multiple revisions while its peers serve the latest mix', () => {
  const { pool, lanes } = renderPool(2, job => job[0])
  const ready = []
  let next
  const live = {
    refresh() {
      const jobs = next
      next = undefined
      return jobs
    },
    matches: (a, b) => a === b,
  }
  pool.render(['a1', 'b1', 'c1'], parts => ready.push(parts), undefined, () => !!next, live)
  next = ['d2', 'b2', 'a1']
  lanes[1].complete()
  assert.deepEqual(lanes[1].pending.jobs, ['b2'])
  next = ['d3', 'a1', 'b2']
  lanes[1].complete()
  assert.deepEqual(lanes[1].pending.jobs, ['d3'])
  lanes[1].complete()
  assert.deepEqual(ready, [])
  lanes[0].complete()
  assert.deepEqual(ready, [['D3', 'A1', 'B2']])
  assert.equal(pool.busy, false)
})

test('a completed revision retires only abandoned owners even when the last result follows a wake', () => {
  const { pool, lanes } = renderPool(3, job => job[0])
  const ready = []
  let next
  const live = {
    refresh() { const jobs = next; next = undefined; return jobs },
    matches: (a, b) => a === b,
  }
  const start = jobs => pool.render(jobs, parts => ready.push(parts), undefined, () => !!next, live)
  start(['a1', 'b1'])
  const [a, b] = lanes
  next = ['b1']
  pool.wake()
  assert.equal(a.closed, false, 'until the new mix is ready, the user may still undo it')
  b.complete()
  assert.deepEqual(ready, [['B1']])
  assert.equal(a.closed, true)
  assert.equal(b.closed, false)
  start(['a2', 'b2'])
  assert.deepEqual(b.pending.jobs, ['b2'])
  assert.deepEqual(lanes[2].pending.jobs, ['a2'])
  a.onFailure(Error('late error'))
  a.complete()
  assert.equal(pool.busy, true)
  next = []
  pool.wake()
  assert.deepEqual(ready, [['B1'], []])
  assert.equal(pool.busy, false)
  assert.ok(lanes.every(lane => lane.closed))
  b.complete()
  lanes[2].complete()
  assert.equal(ready.length, 2)
})

test('an obsolete reply cannot fill a replacement slot with the same key', () => {
  const { pool, lanes } = renderPool(2, job => job[0])
  const ready = []
  let stale = false
  pool.render(['a1', 'b1'], parts => ready.push(parts), undefined, () => stale, {
    refresh() { stale = false; return ['a2', 'c2'] },
    matches: (a, b) => a === b,
  })
  stale = true
  lanes[1].complete()
  assert.deepEqual(lanes[1].pending.jobs, ['c2'])
  lanes[0].complete()
  assert.deepEqual(lanes[0].pending.jobs, ['a2'])
  lanes[1].complete()
  assert.equal(ready.length, 0)
  lanes[0].complete()
  assert.deepEqual(ready, [['A2', 'C2']])
})

test('a tick can grow a live batch before its only worker replies', () => {
  const { pool, lanes } = renderPool(4)
  const ready = []
  let stale = false, refreshes = 0
  pool.render(['a'], parts => ready.push(parts), undefined, () => stale, {
    refresh() {
      stale = false
      refreshes++
      return ['a', 'b', 'c']
    },
    matches: (a, b) => a === b,
  })
  assert.equal(lanes.length, 1)
  pool.wake()
  assert.equal(refreshes, 0)
  stale = true
  pool.wake()
  pool.wake()
  assert.equal(refreshes, 1)
  assert.deepEqual(lanes.map(lane => lane.pending.jobs), [['a'], ['b'], ['c']])
  lanes[2].complete()
  lanes[1].complete()
  assert.equal(ready.length, 0)
  lanes[0].complete()
  pool.wake()
  assert.deepEqual(ready, [['A', 'B', 'C']])
})

test('a failed wake retires the outstanding renderer and reports the failure once', () => {
  const { pool, lanes } = renderPool()
  const calls = []
  pool.onFailure = error => calls.push(error.message)
  let stale = false
  pool.render(['a'], () => assert.fail('unexpected completion'), () => calls.push('cancel'), () => stale, {
    refresh() { throw Error('invalid replacement') },
    matches: () => false,
  })
  stale = true
  pool.wake()
  assert.ok(lanes[0].closed)
  lanes[0].complete()
  assert.deepEqual(calls, ['invalid replacement', 'cancel'])
})

test('seeded live edits retire old replies and install the final revision in order', t => {
  const count = Number(process.env.MUSIC_POOL_CASES ?? 128)
  const start = Number(process.env.MUSIC_POOL_SEED ?? 41805)
  assert.ok(Number.isSafeInteger(count) && count >= 1 && count <= 100000)
  assert.ok(Number.isSafeInteger(start) && start >= 0 && start <= 0xffffffff)
  let replies = 0, revisions = 0, cancellations = 0
  for (let i = 0; i < count; i++) {
    const seed = (start + i) >>> 0
    let state = seed
    const draw = n => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      return Math.floor((state / 2 ** 32) * n)
    }
    const width = 1 + (seed % 4)
    const { pool, lanes } = renderPool(width, job => job[0])
    const queue = () => {
      const keys = [...'abcdefghijklmnop']
      return Array.from({ length: 1 + draw(keys.length) }, () => keys.splice(draw(keys.length), 1)[0] + draw(4))
    }
    const pending = () => lanes.filter(lane => lane.pending && !lane.closed)
    const check = () => {
      const keys = pending().flatMap(lane => lane.pending.jobs.map(job => job[0]))
      assert.equal(new Set(keys).size, keys.length, 'a channel ran twice')
      assert.ok(keys.length <= width)
      assert.equal(pool.busy, !!keys.length, 'work stalled or outlived its request')
    }
    try {
      const initial = queue()
      let canceled = 0
      let current = initial, next
      const ready = []
      pool.render(initial, parts => ready.push(parts), () => { canceled++ }, () => !!next, {
        refresh() {
          current = next
          next = undefined
          return current
        },
        matches: (a, b) => a === b,
      })
      for (let step = 0; step < 24 && pool.busy; step++) {
        check()
        for (const lane of lanes) lane.canReuse = job => job.charCodeAt(0) % 2 === step % 2
        if (draw(3)) {
          next = queue()
          revisions++
          if (draw(2)) pool.wake()
        }
        const running = pending()
        if (!running.length) break
        if (draw(20) === 0) {
          pool.close()
          cancellations++
          for (const lane of running) lane.complete()
          assert.equal(canceled, 1)
          assert.deepEqual(ready, [])
          break
        }
        const lane = running[draw(running.length)]
        const late = lane.pending
        lane.complete()
        replies++
        // A duplicate reply must not satisfy a later job on the same lane.
        if (draw(2)) late.finish(['obsolete'])
      }
      // Stop writing and let the accepted revision finish. Stale batches
      // can return an ordered subset for the caller to revalidate.
      for (let turn = 0; pool.busy; turn++) {
        assert.ok(turn < 32)
        check()
        const running = pending()
        running[draw(running.length)].complete()
        replies++
      }
      check()
      assert.equal(ready.length + canceled, 1)
      if (!canceled) {
        const expected = current.map(job => job.toUpperCase())
        assert.deepEqual(ready[0], next ? expected.filter(job => ready[0].includes(job)) : expected)
      }
      // Reuse every owner that survived. A final fresh batch must arrive
      // exactly once and in input order, regardless of response order.
      const last = queue()
      const final = liveEdits(pool, last)
      for (let turn = 0; pool.busy; turn++) {
        assert.ok(turn < last.length)
        check()
        const running = pending()
        running[draw(running.length)].complete()
        replies++
      }
      check()
      assert.deepEqual(final.ready, [last.map(job => job.toUpperCase())])
    } catch (error) {
      throw new Error('Replay with MUSIC_POOL_CASES=1 MUSIC_POOL_SEED=' + seed, { cause: error })
    } finally {
      pool.close()
    }
  }
  t.diagnostic(JSON.stringify({ start, count, replies, revisions, cancellations }))
})
