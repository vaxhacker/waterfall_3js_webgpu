// Clip strips whose EQ is late: a spectral band holds 2048 frames, a dry strip none.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { studio } from './moving-graph.mjs'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { createClipDeck } from './examples/mixer/transport'
    export { outputEQDefaults } from './src/sim/equalizer'
    export { readyToMove } from './src/sim/moving-path'
  ` },
  bundle: true, write: false, format: 'esm', target: 'es2022', loader: { '.css': 'text' },
})
const { createClipDeck, outputEQDefaults, readyToMove } =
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
function deck() {
  const clips = createClipDeck({ allowFileImport: false }), data = new Float32Array(4800)
  for (const track of [0, 1]) {
    clips.loadBuffer(track, { length: data.length, duration: .1, numberOfChannels: 1, sampleRate: rate, getChannelData: () => data })
    clips.setStrip(track, track ? spectral : outputEQDefaults, 1, 0, false)
  }
  return clips
}
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} should be ${expected}`)

test('a late strip starts early, so both clips are heard on the beat', async () => {
  const { ctx, starts, load } = desk()
  const hosted = deck().patchClips(ctx, [ctx.createGain(), ctx.createGain()], .25, 0, true)
  near(starts[0].time, .25)
  near(starts[1].time, .25 - late)
  let ready = false
  hosted.ready.then(() => { ready = true })
  await new Promise(setImmediate)
  assert.equal(ready, false, 'a bounce waits for the processor')
  load()
  await hosted.ready
  hosted.close()
})

test('a bounce from zero has no time to start early and keeps the clips together', () => {
  const { ctx, starts } = desk()
  const hosted = deck().patchClips(ctx, [ctx.createGain(), ctx.createGain()], 0, 0, false)
  near(starts[0].time, late)
  near(starts[1].time, 0)
  assert.deepEqual(starts.map(start => start.offset), [0, 0])
  hosted.close()
})

test('a strip that nobody hears holds nothing back, and a host can leave the lead itself', () => {
  const { ctx, starts } = desk(), clips = deck(), into = () => [ctx.createGain(), ctx.createGain()]
  near(clips.lead(rate), late)
  // The host starts its first bar after the lead: the late clip starts at zero.
  clips.patchClips(ctx, into(), late, 0, false).close()
  near(starts[0].time, late)
  near(starts[1].time, 0)
  clips.setStrip(1, spectral, 0, 0, false)
  clips.patchClips(ctx, into(), 0, 0, false, .25).close()
  near(starts[2].time, 0)
  // Every pass of a bounce without a lead waits as long as the first.
  clips.setStrip(1, spectral, 1, 0, false)
  starts.length = 0
  const hosted = clips.patchClips(ctx, into(), 0, 0, false, .25)
  assert.deepEqual(starts.map(({ time }) => Math.round(time * rate)), [2048, 0, 12000 + 2048, 12000])
  hosted.close()
  clips.setStrip(1, outputEQDefaults, 1, 0, false)
  assert.equal(clips.lead(rate), 0)
})

