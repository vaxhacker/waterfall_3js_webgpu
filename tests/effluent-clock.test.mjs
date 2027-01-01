import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { EffluentClock } from './packages/waterfall-core/src/sim/effluent-clock'
      export { effluent, effluentUniforms } from './packages/waterfall-core/src/sim/effluent'
      export { OpticalClock } from './packages/waterfall-core/src/sim/optics'
      export { defaults, preset, presets } from './packages/waterfall-core/src/sim/settings'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'text', '.webp': 'empty' },
})
const { EffluentClock, effluent, effluentUniforms, OpticalClock, defaults, preset, presets } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const still = { ...effluent.defaults, timeScale: 1, scum: .7, wasteGlow: 2, wasteFlecks: 1, wastePulse: .8, wasteRate: 1 }
const minutes = 60, frame = 1 / 60
const wrap = (turns) => turns - Math.floor(turns)
/** How far the shader is in the pulse, and how far the scum has come, in clumps. */
const turnOf = ({ wasteRate }, time) => wrap(wasteRate * time)
const wayOf = ({ flocTravel, flocSize }, time) => flocTravel * time / flocSize
/** The bright moments that an eye would count: a rise of more than a tenth, and then a fall. */
const flashes = (light) => {
  let count = 0, rising = false, furthest = light[0]
  for (const now of light) {
    if (rising ? now >= furthest : now <= furthest) furthest = now
    else if (Math.abs(now - furthest) > .1 * Math.max(now, furthest)) {
      if (rising) count++
      rising = !rising
      furthest = now
    }
  }
  return count
}
/** Runs a scene for some seconds of real time and returns what the shader gets in each picture. */
const run = (clock, { from = 0, seconds, settings, fps = 60, speed = 1 }) => Array.from({ length: Math.round(seconds * fps) + 1 }, (_, i) => {
  const at = i / fps, time = from + at * speed
  return { at, time, shown: clock.tick(time, { ...settings(at), timeScale: speed }), turn: clock.turn }
})
const brightness = ({ shown, turn }) => (1 - shown.wastePulse * (.5 - .5 * Math.cos(2 * Math.PI * turn))) * shown.wasteGlow * (1 + shown.wasteFlecks)

test('every scene with sewage or toxic waste keeps its numbers to the last digit', () => {
  let count = 0
  for (const i of presets.keys()) {
    const s = preset(i)
    if (![s.liquid, s.liquidB, s.liquidC, s.liquidD].some((liquid) => liquid === 'Sewage' || liquid === 'Toxic waste')) continue
    count++
    // From the start, after an hour and a day, at the time of the still pictures, and paused.
    for (const start of [0, .032, 3.17, 3600, 86400]) {
      const clock = new EffluentClock()
      for (const later of [0, frame, 2 * frame, 2 * frame, .16, 1])
        assert.deepEqual(effluentUniforms(clock.tick(start + later, s)), effluentUniforms(s), `${presets[i].name} at ${start + later}`)
    }
  }
  assert.ok(count >= 6, `${count} scenes`)
})

test('any values that nobody moves stay as they are', () => {
  for (const wasteRate of [.01, .23, 1, 2.9]) for (const wastePulse of [0, .5, 1]) {
    const s = { ...still, wasteRate, wastePulse, flocTravel: -1.3, flocSize: 2.4 }
    for (const { shown } of run(new EffluentClock(), { from: 600, seconds: 5, settings: () => s }))
      assert.deepEqual(effluentUniforms(shown), effluentUniforms(s))
  }
})

test('a hand on the frequency makes no more pulses than it sets, whatever the age of the scene', () => {
  for (const from of [0, 10 * minutes, 86400]) {
    const pictures = run(new EffluentClock(), { from, seconds: 2, settings: (at) => ({ ...still, wasteRate: 1 + .3 * at }) })
    let pulses = 0
    for (const [i, { turn }] of pictures.entries()) if (i) pulses += wrap(turn - pictures[i - 1].turn + .5) - .5
    assert.ok(Math.abs(pulses - 2.6) < .02, `${pulses} pulses after ${from} s`)
    for (const { shown, time, turn } of pictures) if (time) assert.ok(Math.abs(wrap(turnOf(shown, time) - turn + .5) - .5) < 1e-6, 'the shader is where the clock is')
  }
})

