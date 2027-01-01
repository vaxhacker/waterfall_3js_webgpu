import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { controls, defaults, preset, settingNames } from './packages/waterfall-core/src/sim/settings'
      export { laterDefaults } from './packages/waterfall-core/src/sim/later-settings'
      export { retiredSetting, wasDryMix } from './packages/waterfall-core/src/sim/legacy'
      export { combineRoutes, detectorValue } from './packages/waterfall-core/src/sim/route-value'
      export { modulate } from './packages/waterfall-core/src/sim/modulation'
      export { shifted } from './packages/waterfall-core/src/controls/control-frame'
      export { eqPlan, eqCurve, eqRecipes, filterChoices, hasGain, inputEQDefaults, outputEQDefaults, slopeQ } from './packages/waterfall-core/src/sim/equalizer'
      export { writeEQCurve, readEQCurve } from './packages/waterfall-core/src/sim/eq-exchange'
      export { channelIds, deviceKeys, eqFields, insertOwners, insertPatch, localPatch } from './packages/waterfall-core/src/sim/insert-design'
      export { equalizerAddress } from './packages/waterfall-core/src/ui/eq-address'
      export { presetPatch, restorePatch, sceneJSON, restoreScene, validateSettings } from './packages/waterfall-core/src/sim/config'
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
      export { Simulation } from './packages/waterfall-core/src/sim/dynamics'
      export { shareURL, readShare } from './packages/waterfall-core/src/sim/share'
    `,
  },
  bundle: true, write: false, format: 'esm', platform: 'node', minify: true, target: 'es2022',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const tracks = ['Master', ...m.channelIds]
const mastering = tracks.flatMap(id => {
  const keys = m.deviceKeys(id)
  return [keys.audioEqEngine, keys.audioEqOversample]
})

// Restore only the retired positions in this test copy. The original
// digests come from the published 1.19 and the complete 1.22 banks.
function releasedKeys(current) {
  const keys = [...current]
  for (const [after, ...removed] of [
    ['audioPulse', 'audioOrbit'],
    ['audioNoise', 'audioDriveOff', 'audioCutoffOff', 'audioEchoOff', 'audioOrbitOff',
      'audioDrive', 'audioCutoff', 'audioEcho'],
    ['resortReplace', 'audioNightGlass'],
    ['sunColumns', 'audioNightBank'],
  ]) {
    assert.ok(keys.includes(after), after)
    for (const key of removed) {
      assert.ok(m.retiredSetting(key), key)
      assert.equal(m.wasDryMix(key), !key.startsWith('audioNight'), key)
      assert.ok(!keys.includes(key), key)
    }
    keys.splice(keys.indexOf(after) + 1, 0, ...removed)
  }
  return keys
}

function prefix(current, count, digest) {
  const keys = releasedKeys(current)
  assert.equal(createHash('sha256').update(keys.slice(0, count).join('\n')).digest('hex'), digest)
  return new Set(keys.slice(count))
}

test('new Choir controls follow all surviving 1.22 keys, leaving Night Glass retired', () => {
  for (const added of [
    prefix(m.settingNames, 23600, '90925ded81edc356ee533fbb751e7a29e613c545871ea2c7f3e86acf87876fa7'),
    prefix(Object.keys(m.controls), 23419, '15bb3f0881aa5769de10dbf1f69478b10610fb25bef8b7b22cfcbff78be28758'),
  ]) {
    for (const key of ['audioChoirDrift', 'audioChoirDetune']) assert.ok(added.has(key), key)
  }
})

test('Tideglass preserves the order of surviving 1.19 settings and controls, including legacy strip aliases', () => {
  for (const later of [
    prefix(m.settingNames, 13203, '370db693a7827ab71903e561af39f4c46106788f84bcf82c02a6c9703f5c90a3'),
    prefix(Object.keys(m.controls), 13026, '00b7773c32aaf7d89952126ecc2ef5c20e4d678c5a631c18b780ad8d2e93abae'),
  ]) {
    for (const key of mastering) assert.ok(later.has(key), key)
  }
  assert.equal(new Set(mastering).size, 2 * tracks.length)
  for (const key of mastering) {
    assert.equal(m.defaults[key], 0, key)
    assert.equal(m.laterDefaults[key], 0, key)
    assert.deepEqual(m.controls[key].slice(1, 4), [0, key.endsWith('Engine') ? 9 : 1, 1], key)
  }
  for (const id of m.channelIds) {
    const book = m.equalizerAddress('audio', id)
    const stem = id === 'TapeA' || id === 'TapeB' ? 'audio' + id : 'audioMix' + id
    const legacy = {
      AGain: 'Bass', AHz: 'BassHz', CGain: 'Mid', CHz: 'MidHz', CQ: 'MidQ',
      FGain: 'Air', FHz: 'AirHz', Bypass: 'Bypass',
    }
    for (const [field, suffix] of Object.entries(legacy)) assert.equal(book.at(field), stem + suffix)
    for (const field of ['Engine', 'Oversample']) {
      const key = 'audioFx' + id + 'Eq' + field
      assert.equal(book.at(field), key)
      assert.deepEqual(m.insertOwners.get(key), { id, device: 'EQ', key: 'audioEq' + field })
    }
  }
})

test('relative EQ routes keep their old travel, including both returns and the input', () => {
  const seen = new Set()
  function verify(key, lo, hi) {
    assert.ok(!seen.has(key), key)
    seen.add(key)
    const [, low, high, step] = m.controls[key]
    assert.ok(low <= lo && high >= hi && (low < lo || high > hi), key)
    for (const base of [lo, (lo + hi) / 2, hi]) {
      for (const delta of [-1, -.2, 0, .2, 1]) {
        const raw = base + delta * (hi - lo)
        const expected = Math.max(lo, Math.min(hi, step === 1 ? Math.round(raw) : raw))
        assert.equal(m.combineRoutes(key, base, 0, 0, delta, false), expected, key)
        assert.equal(m.shifted(key, base, delta), expected, key)
      }
    }
    const range = { min: low, max: high, scale: 1, curve: 1 }
    assert.equal(m.detectorValue(key, lo, 0, 1, 1, range), low, key)
    assert.equal(m.detectorValue(key, hi, 1, 1, 1, range), high, key)
    assert.equal(m.shifted(key, high, 1), high, key)
    assert.equal(m.shifted(key, low, -1), low, key)
  }
  for (const id of [...tracks, 'Input']) {
    const { at } = id === 'Input' ? m.equalizerAddress('chain', 'Master') : m.equalizerAddress('audio', id)
    if (id !== 'Input') verify(at('Trim'), -24, 6)
    for (const side of ['', 'Side']) for (const band of 'ABCDEFGH') {
      const stem = side + band
      const gain = at(`${stem}Gain`)
      assert.deepEqual(m.controls[gain].slice(1), [-24, 24, .01, 'dB'], gain)
      verify(gain, -18, 18)
      verify(at(stem + 'Type'), 0, 8)
      const legacy = stem === 'C' && id !== 'Master' && id !== 'Input'
      verify(at(stem + 'Q'), legacy ? .2 : .15, legacy ? 12 : 16)
    }
  }
  assert.equal(seen.size, (tracks.length + 1) * 48 + tracks.length)
  // The two steeper cuts of 1.2x swept eleven shapes. Newer slopes sweep all.
  for (const key of ['audioEqCType', 'chainEqCType', 'audioFxFallsEqCType']) {
    for (const base of [9, 10]) for (const delta of [-1, -.5, -.1, .1, 1])
      assert.equal(m.shifted(key, base, delta), Math.max(0, Math.min(10, Math.round(base + 10 * delta))), key + base + delta)
    assert.equal(m.shifted(key, 20, -1), 0)
    assert.equal(m.shifted(key, 20, 1), 29)
  }
  assert.equal(m.shifted('audioEqEngine', 2, .5), 4)
  assert.equal(m.shifted('audioEqEngine', 0, 1), 4)
  assert.equal(m.shifted('audioEqEngine', 7, 1), 9)
})

test('a mapped EQ can reach the new stops without rounding a resting morph', () => {
  const key = 'audioMixFallsBass'
  assert.equal(m.combineRoutes(key, 0, 12, .5, .1, true), 15.6)
  assert.equal(m.combineRoutes(key, 0, 22, 1, .1, true), 24)
  assert.equal(m.combineRoutes(key, 0, -22, 1, -.1, true), -24)
  assert.equal(m.combineRoutes('audioEqBType', 7.5, 0, 0, 0, false), 7.5)
  assert.equal(m.combineRoutes('audioEqBType', 7.5, 10, 1, 0, true), 10)
  assert.equal(m.combineRoutes('chainEqTrim', 0, 0, 0, .1, false), 3)
  // Two full routes to the last shape of 1.28 add up to a hair over ten. A third
  // one then turned a 48 dB/oct cut into a notch.
  const [weight, last] = [.6 + .7, 10 * .6 + 10 * .7]
  assert.ok(last / weight > 10 && last / weight < 10 + 1e-9)
  assert.equal(m.combineRoutes('audioEqCType', 0, last, weight, -.25, true), 8)
  for (const [name, top] of [['audioEqEngine', 4], ['audioWarmModel', 4]])
    assert.equal(m.combineRoutes(m.deviceKeys('Master')[name], 0, top + 2e-15, 1, -.5, true), top / 2, name)
  assert.equal(m.combineRoutes('audioEqCType', 0, 12, 1, .25, true), 19, 'a newer shape has the whole list')
})

test('output recipes cover every engine, and the detector stays independent', () => {
  const output = m.eqRecipes('audio')
  assert.deepEqual(output.Flat, m.outputEQDefaults)
  assert.equal(output['Wide banks'].audioEqEngine, 0)
  assert.deepEqual(new Set(Object.values(output).map(p => p.audioEqEngine)), new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]))
  for (const patch of Object.values(m.eqRecipes('chain'))) {
    assert.ok(!Object.keys(patch).some(key => /Eq(Engine|Oversample)$/.test(key)))
  }
  const shore = output['Tideglass · Open shore']
  assert.equal(shore.audioEqOversample, 1)
  assert.equal(shore.audioEqMode, 1)
  const [midBass, midAir] = m.eqCurve('audio', shore, [40, 14000], 48000, 0)
  const [sideBass, sideAir] = m.eqCurve('audio', shore, [40, 14000], 48000, 1)
  assert.ok(sideBass < midBass - 30 && sideAir > midAir + 1)
  const [low, ring, high] = m.eqCurve('audio', output['Tideglass · Hollow rock'], [60, 84, 110])
  assert.ok(ring < Math.min(low, high) - 3)
})

test('files, patches and share links preserve independent engines, both lanes and old strip edits', async () => {
  const camera = new m.CameraRig(), sim = new m.Simulation()
  const legacy = { ...m.preset(0), audioMixFallsBass: 2.3, audioEqSideCGain: -1.7 }
  const saved = m.sceneJSON(legacy, camera, sim, 0)
  const fields = JSON.parse(saved).settings
  const before = m.restoreScene(saved, camera, sim).settings
  for (const key of mastering) {
    assert.ok(!Object.hasOwn(fields, key), key)
    assert.equal(before[key], 0, key)
  }
  assert.equal(before.audioMixFallsBass, 2.3)
  assert.equal(before.audioEqSideCGain, -1.7)

  const recipes = m.eqRecipes('audio')
  const edits = {
    ...m.localPatch('Falls', recipes['Tideglass · Live keys']),
    ...m.localPatch('TapeA', recipes['Tideglass · River mist']),
    ...m.localPatch('TapeB', recipes['Tideglass · Hollow rock']),
    ...recipes['Tideglass · Open shore'],
    audioMixFallsBass: 23.96, audioMixFallsMidQ: 20, audioTapeAAir: -24,
    audioEqSideCGain: -2.04, audioEqSideCQ: 0.05,
  }
  // The same oscillator drives a reversed explicit Side mapping and a
  // relative Mid route. Restoring must preserve both ranges.
  const side = 'audioFxChantEqSideCGain', mid = 'audioMixChantMid'
  const range = { min: -24, max: 24, scale: 1, curve: 1 }
  const current = {
    ...legacy, ...edits, audioFxChantEqMode: 1, [side]: -3, [mid]: 0,
    shapeA: 'Square', depthA: 100, envelopeA: false,
    routes: { [side]: 1, [mid]: 1 }, routeAmounts: { [side]: { 1: -1 } },
    routeRanges: { [side]: { 1: range } },
  }
  const text = m.sceneJSON(current, camera, sim, 0)
  const hash = new URL(await m.shareURL(text, 'https://example.org/')).hash
  const patch = JSON.parse(JSON.stringify(m.presetPatch(0, current)))
  for (const restored of [
    m.restoreScene(text, camera, sim).settings,
    m.restoreScene(await m.readShare(hash), camera, sim).settings,
    m.validateSettings(m.restorePatch(0, patch, assert.fail)),
  ]) {
    for (const [key, value] of Object.entries(edits)) assert.equal(restored[key], value, key)
    assert.deepEqual(restored.routeRanges[side][1], range)
    for (const phaseA of [0, 180]) {
      const live = m.modulate({ ...restored, phaseA }, 0)
      assert.equal(live[side], phaseA ? 24 : -24)
      assert.equal(live[mid], phaseA ? -18 : 18)
      // The matched engine is newer than relative routes. They keep their stops.
      const swept = m.modulate({ ...restored, phaseA, audioEqEngine: 2, routes: { audioEqEngine: 1 }, routeAmounts: {}, routeRanges: {} }, 0)
      assert.equal(swept.audioEqEngine, phaseA ? 0 : 4)
    }
    const book = m.equalizerAddress('audio', 'TapeB')
    assert.deepEqual(book.snapshot(restored).data, recipes['Tideglass · Hollow rock'])
  }
  for (const [key, bad] of [['audioEqEngine', 10], ['audioFxTapeAEqOversample', 2], ['audioMixFallsBass', 25]]) {
    assert.throws(() => m.validateSettings({ ...current, [key]: bad }), key)
  }
  for (const outside of [{ min: -24.01 }, { max: 24.01 }]) {
    const routeRanges = { [side]: { 1: { ...range, ...outside } } }
    assert.throws(() => m.validateSettings({ ...current, routeRanges }), /Invalid mapping range/)
  }
})

test('Classic and minimum-phase bells keep the mapped gain and apply trim only to the wet signal', () => {
  for (const audioEqEngine of [0, 1]) for (const audioEqCGain of [-24, 24]) {
    const s = { ...m.outputEQDefaults, audioEqEngine, audioEqCGain, audioEqCHz: 1000, audioEqTrim: -6 }
    const center = patch => m.eqCurve('audio', { ...s, ...patch }, [1000])[0]
    assert.equal(m.eqPlan('audio', s).lanes[0].filters[0].gain, audioEqCGain)
    assert.ok(Math.abs(center({}) - (audioEqCGain - 6)) < 1e-6)
    assert.equal(center({ audioEqBypass: 1 }), 0)
    assert.equal(center({ audioEqMix: 0 }), 0)
  }
})

test('Filter solo applies a subset of the authored curve independently of region audition and Hunt', () => {
  const patch = { ...m.outputEQDefaults, audioEqEngine: 1, audioEqLowCut: 80, audioEqCGain: -5,
    audioEqAGain: 3, audioEqDGain: 6, audioEqMode: 1 }
  const plan = m.eqPlan('audio', patch, { lane: 0, filters: [3, 2] })
  assert.deepEqual(plan.common, [])
  assert.deepEqual(plan.lanes[0].filters.map(f => f.gain), [-5, 6])
  assert.equal(plan.lanes[1].level, 0)
  assert.equal(m.eqPlan('audio', patch, { lane: 0, band: 3 }).lanes[0].filters[0].type, 'bandpass')
  assert.equal(m.eqPlan('audio', patch).common.length, 1)
})

// Routing a complete table through every strip must also work when
// controls are absent from the factory patch or hidden on the editor.
test('each strip keeps all 187 authored EQ settings through CSV, without copying routing or other effects', () => {
  const curve = { ...m.outputEQDefaults, audioEqEngine: 3, audioEqMode: 0, audioEqOversample: 1,
    audioEqTrim: -2.05, audioEqWidth: 148, audioEqScale: -83, audioEqAdaptive: 1,
    audioEqLowCut: 31, audioEqHighCut: 17100, audioEqMix: 72, audioEqBypass: 1 }
  for (const [i, id] of [...'ABCDEFGH', ...[...'ABCDEFGH'].map(c => 'Side' + c)].entries()) {
    const band = 'audioEq' + id
    curve[band + 'On'] = i % 2
    curve[band + 'Type'] = i % 11
    curve[band + 'Hz'] = 31 + i * 1200
    curve[band + 'Gain'] = (i - 8) * 1.37
    curve[band + 'Q'] = .05 + i * 1.29
    curve[band + 'Range'] = i - 7.5
    curve[band + 'Threshold'] = i % 3 ? -5.5 * i : .1
    curve[band + 'Attack'] = 6 * i
    curve[band + 'Release'] = 100 - 6 * i
    curve[band + 'Spectral'] = i % 2
    curve[band + 'Firm'] = (i + 1) % 2
  }
  assert.equal(Object.keys(curve).length, 187)
  const used = new Set()
  const csv = m.writeEQCurve(curve)
  for (const id of tracks) {
    const local = m.insertPatch(m.eqFields, 'Master', id, m.readEQCurve(csv))
    assert.deepEqual(local, m.localPatch(id, curve), id)
    const settings = { ...m.defaults, ...local, audioLevel: 22, audioGlueMix: 51 }
    const snapshot = m.equalizerAddress('audio', id).snapshot(settings)
    assert.deepEqual(snapshot.data, curve, id)
    assert.equal(m.writeEQCurve(m.insertPatch(m.eqFields, id, 'Master', settings)), csv, id)
    for (const key of Object.keys(local)) {
      assert.ok(!used.has(key), id + ' shares ' + key)
      used.add(key)
    }
    // Meter updates reuse the same frame. A dormant-lane edit must
    // invalidate its plot while unrelated fader movement must not.
    settings.audioLevel = 18
    assert.ok(snapshot.matches(settings))
    settings[m.deviceKeys(id).audioEqSideGGain]++
    assert.ok(!snapshot.matches(settings))
  }
  assert.equal(used.size, tracks.length * 187)
})

test('adaptive Q follows scaled gain and stays local to active bells', () => {
  const scene = Object.freeze({ ...m.outputEQDefaults, audioEqEngine: 1, audioEqMode: 2,
    audioEqAdaptive: 1, audioEqScale: -75, audioEqAGain: 24, audioEqAQ: 19,
    audioEqCGain: -24, audioEqCQ: 3, audioEqSideCGain: 12, audioEqSideCQ: 2,
    audioEqSideHGain: 18, audioEqSideHOn: 0 })
  const [left, right] = m.eqPlan('audio', scene).lanes
  assert.deepEqual(left.filters.map(f => [f.type, f.gain, f.q]), [
    ['lowshelf', -18, 1.41], ['peaking', 18, 6],
  ])
  assert.equal(right.filters.length, 1)
  assert.equal(right.filters[0].gain, -9)
  assert.ok(Math.abs(right.filters[0].q - 2 * Math.SQRT2) < 1e-10)
  assert.ok(m.eqPlan('audio', { ...scene, audioEqScale: 0 }).lanes.every(lane => !lane.filters.length))
  assert.equal(m.eqPlan('audio', { ...scene, audioEqAdaptive: 0 }).lanes[0].filters[1].q, 3)
})

test('every cut slope reaches its designed corner and respects stored Q across shape changes', () => {
  const expected = -10 * Math.log10(2)
  for (const type of [5, 6, 7, 8, 9, 10]) {
    const cutoff = 1000
    const order = type <= 6 ? 2 : type <= 8 ? 8 : 4
    const q = order === 4 ? 1 : order === 2 ? 20 : Math.SQRT1_2
    const scene = { ...m.outputEQDefaults, audioEqEngine: 1, audioEqCType: type, audioEqCHz: cutoff, audioEqCQ: q }
    const out = m.eqPlan('audio', scene).lanes[0].filters
    assert.equal(out.length, order / 2)
    const highpass = type % 2 === 1
    // Check the entire cascade at the knee and one octave beyond it.
    // Correct for bilinear warping with tan, independent of the biquads.
    const stop = highpass ? cutoff / 2 : cutoff * 2
    const [knee, measured] = m.eqCurve('audio', scene, [cutoff, stop], 48000)
    const ratio = Math.tan(Math.PI * stop / 48000) / Math.tan(Math.PI * cutoff / 48000)
    const target = -10 * Math.log10(1 + ratio ** (highpass ? -2 * order : 2 * order))
    assert.ok(Math.abs(knee - expected) < 1e-6, type + ' knee ' + knee)
    assert.ok(Math.abs(measured - target) < 1e-6, type + ' stop ' + measured)
    assert.equal(scene.audioEqCQ, q)
  }
})

// Every slope against its power curve on paper. x is the frequency over the corner.
const slopes = m.filterChoices.map((choice, shape) => ({ shape, label: choice[0], type: choice[1], passes: choice[2] })).slice(11)
function slopeDb({ type, passes }, x, q, gain) {
  if (type.endsWith('pass')) return -10 * Math.log10(1 + (type === 'lowpass' ? x : 1 / x) ** (4 * passes))
  const order = type === 'peaking' ? passes : 2 * passes, G = 10 ** (gain / 20)
  const w = Math.abs(type === 'peaking' ? q * (x - 1 / x) : type === 'lowshelf' ? x : 1 / x) ** (2 * order)
  return w === Infinity ? 0 : 10 * Math.log10((G * G + G * w) / (1 + G * w))
}
const slopeScene = (engine, { shape }, hz, gain, q) => ({ ...m.outputEQDefaults,
  audioEqEngine: engine, audioEqCType: shape, audioEqCHz: hz, audioEqCGain: gain, audioEqCQ: q })
const spread = Array.from({ length: 80 }, (_, i) => 20 * 1000 ** (i / 79))

test('songs save the index of a filter shape, so the first 11 never move', () => {
  assert.deepEqual(m.filterChoices.slice(0, 11).map(([, type, passes]) => [type, passes]), [
    ['peaking', 1], ['lowshelf', 1], ['highshelf', 1], ['notch', 1], ['bandpass', 1], ['highpass', 1], ['lowpass', 1],
    ['highpass', 4], ['lowpass', 4], ['highpass', 2], ['lowpass', 2],
  ])
  assert.equal(new Set(m.filterChoices.map(([label]) => label)).size, m.filterChoices.length)
  assert.equal(m.controls.audioEqCType[2], m.filterChoices.length - 1)
})

test('every new slope follows its curve on the engines that match analog filters', () => {
  for (const [engine, limit] of [[5, 1.1], [9, .8]]) for (const choice of slopes) {
    for (const hz of [60, 1000, 9000]) for (const gain of m.hasGain(choice.type) ? [-18, 9] : [0]) {
      for (const q of choice.type === 'peaking' ? [Math.SQRT1_2, 3] : [1]) {
        const curve = m.eqCurve('audio', slopeScene(engine, choice, hz, gain, q), spread, 48000)
        curve.forEach((v, i) => {
          const target = slopeDb(choice, spread[i] / hz, q, gain)
          if (target > -50) assert.ok(Math.abs(v - target) < limit, [engine, choice.label, hz, gain, q, spread[i], v, target].join(' '))
        })
      }
    }
  }
})

test('a wide steep bell near the top keeps its shape on the engines that bend the top', () => {
  // Its parts stand on both sides of the middle. Those above half the rate were
  // each moved back below it, and the bell was up to 10 dB off.
  const bend = hz => Math.tan(Math.PI * Math.min(.49 * 48000, hz) / 48000)
  for (const engine of [0, 1]) for (const choice of slopes.filter(({ type }) => type === 'peaking')) {
    for (const hz of [8000, 12000, 16000]) for (const q of [.5, 1]) for (const gain of [-12, 6]) {
      const curve = m.eqCurve('audio', slopeScene(engine, choice, hz, gain, q), spread, 48000)
      curve.forEach((v, i) => {
        const target = slopeDb(choice, bend(spread[i]) / bend(hz), q, gain)
        assert.ok(Math.abs(v - target) < .05, [engine, choice.label, hz, gain, q, spread[i], v, target].join(' '))
      })
    }
  }
})

test('a sharp steep cut near the top is the boost turned over', () => {
  const bells = slopes.filter(({ type }) => type === 'peaking')
  for (const choice of bells) for (const hz of [12000, 16000]) for (const q of [3, 10]) {
    const [cut, boost] = [-24, 24].map(gain => m.eqCurve('audio', slopeScene(5, choice, hz, gain, q), spread, 48000))
    for (const [gain, curve] of [[-24, cut], [24, boost]]) curve.forEach((v, i) => {
      assert.ok(Math.abs(v - slopeDb(choice, spread[i] / hz, q, gain)) < 1.5, [choice.label, hz, q, gain, spread[i], v].join(' '))
    })
  }
})

test('Classic borrows the minimum-phase path only while a new slope is playing', () => {
  const steep = slopes.find(({ label }) => label === 'Low cut · 96 dB/oct')
  const scene = slopeScene(0, steep, 200, 0, 1)
  assert.equal(m.eqPlan('audio', scene).engine, 1)
  assert.equal(m.eqPlan('audio', scene).oversample, false)
  assert.equal(m.eqPlan('audio', { ...scene, audioEqCOn: 0 }).engine, 0)
  // The second curve is only stored in stereo mode.
  const stored = { ...m.outputEQDefaults, audioEqSideCType: steep.shape }
  assert.equal(m.eqPlan('audio', { ...stored, audioEqMode: 0 }).engine, 0)
  assert.equal(m.eqPlan('audio', { ...stored, audioEqMode: 1 }).engine, 1)
  for (let shape = 0; shape < 11; shape++) assert.equal(m.eqPlan('audio', slopeScene(0, { shape }, 200, 6, 1)).engine, 0)
  assert.equal(m.eqPlan('chain', { ...m.inputEQDefaults, chainEqCType: steep.shape }).engine, 1)
  // The other bands keep the curve that Classic gave them.
  const others = { audioEqAType: 1, audioEqAHz: 300, audioEqAGain: 9, audioEqAQ: 1.3, audioEqDType: 0, audioEqDHz: 2500, audioEqDGain: -7, audioEqDQ: 2 }
  const alone = m.eqCurve('audio', { ...m.outputEQDefaults, ...others }, spread, 48000)
  const cut = m.eqCurve('audio', scene, spread, 48000), both = m.eqCurve('audio', { ...scene, ...others }, spread, 48000)
  both.forEach((v, i) => {
    // The plot stops at -120 dB.
    if (cut[i] > -90) assert.ok(Math.abs(v - alone[i] - cut[i]) < 1e-6, [spread[i], v, alone[i], cut[i]].join(' '))
  })
})

test('new slopes keep whole curves when copied and hide dials that do nothing', () => {
  for (const choice of slopes) {
    const scene = slopeScene(9, choice, 700, m.hasGain(choice.type) ? 5 : 0, 1.2)
    assert.equal(m.readEQCurve(m.writeEQCurve(scene)).audioEqCType, choice.shape, choice.label)
    if (m.slopeQ(choice.shape, true) !== 'fixed') continue
    const [narrow, wide] = [.4, 1.4].map(audioEqCQ => m.eqCurve('audio', { ...scene, audioEqEngine: 5, audioEqCQ }, spread, 48000))
    assert.deepEqual(narrow, wide, choice.label)
  }
})

test('each Firm switch reaches its own band after a round trip through every strip and engine', () => {
  const switches = new Set()
  for (const track of tracks) for (const side of ['', 'Side']) for (const band of 'ABCDEFGH') {
    const key = 'audioEq' + side + band
    const address = m.deviceKeys(track)[key + 'Firm']
    assert.ok(address && !switches.has(address), address)
    switches.add(address)
    const preset = {
      ...m.outputEQDefaults, audioEqMode: 2,
      [key + 'On']: 1, [key + 'Type']: 0, [key + 'Hz']: 1000, [key + 'Q']: 1,
      [key + 'Range']: -12, [key + 'Threshold']: -30, [key + 'Firm']: 1,
    }
    const local = m.insertPatch(m.eqFields, 'Master', track, preset)
    assert.equal(local[address], 1, address)
    const recalled = m.insertPatch(m.eqFields, track, 'Master', local)
    assert.deepEqual(recalled, preset, address)
    assert.deepEqual(m.readEQCurve(m.writeEQCurve(recalled)), preset, address)
    // Test the plan before filter design. Building 27,200 sets of filters
    // here would repeat the audio tests and obscure a routing error.
    for (let engine = 0; engine <= m.controls.audioEqEngine[2]; engine++) {
      const lane = patch => m.eqPlan('audio', { ...recalled, audioEqEngine: engine, ...patch }).lanes[side ? 1 : 0]
      const manual = lane({}).moving
      assert.equal(manual.length, 1, address)
      assert.equal(manual[0].id, side + band, address)
      assert.equal(manual[0].firm, true, address)
      assert.equal(lane({ [key + 'Threshold']: .1 }).moving[0].firm, false, address)
      assert.equal(lane({ [key + 'Spectral']: 1 }).spectral[0].firm, false, address)
      assert.equal(lane({ [key + 'Range']: 0 }).moving.length, 0, address)
      assert.equal(lane({ [key + 'Firm']: 0 }).moving[0].firm, false, address)
    }
  }
  assert.equal(switches.size, tracks.length * 16)
})
