import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

// The real settings store and playbackContext, on a model of a browser that
// records what each AudioContext was asked for. No sound device is opened.
const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), loader: 'ts', contents: `
    export * from './src/sim/audio-preferences'
    export { chooseSpeaker, speakerReady, outputFailed, openOutput } from './src/sim/audio-output'
    export { playbackContext, previewContext, playbackBatch, watchDropouts, hadDropouts } from './src/sim/audio-playback'
  ` },
  bundle: true, write: false, format: 'iife', globalName: 'app', target: 'es2022',
})
const key = 'test.audio'

/** `device` is the rate of the sound card in Hz. `speakers` are the IDs that
 * setSinkId accepts. `storage` can be replaced by one that always throws. */
function world({ device = 48000, speakers = ['', 'desk'], saved, storage, ignoreRate = false, refuse, noHint = false } = {}) {
  const store = new Map(saved === undefined ? [] : [[key, saved]]), made = []
  class AudioContext extends EventTarget {
    state = 'suspended'
    sinkId = ''
    attempts = []
    constructor({ sampleRate = device, latencyHint } = {}) {
      super()
      if (noHint && typeof latencyHint === 'number') throw new TypeError('unsupported latency')
      if (sampleRate === refuse) throw new DOMException('unsupported', 'NotSupportedError')
      this.sampleRate = ignoreRate ? device : sampleRate
      this.hint = latencyHint
      made.push(this)
    }
    async close() { this.state = 'closed' }
    async suspend() { this.state = 'suspended' }
    async resume() { this.state = 'running' }
    async setSinkId(id) {
      this.attempts.push(id)
      if (!speakers.includes(id)) throw new DOMException('gone', 'NotFoundError')
      this.sinkId = id
    }
  }
  const app = runInNewContext(`${outputFiles[0].text}\napp`, {
    AudioContext, EventTarget, Event, DOMException, TypeError, AbortController, console, navigator: { hardwareConcurrency: 32 },
    localStorage: storage ?? { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
  })
  /** Open an output for this choice and return it with the number still open. */
  const open = choice => {
    const ctx = app.playbackContext(choice)
    return { ctx, open: made.filter(c => c.state !== 'closed').length }
  }
  return { ...app, store, made, open, preferences: () => new app.AudioPreferences(key) }
}
// Values made inside the VM have that realm's prototypes.
const plain = value => JSON.parse(JSON.stringify(value))

test('Auto keeps the latency request and the 48 kHz limit it had before', () => {
  for (const [device, rate, made] of [[44100, 44100, 1], [48000, 48000, 1], [96000, 48000, 2]]) {
    const w = world({ device }), { ctx, open } = w.open()
    assert.deepEqual([ctx.hint, ctx.sampleRate, w.made.length, open], [0.024, rate, made, 1], device + ' Hz')
  }
})

test('a buffer in samples becomes the right number of seconds at every device rate', () => {
  for (const device of [44100, 48000, 96000]) {
    const rate = Math.min(device, 48000)
    for (const buffer of world().bufferSizes) {
      const { ctx, open } = world({ device }).open({ buffer })
      assert.equal(ctx.sampleRate, rate)
      // 128 is requested as zero, the only request Chrome on Linux answers with 128.
      assert.equal(Math.round(ctx.hint * rate), buffer === 128 ? 0 : buffer, `${buffer} at ${device}`)
      assert.equal(open, 1, 'a trial output must not stay open')
    }
  }
})

test('a chosen rate is used on any device and opens the output only once', () => {
  assert.deepEqual(plain(world().sampleRates), [32000, 44100, 48000, 88200, 96000])
  for (const device of [44100, 48000, 96000]) for (const rate of world().sampleRates) {
    const w = world({ device }), { ctx } = w.open({ rate, buffer: 1024 })
    assert.deepEqual([ctx.sampleRate, Math.round(ctx.hint * rate), w.made.length], [rate, 1024, 1])
    w.preferences().set({ rate })
    assert.equal(w.preferences().value.rate, rate)
    assert.equal(w.playbackBatch(ctx), 1024 / rate)
    ctx.baseLatency = 2048 / rate
    assert.equal(w.playbackBatch(ctx), 2048 / rate)
  }
})

test('a browser that ignores a rate still gets the buffer duration at its actual rate', () => {
  const w = world({ device: 44100, ignoreRate: true })
  const { ctx, open } = w.open({ rate: 96000, buffer: 4096 })
  assert.equal(open, 1)
  assert.equal(ctx.sampleRate, 44100)
  assert.equal(ctx.hint, 4096 / 44100)
  assert.equal(w.playbackBatch(ctx), ctx.hint)
})

test('a refused high rate falls back without changing the saved choice', () => {
  const w = world({ refuse: 96000 })
  w.preferences().set({ rate: 96000 })
  const { ctx, open } = w.open(w.preferences().value)
  assert.deepEqual([ctx.sampleRate, open, w.preferences().value.rate], [48000, 1, 96000])
})

test('refused and ignored rates preserve a supported buffer in the mixer and previews', () => {
  for (const [device, refuse, ignoreRate, rate] of [
    [44100, 96000, false, 96000], [88200, 48000, false, 48000], [96000, undefined, true, 32000],
  ]) for (const preview of [false, true]) {
    const w = world({ device, refuse, ignoreRate })
    const choice = { rate, buffer: 4096 }
    const ctx = preview ? w.previewContext(choice) : w.open(choice).ctx
    assert.equal(ctx.sampleRate, device)
    assert.equal(ctx.hint, 4096 / device)
    assert.equal(w.playbackBatch(ctx), ctx.hint)
    assert.equal(w.made.filter(c => c.state !== 'closed').length, 1)
    assert.ok(w.made.length <= 3)
  }
})

test('Auto retains a working native output when the 48 kHz cap fails', () => {
  for (const device of [88200, 96000]) {
    const { ctx, open } = world({ device, refuse: 48000 }).open()
    assert.deepEqual([ctx.sampleRate, open], [device, 1])
  }
})

test('manual buffers and high rates do not lengthen the next Auto buffer', () => {
  for (const [choice, mark] of [[{}, true], [{ rate: 96000 }, false], [{ buffer: 128 }, false]]) {
    const w = world(), { ctx } = w.open(choice)
    const poll = w.watchDropouts(ctx)
    ctx.playbackStats = { totalDuration: 1, underrunEvents: 0, underrunDuration: 0 }
    poll(1000)
    ctx.playbackStats = { totalDuration: 3, underrunEvents: 1, underrunDuration: .2 }
    poll(3000)
    assert.equal(w.hadDropouts(3000), mark)
  }
})

test('Auto retains its accepted hint when the host reports no base latency', () => {
  for (const rate of world().sampleRates) {
    const w = world()
    w.store.set('cascade.sound-dropouts.v1', String(Date.now() - 5000))
    const { ctx } = w.open({ rate })
    assert.equal(ctx.hint, .08)
    assert.equal(w.playbackBatch(ctx), .08)
    ctx.baseLatency = 0
    assert.equal(w.playbackBatch(ctx), .08)
    ctx.baseLatency = .012
    assert.equal(w.playbackBatch(ctx), .012)
  }
})

test('a numeric latency hint refused by the host does not count as a real batch', () => {
  for (const rate of [undefined, ...world().sampleRates]) {
    const w = world({ noHint: true })
    const { ctx, open } = w.open({ rate })
    assert.equal(open, 1)
    assert.equal(ctx.sampleRate, rate ?? 48000)
    assert.equal(ctx.hint, undefined)
    assert.equal(w.playbackBatch(ctx), 0)
  }
})

test('the scheduling reserve ignores invalid readings and bounds an excessive one', () => {
  const w = world(), { ctx } = w.open()
  for (const invalid of [0, -1, undefined, NaN, Infinity]) {
    ctx.baseLatency = invalid
    assert.equal(w.playbackBatch(ctx), ctx.hint)
  }
  ctx.baseLatency = 50
  assert.ok(w.playbackBatch(ctx) <= .2)
})

test('a refused speaker stays selected and blocks playback until a successful switch', async () => {
  const w = world(), prefs = w.preferences()
  prefs.set({ speaker: { id: 'unplugged', label: 'Old' } })
  const { ctx } = w.open(prefs.value)
  await assert.rejects(w.speakerReady(ctx), /selected speaker is unavailable/)
  await assert.rejects(w.openOutput(ctx, () => true), /selected speaker is unavailable/)
  assert.equal(w.outputFailed(ctx), true)
  assert.deepEqual(ctx.attempts, ['unplugged'])
  assert.equal(ctx.state, 'suspended')
  await ctx.resume() // Simulate a browser waking the context without a click.
  ctx.dispatchEvent(new Event('statechange'))
  assert.equal(ctx.state, 'suspended')
  assert.equal(w.preferences().value.speaker.id, 'unplugged')

  w.chooseSpeaker(ctx, 'desk')
  await w.openOutput(ctx, () => true)
  assert.deepEqual([ctx.sinkId, ctx.state, w.outputFailed(ctx)], ['desk', 'running', false])
  ctx.sinkId = ''
  ctx.dispatchEvent(new Event('sinkchange'))
  await assert.rejects(w.speakerReady(ctx), /selected speaker is unavailable/)
  assert.deepEqual([ctx.state, ...ctx.attempts], ['suspended', 'unplugged', 'desk'])
  w.chooseSpeaker(ctx) // Explicitly accept the system default.
  await w.openOutput(ctx, () => true)
  assert.deepEqual([ctx.sinkId, ctx.state, w.outputFailed(ctx)], ['', 'running', false])
})

test('a browser that cannot select a speaker or ignores the request cannot start on the default', async () => {
  for (const setter of [undefined, async () => {}]) {
    const w = world(), { ctx } = w.open()
    ctx.setSinkId = setter
    w.chooseSpeaker(ctx, 'desk')
    await assert.rejects(w.openOutput(ctx, () => true), /selected speaker is unavailable/)
    assert.equal(ctx.state, 'suspended')
  }
})

test('a refused route reports immediately but the next switch still waits for suspension', async () => {
  const w = world(), { ctx } = w.open()
  await ctx.resume()
  let release
  ctx.suspend = () => new Promise(done => { release = done })
  w.chooseSpeaker(ctx, 'gone')
  await assert.rejects(w.speakerReady(ctx), /selected speaker is unavailable/)
  w.chooseSpeaker(ctx, 'desk')
  await new Promise(done => setImmediate(done))
  assert.deepEqual(ctx.attempts, ['gone'])
  ctx.state = 'suspended'
  release()
  await w.speakerReady(ctx)
  assert.deepEqual([ctx.sinkId, w.outputFailed(ctx)], ['desk', false])
})

test('a superseded switch cannot suspend the newer selection', async () => {
  const w = world(), { ctx } = w.open()
  await ctx.resume()
  let refuse
  ctx.setSinkId = id => {
    if (id === 'gone') return new Promise((_, reject) => { refuse = reject })
    ctx.sinkId = id
  }
  w.chooseSpeaker(ctx, 'gone')
  await new Promise(done => setImmediate(done))
  w.chooseSpeaker(ctx, 'desk')
  refuse(Error('gone'))
  await w.speakerReady(ctx)
  assert.deepEqual([ctx.sinkId, ctx.state, w.outputFailed(ctx)], ['desk', 'running', false])
})

test('choices survive a reload, and each field returns to Auto on its own', () => {
  const w = world(), first = w.preferences()
  let changes = 0
  first.addEventListener('change', () => changes++)
  first.set({ buffer: 256 })
  first.set({ rate: 44100 })
  first.set({ speaker: { id: 'desk', label: 'Desk' } })
  first.set({ buffer: 256 })
  assert.equal(changes, 3, 'an unchanged value must not reopen the output')
  assert.deepEqual(plain(w.preferences().value), { buffer: 256, rate: 44100, speaker: { id: 'desk', label: 'Desk' } })
  first.set({ buffer: undefined })
  assert.deepEqual(plain(w.preferences().value), { rate: 44100, speaker: { id: 'desk', label: 'Desk' } })
})

test('damaged, unknown and blocked storage all read as Auto', () => {
  const damaged = ['', '{', 'null', '7', '[]', '{"buffer":"256"}', '{"buffer":100,"rate":12345}', '{"speaker":{"id":""}}', '{"speaker":"desk"}']
  for (const saved of damaged) assert.deepEqual(plain(world({ saved }).preferences().value), {}, saved)
  const blocked = { getItem() { throw Error('blocked') }, setItem() { throw Error('blocked') } }
  const preferences = world({ storage: blocked }).preferences()
  preferences.set({ buffer: 512 })
  assert.deepEqual(plain(preferences.value), { buffer: 512 }, 'the choice still holds for this page')
})

test('refusing the manual buffer keeps a supported rate and routes the final output once', async () => {
  for (const rate of world().sampleRates) for (const preview of [false, true]) {
    const w = world({ noHint: true })
    const choice = { rate, buffer: 4096, speaker: { id: 'desk', label: 'Desk' } }
    const ctx = preview ? w.previewContext(choice, { latencyHint: 'interactive' }) : w.open(choice).ctx
    await w.speakerReady(ctx)
    assert.deepEqual(ctx.attempts, ['desk'])
    assert.equal(ctx.sampleRate, rate)
    assert.equal(ctx.hint, preview ? 'interactive' : undefined)
    assert.equal(w.playbackBatch(ctx), 0)
    assert.deepEqual(w.made.filter(c => c.state !== 'closed'), [ctx])
  }
})