test('turning Spectral on or off keeps every pass on the beat, once each', async () => {
  // Both clips are one click. What the two strips play has to stay the same.
  const listen = async (turns, place = 0) => {
    const { ctx, load, play, created } = desk(), clips = deck(), into = [ctx.createGain(), ctx.createGain()], out = ctx.createChannelMerger(2)
    for (const [i, node] of into.entries()) node.connect(out, 0, i)
    clips.clipBuffer(0).getChannelData(0)[place] = .5
    clips.setStrip(1, outputEQDefaults, 1, 0, false)
    const hosted = clips.patchClips(ctx, into, .1, 0, true, .1)
    load()
    const clicks = [[], []]
    let frame = 0, most = 0
    while (frame < 1.2 * rate) {
      const turn = turns.find(([at]) => Math.abs(at * rate - frame) < 64)
      if (turn) clips.setStrip(1, turn[1] ? spectral : outputEQDefaults, 1, 0, !!turn[2])
      most = Math.max(most, created.filter(node => !node.sent.includes('close')).length)
      hosted.schedule()
      await new Promise(setImmediate)
      const sound = play(ctx.createGain(), out, [new Float32Array(128), new Float32Array(128)])
      for (const [i, x] of sound.entries()) x.forEach((v, k) => { if (Math.abs(v) > .1) clicks[i].push(frame + k) })
      frame += 128
    }
    hosted.close()
    assert.ok(created.every(node => node.sent.includes('close')))
    // Two chains with two processors each, and no more.
    assert.ok(most <= 4, most + ' processors at once')
    return clicks
  }
  for (const turns of [
    [[.32, 1]], [[.38, 1]], [[.4, 1]], [[.41, 1], [.75, 0]], [[.38, 1], [.68, 0]],
    // Back and forth, faster than the chains can follow.
    [[.32, 1], [.34, 0], [.36, 1], [.7, 0], [.72, 1], [.74, 0]],
    // Every 16 ms, so that some fall into the fades.
    Array.from({ length: 40 }, (_, i) => [.3 + i * .016, 1 - i % 2]),
  ]) for (const place of [0, 4790]) {
    // At the end of a clip its source is over long before its sound.
    const [dry, turned] = await listen(turns, place)
    assert.ok(dry.length >= 10)
    assert.deepEqual(turned, dry, place + ' ' + JSON.stringify(turns))
  }
  // Mute reaches both chains.
  const [dry, muted] = await listen([[.32, 1], [.35, 1, true]])
  assert.deepEqual(muted, dry.filter(at => at < .35 * rate))
})

test('other edits leave a playing clip alone', () => {
  const { ctx, starts, created } = desk(), clips = deck()
  const hosted = clips.patchClips(ctx, [ctx.createGain(), ctx.createGain()], .25, 0, true, .25), count = starts.length
  clips.setStrip(1, { ...spectral, audioEqCGain: 3 }, .5, 0, false)
  assert.equal(starts.length, count)
  hosted.close()
  assert.ok(created.every(node => node.sent.includes('close')))
})

test('a bounce that begins late without a spectral strip starts further into its clips, as before', () => {
  const { ctx, starts } = desk(), clips = deck()
  clips.setStrip(1, outputEQDefaults, 1, 0, false)
  ctx.currentTime = .025
  clips.patchClips(ctx, [ctx.createGain(), ctx.createGain()], 0, 0, false).close()
  assert.deepEqual(starts.map(({ time, offset }) => [time, offset]), [[.025, .025], [.025, .025]])
})

test('stopping a preview that still loads is quiet and closes every processor', async t => {
  const opened = []
  const before = globalThis.AudioContext
  globalThis.AudioContext = function () {
    opened.push(desk())
    return opened.at(-1).ctx
  }
  t.after(() => { globalThis.AudioContext = before })
  const clips = deck()
  const playing = clips.play(0, () => {})
  await new Promise(setImmediate)
  assert.equal(opened[0].starts.length, 0)
  assert.doesNotThrow(() => clips.stop())
  opened[0].load()
  await playing
  assert.equal(opened[0].starts.length, 0)
  assert.equal(opened[0].ctx.state, 'closed')
  assert.ok(opened[0].created.every(node => node.sent.includes('close')))
})

test('a clip behind a newer linear engine is on the beat, and an older song keeps its place', async () => {
  // 1.28 played a clip behind its three linear engines late, and songs have that.
  for (const [engine, extra, frames] of [[4, {}, 0], [4, { audioEqCSpectral: 1 }, 2048], [8, {}, 8192], [8, { audioEqCSpectral: 1 }, 8192 + 2048], [5, {}, 0]]) {
    const { ctx, starts, load } = desk(), clips = deck()
    load()
    clips.setStrip(1, { ...outputEQDefaults, audioEqEngine: engine, audioEqCRange: -12, audioEqCThreshold: 0, ...extra }, 1, 0, false)
    near(clips.lead(rate), frames / rate)
    clips.patchClips(ctx, [ctx.createGain(), ctx.createGain()], .25, 0, true).close()
    near(starts[1].time, .25 - frames / rate)
  }
})

test('before Play the clips load what they need to move', async () => {
  const { ctx, load, created } = desk(), clips = deck()
  let ready = false
  const waiting = readyToMove(ctx, clips.plans).then(() => { ready = true })
  await new Promise(setImmediate)
  assert.equal(ready, false)
  load()
  await waiting
  // The band moves from the first sound, not from when its processor arrives.
  clips.patchClips(ctx, [ctx.createGain(), ctx.createGain()], .25, 0, true).close()
  assert.ok(created.length >= 2)
})

