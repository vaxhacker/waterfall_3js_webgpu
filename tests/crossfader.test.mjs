import { test } from 'node:test'
import assert from 'node:assert/strict'
import { setFlagsFromString } from 'node:v8'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    export {Crossfader} from './packages/waterfall-core/src/sim/crossfader'
    export {validateSettings} from './packages/waterfall-core/src/sim/config'
    export {preset,presets} from './packages/waterfall-core/src/sim/settings'
    export {morph, SlideTrack} from './packages/waterfall-core/src/sim/slides'
    export {Stage} from './packages/waterfall-core/src/gpu/stage'
    export { CameraRig } from './packages/waterfall-core/src/sim/camera'
    export { alignShots, matchRecipes } from './packages/waterfall-core/src/sim/match-cut'
    export { transitionDefaults } from './packages/waterfall-core/src/sim/transition'
    export { waterMark } from './packages/waterfall-core/src/sim/shot'
  `,
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  loader: { '.bin': 'binary', '.wgsl': 'text' },
})
const {
  Crossfader,
  validateSettings,
  preset,
  presets,
  morph,
  SlideTrack,
  Stage,
  CameraRig,
  alignShots,
  matchRecipes,
  transitionDefaults,
  waterMark,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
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

test('a long tour of morphs lets go of the scenes it has left', async () => {
  // The edit history keeps the scene from before the tour.
  const first = preset(0), left = []
  for (let i = 1, from = first; i <= 40; i++) {
    const to = preset(i % 5)
    morph(from, to, .3, false)
    morph(from, to, .6, true)
    left.push(new WeakRef(to))
    from = to
  }
  setFlagsFromString('--expose-gc')
  for (let i = 0; i < 3; i++) {
    await new Promise(setImmediate)
    runInNewContext('gc')()
  }
  assert.ok(first && left.filter((scene) => scene.deref()).length <= 2)
})

test('Breakup scale stays with its own scene until the change is over, whichever way it runs', () => {
  const a = { ...preset(0), fallScale: 0.7, flow: 7 }, b = { ...preset(lunar), fallScale: 1.6, flow: 13 }
  const steps = Array.from({ length: 99 }, (_, i) => (i + 1) / 100)
  for (const stagger of [true, false]) for (const t of steps) {
    const s = morph(a, b, t, stagger)
    assert.equal(s.fallScale, 0.7)
    // Everything that is not kept is still as far along as it was.
    if (!stagger) near(s.flow, 7 + 6 * t * t * (3 - 2 * t))
    assert.deepEqual({ ...morph(a, { ...b, fallScale: 0.7 }, t, stagger) }, { ...s })
  }
  // Between two decks, each draws its own water. The fader can go back and forth.
  const mix = new Crossfader({ index: 0, settings: a }, lunar)
  mix.seek(1)
  mix.edit(b)
  for (const t of [...steps, ...steps.toReversed()]) {
    mix.seek(t)
    const { settings, target, incoming } = mix.frame()
    assert.deepEqual([settings.fallScale, target.fallScale], incoming ? [1.6, 0.7] : [0.7, 1.6])
  }
  mix.seek(1)
  assert.equal(mix.frame().settings, b)
  mix.seek(0)
  assert.equal(mix.frame().settings, a)
})

test('a change that is broken off, hurried or followed by another never moves Breakup scale on the way', () => {
  const options = { mode: 'Soft morph', hold: 0, out: 1.5, in: 1.5 }
  const a = { ...preset(0), fallScale: 0.7 }, b = { ...preset(lunar), fallScale: 1.6 }, c = { ...preset(1), fallScale: 1.1 }
  const track = new SlideTrack()
  let settings = a
  const run = (to, seconds) => {
    let frame
    for (let k = 0; k < seconds * 60 && !frame?.complete; k++) {
      frame = track.advance(1 / 60, 0, settings, options, 1, to)
      // The water of the scene that leaves keeps its scale. The next scene
      // has its own water and its own settings from the first picture on.
      assert.equal(frame.target, to)
      if (!frame.complete) assert.equal(frame.settings.fallScale, settings.fallScale)
      settings = frame.settings
    }
    return frame
  }
  assert.equal(run(b, 1).complete, false)
  track.reset()
  assert.equal(run(c, 2).complete, false)
  track.hurry()
  assert.equal(run(c, 3).complete, true)
  assert.equal(settings, c)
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
  const synced = []
  const transfers = []
  const mock = (id) => ({
    id,
    takeVideoEffects(previous) { transfers.push([previous.id, id]) },
    syncTerrain(settings, sim) {
      synced.push([id, settings.region, sim])
    },
    prefetch() {},
    clear() {},
    stageUpload() {},
    growAhead() {},
    takeTargets() {},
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
  assert.deepEqual(
    synced.map(([id, region]) => [id, region]),
    [['B', regionB]],
  )
  assert.notEqual(synced[0][2], a)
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
  assert.deepEqual(transfers, [])
  // The composite belongs to A on either side of the midpoint. At 100% the
  // single picture belongs to B and its feedback continues without a reset.
  mix.edit({ ...mix.active.settings, vtFeedback: 55 })
  draw(0.25)
  draw(0.75)
  draw(1)
  assert.deepEqual(transfers, [['B', 'A'], ['B', 'A'], ['A', 'B']])
  stage.cancel()
  assert.equal(stage.scrubbing, false)
  assert.equal(stage.sim, b)
  assert.deepEqual(destroyed, ['A', 'texture'])
})

test('manual A/B coalesces input on the rendered frame clock and lands at the same time across refresh rates', () => {
  for (const fps of [10, 20, 30, 60, 90, 120, 144, 240]) {
    const m = create()
    m.glideMs = 100
    m.play()
    for (let i = 0; i < 200; ++i) m.follow(i / 200)
    m.follow(1)
    assert.equal(m.position, 0)
    assert.equal(m.dial, 1)
    assert.equal(m.running, false)
    assert.equal(m.moving, true)
    for (let i = 0; i < Math.ceil(fps / 10); ++i) m.advance(Math.min(1 / fps, 0.1 - i / fps))
    assert.ok(Math.abs(m.position - 0.95) < 1e-6)
    m.follow(0)
    const before = m.position
    m.advance(1 / fps)
    assert.ok(m.position < before && m.position >= 0)
    m.swap()
    assert.equal(m.dial, 1)
    m.advance(1)
    assert.equal(m.position, 1)
    assert.equal(m.moving, false)
    m.glideMs = 0
    m.follow(0.759)
    m.advance(1 / fps)
    near(m.position, 0.759)
    m.follow(0)
    m.seek(0.45)
    assert.equal(m.moving, false)
    near(m.position, 0.45)
  }
})

test('glide is bounded through sharp reversals, pause, replay and old A/B links', () => {
  const m = create()
  m.glideMs = 460
  for (let i = 1; i < 1500; ++i) {
    const p = i % 5 ? Math.sin(i * 0.02) / 2 + 0.5 : 0.5
    const before = m.position
    m.follow(p)
    m.follow(NaN)
    assert.equal(m.dial, p)
    assert.equal(m.advance(0), false)
    assert.equal(m.advance(Infinity), false)
    m.advance(1 / (25 + (i % 100)))
    assert.ok(m.position >= Math.min(p, before) && m.position <= Math.max(p, before))
  }
  const saved = m.serialize()
  const copy = Crossfader.restore(saved)
  assert.equal(copy.glideMs, 460)
  near(copy.position, m.position)
  assert.equal(copy.moving, false)
  delete saved.glideMs
  assert.equal(Crossfader.restore(saved).glideMs, 110)
  for (const bad of [-1, '5', 1.5, 501, NaN, null])
    assert.throws(() => Crossfader.restore({ ...saved, glideMs: bad }))
})

test('intermediate light, lens and opacity values stay continuous, paired settings follow edits', () => {
  const a = { ...source.settings, accentHue: 359, glassOpacity: 60, lensMm: 100 }
  const b = { ...a, accentHue: 1, glassOpacity: 61, lensMm: 101 }
  const m = new Crossfader({ index: 0, settings: a })
  m.seek(1)
  m.edit(b)
  m.seek(0.25)
  const first = m.frame()
  near(first.settings.accentHue, 359.3125)
  near(first.settings.glassOpacity, 60.15625)
  near(first.target.lensMm, 100 * (101 / 100) ** 0.15625)
  m.edit({ ...a, glassOpacity: 50 })
  const next = m.frame()
  near(next.settings.glassOpacity, 50 + 11 * 0.15625)
  near(next.target.glassOpacity, next.settings.glassOpacity)
  assert.equal(first.settings.glassOpacity, 60.15625)
})

test('Match lines up two picked points and their optical scale before the cut, without touching the live poses', () => {
  const a = { rig: new CameraRig(), settings: preset(0) },
    b = { rig: new CameraRig(), settings: preset(lunar) }
  const tune = {
    ...transitionDefaults,
    matchFrom: 4,
    matchTo: 4,
    matchAX: -1,
    matchAY: 3.1,
    matchAZ: 0,
    matchBX: 0.84,
    matchBY: 1.4,
    matchBZ: -2.6,
    matchX: 44,
    matchY: 42,
    matchZoom: 100,
    matchLimit: 50,
  }
  const update = () => {
    for (const { rig } of [a, b]) rig.update(16 / 9, 49, 0.013)
  }
  const pointA = a.rig.target.clone().set(tune.matchAX, tune.matchAY, tune.matchAZ)
  const pointB = b.rig.target.clone().set(tune.matchBX, tune.matchBY, tune.matchBZ)
  const onScreen = (rig, p) => p.clone().applyMatrix4(rig.vp)
  for (const progress of [0.49, 0.5, 0.51, 0.49]) {
    update()
    const before = a.rig.camera.position.clone()
    assert.equal(alignShots(a, b, tune, progress), Number(progress >= 0.5))
    const p = onScreen(a.rig, pointA),
      q = onScreen(b.rig, pointB)
    near(p.x, q.x)
    near(p.y, q.y)
    near(p.x, -0.12)
    near(p.y, 0.16)
    near(before.distanceTo(a.rig.camera.position), 0)
    near(q.clone().applyMatrix4(b.rig.inverse).distanceTo(pointB), 0)
    const scale = (rig, pt) =>
      rig.camera.projectionMatrix.elements[5] / -pt.clone().applyMatrix4(rig.camera.matrixWorldInverse).z
    near(scale(a.rig, pointA), scale(b.rig, pointB))
  }
  update()
  const before = a.rig.vp.clone()
  near(alignShots(a, b, { ...tune, matchBlend: 60 }, 0.5), 0.5)
  update()
  assert.deepEqual(a.rig.vp, before, 'camera.update resets film shift')
  for (const t of [0, 1]) {
    assert.equal(alignShots(a, b, tune, t), t)
    assert.deepEqual(a.rig.vp, before)
  }

  a.settings = { ...a.settings, lensProfile: '17 mm Ultra wide', lensCharacter: 200 }
  b.settings = { ...b.settings, lensProfile: '24 mm Wide', lensCharacter: 200 }
  for (const view of [a, b]) view.rig.update(16 / 9, 49, .013, view.settings)
  alignShots(a, b, tune, .5)
  for (const [view, mark] of [[a, pointA], [b, pointB]]) {
    const source = view.rig.scenePoint({ x: tune.matchX / 100, y: tune.matchY / 100 })
    const ndc = onScreen(view.rig, mark)
    assert.ok(Math.abs(source.x * 2 - 1 - ndc.x) < 1e-5)
    assert.ok(Math.abs(1 - source.y * 2 - ndc.y) < 1e-5)
  }
})

test('each Match recipe can be scrubbed back to the same framing at the splice', () => {
  const a = { rig: new CameraRig(), settings: preset(0) }
  const b = { rig: new CameraRig(), settings: preset(lunar) }
  const shots = [a, b]
  a.rig.radius = 16
  b.rig.radius = 23
  const reset = () => {
    for (const { rig } of shots) rig.update(16 / 9, 49, 0)
  }
  const positions = () => shots.flatMap(({ rig }) => rig.vp.toArray())
  reset()
  const start = positions()
  for (const { name, patch } of matchRecipes) {
    const tune = { ...transitionDefaults, ...patch }
    const run = (t) => {
      reset()
      const opacity = alignShots(a, b, tune, t)
      const matrices = positions()
      assert.ok(matrices.every(Number.isFinite), name)
      return { opacity, matrices }
    }
    const forward = Array.from({ length: 101 }, (_, i) => run(i / 100))
    assert.deepEqual(forward[0], { opacity: 0, matrices: start }, name)
    assert.deepEqual(forward.at(-1), { opacity: 1, matrices: start }, name)
    assert.notDeepEqual(forward[50].matrices, start, name)
    near(forward[50].opacity, tune.matchBlend ? 0.5 : 1)
    for (let i = 100; i > 0; i--) {
      assert.ok(forward[i].opacity >= forward[i - 1].opacity, name)
      assert.deepEqual(run(i / 100), forward[i], name)
    }
  }
})

test('Match softens to a plain dissolve when no safe line of sight exists', () => {
  const a = { rig: new CameraRig(), settings: source.settings },
    b = { rig: new CameraRig(), settings: preset(lunar) }
  a.rig.update(16 / 9, 47, 0)
  b.rig.update(16 / 9, 47, 0)
  const before = a.rig.vp.clone()
  const check = (view, patch = {}) => {
    near(alignShots(a, view, { ...transitionDefaults, ...patch }, 0.41), 0.41)
    assert.deepEqual(a.rig.vp, before)
  }
  check({ ...b, terrain: { at: () => 22 } })
  check({ ...b, settings: { ...b.settings, riverEnabled: false, flow: 0, freeze: 0 } })
  check(b, { matchTo: 4, matchBX: 0, matchBY: 0, matchBZ: 42 })
  check(b, { matchTo: 4, matchBX: 139, matchBY: 132, matchBZ: 0 })
  b.rig.reducedMotion = true
  check(b)
})

test('centering a hard Match cut gives camera, capture and controls to the scene on screen', () => {
  const mix = create()
  mix.mode = 'Match'
  mix.shape = { ...mix.shape, matchFrom: 3, matchTo: 3, matchBlend: 0 }
  const views = ['A', 'B'].map((side) => {
    const rig = new CameraRig()
    rig.update(16 / 9, 49, 0)
    return { rig, settings: mix.slot(side).settings }
  })
  mix.seek(0.5)
  assert.equal(alignShots(views[0], views[1], mix.shape, mix.frame().progress), 1)
  assert.equal(mix.active.index, lunar)
  assert.equal(mix.frame().incoming, true)
  assert.equal(mix.near, 'B')
  mix.swap()
  assert.equal(mix.side, 'A')
  assert.equal(Crossfader.restore(mix.serialize()).active.index, lunar)
  mix.play()
  mix.advance(0.1)
  assert.ok(mix.position > 0.5)
  mix.seek(0.5)
  mix.capture('B')
  assert.equal(mix.slot('B').index, lunar)
})

test('A/B Match keeps each world intact through scrubs, swaps and URL restore', () => {
  const mix = create()
  mix.mode = 'Match'
  mix.shape = { ...mix.shape, matchFrom: 1, matchTo: 4, matchBX: -3, matchBZ: 0.8, matchBlend: 37 }
  const a = mix.slot('A').settings,
    b = mix.slot('B').settings
  for (const t of [0.1, 0.5, 0.63, 1, 0.35]) {
    mix.seek(t)
    const f = mix.frame()
    assert.equal(f.settings, t > 0.5 ? b : a)
    assert.equal(f.target, t > 0.5 ? a : b)
    assert.equal(f.progress, t)
  }
  mix.swap()
  const state = mix.serialize()
  const copy = Crossfader.restore(state)
  assert.equal(copy.mode, 'Match')
  assert.equal(copy.flipped, true)
  near(copy.frame().progress, 0.35)
  assert.deepEqual(copy.shape, mix.shape)
  assert.throws(() => Crossfader.restore({ ...state, shape: { matchFrom: 1.3 } }))
})
test('the loop delay holds either end and swapped motion keeps the same physical picture', () => {
  const mix=create()
  mix.seconds=1
  mix.sweep={pattern:'Ping-pong',from:410,to:445,delay:0.5}
  mix.loop=true
  mix.play()
  near(mix.position,0.41)
  mix.advance(0.5)
  near(mix.position,0.4275)
  mix.advance(0.6)
  near(mix.position,0.445)
  mix.swap()
  assert.deepEqual(mix.sweep,{pattern:'Ping-pong',from:555,to:590,delay:0.5})
  assert.equal(mix.running,true)
  mix.advance(0.38)
  near(mix.position,0.555)
  mix.advance(0.52)
  near(mix.position,0.5725)
  mix.advance(0.59)
  near(mix.position,0.59)
  mix.advance(3*500+0.91)
  near(mix.position,0.5725)
  const state=JSON.parse(JSON.stringify(mix.serialize()))
  const restored=Crossfader.restore(state)
  assert.deepEqual(restored.sweep,mix.sweep)
  assert.deepEqual(restored.serialize(),state)
  assert.equal(restored.running,false)
  assert.equal(restored.advance(1),false)
  mix.follow(0.86)
  assert.equal(mix.running,false)
  mix.advance(1)
  near(mix.position,0.86)
})
test('restart patterns hold the exit then jump to the trimmed start, including reversed decks',()=>{
  for(const pattern of ['Restart','Reverse']){
    const mix=create()
    const forward=pattern==='Restart'
    mix.sweep={pattern,from:700,to:900,delay:1.25}
    mix.seconds=1
    mix.loop=true
    mix.seek(forward?0.98:0.2)
    mix.play()
    near(mix.position,forward?0.7:0.9)
    mix.advance(1)
    near(mix.position,forward?0.9:0.7)
    mix.advance(1.125)
    near(mix.position,forward?0.9:0.7)
    mix.advance(0.125)
    near(mix.position,forward?0.7:0.9)
    mix.swap()
    assert.equal(mix.sweep.pattern,forward?'Reverse':'Restart')
    mix.advance(2.25*50+0.5)
    near(mix.position,0.2)
    mix.loop=false
    assert.equal(mix.moving,false)
    mix.play()
    mix.advance(1.125)
    assert.equal(mix.running,false)
    near(mix.position,1)
  }
})
test('pendulum eases, double back visits the middle three times and both resume from a scrub',()=>{
  const mix=create()
  mix.seconds=1
  mix.loop=true
  mix.sweep={...mix.sweep,pattern:'Pendulum'}
  mix.play()
  mix.advance(0.25)
  near(mix.position,0.5-Math.sqrt(2)/4)
  mix.stop()
  mix.play()
  mix.advance(0.25)
  near(mix.position,0.5)
  mix.seek(0)
  mix.sweep={...mix.sweep,pattern:'Double back'}
  mix.play()
  for (const step of [0.3125,0.1875,0.1875]) {
    mix.advance(step)
    near(mix.position,0.5)
  }
  mix.advance(0.3125)
  near(mix.position,1)
  mix.seconds=0.25
  mix.advance(0.125)
  near(mix.position,0.5)
  mix.sweep={...mix.sweep,from:330,to:331}
  near(mix.position,0.331)
  for (let i=0;i<1000;i++){
    mix.advance(0.033)
    assert.ok(mix.position>=0.33 && mix.position<=0.331)
  }
})
test('a live range is validated and detached from imports, including legacy boolean loops',()=>{
  const original = create()
  original.loop=true
  const before=original.serialize()
  assert.equal(before.sweep,undefined)
  const mix=Crossfader.restore(before)
  const full={pattern:'Ping-pong',from:0,to:1000,delay:0}
  assert.deepEqual(mix.sweep,full)
  for(const patch of [
    {from:1,to:1},{from:30,to:10},{from:-1},{to:1001},{from:1.5},{to:NaN},
    {pattern:'unknown'},{pattern:false},{delay:-1},{delay:30.01},{delay:Infinity},
  ]){
    const sweep={...full,...patch}
    assert.throws(()=>Crossfader.restore({...before,sweep}))
    assert.throws(()=> {mix.sweep=sweep})
    assert.deepEqual(mix.sweep,full)
  }
  const sweep={...full,from:44,to:507,delay:30}
  mix.sweep=sweep
  sweep.to=88
  assert.equal(mix.sweep.to,507)
})

test('time per pass holds direction on the middle reversal and preserves elapsed delay', () => {
  const mix = create()
  mix.loop = true
  mix.seconds = 4
  mix.sweep = { pattern: 'Double back', from: 0, to: 1000, delay: 2 }
  mix.play()
  mix.advance(2)
  near(mix.position, 0.5)
  mix.seconds = 1
  mix.advance(0.05)
  near(mix.position, 0.42)
  mix.advance(1.45)
  near(mix.position, 1)
  mix.seconds = 2
  mix.advance(1.25)
  near(mix.position, 0.8)
  mix.advance(0.75)
  near(mix.position, 0.5)
  mix.seconds = 4
  mix.advance(0.1)
  near(mix.position, 0.54)
})

test('changing pass time never skips the hold before a one-way restart', () => {
  for (const pattern of ['Restart', 'Reverse']) {
    const mix = create()
    mix.loop = true
    mix.seconds = 1
    mix.sweep = { pattern, from: 200, to: 800, delay: 1 }
    mix.play()
    mix.advance(1.5)
    mix.seconds = 2
    mix.advance(0.25)
    near(mix.position, pattern === 'Restart' ? 0.8 : 0.2)
    mix.advance(0.5)
    near(mix.position, pattern === 'Restart' ? 0.275 : 0.725)
  }
})

test('a deferred pass belongs to one move, including when both decks meet halfway', () => {
  for (const [name, change] of Object.entries({
    swap: m => m.swap(),
    stop: m => m.stop(),
    seek: m => m.seek(.5),
    drag: m => m.follow(.5),
    replace: m => m.choose('B', 5),
    play: m => m.play(),
  })) {
    const mix = create()
    mix.follow(.5)
    assert.equal(mix.sweepOnce(8, true), false)
    change(mix)
    assert.equal(mix.resumeSweep(), false, name)
    assert.equal(mix.seconds, 4, name)
  }
  const mix = create()
  mix.follow(.7)
  mix.sweepOnce(8, true)
  mix.sweepOnce(6, true)
  assert.equal(mix.resumeSweep(), true)
  assert.equal(mix.position, .7)
  assert.equal(mix.seconds, 6)
  assert.equal(mix.running, true)
  assert.equal(mix.resumeSweep(), false)
  mix.advance(.3)
  near(mix.position, .65)
})