test('scum goes on from where it is when its travel or its size changes', () => {
  for (const settings of [(at) => ({ ...still, flocTravel: .67 + at }), (at) => ({ ...still, flocSize: 1 + at }), (at) => ({ ...still, flocTravel: .67 - at, flocSize: 3 - at })]) {
    const pictures = run(new EffluentClock(), { from: 10 * minutes, seconds: 2, settings })
    for (const [i, { shown, time }] of pictures.entries()) if (i) {
      const step = Math.abs(wayOf(shown, time) * shown.flocSize - wayOf(pictures[i - 1].shown, pictures[i - 1].time) * pictures[i - 1].shown.flocSize * shown.flocSize / pictures[i - 1].shown.flocSize)
      assert.ok(step < .05, `${step} m in one picture`)
    }
  }
})

test('a pause holds the pulse and the scum, also under a hand', () => {
  const clock = new EffluentClock(), time = 10 * minutes
  clock.tick(time, still)
  const { turn } = clock
  for (const wasteRate of [1.1, 1.6, .2]) {
    const shown = clock.tick(time, { ...still, wasteRate, flocTravel: wasteRate })
    assert.ok(Math.abs(wrap(turnOf(shown, time) - turn + .5) - .5) < 1e-9)
    assert.ok(Math.abs(wayOf(shown, time) - wayOf(still, time)) < 1e-9)
  }
  // Light that a hand moves shows at once.
  assert.equal(clock.tick(time, { ...still, wasteGlow: 5 }).wasteGlow, 5)
})

test('another scene, an earlier time and a time that somebody sets start anew', () => {
  const moved = () => {
    const clock = new EffluentClock()
    run(clock, { from: 600, seconds: 1, settings: (at) => ({ ...still, wasteRate: 1 + at, flocTravel: 1 + at }) })
    return clock
  }
  const after = { ...still, wasteRate: .7 }
  for (const time of [0, 3.17, 300, 700]) assert.deepEqual(effluentUniforms(moved().tick(time, after)), effluentUniforms(after))
  const optics = new OpticalClock()
  optics.tick(600, { ...defaults, ...still })
  optics.effluent.tick(600, still)
  optics.effluent.tick(600.1, after)
  const photo = optics.fork()
  assert.notEqual(photo.effluent, optics.effluent)
  // A photo goes on from the picture on screen and leaves that one alone.
  const next = effluentUniforms(photo.effluent.tick(600.12, after))
  assert.deepEqual(effluentUniforms(optics.effluent.tick(600.12, after)), next)
  assert.notDeepEqual(next, effluentUniforms(after))
  optics.reset()
  assert.deepEqual(effluentUniforms(optics.effluent.tick(600.13, after)), effluentUniforms(after))
})

test('two scenes in a mix keep their own pulse', () => {
  const a = new EffluentClock(), b = new EffluentClock()
  for (let i = 0; i <= 300; i++) {
    a.tick(500 + i * frame, still)
    b.tick(20 + i * frame, { ...still, wasteRate: .3 })
  }
  assert.ok(Math.abs(wrap(a.turn - wrap(505) + .5) - .5) < 1e-6)
  assert.ok(Math.abs(wrap(b.turn - wrap(25 * .3) + .5) - .5) < 1e-6)
})

