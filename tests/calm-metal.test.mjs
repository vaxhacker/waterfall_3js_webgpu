import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { presets, preset } from './packages/waterfall-core/src/sim/settings'
      export { metalPace, metalUniforms } from './packages/waterfall-core/src/sim/calm-metal'
      export { airTime } from './packages/waterfall-core/src/sim/nappe'
      export { shareOf } from './packages/waterfall-core/src/sim/liquid-mix'
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
      export { OpticalClock } from './packages/waterfall-core/src/sim/optics'`,
  },
  bundle: true, write: false, format: 'esm', platform: 'node', loader: { '.bin': 'binary' }, logLevel: 'error',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const phone = 9 / 19.5
const scenes = m.presets.map(({ name }, i) => ({ name, s: m.preset(i) }))
const named = (name) => scenes.find((x) => x.name === name).s
function pace(s, aspect) {
  const rig = new m.CameraRig()
  rig.frame(s)
  rig.update(aspect, s.fov, 0, s)
  return m.metalPace(rig.camera, s)
}
const flights = (s) => s.fallDirection / m.airTime(s)
/** Beads that pass one spot in a second on screen, as the shader draws them. */
const passing = (s, aspect) => 1.18 * 6.57 * Math.abs(flights(s)) * s.timeScale * pace(s, aspect)
const near = (a, b, most = 1e-9) => assert(Math.abs(a - b) <= most, `${a} is not ${b}`)

test('a picture at least as wide as it is high keeps the beads as fast as the falls', () => {
  for (const { name, s } of scenes) for (const aspect of [1, 4 / 3, 16 / 9, 21 / 9]) assert.equal(pace(s, aspect), 1, name)
})

test('on an upright phone no more beads pass than the eye can take, and only metal is slowed', () => {
  for (const { name, s } of scenes) {
    const metal = m.shareOf(s, 'Liquid metal'), share = pace(s, phone)
    assert(share > .35 && share <= 1, `${name} ${share}`)
    if (!metal) assert.equal(share, 1, name)
    else assert(passing(s, phone) * metal < 2.6 + 1e-9, name)
  }
  for (const name of ['Black on Chrome', 'Mirror Test', 'Chromium Test Chamber']) assert(pace(named(name), phone) < .45, name)
})

test('a faster fall never has slower beads', () => {
  const s = named('Mirror Test')
  for (const aspect of [phone, .7, .8, .95, 2]) for (const key of ['fallDirection', 'timeScale']) {
    let before = 0
    for (let speed = 0; speed <= 2; speed += .02) {
      const now = passing({ ...s, [key]: speed }, aspect)
      assert(now >= before - 1e-9, `${key} ${speed} at ${aspect}`)
      before = now
    }
  }
})

test('the shape of the picture and the share of metal change the speed without a step', () => {
  const s = named('Mirror Test')
  for (let aspect = 1.1; aspect > .4; aspect -= .01) assert(Math.abs(pace(s, aspect) - pace(s, aspect - .01)) < .03, aspect)
  const mixed = { ...s, liquidB: 'Water', mixBias: 0 }
  for (let mix = 0; mix < 100; mix++) assert(Math.abs(pace({ ...mixed, liquidMix: mix }, phone) - pace({ ...mixed, liquidMix: mix + 1 }, phone)) < .03, mix)
})

test('standing and rising falls', () => {
  const s = named('Mirror Test')
  assert.equal(pace({ ...s, fallDirection: 0 }, phone), 1)
  assert.equal(pace({ ...s, fallDirection: -1 }, phone), pace({ ...s, fallDirection: 1 }, phone))
})

/** The beads' own flights over a list of pictures. */
function drawn(clock, water, share) {
  const [over, , , , blocks] = m.metalUniforms(water, 0, clock.trailMetal(water, 0, share))
  return over + 512 * blocks
}

test('no bead jumps when the picture changes its shape', () => {
  const clock = new m.OpticalClock()
  let water = 700, before = drawn(clock, water, 1)
  assert.equal(before, water)
  const step = .014
  for (let i = 0; i < 600; i++) {
    const share = i < 200 ? 1 : i < 400 ? .41 : 1
    water += step
    const now = drawn(clock, water, share)
    near(now - before, step * share)
    before = now
  }
  near(water - before, 200 * step * .59)
})

test('the curtain sways with its beads, also when a flight takes longer', () => {
  const clock = new m.OpticalClock()
  let water = 700, seconds = 800
  const both = (share) => {
    const [over, , late, , blocks, whole] = m.metalUniforms(water, seconds, clock.trailMetal(water, seconds, share))
    return { beads: over + 512 * blocks, sway: late + 512 * whole }
  }
  let last = both(.41)
  assert.deepEqual(last, { beads: water, sway: seconds })
  for (let i = 0; i < 600; i++) {
    // Less gravity makes the flight longer. Neither the beads nor the sway jump.
    const flight = i < 300 ? 1.1 : 2.7, share = i < 450 ? .41 : 1
    water += 1 / 60 / flight
    seconds += 1 / 60
    const now = both(share)
    near(now.sway - last.sway, share / 60)
    near(now.sway - last.sway, (now.beads - last.beads) * flight)
    last = now
  }
})

test('the beads fly as far at any frame rate, stand in a pause and run back', () => {
  const run = (frames, share) => {
    const clock = new m.OpticalClock()
    drawn(clock, 50, share)
    for (let i = 1; i <= frames; i++) drawn(clock, 50 + 8 * i / frames, share)
    return clock
  }
  for (const frames of [1, 24, 60, 997]) near(drawn(run(frames, .41), 58, .41), 50 + 8 * .41)
  const clock = run(60, .41), here = drawn(clock, 58, .41)
  for (const share of [1, .41, .7]) assert.equal(drawn(clock, 58, share), here)
  let last = here
  for (let water = 57.9; water > 50; water -= .1) { const now = drawn(clock, water, .41); assert(now < last); last = now }
  near(drawn(clock, 50, .41), 50)
})

test('a photo keeps the pace of the view and leaves the view alone, and a new scene starts afresh', () => {
  const clock = new m.OpticalClock()
  drawn(clock, 5, .41)
  const view = drawn(clock, 9, .41)
  const photo = clock.fork()
  assert.equal(drawn(photo, 9), view)
  near(drawn(photo, 9.5), view + .5 * .41)
  assert.equal(drawn(clock, 9), view)
  clock.reset()
  assert.equal(drawn(clock, 40, .41), 40)
})

test('after weeks the beads are as exact as the falling water', () => {
  // The shader has 24 bits for a number. This is how far apart two of them are.
  const gap = (x) => 2 ** (Math.floor(Math.log2(x)) - 23)
  const clock = new m.OpticalClock(), step = 1 / 64
  // Twenty days at one flight a second, then a minute frame by frame.
  let water = 0
  drawn(clock, water, .41)
  for (; water < 20 * 24 * 3600; water += 60) drawn(clock, water, .41)
  let before = drawn(clock, water, .41)
  near(before, water * .41, 1e-4)
  for (let i = 0; i < 3840; i++) {
    water += step
    const now = drawn(clock, water, .41)
    near(now - before, step * .41, 1e-8)
    assert(gap(now) <= gap(water))
    before = now
  }
})
