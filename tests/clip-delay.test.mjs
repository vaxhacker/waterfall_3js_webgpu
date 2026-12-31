// Clip strips whose EQ is late: a spectral band holds 2048 frames, a dry strip none.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { studio } from './moving-graph.mjs'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { createClipDeck } from './examples/mixer/transport'
    export { outputEQDefaults } from './src/sim/equalizer'
  ` },
  bundle: true, write: false, format: 'esm', target: 'es2022', loader: { '.css': 'text' },
})
const { createClipDeck, outputEQDefaults } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const rate = 48000, late = 2048 / rate
const spectral = { ...outputEQDefaults, audioEqEngine: 5, audioEqCRange: -12, audioEqCThreshold: 0, audioEqCSpectral: 1 }

/** The fake graph, with sources that record their starts and a worklet that loads on demand. */
function desk() {
  const { ctx, created } = studio(rate), starts = []
  let load
  const gate = new Promise(done => { load = done }), install = ctx.audioWorklet.addModule
  ctx.audioWorklet.addModule = async url => { await gate; return install(url) }
  ctx.createBufferSource = () => {
    const node = ctx.createGain()
    const start = { time: 0, offset: 0, stopped: undefined }
    node.start = (time, offset) => { node.started = true; starts.push(Object.assign(start, { time, offset })) }
    // As a browser does.
    node.stop = time => {
      if (!node.started) throw new DOMException('Not started', 'InvalidStateError')
      start.stopped = time ?? ctx.currentTime
    }
    return node
  }
  // Nothing here listens to a fade.
  const gain = ctx.createGain
  ctx.createGain = () => {
    const node = gain()
    node.gain.linearRampToValueAtTime ??= () => {}
    node.gain.cancelScheduledValues ??= () => {}
    node.gain.setValueAtTime ??= () => {}
    return node
  }
  ctx.createStereoPanner = () => Object.assign(ctx.createGain(), { pan: { setTargetAtTime() {} } })
  ctx.resume = async () => {}
  ctx.close = async () => { ctx.state = 'closed' }
  return { ctx, created, starts, load }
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

test('turning Spectral on or off moves every pass to its new place', () => {
  const { ctx, starts } = desk(), clips = deck()
  clips.setStrip(1, outputEQDefaults, 1, 0, false)
  const hosted = clips.patchClips(ctx, [ctx.createGain(), ctx.createGain()], .25, 0, true, .25)
  // The second pass is already cued. Both wait.
  const mine = () => starts.filter((_, i) => ![0, 2].includes(i)).filter(start => start.stopped === undefined)
  assert.deepEqual(starts.map(({ time }) => time), [.25, .25])
  ctx.currentTime = .1
  hosted.schedule()
  assert.deepEqual(mine().map(({ time }) => time), [.25, .5])
  clips.setStrip(1, spectral, 1, 0, false)
  mine().forEach(({ time, offset }, i) => { near(time, .25 + i * .25 - late); near(offset, 0) })
  // In the middle of the first pass: it carries on from where it should be by now.
  ctx.currentTime = .26
  clips.setStrip(1, outputEQDefaults, 1, 0, false)
  const [playing, waiting] = mine()
  near(playing.time, .26)
  near(playing.offset, .01)
  near(waiting.time, .5)
  // The old one fades out. Other edits leave the clips alone.
  assert.equal(starts.filter(({ stopped }) => stopped > .26).length, 1)
  const count = starts.length
  clips.setStrip(1, { ...outputEQDefaults, audioEqCGain: 3 }, .5, 0, false)
  assert.equal(starts.length, count)
  hosted.close()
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
