// Duet's two clips. Their EQs can be late: a spectral band holds 2048 frames, a dry strip none.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { studio } from './moving-graph.mjs'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { createClipDeck } from './packages/waterfall-core/music/transport'
    export { outputEQDefaults } from './packages/waterfall-core/src/sim/equalizer'
  ` },
  bundle: true, write: false, format: 'esm', target: 'es2022', loader: { '.css': 'text' },
})
const { createClipDeck, outputEQDefaults } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const rate = 48000, late = 2048 / rate
const spectral = { ...outputEQDefaults, audioEqEngine: 5, audioEqCRange: -12, audioEqCThreshold: 0, audioEqCSpectral: 1 }

/** The fake graph, with sources that record their starts and a worklet that loads on demand. */
function desk(at = rate) {
  const { ctx, created, play } = studio(at), starts = []
  let load
  const gate = new Promise(done => { load = done }), install = ctx.audioWorklet.addModule
  ctx.audioWorklet.addModule = async url => { await gate; return install(url) }
  ctx.createBufferSource = () => {
    const node = ctx.createGain()
    const start = { time: 0, offset: 0, stopped: undefined }
    // Play the buffer from its place, one block at a time.
    node.render = () => [[Float64Array.from({ length: 128 }, (_, i) => {
      const at = ctx.currentTime + i / rate
      if (!node.started || at < start.time - 1e-9 || at >= start.stopped) return 0
      return node.buffer.getChannelData(0)[Math.round((at - start.time + start.offset) * rate)] ?? 0
    })]]
    node.start = (time, offset) => { node.started = true; starts.push(Object.assign(start, { time, offset })) }
    // As a browser does.
    node.stop = time => {
      if (!node.started) throw new DOMException('Not started', 'InvalidStateError')
      start.stopped = time ?? ctx.currentTime
    }
    return node
  }
  ctx.createStereoPanner = () => Object.assign(ctx.createGain(), { pan: { setTargetAtTime() {} } })
  ctx.resume = async () => {}
  ctx.close = async () => { ctx.state = 'closed' }
  return { ctx, created, starts, load, play }
}
/** The next preview opens this one. */
function open(t) {
  const before = globalThis.AudioContext, opened = desk()
  globalThis.AudioContext = function () { return opened.ctx }
  t.after(() => { globalThis.AudioContext = before })
  return opened
}
function deck() {
  const clips = createClipDeck(), data = new Float32Array(4800)
  for (const track of [0, 1]) {
    clips.loadBuffer(track, { length: data.length, duration: .1, numberOfChannels: 1, sampleRate: rate, getChannelData: () => data })
    clips.setStrip(track, track ? spectral : outputEQDefaults, 1, 0, false)
  }
  return clips
}
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} should be ${expected}`)

test('a late strip starts early, so both clips are heard on the beat', async t => {
  for (const [settings, frames] of [
    [{}, 0], [{ audioEqCSpectral: 1 }, 2048], [{ audioEqEngine: 8 }, 8192],
    [{ audioEqEngine: 8, audioEqCSpectral: 1 }, 8192 + 2048],
  ]) {
    const opened = open(t), clips = deck()
    opened.load()
    clips.setStrip(1, { ...spectral, audioEqCSpectral: 0, ...settings }, 1, 0, false)
    await clips.play(0, () => {})
    const [dry, wet] = opened.starts
    near(dry.time - wet.time, frames / rate)
    // Neither is asked for before now, or it would begin inside its sound.
    assert.ok(wet.time >= opened.ctx.currentTime)
    assert.deepEqual([dry.offset, wet.offset], [0, 0])
    clips.stop()
    assert.ok(opened.created.every(node => node.sent.includes('close')))
  }
})

test('stopping a preview that still loads is quiet and closes every processor', async t => {
  const opened = open(t), clips = deck()
  const playing = clips.play(0, () => {})
  await new Promise(setImmediate)
  assert.equal(opened.starts.length, 0)
  assert.doesNotThrow(() => clips.stop())
  opened.load()
  await playing
  assert.equal(opened.starts.length, 0)
  assert.equal(opened.ctx.state, 'closed')
  assert.ok(opened.created.every(node => node.sent.includes('close')))
})

test('a preview waits until every strip can move, a printed take as well', async t => {
  // Built before that, a strip plays at rest first and then hands over.
  const opened = open(t), create = opened.ctx.createBufferSource
  let built = 0
  opened.ctx.createBufferSource = () => { built++; return create() }
  const clips = deck(), data = new Float32Array(4800)
  clips.loadBuffer(1, { length: data.length, duration: .1, numberOfChannels: 1, sampleRate: rate, getChannelData: () => data }, true)
  const playing = clips.play(0, () => {})
  await new Promise(setImmediate)
  assert.equal(built, 0)
  opened.load()
  await playing
  assert.equal(opened.starts.length, 2)
  clips.stop()
})