test('modulated glow stays within three peaks in each one-second window from the first frame', () => {
  const lfo = (hz, low, high, square = false) => (at) => {
    const swing = Math.sin(2 * Math.PI * hz * at)
    return low + (high - low) * (square ? +(swing > 0) : .5 + .5 * swing)
  }
  const cases = {
    'the fastest setting': () => ({ ...still, wasteRate: 3, wastePulse: 1 }),
    'an LFO on the frequency': (at) => ({ ...still, wasteRate: lfo(12, .01, 3)(at), wastePulse: 1 }),
    'a slow LFO on the frequency': (at) => ({ ...still, wasteRate: lfo(.2, .01, 3)(at), wastePulse: 1 }),
    'an LFO on the glow': (at) => ({ ...still, wastePulse: 0, wasteGlow: lfo(12, 0, 6)(at) }),
    'a hard LFO on the glow': (at) => ({ ...still, wastePulse: 0, wasteGlow: lfo(5, 0, 6, true)(at) }),
    'a hard LFO on the flecks': (at) => ({ ...still, wastePulse: 0, wasteFlecks: lfo(8, 0, 2, true)(at) }),
    'an LFO on the depth': (at) => ({ ...still, wasteRate: .5, wastePulse: lfo(9, 0, 1)(at) }),
    'a pulsing glow at a low frame rate': (at) => ({
      ...still, wasteRate: 3, wastePulse: 1, wasteGlow: 3 - 3 * Math.cos(2 * Math.PI * 9 * at),
    }),
    'LFOs on all': (at) => ({ ...still, wasteGlow: lfo(7, .5, 6)(at), wastePulse: lfo(4.1, 0, 1)(at), wasteRate: lfo(1, .5, 3)(at) }),
  }
  for (const [name, settings] of Object.entries(cases)) for (const speed of [.05, .5, 1, 2]) for (const fps of [15, 24, 30, 60, 144]) {
    const light = run(new EffluentClock(), { from: 600, seconds: 8, settings, speed, fps }).map(brightness)
    for (let start = 0; start + fps <= light.length; start++) {
      const count = flashes(light.slice(start, start + fps))
      assert.ok(count <= 3, `${name} at speed ${speed}, ${fps} pictures: ${count} flashes from ${start / fps} s`)
    }
  }
})

test('a paused redraw holds an attenuated frame and a manual glow edit is immediate', () => {
  const clock = new EffluentClock()
  let attenuated = 0
  for (let i = 0; i < 60; i++) {
    const time = 650 + i / 60
    const s = { ...still, wasteRate: 3, wastePulse: 1, wasteGlow: i % 4 < 2 ? 6 : 0 }
    const shown = clock.tick(time, s)
    assert.ok(shown.wasteGlow >= 0 && shown.wasteGlow <= 6)
    if (shown.wasteGlow !== s.wasteGlow) attenuated++
    assert.deepEqual(clock.tick(time, s), shown)
  }
  assert.ok(attenuated > 0)
  const time = 650 + 59 / 60
  assert.equal(clock.tick(time, { ...still, wasteGlow: 4 }).wasteGlow, 4)
})

test('a paused rate change at 650 seconds leaves the shader and TOXIC at the same phase', () => {
  const clock = new EffluentClock()
  const time = 650
  const initial = clock.tick(time, still)
  const retuned = clock.tick(time, { ...still, wasteRate: 1.01 })
  assert.equal(turnOf(retuned, time), turnOf(initial, time))
  assert.equal(turnOf(retuned, time), clock.turn)
  clock.tick(time + frame, { ...still, wasteRate: 1.01 })
  assert.ok(Math.abs(clock.turn - 1.01 * frame) < 1e-9)
})

test('a slow LFO shows as it is, and a fast one gives way to it again', () => {
  const swing = (hz) => (at) => ({ ...still, wastePulse: 0, wasteGlow: 3 + 3 * Math.sin(2 * Math.PI * hz * at) })
  for (const { at, shown } of run(new EffluentClock(), { from: 600, seconds: 6, settings: swing(1) })) assert.equal(shown.wasteGlow, swing(1)(at).wasteGlow)
  const clock = new EffluentClock()
  run(clock, { from: 600, seconds: 3, settings: swing(9) })
  const later = run(clock, { from: 603 + frame, seconds: 6, settings: swing(.5) }).at(-1)
  assert.equal(later.shown.wasteGlow, swing(.5)(later.at).wasteGlow)
})
