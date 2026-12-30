/** The Avenue controls, state and measured audio response. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { source } from './the-squirts/probes.mjs'
import { measure, validate } from './the-squirts/response.mjs'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents:
      ['avenue', 'avenue-insert', 'settings', 'config', 'modulation', 'camera', 'dynamics', 'share']
        .map(name => `export * from './src/sim/${name}'`)
        .join('\n') + "\nexport { avenueKernel } from './src/audio/avenue'",
  },
  bundle: true,
  minify: true,
  format: 'esm',
  platform: 'node',
  target: 'es2022',
  write: false,
})
const m = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)
const patch = (overrides = {}) => ({ ...m.avenueDefaults(), power: 1, ...overrides })
const frame = (rate = 48000, probe = 'blips', field = 'stereo') =>
  source({ rate, probe, field, seed: 1973, seconds: 0.16, active: 0.1 })
function render(p, input = frame(), rate = 48000) {
  const unit = m.avenueKernel(rate, patch(p))
  const { l, r, stop } = input
  const left = new Float32Array(l.length),
    right = new Float32Array(l.length)
  for (let a = 0; a < l.length; a += 128) {
    const part = x => x.subarray(a, a + 128)
    unit.process(a / rate, part(l), part(r), part(left), part(right))
  }
  return { l: left, r: right, stop, meter: unit.meter }
}
test('Avenue keeps the unprocessed stereo channels and input trim independent', () => {
  const input = frame()
  const stereo = render({}, input)
  assert.deepEqual(stereo.l, input.l)
  assert.deepEqual(stereo.r, input.r)
  const inverted = render({ InputOn: 1, Lpole: 1, swap: 1 }, input)
  assert.deepEqual(inverted.l, input.r)
  for (let i = 0; i < input.l.length; i++) assert.ok(inverted.r[i] + input.l[i] === 0)
  const hot = render({ InputOn: 1, Ltrim: 6 }, input)
  assert.ok(hot.meter[0] > stereo.meter[0] * 1.9)
  assert.deepEqual(hot.r, input.r)
})
test('Avenue relative gain links, absolute switch links, clamping and invalid frames', () => {
  let p = m.avenueEdit(patch({ Rtrim: -4 }), 'Ltrim', 3.72, true)
  assert.equal(p.Ltrim, 3.7)
  assert.equal(p.Rtrim, -0.3)
  p = m.avenueEdit(p, 'Ltrim', 55)
  assert.equal(p.Ltrim, 24)
  assert.equal(p.Rtrim, -0.3)
  assert.equal(m.avenueEdit(p, 'Rtape', 4, true).Ltape, 4)
  for (const bad of [NaN, -25, 0.06, Infinity])
    assert.throws(() => m.readAvenue({ Master: { name: 'Wrong', patch: patch({ Ltrim: bad }) } }))
  assert.throws(() => m.readAvenue({ Ghost: { name: 'Wrong', patch: p } }))
  assert.throws(() => m.avenueEdit(p, 'constructor', 1))
})
test('Avenue scene and share round trip, no changes to unassigned strips', async () => {
  const cam = new m.CameraRig(),
    sim = new m.Simulation(),
    s = m.preset(0)
  assert.ok(!m.sceneJSON(s, cam, sim, 0).includes('"avenue"'))
  const avenue = {
    Master: { name: 'Print', patch: m.avenueProgram('Cobalt lacquer') },
    Bells: { name: 'Dry', patch: patch() },
  }
  const saved = m.sceneJSON({ ...s, avenue }, cam, sim, 0)
  const url = await m.shareURL(saved, 'https://example.org/')
  for (const text of [saved, await m.readShare(new URL(url).hash)])
    assert.deepEqual(m.restoreScene(text, cam, sim).settings.avenue, avenue)
})
test('Avenue six orders, three stereo modes, both engines and all factory settings stay finite on TheSquirts', () => {
  const variants = new Set()
  for (const name of m.avenuePrograms)
    for (const quality of [0, 1]) {
      for (const [order] of m.orders.entries())
        for (let mode = 0; mode < 3; mode++) {
          const p = {
            ...m.avenueProgram(name),
            quality,
            order,
            InputMode: mode,
            ToneMode: mode,
            LimiterMode: mode,
            FilterMode: mode,
          }
          const input = frame(),
            output = render(p, input),
            row = measure(input, output, 48000)
          validate(row, 'blips')
          assert.ok(row[0] > 0)
          if (name === 'Cobalt lacquer' && mode === 0 && !quality) variants.add(row[1])
        }
    }
  assert.ok(variants.size >= 3)
})
test('TheSquirts checks silence, side, sweep, impulse and transient headroom at three rates', () => {
  for (const rate of [44100, 48000, 96000])
    for (const quality of [0, 1])
      for (const probe of ['impulse', 'sweep', 'silence', 'zipper']) {
        const input = frame(rate, probe, 'side')
        const out = render({ ...m.avenueProgram('Night pressing'), quality }, input, rate)
        validate(measure(input, out, rate), probe)
        const mono = render({ quality, mono: 1 }, input, rate)
        assert.equal(measure(input, mono, rate)[0], 0)
      }
})
test('Aligned wet/dry detector, measured impulse latency, solo, detector listen and gain reduction', () => {
  const input = frame(48000, 'impulse', 'mono')
  const dry = render({ LimiterOn: 1, Lmix: 0, Rmix: 0, Lmake: 12 }, input)
  assert.deepEqual(dry.l, input.l)
  assert.ok(dry.meter[5] > 0)
  const full = render({ quality: 1, LimiterOn: 1, Lmix: 0 }, input)
  assert.equal(
    full.l.findIndex(v => v !== 0),
    256,
  )
  const key = render({ LimiterOn: 1, Lsc: 1, LhpOn: 1, Lhp: 700, Llisten: 1 }, input)
  assert.notDeepEqual(key.l, input.l)
  const solo = render({ ToneOn: 1, Lsolo1: 1 }, input)
  assert.notDeepEqual(solo.l, input.l)
  assert.deepEqual(solo.r, input.r)
})
test('Tone shelves boost the intended end and each bell gain acts independently', () => {
  const gain = (band, shape, hz) => {
    const i = frame()
    i.l.forEach((_, k) => {
      i.l[k] = 0.12 * Math.sin((k * hz * 2 * Math.PI) / 48000)
    })
    const o = render({ ToneOn: 1, ['Lgain' + band]: 6, ['Lshape' + band]: shape }, i)
    assert.deepEqual(o.r, i.r)
    const rms = x => Math.sqrt(x.subarray(4000).reduce((a, v) => a + v * v, 0))
    return rms(o.l) / rms(i.l)
  }
  assert.ok(gain(3, 4, 18000) > 1.8)
  assert.ok(gain(3, 4, 100) < 1.01)
  assert.ok(gain(0, 0, 20) > 1.8)
  assert.ok(gain(0, 0, 10000) < 1.01)
  for (const [index, hz] of m.centers.entries()) assert.ok(gain(index, 2, hz[2]) > 1.85)
})
