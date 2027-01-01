import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    export {patternPicks} from './packages/waterfall-core/src/sim/pattern-picks'
    export {assignable} from './packages/waterfall-core/src/sim/destinations'
    export {Crossfader} from './packages/waterfall-core/src/sim/crossfader'
    export {growthAt} from './packages/waterfall-core/src/sim/growth'
    export {macros} from './packages/waterfall-core/src/sim/macros'
    export {controls,preset,presets} from './packages/waterfall-core/src/sim/settings'
    export {goesAlong, morph, SlideTrack} from './packages/waterfall-core/src/sim/slides'
  `,
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  loader: { '.bin': 'binary' },
})
const { patternPicks, assignable, Crossfader, growthAt, macros, controls, preset, presets, goesAlong, morph, SlideTrack } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const isSeed = (key) => /seed/i.test(key) || /\bseed$/i.test(controls[key][0])
const picks = [...patternPicks]
const away = presets.findIndex((p) => p.name === 'Lunar Falls')
/** The same scene with every pattern at one end of its range, one step in. */
const dealt = (index, end) => ({
  ...preset(index),
  ...Object.fromEntries(picks.map((key) => [key, end ? controls[key][2] - controls[key][3] : controls[key][1] + controls[key][3]])),
})
const own = (s) => picks.map((key) => s[key])

test('every seed is on the list of patterns', () => {
  const seeds = Object.keys(controls).filter((key) => assignable(key) && isSeed(key))
  assert.ok(seeds.length > 13)
  assert.deepEqual(seeds.filter((key) => !patternPicks.has(key)), [], 'add the new seed to packages/waterfall-core/src/sim/pattern-picks.ts')
  for (const key of picks) assert.ok(controls[key] && assignable(key), `${key} is no setting that a morph could move`)
})

test('a new count in the picture is either a pattern or known to be safe', () => {
  // These may run. Each particle keeps its place whatever their number is, so
  // they come and go one at a time. The last two only refine what is there.
  // Emitter instances keep their own index. Tape and bypass switches have just two states.
  const switches = ['mistfallDirected', 'dubSync', 'dubReverse', 'dubFreeze', 'routerBypass', 'routerMute', 'routerFxMute']
  for (const key of switches) assert.deepEqual(controls[key].slice(1, 4), [0, 1, 1], key)
  const safe = [...switches, 'emitCount', 'groundFog', 'impactMist', 'ash', 'pollen', 'fireAsh', 'cinders', 'fireflies', 'glitter',
    'fogClouds', 'cityExhaust', 'frontFalls', 'orbitBudget', 'vrExponent']
  const counts = Object.keys(controls).filter((key) =>
    assignable(key) && !/^(audio|chain)/.test(key) && controls[key][3] === 1 && !controls[key][4])
  assert.deepEqual(counts.filter((key) => !patternPicks.has(key)).sort(), safe.sort(),
    'put a count that lays anything out again into packages/waterfall-core/src/sim/pattern-picks.ts')
})

/** The rates that go along into the next scene when someone sets them on the way. */
const rates = ['neonDrift', 'neonTravel', 'cityCloudSpeed', 'cityMotion', 'codeSpeed', 'veilSpeed', 'bowTravel', 'shimmerRate',
  'detailDrift', 'pulseRate', 'bandClock', 'diagramSpeed', 'pullRate', 'saverRate', 'saverSpin', 'toastSpeed', 'toastFlap',
  'hyperXW', 'hyperYZ', 'hyperWY', 'interfereTravel', 'soapDrift', 'crtRoll', 'vrSpin', 'vrSpeed', 'floorScroll', 'palmTempo',
  'twirl', 'swimSpeed', 'shoalTurn', 'finBeat', 'batSpeed', 'flight', 'wingbeat', 'pondDrift', 'frogHops', 'machinePulse', 'machineCycle',
  'tideDrive', 'fanHz', 'orbOrbit', 'orbRate', 'orbTempo', 'orbBandTurn', 'orbBandRoll', 'orbMorphHz', 'orbShimmerHz', 'shardSpeed',
  'dropHertz', 'sputterHz', 'floodPeriod', 'skipCycle', 'slickRate', 'flocTravel', 'wasteRate', 'mixScale', 'mixStretch',
  'growSeconds', 'growStart', 'growCycle', 'slabSpeed', 'slabRate']

test('a rate that deals a pattern anew or turns the sky, and a scale the water travels in, stay with their scene', () => {
  // Each is multiplied by a clock that has run since the scene began.
  const running = ['celRate', 'filmRate', 'scramble', 'codeRefresh', 'boltRate', 'fallScale', 'frothSize', 'syrupBubble',
    'skyDrift', 'orbitSpeed', 'moonSpeed', 'rotation', 'cloudSpeed', 'orreryRate', 'orrerySpin', ...rates]
  const end = (k) => ({ ...preset(0), ...Object.fromEntries(running.map((key) => [key, controls[key][k]])) })
  const a = end(1), b = end(2), values = (s) => running.map((key) => s[key])
  for (let t = .05; t < 1; t += .1) {
    assert.deepEqual(values(morph(a, b, t, t > .5)), values(a))
    assert.deepEqual(values(morph(a, b, t, t > .5, .36, b)), values(b))
  }
})

test('a rate that someone sets during a blend goes along into the next scene', () => {
  const track = new SlideTrack(), options = { mode: 'Soft morph', hold: 0, out: .5, in: .5 }
  const a = preset(0), b = preset(away), change = Object.fromEntries(rates.map((key) => [key, controls[key][2]]))
  track.advance(.4, 0, a, options, away, b)
  track.take(change, goesAlong)
  const { settings, target } = track.advance(.1, 0, a, options, away, b)
  for (const s of [settings, target]) assert.deepEqual(rates.map((key) => s[key]), Object.values(change))
})

test('plants that grow and shrink in turn keep to that while their scene blends into the next one', () => {
  const at = (name) => preset(presets.findIndex((p) => p.name === name)), step = 1 / 60
  for (const [from, to] of [['The Third Shift', 'A Scale of Ice'], ['The Bell in the Leaf', 'The Blue Tributary'], ['The Violet Bank', 'The Third Shift']]) {
    const a = at(from), b = at(to)
    for (const age of [8, 600]) for (const side of [a, b]) {
      let last = growthAt(side, age), most = 0
      for (let k = 1; k < 240; k++) {
        const now = growthAt(morph(a, b, k / 240, true, .36, side), age + k * step)
        most = Math.max(most, Math.abs(now - last))
        last = now
      }
      assert.ok(most < .02, `${from} to ${to} after ${age} s: ${most.toFixed(2)} of the whole growth in one picture`)
    }
  }
})

test('each Monolith keeps its seams, scan bands and clocks while the light level blends', () => {
  const a = { ...preset(0), altarForm: 'Monolith', slabLines: 7, slabBands: 1, slabSpeed: -.07, slabRate: .32, slabSweep: 0 }
  const b = { ...a, slabLines: 3, slabBands: 4, slabSpeed: .18, slabRate: .72, slabSweep: 2 }
  const pattern = (s) => [s.slabLines, s.slabBands, s.slabSpeed, s.slabRate]
  for (const side of [a, b]) {
    const mid = morph(a, b, .5, false, .36, side)
    assert.deepEqual(pattern(mid), pattern(side))
    assert.equal(mid.slabSweep, 1)
  }
})

test('no pattern runs through the numbers between two scenes, or between two versions of one', () => {
  for (const [a, b] of [[dealt(0, 0), dealt(away, 1)], [dealt(0, 0), dealt(0, 1)]]) {
    for (let t = .05; t < 1; t += .1) {
      assert.deepEqual(own(morph(a, b, t, t > .5)), own(a))
      assert.deepEqual(own(morph(a, b, t, t > .5, .36, b)), own(b))
    }
    assert.equal(morph(a, b, 0, false), a)
    assert.equal(morph(a, b, 1, false), b)
    // On the two sides of a mix.
    const mix = new Crossfader({ index: 0, settings: a }, away)
    mix.seek(1)
    mix.edit(b)
    for (const t of [.1, .4, .6, .9, .6, .2]) {
      mix.seek(t)
      const { settings, target, incoming } = mix.frame()
      assert.deepEqual([own(settings), own(target)], incoming ? [own(b), own(a)] : [own(a), own(b)])
    }
    // Played, the scene that leaves changes its patterns once, in the last picture.
    const track = new SlideTrack(), seen = []
    for (let k = 0; k < 90; k++) {
      const frame = track.advance(1 / 60, 0, a, { mode: 'Cascade morph', hold: 0, out: .5, in: .5 }, away, b)
      assert.deepEqual(own(frame.target), own(b))
      const now = own(frame.settings).join()
      if (now !== seen.at(-1)) seen.push(now)
      if (frame.complete) break
    }
    assert.deepEqual(seen, [own(a).join(), own(b).join()])
  }
})

test('no scene lets a macro or an LFO run through a seed', () => {
  presets.forEach(({ name }, i) => {
    const s = preset(i)
    assert.deepEqual(Object.keys(s.routes).filter((key) => controls[key] && isSeed(key)), [], name)
    assert.deepEqual(macros(s).flatMap((macro) => macro?.targets ?? []).filter(({ key }) => controls[key] && isSeed(key)), [], name)
  })
})
