import assert from 'node:assert/strict'
import { regressionScene } from './fixtures/scene.mjs'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { presetIndex, formerScene } from './packages/waterfall-core/src/sim/config'
      export { presets, preset } from './packages/waterfall-core/src/sim/settings'
      export { streaksKept } from './packages/waterfall-core/src/sim/calm-streaks'
      export { sheetUniforms } from './packages/waterfall-core/src/sim/whitewater'
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
      export { OpticalClock } from './packages/waterfall-core/src/sim/optics'`,
  },
  bundle: true, write: false, format: 'esm', platform: 'node', loader: { '.bin': 'binary' }, logLevel: 'error',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const phone = 9 / 19.5
const named = (name) => regressionScene(m, name)
function kept(s, aspect, closer = 1) {
  const rig = new m.CameraRig()
  rig.frame(s)
  rig.radius /= closer
  rig.update(aspect, s.fov, 0, s)
  return m.streaksKept(rig.camera, s)
}

test('a picture at least as wide as it is high keeps every streak', () => {
  m.presets.forEach(({ name }, i) => {
    const s = m.preset(i)
    for (const aspect of [1, 4 / 3, 16 / 9, 21 / 9]) assert.equal(kept(s, aspect), 1, name)
    assert.deepEqual(m.sheetUniforms(s, false, 1), m.sheetUniforms(s), name)
  })
})

test('on an upright phone only strong, well-lit streaks that fill the picture are held back', () => {
  for (const name of ['Blue Hour at the Spill', 'The Third Shift', 'A Scale of Ice']) assert(kept(named(name), phone) < .3, name)
  // This close-up as it first was, with fast water and strong streaks.
  assert(kept({ ...named('The Bell in the Leaf'), fallDirection: 1, fallChunks: 1.51, fallGrain: 1.14, fallBells: 1.21 }, phone) < .3)
  // The last three run in slow motion.
  for (const name of ['Skógafoss', 'Jade Cathedral', 'The Glass Observatory', 'Inside the Plume', 'Flood Stage', 'The Listening Tube']) assert.equal(kept(named(name), phone), 1, name)
  const whole = m.presets.filter((_, i) => kept(m.preset(i), phone) === 1).length
  assert(whole > m.presets.length * .8, `${whole} scenes keep their streaks whole`)
  const s = named('Blue Hour at the Spill'), at = (patch) => kept({ ...s, ...patch }, phone)
  assert(at({ ambient: .8 }) > at({}) && at({ fallGrain: .2 }) > at({}) && at({ fallDirection: .5 }) > at({}) && at({ timeScale: .5 }) > at({}) && at({ flow: 4 }) > at({}))
  assert.equal(at({ fallDirection: 0 }), 1)
  assert.equal(at({ fallDirection: -1 }), at({}))
  assert.equal(at({ flow: 0 }), 1)
})

test('nothing jumps when the picture is resized or the camera comes closer', () => {
  for (const name of ['Blue Hour at the Spill', 'Bamboo Downpour', 'Catchment', 'Jade Cathedral']) {
    const s = named(name)
    for (let aspect = 1.1; aspect > .4; aspect -= .01) assert(Math.abs(kept(s, aspect) - kept(s, aspect - .01)) < .035, `${name} ${aspect}`)
    for (let closer = .5; closer < 8; closer *= 1.01) assert(Math.abs(kept(s, phone, closer) - kept(s, phone, closer * 1.01)) < .035, `${name} ${closer}`)
  }
})

test('the streaks follow over about a second, and a new scene or a pause goes there at once', () => {
  const clock = new m.OpticalClock(), s = m.preset(0)
  let time = 5
  const next = (aim, dt = 1 / 60, paused = false) => {
    time += dt
    clock.tick(time, s)
    return clock.keepStreaks(aim, paused)
  }
  assert.equal(next(.4), .4)
  let before = .4
  for (let i = 0; i < 60; i++) { const now = next(1); assert(now > before && now - before < .03); before = now }
  assert(before > .92 && before < 1)
  const photo = clock.fork()
  photo.tick(time, s)
  assert.equal(photo.keepStreaks(1, false), before)
  for (let i = 0; i < 90; i++) next(1)
  assert.equal(next(1), 1)
  assert.equal(next(.3, 0, true), .3)
  clock.reset()
  assert.equal(next(.7), .7)
})

test('they follow as fast in slow motion', () => {
  const after = (timeScale) => {
    const clock = new m.OpticalClock(), s = { ...m.preset(0), timeScale }
    let left
    for (let i = 0; i <= 60; i++) { clock.tick(5 + i * timeScale / 60, s); left = clock.keepStreaks(i ? 1 : .2, false) }
    return left
  }
  assert(after(1) > .9)
  for (const scale of [.05, .25, 2]) assert(Math.abs(after(scale) - after(1)) < 1e-9)
})

test('a camera on its side counts as much', () => {
  const s = named('Blue Hour at the Spill')
  const upright = kept(s, phone)
  for (const roll of [30, 60, 90]) assert(kept({ ...s, roll }, phone) < upright + .1, `${roll} degrees`)
})