test('at a low rate every repeat of a late clip starts in time', async () => {
  // Linear Max waits 512 ms at 16 kHz. The next pass was cued 450 ms ahead, and
  // each one after the first lost its first 73 ms.
  const low = 16000, { ctx, starts, load } = desk(low), clips = deck()
  load()
  const settings = { ...outputEQDefaults, audioEqEngine: 8, audioEqCRange: -12, audioEqCThreshold: 0, audioEqCSpectral: 1 }
  clips.setStrip(1, settings, 1, 0, false)
  await readyToMove(ctx, clips.plans)
  const lead = clips.lead(low), song = clips.patchClips(ctx, [ctx.createGain(), ctx.createGain()], .055 + lead, 0, true, 2)
  for (let i = 0; i <= 300; i++) {
    ctx.currentTime = i * .016
    song.schedule()
  }
  assert.ok(starts.length >= 6)
  assert.ok(starts.every(({ offset }) => offset === 0), JSON.stringify(starts))
  song.close()
})

test('a preview waits until every strip can move, a printed take as well', async t => {
  // Built before that, a strip plays at rest first and then hands over.
  const before = globalThis.AudioContext, opened = desk(), create = opened.ctx.createBufferSource
  let built = 0
  opened.ctx.createBufferSource = () => { built++; return create() }
  globalThis.AudioContext = function () { return opened.ctx }
  t.after(() => { globalThis.AudioContext = before })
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

test('without its processor a strip does not play as if nothing were wrong', async () => {
  const { ctx } = desk(), clips = deck()
  ctx.audioWorklet.addModule = async () => { throw Error('no') }
  await assert.rejects(readyToMove(ctx, clips.plans), /The EQ could not load/)
  // A page without a secure address has no worklets at all.
  await assert.rejects(readyToMove({ ...ctx, audioWorklet: undefined }, clips.plans), /The EQ could not load/)
  clips.setStrip(1, outputEQDefaults, 1, 0, false)
  await readyToMove({ ...ctx, audioWorklet: undefined }, clips.plans)
})

test('a dial that turns while a strip loads is loaded too', async () => {
  const { ctx, load } = desk(), clips = deck(), install = ctx.audioWorklet.addModule, go = []
  load()
  ctx.audioWorklet.addModule = async url => {
    await new Promise(done => { go.push(done) })
    if (go.length > 1) throw Error('no')
    return install(url)
  }
  clips.setStrip(1, { ...spectral, audioEqCSpectral: 0 }, 1, 0, false)
  const waiting = assert.rejects(readyToMove(ctx, clips.plans), /The EQ could not load/)
  await new Promise(setImmediate)
  assert.equal(go.length, 1)
  clips.setStrip(1, spectral, 1, 0, false)
  go[0]()
  for (let i = 0; i < 50 && go.length < 2; i++) await new Promise(setImmediate)
  assert.equal(go.length, 2, 'the spectral bands load as well')
  go[1]()
  await waiting
})

test('a preview from the middle needs nothing for a take that has ended', async t => {
  const before = globalThis.AudioContext, opened = desk()
  globalThis.AudioContext = function () { return opened.ctx }
  t.after(() => { globalThis.AudioContext = before })
  opened.ctx.audioWorklet.addModule = async () => { throw Error('no') }
  const clips = deck(), data = new Float32Array(9600)
  clips.loadBuffer(0, { length: data.length, duration: .2, numberOfChannels: 1, sampleRate: rate, getChannelData: () => data })
  await clips.play(.15, () => {})
  assert.equal(opened.starts.length, 1)
  clips.stop()
})

test('a clip that is cleared while the EQs load does not play', async t => {
  const before = globalThis.AudioContext
  t.after(() => { globalThis.AudioContext = before })
  for (const [cleared, sounds] of [[[1], 1], [[0, 1], 0]]) {
    const opened = desk(), clips = deck(), install = opened.ctx.audioWorklet.addModule
    globalThis.AudioContext = function () { return opened.ctx }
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
