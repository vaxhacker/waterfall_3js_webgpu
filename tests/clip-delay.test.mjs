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
    node.start = (time, offset) => { node.started = true; starts.push({ time, offset }) }
    // As a browser does.
    node.stop = () => { if (!node.started) throw new DOMException('Not started', 'InvalidStateError') }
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
