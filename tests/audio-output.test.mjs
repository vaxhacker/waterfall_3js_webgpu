import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getEventListeners } from 'node:events'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'
import { deferred } from './deferred.mjs'

// The real FallsAudio, watchPlayback and playbackContext on a model of Chrome's
// output, whose device can be taken away. The mixer only keeps its context.
const stubs = {
  'sound-studio': 'export const createStudio = 0, grainPitch = 0, grainShape = 0, joinLoop = 0, soundLibrary = 0',
  'sound-morph': `export class SoundMixer {
    levels = { route() {}, jog: { takes: 0, recordScene() { this.takes++ } } }
    constructor(ctx) {
      ctx.buildMixer()
      this.ctx = ctx
      this.output = { context: ctx, connect() {}, disconnect() {} }
    }
    schedule() {} settleBlend() {} retire() {} silence() {} updateScene() {} cancelTransition() {} close() {}
  }`,
}
const { outputFiles } = await build({
  entryPoints: ['src/sim/sound.ts'], bundle: true, write: false, format: 'iife', globalName: 'app', target: 'es2022',
  plugins: [{ name: 'stub', setup(b) {
    b.onLoad({ filter: /sim\/sound-(studio|morph)\.ts$/ }, ({ path }) => ({ contents: stubs[/sound-\w+(?=\.ts$)/.exec(path)[0]] }))
  } }],
})
const settle = async () => { for (let i = 0; i < 8; i++) await new Promise(resolve => setImmediate(resolve)) }

function world(rate = 48000, userAgent = '') {
  const device = { there: true }, timers = new Set(), made = []
  const win = new EventTarget(), doc = new EventTarget()
  doc.hidden = false
  win.setInterval = callback => { timers.add(callback); return callback }
  class AudioContext extends EventTarget {
    state = 'suspended'
    currentTime = 1
    destination = {}
    playing = false
    waiting = []
    counts = { resume: 0, suspend: 0 }
    constructor({ sampleRate = rate, latencyHint } = {}) {
      super()
      this.sampleRate = sampleRate
      this.hint = latencyHint
      made.push(this)
    }
    set(state) {
      if (this.state === state) return
      this.state = state
      this.dispatchEvent(new Event('statechange'))
    }
    // Chrome reports an error, and then suspends an output that was playing.
    lose() {
      device.there = this.playing = false
      if (this.state !== 'running') return
      this.dispatchEvent(new Event('error'))
      this.set('suspended')
    }
    async suspend() {
      this.counts.suspend++
      this.playing = false
      this.set('suspended')
    }
    // A start that failed still counts as playing, so a second one just waits.
    resume() {
      this.counts.resume++
      if (this.state === 'running') return Promise.resolve()
      const started = new Promise(resolve => this.waiting.push(resolve))
      if (this.playing) return started
      this.playing = true
      setImmediate(() => {
        if (!this.playing) return
        if (!device.there) return this.dispatchEvent(new Event('error'))
        this.set('running')
        for (const resolve of this.waiting.splice(0)) resolve()
      })
      return started
    }
    buildMixer() { device.buildMixer?.(this) }
    async close() { this.playing = false; this.set('closed') }
    createAnalyser() { return { getFloatTimeDomainData() {} } }
    createConstantSource() { return { offset: {}, connect() {}, disconnect() {}, start() {}, stop() {} } }
  }
  const { FallsAudio } = runInNewContext(`${outputFiles[0].text}\napp`, {
    window: win, document: doc, AbortController, AudioContext, EventTarget, Event,
    navigator: { hardwareConcurrency: 8, userAgent }, clearInterval: id => timers.delete(id), clearTimeout,
  })
  const audio = new FallsAudio(), frame = paused => audio.update(1, 1, !!paused)
  const ctx = () => made.find(c => c.state !== 'closed')
  return {
    audio, made, device, frame, ctx, doc, win, timers,
    async on() {
      await Promise.race([audio.toggle(), settle()])
      frame()
      await settle()
    },
    /** Let the two-second check run a number of times. */
    async check(times = 1, advance = true) {
      for (let i = 0; i < times; i++) {
        if (advance && ctx().state === 'running') ctx().currentTime += 2
        for (const callback of [...timers]) callback()
        await settle()
      }
    },
    async lose() {
      ctx().lose()
      await settle()
    },
  }
}

