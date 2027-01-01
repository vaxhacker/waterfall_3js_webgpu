// Exercise the scripts that actually ship inside Music, without a speaker.
// The worker gets structured-cloned jobs and the processor sees only the
// audio clock, its message port and per-quantum output arrays.
import assert from 'node:assert/strict'
import { sameSamples } from './transport/pcm.mjs'
import { resolveObjectURL } from 'node:buffer'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { Worker } from 'node:worker_threads'
import { mixerPage } from '../build/host.mjs'
import { bundle, Sound } from './transport/sound-desk.mjs'

const page = await mixerPage('waterfallmusic')
const api = await bundle(`
  export { StepSequence } from '@waterfallmusic/sdk/sequence'
  export { BackgroundChannels } from '@waterfallmusic/sdk/devices/background'
  export { channelJobs, renderDevices } from '@waterfallmusic/sdk/devices/audio'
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
  return page.slice(body, end)
}

function globals(t, values) {
  values.document = { getElementById: id => ({ textContent: embedded(id) }) }
  const saved = Object.keys(values).map(key => [key, globalThis[key]])
  t.after(() => {
    for (const [key, value] of saved) {
      if (value === undefined) delete globalThis[key]
      else globalThis[key] = value
    }
  })
  Object.assign(globalThis, values)
}

test('a missing gzip decoder or blocked script reports failure before the first job', async () => {
  for (const decoder of [undefined, DecompressionStream]) {
    const replies = []
    const self = { postMessage: data => replies.push(data) }
    let imported = false
    await runInNewContext(embedded('music-channel-worker'), {
      self, Blob, Response, URL, atob, DecompressionStream: decoder,
      importScripts() { imported = true; throw Error('blocked') },
    })
    assert.equal(imported, !!decoder)
    assert.equal(replies.length, 1)
    assert.equal(replies[0].error, true)
    assert.equal(replies[0].id, undefined)
    assert.equal(self.onmessage, null)
  }
})

test('only ordered channel progress extends a busy render, at most three times', t => {
  let worker, error, cancelled = 0
  const timers = []
  globals(t, {
    clearTimeout() {}, // Dispatch even cancelled callbacks explicitly below.
    window: { setTimeout(fn, delay) {
      assert.equal(delay, 5000)
      timers.push(fn)
      return timers.length
    } },
    Worker: class {
      constructor() { worker = this }
      postMessage(request) { this.request = request }
      terminate() { this.closed = true }
      report(checkpoint, id = this.request.id) { this.onmessage({ data: { id, checkpoint } }) }
    },
  })
  const renderer = new api.BackgroundChannels()
  renderer.onFailure = e => { error = e }
  const start = count => {
    error = undefined
    const jobs = Array.from({ length: count }, () => ({}))
    assert.ok(renderer.render(jobs, () => assert.fail('partial render'), () => cancelled++))
  }
  start(16)
  assert.equal(worker.request.checkpoints, 3)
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
    start(count)
    for (const value of reports) worker.report(value)
    assert.match(error.message, /invalid progress/)
    assert.equal(renderer.busy, false)
  }
  assert.equal(cancelled, 6)
  start(4)
  worker.report(1)
  renderer.close()
  worker.report(2)
  timers.at(-1)()
  assert.equal(cancelled, 7)
  assert.ifError(error)
})

test('the shipped channel worker transfers both drum passes and never reuses a stale effect edit', async t => {
  let transfers, failure
  const progress = []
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
        // Node lacks synchronous importScripts. Keep the real decompression
        // stream, then hand the decoded script directly to the same context.
        globalThis.Response = class extends Response {
          blob() { return this.text() }
        }
        URL.createObjectURL = source => source
        URL.revokeObjectURL = () => {}
        globalThis.importScripts = source => require('node:vm').runInThisContext(source)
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
    postMessage(...args) { this.thread.postMessage(...args) }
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
  for (const part of batch) for (const side of [0, 1])
    sameSamples(part.buffer.getChannelData(side), voice.buffer.getChannelData(side), `batch channel ${side}`)

  // A failed render must reject rather than complete with an empty voice list.
  await assert.rejects(render([{ ...jobs[0], processors: [] }]), /instruments worker failed/)
  assert.equal(renderer.busy, false)
  assert.equal(renderer.available, true)
  const [fresh] = await render(jobs)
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