test('without its processor a strip does not play as if nothing were wrong', async t => {
  const opened = open(t), clips = deck()
  opened.ctx.audioWorklet.addModule = async () => { throw Error('no') }
  await assert.rejects(clips.play(0, () => {}), /The EQ could not load/)
  assert.equal(opened.starts.length, 0)
  // A page without a secure address has no worklets at all.
  const plain = open(t)
  plain.ctx.audioWorklet = undefined
  await assert.rejects(clips.play(0, () => {}), /The EQ could not load/)
  clips.setStrip(1, outputEQDefaults, 1, 0, false)
  const still = open(t)
  still.ctx.audioWorklet = undefined
  await clips.play(0, () => {})
  assert.equal(still.starts.length, 2)
  clips.stop()
})

test('a file without its processor fails, and does not leave the movement out', async t => {
  const before = globalThis.OfflineAudioContext
  t.after(() => { globalThis.OfflineAudioContext = before })
  for (const missing of [ctx => { ctx.audioWorklet.addModule = async () => { throw Error('no') } }, ctx => { ctx.audioWorklet = undefined }]) {
    let rendered = 0
    globalThis.OfflineAudioContext = function () {
      const { ctx } = desk()
      ctx.destination = ctx.createGain()
      ctx.startRendering = async () => { rendered++ }
      missing(ctx)
      return ctx
    }
    await assert.rejects(deck().mixdown(), /The EQ could not load/)
    assert.equal(rendered, 0)
  }
})

test('a dial that turns while a strip loads is loaded too', async t => {
  const { ctx, load } = open(t), clips = deck(), install = ctx.audioWorklet.addModule, go = []
  load()
  ctx.audioWorklet.addModule = async url => {
    await new Promise(done => { go.push(done) })
    if (go.length > 1) throw Error('no')
    return install(url)
  }
  clips.setStrip(1, { ...spectral, audioEqCSpectral: 0 }, 1, 0, false)
  const waiting = assert.rejects(clips.play(0, () => {}), /The EQ could not load/)
  for (let i = 0; i < 50 && go.length < 1; i++) await new Promise(setImmediate)
  assert.equal(go.length, 1)
  clips.setStrip(1, spectral, 1, 0, false)
  go[0]()
  for (let i = 0; i < 50 && go.length < 2; i++) await new Promise(setImmediate)
  assert.equal(go.length, 2, 'the spectral bands load as well')
  go[1]()
  await waiting
})

test('a preview from the middle needs nothing for a take that has ended', async t => {
  const opened = open(t)
  opened.ctx.audioWorklet.addModule = async () => { throw Error('no') }
  const clips = deck(), data = new Float32Array(9600)
  clips.loadBuffer(0, { length: data.length, duration: .2, numberOfChannels: 1, sampleRate: rate, getChannelData: () => data })
  await clips.play(.15, () => {})
  assert.equal(opened.starts.length, 1)
  clips.stop()
})

test('a clip that is cleared while the EQs load does not play', async t => {
  for (const [cleared, sounds] of [[[1], 1], [[0, 1], 0]]) {
    const opened = open(t), clips = deck(), install = opened.ctx.audioWorklet.addModule
    opened.load()
    let ended = 0
    opened.ctx.audioWorklet.addModule = async url => {
      for (const track of cleared) clips.clearClip(track)
      return install(url)
    }
    await clips.play(0, () => { ended++ })
    // With nothing left to play, the preview is over at once.
    assert.deepEqual([opened.starts.length, ended], [sounds, sounds ? 0 : 1])
    clips.stop()
  }
})

test('the clip clock stays at zero while the minimum phase EQ is still connecting', async t => {
  const opened = open(t), clips = deck()
  clips.setStrip(1, { ...outputEQDefaults, audioEqEngine: 1 }, 1, 0, false)
  const playing = clips.play(0, () => {})
  await new Promise(setImmediate)
  opened.ctx.currentTime = .04
  const elapsed = clips.elapsed()
  assert.equal(opened.starts.length, 0)
  clips.stop()
  opened.load()
  await playing
  assert.equal(elapsed, 0)
  assert.equal(opened.starts.length, 0)
})

for (const outcome of ['ready', 'failed', 'cancelled']) {
  test('a moving band enabled while minimum phase connects · ' + outcome, async t => {
    const { ctx, load, starts } = open(t), clips = deck()
    const install = ctx.audioWorklet.addModule, go = []
    load()
    ctx.audioWorklet.addModule = async url => {
      const index = go.length
      if (index < 2) await new Promise(done => { go.push(done) })
      if (index && outcome === 'failed') throw Error('no movement')
      return install(url)
    }
    const resting = { ...outputEQDefaults, audioEqEngine: 1 }
    clips.setStrip(1, resting, 1, 0, false)
    const playing = clips.play(0, () => {})
    await new Promise(setImmediate)
    assert.equal(go.length, 1)
    clips.setStrip(1, { ...resting, audioEqCRange: -12, audioEqCThreshold: 0, audioEqCSpectral: 0 }, 1, 0, false)
    await new Promise(setImmediate)
    assert.equal(go.length, 2)
    go[0]()
    await new Promise(setImmediate)
    const early = starts.length
    if (outcome === 'cancelled') clips.stop()
    go[1]()
    if (outcome === 'failed') await assert.rejects(playing, /The EQ could not load/)
    else await playing
    clips.stop()
    assert.equal(early, 0)
    assert.equal(starts.length, outcome === 'ready' ? 2 : 0)
  })
}
