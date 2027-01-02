// The eight LFOs and the three ways to bend one: FM, Fold and Squish. An older
// scene has to play exactly as before, so most of this is about what stays.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    export * from './src/sim/lfo-sources'
    export {folded, squished} from './src/sim/generative-wave'
    export {modulate, oscillator, waveform} from './src/sim/modulation'
    export {setConnection} from './src/sim/routing'
    export {voicingBank} from './src/sim/studio-additions'
    export {controls, defaults, lfoDials, settingNames, shapes} from './src/sim/settings'
    export {randomScene, validateSettings} from './src/sim/config'
    export {shuffleDefaults} from './src/sim/random'
  `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022', loader: { '.bin': 'binary' },
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const close = (a, b, within = 1e-12) => assert.ok(Math.abs(a - b) <= within, `${a}, not ${b}`)
/** Moments across several cycles, none of them on a wrap. */
const moments = Array.from({ length: 400 }, (_, i) => i * .0371 + .0009)

test('each LFO has a bit of its own and the sidechain keeps 16', () => {
  assert.deepEqual(m.channels.map(m.lfoBit), [1, 2, 4, 8, 32, 64, 128, 256])
  assert.equal(m.sidechainBit, 16)
  assert.equal(m.lfoMask & m.sidechainBit, 0)
  for (const id of m.channels) assert.equal(m.channelOf(m.lfoBit(id)), id)
  assert.equal(m.channelOf(16), undefined)
  assert.deepEqual(m.lfosIn(1 | 16 | 256), ['A', 'H'])
  assert.deepEqual(m.sourceNames.map(m.sourceBit), [1, 2, 4, 8, 32, 64, 128, 256, 16])
  assert.equal(m.sourceBit('I'), 0)
})

test('E to H move a control like the first four, alone and together with the sidechain', () => {
  const still = { ...m.defaults, routes: {}, routeAmounts: {}, routeRanges: {}, chainLanes: {}, flow: 12 }
  for (const id of m.channels) {
    const wired = { ...still, [`shape${id}`]: 'Square', [`phase${id}`]: 0, [`depth${id}`]: 10, [`envelope${id}`]: false }
    const moved = m.validateSettings({ ...wired, ...m.setConnection(wired, 'flow', m.lfoBit(id), true) })
    const own = m.modulate({ ...wired, routes: { flow: m.lfoBit(id) } }, 0).flow
    assert.ok(own > 12, id)
    assert.equal(m.modulate(moved, 0).flow, own, id)
    // A connection to a silent detector leaves the LFO as it was.
    assert.equal(m.modulate({ ...wired, routes: { flow: m.lfoBit(id) | 16 } }, 0).flow, own, id + ' and SC')
  }
})

test('at zero, FM, Fold and Squish leave every wave bit for bit as it was', () => {
  for (const shape of m.shapes) for (const id of 'AH') {
    const s = { ...m.defaults, [`shape${id}`]: shape, [`rate${id}`]: 1, [`phase${id}`]: 0, [`sync${id}`]: false, [`envelope${id}`]: false }
    for (const t of moments) assert.equal(m.oscillator(s, id, t), m.waveform(shape, id, t, 1, s[`chance${id}`]), `${shape} at ${t}`)
  }
  for (const phase of [-1.25, 0, .5, 3.7]) assert.equal(m.squished(phase, 0), phase)
  for (const level of [-1, 0, .3, 1]) assert.equal(m.folded(level, 0), level)
})

test('Squish keeps every cycle its length and moves only its middle', () => {
  for (const amount of [-100, -40, 30, 100]) {
    const middle = .5 + .0045 * amount
    for (const whole of [-3, 0, 5]) {
      close(m.squished(whole, amount), whole)
      close(m.squished(whole + middle, amount), whole + .5)
    }
    let last = -1
    for (let i = 0; i <= 200; i++) {
      const phase = m.squished(i / 100 - 1, amount)
      assert.ok(phase >= last, 'the wave never runs back')
      last = phase
    }
  }
  // A square squished by 50 is up for 72.5 % of each cycle.
  const s = { ...m.defaults, shapeE: 'Square', rateE: 1, phaseE: 0, syncE: false, envelopeE: false, squishE: 50 }
  assert.deepEqual([.01, .72, .73, .99].map(t => m.oscillator(s, 'E', t)), [1, 1, -1, -1])
})

test('Fold stays in range, adds turns and leaves two-level waves alone', () => {
  // 4 × the level, reflected at ±1.
  for (const [level, out] of [[0, 0], [.25, 1], [.5, 0], [.75, -1], [1, 0], [-.25, -1], [-1, 0]]) close(m.folded(level, 100), out)
  const s = { ...m.defaults, shapeA: 'Sine', rateA: 1, phaseA: 0, syncA: false, envelopeA: false }
  const turns = fold => {
    const wave = Array.from({ length: 1000 }, (_, i) => m.oscillator({ ...s, foldA: fold }, 'A', i / 1000 + .0003))
    assert.ok(wave.every(level => Math.abs(level) <= 1 + 1e-12))
    return wave.filter((level, i) => i > 1 && (level - wave[i - 1]) * (wave[i - 1] - wave[i - 2]) < 0).length
  }
  assert.equal(turns(0), 2)
  assert.ok(turns(100) > 6)
  for (const shape of ['Square', 'Clock pulse', 'Probability gate']) for (const t of moments)
    assert.equal(m.oscillator({ ...s, shapeA: shape, foldA: 80 }, 'A', t), m.oscillator({ ...s, shapeA: shape }, 'A', t))
})

test('FM bends one LFO with another, in both directions at once, and can be read at any moment', () => {
  const base = { ...m.defaults, shapeA: 'Sine', shapeB: 'Saw', rateA: .5, rateB: 2, phaseA: 0, phaseB: 0, syncA: false, syncB: false, envelopeA: false, envelopeB: false }
  const bent = { ...base, fmB: 50, fmFromB: 'A' }
  for (const t of moments) {
    // Half a cycle times the other wave, added to the phase.
    const push = .5 * m.oscillator(base, 'A', t)
    close(m.oscillator(bent, 'B', t), m.waveform('Saw', 'B', 2 * t + push), 1e-9)
    // The depth of the source is for its own connections.
    assert.equal(m.oscillator({ ...bent, depthA: 0 }, 'B', t), m.oscillator(bent, 'B', t))
  }
  const both = { ...bent, fmA: 100, fmFromA: 'B' }
  const forward = moments.map(t => m.oscillator(both, 'A', t))
  assert.ok(forward.every(level => Math.abs(level) <= 1))
  assert.deepEqual([...moments].reverse().map(t => m.oscillator(both, 'A', t)).reverse(), forward, 'the order of reading does not matter')
})

test('a clock saved with four LFOs opens, and a broken one does not', () => {
  const four = { time: 3, cycles: [1, 2, 3, 4], signals: [0, .5, 0, 0], triggers: [0, 0, 1, 0] }
  const opened = m.validateSettings({ ...m.defaults, lfoClock: four })
  assert.deepEqual(opened.lfoClock.cycles, [1, 2, 3, 4, 0, 0, 0, 0])
  assert.deepEqual(opened.lfoClock.triggers, [0, 0, 1, 0, 0, 0, 0, 0])
  for (const cycles of [[1, 2], Array(9).fill(0)])
    assert.throws(() => m.validateSettings({ ...m.defaults, lfoClock: { ...four, cycles } }))
  for (const patch of [{ fmFromA: 'I' }, { fmA: 101 }, { foldE: -1 }, { squishH: -101 }, { routes: { flow: 512 } }])
    assert.throws(() => m.validateSettings({ ...m.defaults, ...patch }), JSON.stringify(patch))
  assert.equal(m.validateSettings({ ...m.defaults, fmFromC: 'H', fmC: 40, routes: { flow: 256 } }).routes.flow, 256)
})

test('the new settings are one run behind the older ones, so none of those moves in a link', () => {
  const isNew = key => /^(fm|fold|squish)[A-H]$/.test(key) || (m.lfoDials[key.slice(0, -1)] && /[E-H]$/.test(key))
  const keys = Object.keys(m.controls), first = keys.findIndex(isNew)
  assert.equal(keys.filter(isNew).length, 64)
  assert.ok(keys.slice(first, first + 64).every(isNew))
  // The last slider of the last group in 1.32.
  for (const key of ['chanceD', 'releaseD', 'cliffLichen', ...Object.keys(m.voicingBank.controls)]) assert.ok(keys.indexOf(key) < first, key)
})

test('a seed rolls the first four and leaves the new settings alone', () => {
  const untouched = Object.keys(m.defaults).filter(key => /^(fm|fold|squish|fmFrom)[A-H]$|^(rate|depth|shape|sync)[E-H]$/.test(key))
  assert.equal(untouched.length, 32 + 16)
  for (let seed = 1; seed <= 12; seed++) {
    const { settings: rolled } = m.randomScene(m.defaults, { ...m.shuffleDefaults, seed, wild: seed % 2 === 0 })
    for (const key of untouched) assert.equal(rolled[key], m.defaults[key], `${key}, seed ${seed}`)
  }
})
