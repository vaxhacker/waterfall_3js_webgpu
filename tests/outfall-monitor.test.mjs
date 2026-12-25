// The example outfall of TOXIC: when it draws, what it hands to the shader, and that the shader is the scene's own.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, before, test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `export * from './src/renderer/water/outfall/outfall-monitor'; export { PulseCount } from './src/renderer/water/outfall/outfall-view'` },
  loader: { '.wgsl': 'text' },
  bundle: true, write: false, format: 'esm', platform: 'node',
})
const { OutfallMonitor, outfallShader, PulseCount, shaderFunction } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const kept = Object.fromEntries(['navigator', 'GPUBufferUsage', 'GPUTextureUsage'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]))
const put = (name, value) => Object.defineProperty(globalThis, name, { configurable: true, writable: true, value })
before(() => {
  put('navigator', { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } })
  put('GPUBufferUsage', { UNIFORM: 64, COPY_DST: 8 })
  put('GPUTextureUsage', { TEXTURE_BINDING: 4, COPY_DST: 2, RENDER_ATTACHMENT: 16 })
})
after(() => {
  for (const [name, was] of Object.entries(kept)) if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]
})

const waste = { sewage: 1, toxic: .5, scum: .67, clump: 1, sludge: .81, glow: 1.08, flecks: .68, pulse: .25, rate: 2, travel: 2 }
function stage(t) {
  const clock = { now: 1000 }, calls = { draws: 0, textures: 0, failed: 0, params: [] }, liquid = { ...waste }, drift = { x: 0, z: 0 }, box = { across: 300, down: 200 }, pulses = new PulseCount()
  t.mock.method(performance, 'now', () => clock.now)
  t.mock.method(console, 'warn', () => {})
  const layer = { setPipeline() {}, setBindGroup() {}, draw() { calls.draws++ }, end() {} }
  const device = {
    createShaderModule: () => ({}), createSampler: () => ({}), createBindGroup: () => ({}),
    createRenderPipeline: () => ({ getBindGroupLayout: () => ({}) }), createBuffer: () => ({ destroy() {} }),
    createTexture: () => { calls.textures++; return { createView: () => ({}), destroy() { calls.textures-- } } },
    createCommandEncoder: () => ({ beginRenderPass: () => layer, finish() {} }),
    queue: { writeBuffer: (_buffer, _at, data) => { calls.params = [...data] }, writeTexture() {}, submit() { if (calls.broken) throw Error('lost') } },
  }
  const canvas = { width: 1, height: 1, getContext: () => ({ configure() {}, unconfigure() {}, getCurrentTexture: () => ({ createView: () => ({}) }) }) }
  const monitor = new OutfallMonitor(canvas, { outfall: 'example', size: () => box, liquid: () => liquid, pulses: () => pulses, drift, failed: () => { calls.failed++ } })
  const paint = (ms = 100, paused = false, time = 7) => { clock.now += ms; monitor.paint(device, false, paused, time) }
  return { monitor, device, canvas, calls, clock, liquid, drift, box, paint }
}

