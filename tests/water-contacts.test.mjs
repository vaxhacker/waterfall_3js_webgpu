import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { WaterContacts } from './src/sim/water-listener'
    export { splashShape, splashVoices } from './src/sim/impact-audio'
  ` },
  bundle: true, platform: 'node', format: 'esm', write: false, loader: { '.bin': 'binary' },
})
const { WaterContacts, splashShape, splashVoices } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const point = (i, strength) => Object.freeze({
  time: 10 + i * .01, x: i, z: 2 + i, strength, across: 0, radius: .32,
})
const pool = () => ({ rings: new Float32Array(8), time: 10, surgeLandings: [point(0, .6)] })
const frame = {
  ear: { position: { x: 0, y: 1, z: 5 }, matrixWorld: { elements: [1, 0, 0, 0] } },
  stone: 0, flow: .5, depth: .2, height: .35,
}

test('each deck hears only its own new contacts, once, without consuming history', () => {
  const sim = pool(), a = new WaterContacts(), b = new WaterContacts(), log = []
  const sample = (reader = a) => reader.sample(sim, x => log.push(x))
  sample()
  sample(b)
  assert.equal(log.length, 0)
  sim.time = 10.14
  sim.surgeLandings.push(point(11, .9), point(12, .35))
  sample()
  sample()
  sample(b)
  assert.deepEqual(log.map(hit => hit.x), [11, 11])
  sim.surgeLandings.shift()
  sample()
  assert.equal(log.length, 2)
  sim.time = 10.22
  sim.rings.set([1, .5, 10.215, .8])
  sim.surgeLandings.push(point(20, .8))
  sample()
  sample()
  assert.deepEqual(log.slice(2).map(hit => hit.surge), [true, false])
  sim.time = 9
  sample()
  sim.time = 10.6
  sim.surgeLandings.push(point(21, 1))
  sample()
  assert.equal(log.length, 4)
})

test('listener position and the landing surface shape the two splash layers', () => {
  const shape = (changes = {}, x = 2) => splashShape({ ...frame, ...changes }, { ...point(5, .4), x, z: 0, surge: true })
  const near = shape(), deep = shape({ depth: 1 }), hard = shape({ stone: .9 }), high = shape({ height: 1 })
  assert.ok(shape({}, -2).pan < 0 && near.pan > 0)
  assert.ok(deep.body < near.body && deep.seconds > near.seconds)
  assert.ok(hard.hiss > near.hiss && hard.seconds < near.seconds)
  assert.ok(high.power > near.power && high.hiss > near.hiss)
  assert.ok(shape({ flow: 1 }).power > near.power)
  assert.ok(shape({}, 40).power < near.power)
})

test('real time limits prevent rapid pushes from stacking voices or queuing old sounds', () => {
  const sim = pool(), starts = [], ends = []
  const connect = next => next
  const gain = { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }
  const ctx = {
    currentTime: 0, sampleRate: 48000,
    createBufferSource: () => ({
      connect, playbackRate: {}, start: t => starts.push(t), stop: t => ends.push(t),
    }),
  }
  const nodes = {
    ctx, track: s => s, gain: () => ({ connect, gain }), filter: () => ({ connect, Q: {} }), pan: () => ({ connect }),
  }
  const voices = splashVoices(nodes, {}, {})
  const tick = () => voices.update({ audioResponse: 100, audioRoar: 70, audioSpray: 50 }, { ...frame, sim })
  const push = (i, t) => {
    ctx.currentTime = t
    const hit = point(i, .9)
    sim.surgeLandings.push(hit)
    sim.time = hit.time
    tick()
  }
  tick()
  push(1, .01)
  push(2, .03)
  assert.equal(starts.length, 2)
  ctx.currentTime = 1
  tick()
  assert.equal(starts.length, 2)
  push(3, 1.1)
  assert.equal(starts.length, 4)
  voices.reset()
  tick()
  assert.equal(starts.length, 4)
  assert.ok(starts.every((t, i) => ends[i] > t && ends[i] - t < 1))
})