test('audio status never queries blocking Linux Firefox output latency during playback', async () => {
  for (const [agent, blocked] of [
    ['Mozilla/5.0 (X11; Linux x86_64; rv:153.0) Gecko/20100101 Firefox/153.0', true],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:153.0) Gecko/20100101 Firefox/153.0', false],
    ['Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/159.0.0.0 Safari/537.36', false],
  ]) {
    const w = world(48000, agent)
    assert.equal(w.audio.timing, undefined)
    assert.equal(w.made.length, 0)
    await w.audio.resume()
    const ctx = w.ctx()
    w.audio.studio.timing = { sources: .01, returns: .02, master: .03 }
    ctx.baseLatency = .004
    ctx.playbackStats = { totalDuration: 5, underrunEvents: 2, underrunDuration: .08 }
    let reads = 0
    Object.defineProperty(ctx, 'outputLatency', { get() { reads++; return .012 } })
    const timing = w.audio.timing
    assert.equal(reads, blocked ? 0 : 1, agent)
    assert.equal(timing.output, blocked ? undefined : .012, agent)
    assert.deepEqual([timing.rate, timing.base, timing.underruns, timing.underrunDuration], [48000, .004, 2, .08])
    assert.deepEqual([timing.sources, timing.returns, timing.master], [.01, .02, .03])
    assert.equal(w.audio.state, 'running')
  }
})

test('a cold start requests the output before building the mixer in the same gesture', async () => {
  const w = world()
  const requests = []
  w.device.buildMixer = ctx => requests.push(ctx.counts.resume)
  const start = w.audio.resume()
  assert.deepEqual(requests, [1])
  assert.equal(w.audio.output.context, w.ctx(), 'the first note can already find the mixer')
  assert.equal(w.audio.state, 'starting')
  await start
  assert.equal(w.audio.state, 'running')
  assert.equal(w.ctx().counts.resume, 1)
  w.audio.mute()
  await w.audio.resume()
  assert.deepEqual(requests, [1], 'a warm start keeps its existing mixer')
})

test('a failed mixer build cancels the pending output and permits a clean retry', async () => {
  const w = world()
  w.device.buildMixer = () => { throw Error('no mixer') }
  await assert.rejects(w.audio.resume(), /no mixer/)
  await settle()
  const [failed] = w.made
  assert.equal(failed.counts.resume, 1)
  assert.equal(failed.state, 'closed')
  assert.equal(w.audio.state, 'off')
  assert.equal(w.audio.output, undefined)
  w.device.buildMixer = undefined
  await w.audio.resume()
  assert.equal(w.audio.state, 'running')
  assert.notEqual(w.ctx(), failed)
})

test('the speaker tape waits for the incoming scene and the outgoing fade to finish', async () => {
  const w = world()
  await w.on()
  const { audio } = w
  const jog = audio.jog
  const before = jog.takes
  audio.updateScene(false, undefined, 0, undefined, undefined, true)
  audio.studio.changingScene = true
  audio.updateScene(false)
  assert.equal(jog.takes, before)
  audio.studio.changingScene = false
  audio.updateScene(false)
  assert.equal(jog.takes, before + 1)
})

test('sound returns within two checks of each lost output, and a playing one is left alone', async () => {
  const w = world()
  await w.on()
  for (let i = 0; i < 10; i++) {
    await w.lose()
    await w.check(i % 4)
    assert.notEqual(w.ctx().state, 'running')
    w.device.there = true
    await w.check(2)
    assert.equal(w.audio.state, 'running', `loss ${i + 1}`)
  }
  const before = { ...w.ctx().counts }
  await w.check(500)
  assert.deepEqual(w.ctx().counts, before)
})

test('an output that stays away is tried once a check, and a slow one gets ten seconds', async () => {
  const w = world()
  await w.on()
  await w.lose()
  await w.check(100)
  const { counts } = w.ctx()
  assert.ok(counts.resume >= 95 && counts.resume <= 102, `${counts.resume} tries`)
  w.device.there = true
  w.ctx().resume = () => new Promise(() => {})
  const before = counts.suspend
  await w.check(4)
  assert.ok(counts.suspend - before <= 1)
})

