import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { SenseEffects, maxTakeSeconds } from './packages/waterfall-core/src/controls/sense-effects'
    export { senseDefaults } from './packages/waterfall-core/src/controls/sense-types'
    export { ControlFrame } from './packages/waterfall-core/src/controls/control-frame'
    export { Router } from './packages/waterfall-core/src/controls/bindings'
    export { defaults } from './packages/waterfall-core/src/sim/settings'` },
  platform: 'node', bundle: true, format: 'esm', write: false, target: 'es2022',
  loader: { '.bin': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const { SenseEffects, maxTakeSeconds, senseDefaults, ControlFrame, Router, defaults } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const options = { ...senseDefaults, touch: 'Effects' }
const neutral = { pitch: 0, yaw: 0, roll: 0, bank: 0, left: 0, right: 0 }
const touch = (x, y) => ({ ...neutral, touch: { x, y, id: 0 } })

test('the effects pad performs two temporary mixer holds on top of the current scene', () => {
  const fx = new SenseEffects(), frame = new ControlFrame()
  const base = { ...defaults, audioToneMasterHigh: 0, audioTapeALevel: -9 }
  const render = input => {
    frame.update(fx.sample(input, options, .02))
    return frame.sample(base)
  }
  assert.equal(render(touch(.5, .5)), base)
  const up = render(touch(1, 0))
  assert.equal(up.audioToneMasterHigh, 9)
  assert.ok(Math.abs(up.audioTapeALevel - (-9 + 7.92)) < 1e-9)
  const down = render(touch(0, 1))
  assert.equal(down.audioToneMasterHigh, -9)
  assert.ok(Math.abs(down.audioTapeALevel - (-9 - 7.92)) < 1e-9)
  assert.ok(Math.abs(up.audioTapeALevel - (-9 + 7.92)) < 1e-9)
  assert.equal(render(neutral), base)
  assert.equal(base.audioToneMasterHigh, 0)
  assert.equal(base.audioTapeALevel, -9)
  assert.equal(up.effectChains, base.effectChains)
  for (const key of ['audioLevel', 'audioMixFallsTapeA', 'audioReturnEchoBypass', 'audioToneMasterBypass', 'audioImageWidth'])
    assert.equal(up[key], base[key], key)
  assert.equal(frame.sample({ ...base, audioTapeALevel: -60 }).audioTapeALevel, -60)
  frame.update(fx.sample(touch(1, 0), options, .02))
  assert.equal(frame.sample({ ...base, audioTapeALevel: 4 }).audioTapeALevel, 6)
  frame.update(fx.sample(touch(0, 1), options, .02))
  assert.equal(frame.sample({ ...base, audioTapeALevel: -58 }).audioTapeALevel, -60)
  assert.equal(fx.sample(touch(0, 0), senseDefaults, .02).size, 0)
})

test('gyro roll leads a tilt, sustains a held value, and releases on center or stale input', () => {
  for (const [gyroEffect, key] of [['Filter', 'audioToneMasterHigh'], ['Distortion', 'audioTapeSaturation'], ['Reverb', 'audioTapeBLevel']]) {
    const fx = new SenseEffects(), prefs = { ...senseDefaults, gyroEffect }
    const move = sample => fx.sample({ ...neutral, ...sample }, prefs, .05).get(key)
    assert.equal(move({ bank: 1 }), undefined)
    const raised = move({ roll: 160 })
    assert.ok(raised > 0)
    const frame = new ControlFrame()
    frame.update(new Map([[key, raised]]))
    const live = frame.sample(defaults)
    assert.ok(live[key] > defaults[key], key)
    assert.equal(live.effectChains, defaults.effectChains)
    assert.equal(live.audioTapeBypass, defaults.audioTapeBypass)
    assert.equal(live.audioLevel, defaults.audioLevel)
    for (let i = 0; i < 8; i++) assert.ok(move({ bank: 22 }) > 0)
    for (let i = 0; i < 8; i++) move({})
    assert.equal(move({}), undefined)
    assert.ok(move({ bank: -35 }) < 0)
    assert.equal(fx.sample(undefined, prefs, .05).size, 0)
    assert.equal(move({}), undefined)
  }
})

test('a take replays the dial holds once without hardware, preserving releases and live overrides', () => {
  const fx = new SenseEffects(), router = new Router(assert.fail)
  router.sample('pad:b11', 1)
  router.advance(.05, defaults, new Map())
  assert.ok(router.offsets.has('spray'))
  const held = new Map(router.offsets)
  held.set('audioLevel', .5)
  fx.record()
  const live = fx.sample(touch(.5, 0), options, .05, held)
  assert.equal(live.has('spray'), false)
  held.clear()
  fx.sample(neutral, options, .05)
  fx.sample(touch(1, .5), options, .05)
  fx.stop()
  assert.ok(Math.abs(fx.duration - .15) < 1e-6)
  fx.play()
  const first = fx.sample(undefined, senseDefaults, .05)
  assert.equal(first.get('audioTapeALevel'), .12)
  assert.equal(first.get('spray'), router.offsets.get('spray'))
  assert.equal(first.has('audioLevel'), false)
  assert.equal(fx.sample(undefined, senseDefaults, .05).size, 0)
  assert.ok(fx.sample(undefined, senseDefaults, .05).get('audioToneMasterHigh') > 0)
  assert.equal(fx.playing, false)
  assert.equal(fx.sample(undefined, senseDefaults, .05).size, 0)
  fx.play()
  const override = fx.sample(touch(.5, 1), options, .025)
  assert.equal(override.get('audioTapeALevel'), -.12)
  assert.ok(override.has('spray'))
  assert.equal(fx.sample(undefined, options, .025, router.offsets).has('spray'), false)
  assert.equal(fx.sample(undefined, options, .025).size, 0)
  fx.reset()
  assert.equal(fx.playing, false)
  assert.ok(fx.duration > 0)
  fx.clear()
  fx.play()
  assert.equal(fx.playing, false)
  assert.equal(fx.duration, 0)
})

test('the recording length and sample count are bounded at high display rates', () => {
  const fx = new SenseEffects()
  fx.record()
  for (let i = 0; i < 240 * (maxTakeSeconds + 1); i++) fx.sample(touch(.7, 1), options, 1 / 240)
  assert.equal(fx.recording, false)
  assert.equal(fx.duration, maxTakeSeconds)
  assert.ok(fx.frames.length <= maxTakeSeconds * 60)
  fx.record()
  assert.equal(fx.duration, 0)
  fx.sample(neutral, options, .04)
  fx.reset()
  assert.equal(fx.recording, false)
  assert.equal(fx.duration, .04)
})
