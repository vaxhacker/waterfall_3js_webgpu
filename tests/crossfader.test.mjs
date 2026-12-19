import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    export {Crossfader} from './src/sim/crossfader'
    export {validateSettings} from './src/sim/config'
    export {preset,presets} from './src/sim/settings'
    export {morph} from './src/sim/slides'
    export {Stage} from './src/gpu/stage'
  `,
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  loader: { '.bin': 'binary' },
})
const { Crossfader, validateSettings, preset, presets, morph, Stage } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)
const lunar = presets.findIndex((p) => p.name === 'Lunar Falls')
const source = { index: 0, settings: { ...preset(0), flow: 7, accentHue: 350, quality: 'Low' } }
const create = () => new Crossfader(source, lunar)
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} vs ${b}`)

test('scrubbing backward is absolute, preserves edits and never completes a slide', () => {
  const mix = create()
  const a = mix.slot('A').settings
  assert.equal(a.flow, 7)
  mix.seek(1)
  mix.edit({ ...mix.active.settings, flow: 13, accentHue: 10 })
  const b = mix.slot('B').settings
  assert.equal(b.quality, 'Low')
  mix.seek(0.5)
  const half = mix.frame()
  near(half.settings.flow, 10)
  near(half.target.flow, 10)
  near(half.settings.accentHue, 0)
  near(half.settings.viscosity, Math.sqrt(a.viscosity * b.viscosity))
  assert.equal(half.settings.region, a.region)
  assert.equal(half.target.region, b.region)
  for (const t of [1, 0, 0.7, 0.3, 1, 0]) {
    mix.seek(t)
    const frame = mix.frame()
    assert.equal(frame.complete, false)
    assert.equal(frame.swap, false)
    assert.equal(frame.progress, t)
    assert.equal(frame.settings.region, t > 0.5 ? b.region : a.region)
    near(frame.settings.flow, morph(a, b, t, false).flow)
  }
  mix.seek(0.5)
  assert.deepEqual(mix.frame(), half)
  mix.edit({ ...a, flow: 3, quality: 'High' })
  assert.equal(source.settings.flow, 7)
  assert.equal(mix.slot('A').settings.flow, 3)
  assert.equal(mix.slot('B').settings.flow, 13)
  assert.equal(mix.slot('B').settings.quality, 'High')
})

test('swap mirrors the controls while preserving a staggered composite and both deck identities', () => {
  const mix = create()
  mix.mode = 'Cascade morph'
  mix.shape.stagger = 60
  mix.seek(0.25)
  const before = mix.frame()
  const a = mix.slot('A')
  const b = mix.slot('B')
  mix.swap()
  assert.equal(mix.position, 0.75)
  assert.equal(mix.side, 'B')
  assert.equal(mix.slot('A'), b)
  assert.equal(mix.slot('B'), a)
  assert.deepEqual(mix.frame(), before)
  mix.capture('A')
  assert.equal(mix.position, 0)
  assert.equal(mix.active.index, before.index)
  assert.deepEqual(mix.active.settings, before.settings)
  assert.equal(mix.slot('B'), a)
  mix.choose('A', lunar)
  assert.equal(mix.active.index, lunar)
  assert.equal(mix.slot('B'), a)
})

test('one-shot and looping throws can stop or reverse without losing elapsed time', () => {
  const mix = create()
  mix.seconds = 2
  mix.play()
  mix.advance(0.5)
  near(mix.position, 0.25)
  mix.advance(2)
  near(mix.position, 1)
  assert.equal(mix.running, false)
  mix.play()
  mix.advance(0.4)
  near(mix.position, 0.8)
  mix.seek(0.5)
  assert.equal(mix.running, false)
  mix.loop = true
  mix.play()
  mix.advance(1.2)
  near(mix.position, 0.9)
  mix.advance(2)
  near(mix.position, 0.1)
  mix.advance(4)
  near(mix.position, 0.1)
  mix.seek(-0.1)
  assert.equal(mix.position, 0)
  assert.equal(mix.advance(2), false)
})