test('a lost output waits for a muted or paused app, but not for a hidden one', async () => {
  const w = world()
  await w.on()
  w.audio.mute()
  await w.lose()
  w.device.there = true
  let tries = w.ctx().counts.resume
  await w.check(20)
  assert.equal(w.ctx().counts.resume, tries)
  await w.on()
  await w.check(2)
  assert.equal(w.audio.state, 'running')
  w.frame(true)
  await w.lose()
  w.device.there = true
  tries = w.ctx().counts.resume
  await w.check(10)
  assert.equal(w.ctx().counts.resume, tries)
  w.frame()
  await w.check(2)
  assert.equal(w.audio.state, 'running')
  w.doc.hidden = true
  w.doc.dispatchEvent(new Event('visibilitychange'))
  await w.lose()
  await w.check(3)
  w.device.there = true
  await w.check(2)
  assert.equal(w.audio.state, 'running')
})

test('sound switched on without any output starts when one appears', async () => {
  const w = world()
  w.device.there = false
  await w.on()
  assert.equal(w.ctx().counts.resume, 1, 'the first frame must not repeat a failed startup')
  await w.check(3)
  assert.ok(w.audio.lost)
  w.device.there = true
  await w.check(2)
  assert.equal(w.audio.state, 'running')
  assert.ok(!w.audio.lost)
})

test('unpausing reopens a replacement output before the next two-second check', async () => {
  const w = world()
  await w.on()
  w.frame(true)
  await w.lose()
  w.device.there = true
  const { counts } = w.ctx()
  const before = counts.resume
  for (let i = 0; i < 10; i++) w.frame()
  await settle()
  assert.equal(w.audio.state, 'running')
  assert.equal(counts.resume, before + 1)
})

test('restoring the page can retry an interrupted device whose old resume never settled', async () => {
  for (const [target, leave, restore] of [['doc', 'freeze', 'resume'], ['win', 'pagehide', 'pageshow']]) {
    const w = world()
    await w.on()
    const ctx = w.ctx(), resume = ctx.resume, before = ctx.counts.resume
    ctx.playing = false
    ctx.resume = () => { ctx.counts.resume++; return new Promise(() => {}) }
    ctx.set('interrupted')
    w[target].dispatchEvent(new Event(leave))
    ctx.resume = resume
    w.win.dispatchEvent(new Event('focus'))
    assert.equal(ctx.counts.resume, before + 1, 'stay quiet while the page is away')
    w[target].dispatchEvent(new Event(restore))
    w.win.dispatchEvent(new Event('focus'))
    await settle()
    assert.equal(w.audio.state, 'running', restore)
    assert.equal(ctx.counts.resume, before + 2, 'the restored page makes one fresh request')
  }
})

test('an old clock reset cannot resume over a newer request after page restore', async () => {
  const w = world()
  await w.on()
  const ctx = w.ctx(), reset = deferred(), before = ctx.counts.resume
  ctx.suspend = () => {
    ctx.playing = false
    ctx.set('suspended')
    return reset.promise
  }
  await w.check(2, false)
  assert.equal(ctx.state, 'suspended')
  w.doc.dispatchEvent(new Event('freeze'))
  w.doc.dispatchEvent(new Event('resume'))
  assert.equal(ctx.counts.resume, before + 1)
  reset.resolve()
  await settle()
  assert.equal(w.audio.state, 'running')
  assert.equal(ctx.counts.resume, before + 1)
})

test('the engine runs at the rate of the device, but never above 48 kHz', async () => {
  for (const [device, expected] of [[16000, 16000], [44100, 44100], [48000, 48000], [96000, 48000], [192000, 48000]]) {
    const w = world(device)
    await w.on()
    assert.equal(w.ctx().sampleRate, expected)
    assert.equal(w.made.filter(c => c.state !== 'closed').length, 1)
    assert.equal(w.ctx().hint, 0.024)
    assert.equal(w.audio.state, 'running')
  }
})

test('a delayed device reset cannot resume after pause, mute, page freeze or close', async () => {
  for (const action of ['pause', 'mute', 'freeze', 'close']) {
    const w = world()
    await w.on()
    await w.lose()
    const ctx = w.ctx(), before = ctx.counts.resume
    const reset = deferred()
    ctx.suspend = () => reset.promise
    await w.check()
    w.device.there = true
    if (action === 'pause') w.frame(true)
    else if (action === 'freeze') w.doc.dispatchEvent(new Event('freeze'))
    else w.audio[action]()
    reset.resolve()
    await settle()
    assert.equal(ctx.counts.resume, before, action)
    if (action === 'freeze') {
      w.doc.dispatchEvent(new Event('resume'))
      await w.check()
      assert.equal(w.audio.state, 'running')
    }
  }
})