test('it uses the function that colors waste in the scene, as it stands there', async () => {
  const common = await readFile('src/renderer/core/common.wgsl', 'utf8'), own = shaderFunction(common, 'contaminated')
  assert.match(own, /^fn contaminated\(/)
  assert.ok(common.includes(own) && outfallShader().includes(own))
  assert.equal(outfallShader().split('fn contaminated(').length, 2, 'once')
  assert.throws(() => shaderFunction(common, 'not_there'))
})

test('it draws at most thirty times a second, and owes a picture that came too early', (t) => {
  const { monitor, calls, paint } = stage(t)
  paint()
  assert.equal(calls.draws, 2, 'the wall once and the liquid')
  paint(10)
  assert.equal(calls.draws, 2)
  assert.ok(monitor.deferred)
  paint(30)
  assert.equal(calls.draws, 3, 'the wall stays')
  assert.ok(!monitor.deferred)
})

test('a new size paints the wall again and lets the old one go', (t) => {
  const { canvas, calls, box, paint } = stage(t)
  paint()
  const held = calls.textures
  box.across = 4000
  box.down = 1000
  paint()
  assert.equal(calls.draws, 4)
  assert.equal(calls.textures, held)
  assert.deepEqual([canvas.width, canvas.height], [1280, 320], 'no larger than it has to be')
  box.across = 0
  paint()
  assert.equal(calls.draws, 4, 'nothing to draw on')
})

test('it hands over the clock and the values of the scene', (t) => {
  const { calls, paint } = stage(t)
  paint(100, false, 7)
  const close = (start, wanted) => {
    for (const [i, value] of wanted.entries()) assert.ok(Math.abs(calls.params[start + i] - value) < 1e-6, `${start + i}: ${calls.params[start + i]}`)
  }
  close(3, [7, waste.scum, waste.clump, waste.travel, waste.sludge, waste.glow, waste.flecks, waste.pulse])
  assert.ok(Math.abs(calls.params[11] * 7 - waste.rate * 7 % 1) < 1e-5, 'the pulse of the scene')
  close(32, [waste.sewage, waste.toxic])
})

test('scum drifts with the travel, rests with the scene, and stays under a hand', (t) => {
  const { liquid, drift, paint } = stage(t)
  paint()
  const start = drift.z
  paint(100)
  const step = drift.z - start
  assert.ok(step > 0)
  paint(100, true)
  assert.ok(Math.abs(drift.z - start - step) < 1e-9, 'a paused scene')
  liquid.travel = -2
  paint(100)
  assert.ok(Math.abs(drift.z - start) < 1e-9, 'back again')
  // A clump under the hand stays there while all of them grow.
  drift.hand = [.8, 1.5]
  drift.x = .3
  drift.z = .5
  const spot = () => [(drift.hand[0] - drift.x) / liquid.clump, (drift.hand[1] - drift.z) / liquid.clump], was = spot()
  liquid.clump = 3
  paint(100)
  for (const [i, value] of spot().entries()) assert.ok(Math.abs(value - was[i]) < 1e-9)
})

test('nothing makes more than three pulses in a second', (t) => {
  // Each: the rate at a time, the speed of the scene, and the most pulses in two seconds.
  for (const [rate, speed, most] of [[() => 3, 1, 6.1], [() => 3, 2, 6.1], [(s) => 1 + .6 * Math.sin(1.6 * s), 1, 3.3], [(s) => 1 + .3 * s, 1, 2.7]]) {
    const count = new PulseCount()
    let pulses = 0, last = count.at(600, rate(0), 0)
    for (let i = 1; i <= 120; i++) {
      const s = i / 60, at = count.at(600 + s * speed, rate(s), 1000 * s)
      pulses += (at - last + 1) % 1
      last = at
    }
    assert.ok(pulses > 1 && pulses < most, `${rate} at ${speed}: ${pulses}`)
  }
  // An LFO at 12 Hz on the glow hardly shows, and a slow one does.
  const swing = (hz) => {
    const { liquid, calls, paint } = stage(t), seen = []
    for (let i = 0; i < 90; i++) {
      liquid.glow = Math.sin(2 * Math.PI * hz * i / 30) > 0 ? 6 : 0
      paint(1000 / 30 + .01)
      if (i > 45) seen.push(calls.params[8])
    }
    return Math.max(...seen) - Math.min(...seen)
  }
  assert.ok(swing(12) < 1, String(swing(12)))
  assert.ok(swing(.5) > 4, String(swing(.5)))
})

test('a covered window keeps its picture, and a closed one does not', (t) => {
  const { monitor, canvas, calls, paint } = stage(t), { getContext } = canvas
  let cleared = 0
  canvas.getContext = () => ({ ...getContext(), unconfigure() { cleared++ } })
  paint()
  monitor.close(true)
  assert.deepEqual([cleared, calls.textures], [0, 0])
  paint()
  monitor.close()
  assert.deepEqual([cleared, calls.textures], [1, 0])
})

test('a lost card stops it for good and says so once', (t) => {
  const { monitor, calls, paint } = stage(t)
  paint()
  calls.broken = true
  paint()
  paint()
  assert.equal(calls.failed, 1)
  assert.equal(calls.textures, 0)
  monitor.close()
})