test('saved mixes validate both preset patches and restore the exact view without autoplay', () => {
  const mix = create()
  mix.seek(0.75)
  mix.edit({ ...mix.active.settings, flow: 4.25 })
  mix.swap()
  mix.mode = 'Cascade morph'
  mix.shape.warp = 92
  mix.seconds = 7
  mix.loop = true
  mix.play()
  const state = JSON.parse(JSON.stringify(mix.serialize()))
  assert.equal(state.a.preset, 'Lunar Falls')
  assert.equal(state.a.patch.flow, 4.25)
  const restored = Crossfader.restore(state)
  assert.equal(restored.running, false)
  assert.deepEqual(restored.frame(), mix.frame())
  assert.deepEqual(restored.serialize(), state)
  for (const patch of [
    { position: 1.01 },
    { seconds: 0 },
    { seconds: NaN },
    { mode: 'Fade' },
    { swapped: 1 },
    { loop: [] },
    { shape: { warp: -1 } },
    { shape: { unknown: 1 } },
    { a: { ...state.a, preset: 'missing' } },
    { a: { ...state.a, patch: { flow: 1e6 } } },
    { b: { ...state.b, patch: { bogus: 0 } } },
    { b: null },
  ])
    assert.throws(() => Crossfader.restore({ ...state, ...patch }))
})

test('a full pass through the library produces legal settings on both sides of center', () => {
  for (let index = 0; index < presets.length; index++) {
    const mix = new Crossfader({ index, settings: preset(index) })
    mix.mode = index % 2 ? 'Cascade morph' : 'Soft morph'
    for (const position of [0.3, 0.7]) {
      mix.seek(position)
      const frame = mix.frame()
      validateSettings(frame.settings)
      validateSettings(frame.target)
    }
  }
})

test('repeated midpoint crossings keep both simulations and one composite, endpoints draw once', () => {
  const calls = []
  const destroyed = []
  let allocations = 0
  const mock = (id) => ({
    prefetch() {},
    clear() {},
    stageUpload() {},
    partner: () => {
      allocations++
      return mock('B')
    },
    destroy: () => destroyed.push(id),
    compositeTarget: (width, height) => ({
      width,
      height,
      id: 'texture',
      destroy: () => destroyed.push('texture'),
    }),
    render: (output, _camera, _sim, settings, _steps, mix) =>
      calls.push([id, output.id, mix?.progress, settings.region]),
  })
  const stage = new Stage()
  stage.attach(mock('A'))
  const mix = create()
  const draw = (t) => {
    calls.length = 0
    mix.seek(t)
    const frame = mix.frame()
    stage.scrub(frame)
    stage.draw({ width: 800, height: 600, id: 'screen', format: 'rgba8unorm' }, frame.settings, 0, 0.016, 0)
  }
  const a = stage.sim
  a.paused = true
  draw(0)
  assert.equal(allocations, 0)
  assert.equal(calls.length, 1)
  draw(0.25)
  const regionA = mix.slot('A').settings.region
  const regionB = mix.slot('B').settings.region
  assert.deepEqual(calls, [
    ['B', 'texture', undefined, regionB],
    ['A', 'screen', 0.25, regionA],
  ])
  draw(0.75)
  const b = stage.sim
  assert.notEqual(b, a)
  assert.ok(b.paused)
  assert.deepEqual(calls, [
    ['B', 'texture', undefined, regionB],
    ['A', 'screen', 0.75, regionA],
  ])
  draw(1)
  assert.deepEqual(calls, [['B', 'screen', undefined, regionB]])
  assert.equal(stage.blending, false)
  draw(0)
  assert.equal(stage.sim, a)
  draw(0.55)
  assert.equal(stage.sim, b)
  assert.equal(allocations, 1)
  assert.deepEqual(destroyed, [])
  stage.cancel()
  assert.equal(stage.scrubbing, false)
  assert.equal(stage.sim, b)
  assert.deepEqual(destroyed, ['A', 'texture'])
})