test('refused resets retry next check and timed-out resets cannot resume over a newer one', async () => {
  const w = world()
  await w.on()
  await w.lose()
  const ctx = w.ctx(), before = ctx.counts.resume
  const old = deferred(), next = deferred()
  let attempts = 0
  ctx.suspend = () => {
    if (++attempts === 1) return Promise.reject(Error('device busy'))
    return attempts === 2 ? old.promise : next.promise
  }
  await w.check(2)
  assert.equal(attempts, 2)
  await w.check(4)
  assert.equal(attempts, 2)
  await w.check()
  assert.equal(attempts, 3)
  old.resolve()
  await settle()
  assert.equal(ctx.counts.resume, before)
  w.device.there = true
  next.resolve()
  await settle()
  assert.equal(ctx.counts.resume, before + 1)
  assert.equal(w.audio.state, 'running')
})

test('mute and close settle a pending start even when the browser never answers', async () => {
  for (const action of ['mute', 'close']) {
    const w = world()
    w.device.there = false
    await w.on()
    w.audio.mute()
    const ctx = w.ctx(), before = ctx.counts.resume
    const reset = deferred()
    ctx.suspend = () => reset.promise
    const start = w.audio.resume()
    assert.equal(w.audio.state, 'starting')
    w.audio[action]()
    assert.ok(await Promise.race([start.then(() => true), settle().then(() => false)]), action)
    reset.resolve()
    await settle()
    assert.equal(ctx.counts.resume, before)
    assert.equal(w.audio.state, 'off')
  }
})

test('the latest start owns playback when a pending request is replaced', async () => {
  const w = world()
  const first = w.audio.resume()
  const ctx = w.ctx()
  ctx.playing = false
  ctx.resume = () => new Promise(() => {})
  const second = w.audio.resume()
  assert.ok(await Promise.race([first.then(() => true), settle().then(() => false)]))
  assert.equal(w.audio.state, 'starting')
  ctx.set('running')
  assert.ok(await Promise.race([second.then(() => true), settle().then(() => false)]))
  assert.equal(w.audio.state, 'running')
})

test('a device closed during startup leaves the switch ready for a fresh context', async () => {
  const w = world()
  const start = w.audio.resume()
  const ctx = w.ctx()
  ctx.playing = false
  ctx.set('closed')
  await assert.rejects(start, /closed during startup/)
  assert.equal(w.audio.state, 'off')
  await w.on()
  assert.notEqual(w.ctx(), ctx)
  assert.equal(w.audio.state, 'running')
})

test('pause, restart and device replacement keep only one playback watchdog attached', async () => {
  const w = world(44100)
  await w.on()
  const first = w.ctx()
  const watchers = ctx => [
    w.timers.size,
    getEventListeners(ctx, 'sinkchange').length,
    getEventListeners(w.win, 'focus').length,
    getEventListeners(w.doc, 'resume').length,
  ]
  for (let cycle = 0; cycle < 10; cycle++) {
    w.frame()
    assert.deepEqual(watchers(first), [1, 1, 1, 1])
    w.frame(true)
    assert.deepEqual(watchers(first), [0, 0, 0, 0])
    w.frame()
    w.audio.mute()
    assert.deepEqual(watchers(first), [0, 0, 0, 0])
    await w.on()
    assert.equal(w.ctx(), first)
  }

  await first.close()
  assert.deepEqual(watchers(first), [0, 0, 0, 0])
  await w.audio.resume()
  w.frame()
  const next = w.ctx()
  assert.notEqual(next, first)
  assert.deepEqual(watchers(next), [1, 1, 1, 1])
  await w.lose()
  w.device.there = true
  first.dispatchEvent(new Event('sinkchange'))
  await settle()
  assert.equal(next.state, 'suspended')
  next.dispatchEvent(new Event('sinkchange'))
  await settle()
  assert.equal(next.state, 'running')
  assert.equal(next.counts.resume, 2)
  w.audio.close()
  assert.deepEqual(watchers(next), [0, 0, 0, 0])
})
