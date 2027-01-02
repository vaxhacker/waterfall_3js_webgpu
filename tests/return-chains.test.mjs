import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { stripOwnershipTests } from './strip-ownership.mjs'
import './multitap.test.mjs'
import './multitap-steady.test.mjs'
import './room-wasm.test.mjs'
import './room-wasm-host.test.mjs'
import './blkhole.test.mjs'
import './spacedub.test.mjs'
import './fumarole.test.mjs'
import './audiowarmer.test.mjs'
import './audiowarmer-hd.test.mjs'
import './gate.test.mjs'
import './avenue.test.mjs'
import './strip-colors.test.mjs'
import './rotor.test.mjs'
import './turbulence.test.mjs'
import './riptide.test.mjs'
import './mistbank.test.mjs'
import './undertow.test.mjs'
import './studio-inserts.test.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `${[
      'audio-design', 'stereoizer-design', 'route-value', 'limiter-design', 'limiter-processor', 'limiter', 'return-design', 'multitap-design', 'mixer',
      'insert-design', 'effect-chains', 'rack-edit', 'reverb-design', 'environmental-design', 'environmental-acoustics',
      'analog-design', 'settings', 'tours', 'modulation', 'config', 'share', 'camera', 'dynamics', 'crossfader',
      'strip-reset', 'recipe', 'tape-design', 'vintage-design', 'octopus', 'processor-routing',
    ].map((name) => `export * from './src/sim/${name}'`).join('\n')}
    export { onAudioKernelFailure } from './src/audio/kernel'
    export { checkAudioRender } from './src/sim/audio-render'
    export { recallRecipe } from './src/ui/recipes'
    export { mixerAddress } from './src/ui/mixer-address'
    export * from './src/ui/mix-programs'`,
    resolveDir: process.cwd(),
  },
  bundle: true, minify: true, format: 'esm', platform: 'node', target: 'es2022', write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
stripOwnershipTests(m)
const keys = [m.stereoizer, m.limiter, m.returnEcho, m.returnReverb, m.returnHeads].flatMap(bank => Object.keys(bank.defaults))
const amp = db => 10 ** (db / 20)
const near = (x, y, tolerance = 1e-6) => assert.ok(Math.abs(x - y) < tolerance, `${x} ≠ ${y}`)

test('clean strips expose EQ only on request, legacy edits or routing', () => {
  const clean = { ...m.defaults, effectChains: {} }
  for (const id of [...m.channelIds, 'Master']) {
    const keys = m.deviceKeys(id)
    assert.ok(!m.rackOrder(clean, id).includes('EQ'), id)
    const added = { ...clean, ...m.editRack(clean, id, { add: 'EQ' }) }
    assert.ok(m.rackOrder(added, id).includes('EQ'), id)
    const gain = keys.audioEqCGain
    const legacy = { ...clean, [gain]: 4 }
    assert.ok(m.rackOrder(legacy, id).includes('EQ'), id)
    assert.ok(m.rackOrder({ ...clean, routes: { [gain]: 1 } }, id).includes('EQ'), id)
    const removed = { ...legacy, ...m.editRack(legacy, id, { remove: 'EQ' }) }
    assert.ok(!m.rackOrder(removed, id).includes('EQ'), id)
    assert.equal(removed[gain], 4)
    assert.ok(!m.editRack(clean, id, { add: 'Reverb' }).effectChains[id].includes('EQ'), id)
  }
})

test('Reverb is opt-in on every strip including Master, with independent room settings', () => {
  const legacy = { ...m.preset(0), audioRoom: 6, audioTail: 2.5, audioReturnReverbBypass: 1 }
  const local = new Set()
  const tracks = [...m.channelIds, 'Master']
  for (const id of tracks) {
    assert.ok(m.availableEffects(id).includes('Reverb'))
    assert.equal(m.effectOrder(legacy, id).includes('Reverb'), false)
    assert.equal(m.rackOrder(legacy, id).includes('Reverb'), false)
    const ports = m.deviceKeys(id)
    for (const field of m.reverbFields) {
      const key = ports[field]
      assert.equal(local.has(key), false)
      local.add(key)
      assert.deepEqual(m.insertOwners.get(key), { id, device: 'Reverb', key: field })
      assert.ok(m.assignable(key) && m.insertAdvice[key] && m.controls[key])
      assert.equal(legacy[key], m.insertReverbDefaults[field])
      delete legacy[key]
    }
  }
  const old = m.validateSettings(legacy)
  assert.deepEqual(old.effectChains, {})
  const patch = m.localPatch('Birds', { ...m.reverbPresets['Velvet plate'], audioReverbMix: 63.2 })
  const changes = { ...old, ...patch, ...m.editRack(old, 'Birds', { add: 'Reverb' }) }
  const s = { ...changes, ...m.editRack(changes, 'Birds', { add: 'EQ' }) }
  assert.equal(s.audioRoom, 6)
  assert.equal(s.audioTail, 2.5)
  assert.equal(s.audioReturnReverbBypass, 1)
  assert.equal(s.audioFxBirdsRoom, m.reverbPresets['Velvet plate'].audioRoom)
  assert.equal(s.audioFxBirdsReverbMix, 63.2)
  assert.equal(s.audioFxTapeBReverbMix, 35)
  assert.equal(s.audioFxMasterReverbMix, 35)
  assert.equal(m.editRack(s, 'Birds', { add: 'Reverb' }), undefined)
  const moved = { ...s, ...m.editRack(s, 'Birds', { move: 'Reverb', to: 1 }) }
  assert.deepEqual(m.rackOrder(moved, 'Birds'), ['EQ', 'Reverb'])
  const removed = { ...moved, ...m.editRack(moved, 'Birds', { remove: 'Reverb' }) }
  assert.deepEqual(m.rackOrder(removed, 'Birds'), ['EQ'])
  const reinserted = { ...removed, ...m.editRack(removed, 'Birds', { add: 'Reverb' }) }
  assert.deepEqual(reinserted, moved)
  assert.throws(() => m.validateSettings({ ...s, effectChains: { Birds: ['Reverb', 'Reverb'] } }))
  assert.throws(() => m.validateSettings({ ...s, audioFxBirdsReverbMix: 101 }))
  assert.throws(() => m.validateSettings({ ...s, audioFxMasterRoom: m.rooms.length }))
})

test('local rooms keep their settings, LFO and detector across links, saves and A/B', async () => {
  const s = {
    ...m.preset(0), effectChains: { Birds: ['Reverb'], TapeA: ['Reverb'], TapeB: ['Reverb'], Master: ['Reverb', 'Glue'] },
    ...m.localPatch('Birds', { ...m.areaPresets['Below the pool'], audioReverbMix: 76.5 }),
    ...m.localPatch('TapeA', { ...m.reverbPresets['Steel mist'], audioTankBlend: 66, audioTankSag: 42 }),
    ...m.localPatch('TapeB', { ...m.reverbPresets['Zero gravity'], audioReverbBypass: 1 }),
    ...m.localPatch('Master', m.reverbPresets['Steel room']),
    audioArea: 0, audioRoom: 1, audioTail: 5.8, audioTapeBLevel: -60,
    audioTankModel: 4, audioTankDecay: 2.8, audioTankDark: 18, audioTankMotion: 73, audioTankValve: 1,
  }
  assert.ok(m.needsArea(s))
  assert.equal(m.needsArea({ ...s, effectChains: {} }), false)
  const world = m.areaResponse(s)
  const room = world.forReverb({ ...s, ...m.areaPresets['Below the pool'] })
  const expected = m.areaResponse({ ...s, ...m.areaPresets['Below the pool'] })
  assert.deepEqual(room.taps, expected.taps)
  assert.notDeepEqual(room.taps, world.taps)
  for (const [key, bit] of [['audioFxBirdsReverbMix', 16], ['audioFxMasterPredelay', 1],
    ['audioFxTapeATankBlend', 16], ['audioTankDark', 16], ['audioFxMasterTankGrid', 1]]) {
    Object.assign(s, m.editMapping(s, { key, bit, amount: -0.24, lane: 3 }))
  }
  const camera = new m.CameraRig(), sim = new m.Simulation()
  const saved = m.sceneJSON(s, camera, sim, 0)
  const url = await m.shareURL(saved, 'https://example.org/')
  const restored = m.restoreScene(await m.readShare(new URL(url).hash), camera, sim).settings
  const slots = new m.Crossfader({ index: 0, settings: s })
  const copy = m.Crossfader.restore(slots.serialize()).slot('A').settings
  for (const other of [restored, copy, m.restoreScene(saved, camera, sim).settings]) {
    assert.deepEqual(other.effectChains, s.effectChains)
    assert.deepEqual(other.routes, s.routes)
    assert.deepEqual(other.chainLanes, s.chainLanes)
    for (const key of [...m.insertKeys, ...Object.keys(m.reverbDefaults), 'audioTapeBLevel']) assert.equal(other[key], s[key], key)
    const live = m.modulate(other, 0, { value: 0, lane: () => 0.75 })
    assert.ok(live.audioFxBirdsReverbMix < s.audioFxBirdsReverbMix)
    assert.ok(live.audioFxTapeATankBlend < s.audioFxTapeATankBlend)
    assert.ok(live.audioTankDark < s.audioTankDark)
    assert.equal(live.audioTankBlend, s.audioTankBlend)
    assert.equal(live.audioFxTapeAReverbMix, s.audioFxTapeAReverbMix)
  }
})

test('Stereoizer has its own full-width scale and leaves old EQ automation alone', () => {
  const fields = Object.keys(m.stereoizer.controls)
  for (const table of [m.defaults, m.controls]) {
    const order = Object.keys(table)
    const start = order.indexOf(fields[0])
    assert.ok(start > order.indexOf('audioReturnEchoLoopTone'))
    assert.deepEqual(order.slice(start, start + fields.length), fields)
  }
  assert.equal(m.combineRoutes('audioEqWidth', 100, 0, 0, .25, false), 140)
  assert.equal(m.combineRoutes('audioImageWidth', 100, 0, 0, .25, false), 150)
  const base = m.preset(0)
  const json = m.sceneJSON(base, new m.CameraRig(), new m.Simulation(), 0)
  for (const key of fields) assert.ok(!json.includes(key), key)
  assert.throws(() => m.validateSettings({ ...base, audioImageWidth: 201 }))
  assert.throws(() => m.validateSettings({ ...base, audioImageCreate: -1 }))
})

test('new return and Master settings have one scope, exact scene links and both mapping systems', async () => {
  assert.equal(new Set(keys).size, keys.length)
  let settings = {
    ...m.preset(0), audioMixFallsTapeA: -7.51, audioMixDroneTapeB: -4.5, audioReturnEchoFeedback: 56.125,
    audioReturnEchoMode: 1, audioReturnEchoGrid: 0, audioReturnEchoTap16Timing: 8.73, audioReturnEchoTap16Level: 21.6,
    audioImageBypass: 0, audioImageWidth: 200, audioImageCreate: 32, audioImageTrim: -6.1,
    audioLimiterBypass: 0, audioLimiterGain: 4.12, audioLimiterCeiling: -9.53, audioTapeBHeadBypass: 1,
    audioLimiterOversample: 3, audioLimiterAlgorithm: 3, audioLimiterHold: 6.7, audioLimiterKnee: 2.3,
    audioLimiterLevel: -8, audioLimiterAttack: .25, audioLimiterLink: 50, audioLimiterEnhance: 105, audioLimiterMasking: 88,
    audioLimiterTransient: 1, audioLimiterSafe: 0, audioLimiterOrder: 0, audioLimiterTrim: -4,
    audioLimiterAuto: 1, audioLimiterInput: 1, audioLimiterRecon: 4, audioLimiterRecovery: .4,
  }
  for (const key of keys) {
    assert.ok(m.assignable(key) && m.audioAdvice[key])
    assert.deepEqual(m.audioControls[key], m.controls[key])
    assert.equal(settings[key] ?? null, m.validateSettings(settings)[key])
    settings = { ...settings, ...m.editMapping(settings, { key, bit: 4, amount: 0.19 }) }
    settings = { ...settings, ...m.editMapping(settings, { key, bit: 16, amount: -0.22, lane: 3 }) }
  }
  const camera = new m.CameraRig(), sim = new m.Simulation()
  const saved = m.sceneJSON(settings, camera, sim, 0)
  const url = await m.shareURL(saved, 'https://example.org/')
  const copy = m.restoreScene(await m.readShare(new URL(url).hash), camera, sim).settings
  const slots = new m.Crossfader({ index: 0, settings })
  const restored = m.Crossfader.restore(slots.serialize()).slot('A').settings
  for (const key of keys) {
    assert.equal(copy[key], settings[key], key)
    assert.equal(restored[key], settings[key], key)
    assert.equal(copy.routes[key], 20)
    assert.equal(copy.chainLanes[key], 3)
  }
  const live = m.modulate(copy, 0, { value: 0, lane: () => 0.7 })
  assert.ok(live.audioLimiterGain < settings.audioLimiterGain)
  assert.ok(live.audioReturnEchoFeedback < settings.audioReturnEchoFeedback)
  assert.throws(() => m.validateSettings({ ...settings, audioReturnEchoFeedback: 99 }))
  assert.throws(() => m.validateSettings({ ...settings, audioLimiterCeiling: 1 }))
})

test('a 1.3 send or automation target retains tape alone, a new send recalls Echo and Reverb', () => {
  const legacy = {
    ...m.preset(0), audioMixDrumsTapeA: -17, audioTapeABypass: 1, audioTapeBMute: 1,
    audioTapeAPan: 43, audioLevel: 23, routes: { audioMixDroneTapeB: 8 },
  }
  for (const key of keys) delete legacy[key]
  const camera = new m.CameraRig(), sim = new m.Simulation()
  const save = JSON.parse(m.sceneJSON(m.preset(0), camera, sim, 0))
  save.settings = legacy
  const old = m.restoreScene(JSON.stringify(save), camera, sim).settings
  assert.equal(old.audioReturnEchoBypass, 1)
  assert.equal(old.audioReturnReverbBypass, 1)
  assert.equal(old.audioLimiterBypass, 1)
  for (const [key, value] of Object.entries(m.stereoizer.defaults)) assert.equal(old[key], value, key)
  for (const [key, value] of Object.entries(m.limiterExtension.defaults)) assert.equal(old[key], value, key)
  assert.equal(old.audioTapeAHeadBypass, 0)
  for (const key of ['audioMixDrumsTapeA', 'audioTapeABypass', 'audioTapeBMute', 'audioTapeAPan', 'audioLevel'])
    assert.equal(old[key], legacy[key])
  const restored = m.restorePatch(0, { audioMixFallsTapeB: -9 }, assert.fail)
  assert.equal(restored.audioReturnEchoBypass, 0)
  assert.equal(restored.audioReturnReverbBypass, 1)
  assert.equal(m.restorePatch(0, { routes: { audioMixDrumsTapeA: 4 } }, assert.fail).audioReturnEchoBypass, 1)
  const current = { ...m.preset(0), audioMixDrumsTapeA: -8, routes: { audioMixDroneTapeB: 1 } }
  const patch = m.presetPatch(0, current)
  assert.equal(patch.audioReturnEchoBypass, 0)
  assert.equal(patch.audioReturnReverbBypass, 0)
  assert.deepEqual(m.restorePatch(0, patch, assert.fail), current)
  // The fast Reverse Label score runs the new B reverb through tape.
  const legacyMixes = m.tours.find((tour) => tour.name === 'Reverse Label').cues
  assert.equal(legacyMixes.length, 4)
  let drumSends = 0
  for (const { scene: name } of legacyMixes) {
    const scene = m.preset(m.sceneIndex(name))
    assert.ok(scene.audioMixSynthTapeA > -60, name)
    assert.equal(scene.audioReturnEchoBypass, 1, name)
    assert.equal(scene.audioReturnReverbBypass, 0, name)
    if (scene.audioTapeBHeadBypass < 0.5) {
      assert.ok(scene.audioMixDrumsTapeB > -60, name)
      drumSends++
    }
  }
  assert.equal(drumSends, 1)
})

test('Reset strips and returns keeps every Master insert while resetting channel and return processors', () => {
  const reset = m.soundPrograms.find(program => program.name === 'Reset strips and returns')
  const scene = m.validateSettings({
    ...m.preset(0),
    effectChains: { Master: ['Reverb', 'UNDERTOW'], Falls: ['Reverb'], TapeA: ['Reverb'] },
    audioFxMasterReverbBypass: 1, audioFxMasterTowMix: 17, audioFxMasterTowBypass: 1,
    audioFxFallsReverbBypass: 1, audioFxTapeAReverbBypass: 1, audioMixFallsMute: 1,
  })
  const recalled = m.recallRecipe(reset, scene)
  for (const patch of [reset.patch, recalled]) {
    for (const key of m.insertKeys) {
      if (m.insertOwners.get(key).id === 'Master') assert.ok(!Object.hasOwn(patch, key), key)
      else assert.equal(patch[key], m.insertDefaults[key], key)
    }
  }
  const after = m.validateSettings(m.applyPatch(scene, recalled))
  assert.deepEqual(after.effectChains, { Master: ['Reverb', 'UNDERTOW'] })
  assert.deepEqual(scene.effectChains, { Master: ['Reverb', 'UNDERTOW'], Falls: ['Reverb'], TapeA: ['Reverb'] })
  assert.equal(after.audioFxMasterReverbBypass, 1)
  assert.equal(after.audioFxMasterTowMix, 17)
  assert.equal(after.audioFxMasterTowBypass, 1)
  assert.equal(after.audioFxFallsReverbBypass, 0)
  assert.equal(after.audioFxTapeAReverbBypass, 0)
  assert.equal(after.audioMixFallsMute, 0)
})

test('instant device presets keep routing and volume, sound programs leave processing alone', () => {
  for (const { patch } of m.echoPresets) {
    const bank = patch.audioReturnEchoMode ? m.multitap : m.stereoEcho
    assert.deepEqual(Object.keys(patch).sort(), [...Object.keys(bank.defaults), 'audioReturnEchoMode'].sort())
    const settings = m.validateSettings({ ...m.defaults, audioReturnEchoBypass: 1, ...patch })
    assert.equal(settings.audioReturnEchoBypass, 1)
  }
  for (const { patch } of m.limiterPresets) {
    assert.deepEqual(Object.keys(patch).sort(), Object.keys(m.limiter.defaults).sort())
    m.validateSettings({ ...m.defaults, ...patch })
  }
  for (const { name, patch } of m.soundPrograms) {
    if (name === 'Reset strips and returns') {
      assert.deepEqual(
        Object.fromEntries(Object.entries(patch).filter(([key]) => keys.includes(key))),
        { ...m.resetReturn('TapeA'), ...m.resetReturn('TapeB') },
      )
    } else for (const key of keys) assert.equal(patch[key], undefined, `${name} ${key}`)
  }
  for (const [audioTempo, beats, offset, delay] of [
    [40, 16, 1000, 4], [200, 0, 0, 0.02], [120, 6, 17, 0.392], [96, 4, 0, 0.3125],
  ]) near(m.echoTime({ audioTempo, audioReturnEchoBeats: beats, audioReturnEchoMs: offset }), delay)
})

test('stereo Echo scenes retain their automation, delay and bypass with no multitap fields', () => {
  const saved = { ...m.preset(0), audioReturnEchoMs: 83, audioReturnEchoBeats: 5,
    audioReturnEchoFeedback: 47.6, audioReturnEchoBypass: 1, routes: { audioReturnEchoFeedback: 2 } }
  for (const key of [...m.tapKeys, 'audioReturnEchoMode']) delete saved[key]
  const restored = m.validateSettings(saved)
  assert.equal(restored.audioReturnEchoMode, 0)
  for (const key of [...Object.keys(m.stereoEcho.defaults), 'audioReturnEchoBypass', 'routes'])
    assert.deepEqual(restored[key], saved[key])
  near(m.echoTime(restored), m.echoTime(saved))
})

test('the output guard preserves quiet mixes and leaves room between paired attack samples', () => {
  const curve = m.outputGuardCurve()
  const half = (curve.length - 1) / 2
  assert.ok(m.guardKnee >= .578125)
  for (let i = 0; i <= half; i++) {
    const x = curve[half + i]
    if (i / half <= m.guardKnee) assert.equal(x, i / half)
    if (i) assert.ok(x >= curve[half + i - 1] && x === -curve[half - i])
    assert.ok(x <= .59375)
  }
  // Two adjacent hits with opposite-polarity side lobes. A sample peak
  // check alone misses the largest excursion, halfway between the hits.
  function midpoint(hit) {
    let reconstructed = 0
    for (const [i, x] of hit.entries()) {
      const pos = (1 + x) * half, j = Math.floor(pos)
      const y = curve[j] + (pos - j) * (curve[j + 1] - curve[j])
      const phase = Math.PI * (i - (hit.length - 1) / 2)
      reconstructed += y * Math.sin(phase) / phase
    }
    return Math.abs(reconstructed)
  }
  const pair = midpoint([-.35, .2, -.94, -.94, .2, -.35])
  assert.ok(Math.abs(pair - .93) < .001, String(pair))
  // A longer attack modeled on a doubled, noisy 192 kHz return. Including
  // the surrounding samples catches overshoot missed by the short pair.
  const burst = midpoint([
    -.283, -.825, -.825, -.647, .054, -.741, -.033, -.702,
    -.736, -.008, -.825, .015, -.825, -.115, -.300, -.825,
  ])
  assert.ok(burst > .95 && burst < .99, String(burst))
})

test('linked limiter sees both ears’ peaks 1.5 ms ahead and never passes its ceiling, even at maximum drive', () => {
  const setup = { ...m.limiter.defaults, audioLimiterBypass: 0, audioLimiterGain: 18 }
  for (const rate of [32000, 44100, 48000, 96000]) {
    const ahead = Math.round(rate * m.limiterAhead), n = 1024
    for (const ceiling of [-36, -9, -3.5]) {
      const dsp = m.limiterKernel(rate)
      const l = new Float32Array(n), r = new Float32Array(n)
      const dl = new Float32Array(n), dr = new Float32Array(n)
      l[3] = 0.75
      r[3] = -1.5
      l[28] = -2
      r[28] = 0.125
      let reduction = 0
      for (let i = 0; i < n; i += 128) {
        const part = x => x.subarray(i, i + 128)
        dsp.process({ ...setup, audioLimiterCeiling: ceiling }, part(l), part(r), part(dl), part(dr))
        reduction = Math.max(reduction, dsp.meter.reduction)
      }
      const outL = dl, outR = dr
      const heard = [3, 28].map(i => i + ahead)
      for (const out of [outL, outR]) {
        assert.ok(out.every((x, i) => heard.includes(i) || Math.abs(x) < 1e-6), 'only the two peaks, 1.5 ms late')
        assert.ok(out.every(x => Math.abs(x) <= amp(ceiling) * 1.000001))
      }
      near(outL[heard[1]], -amp(ceiling))
      near(outR[heard[1]], amp(ceiling) / 16)
      near(outL[heard[0]], -outR[heard[0]] / 2)
      assert.ok(reduction > 26 && dsp.meter.input > 14)
    }
  }
})

test('the limiter turns a held bass note down without buzz, at any release', () => {
  const rate = 48000
  for (const hz of [40, 60, 110]) for (const release of [10, 42, 120, 460]) {
    const s = { ...m.limiter.defaults, audioLimiterBypass: 0, audioLimiterGain: 0, audioLimiterRelease: release }
    const dsp = m.limiterKernel(rate)
    const x = Float32Array.from({ length: 2 * rate }, (_, i) => 2 * amp(-9) * Math.sin(2 * Math.PI * hz * i / rate))
    const l = new Float32Array(x.length), r = new Float32Array(x.length)
    for (let i = 0; i < x.length; i += 128) {
      const part = a => a.subarray(i, i + 128)
      dsp.process(s, part(x), part(x), part(l), part(r))
    }
    const out = l.subarray(rate)
    let sine = 0, cosine = 0, power = 0
    for (const [i, y] of out.entries()) {
      sine += y * Math.sin(2 * Math.PI * hz * i / rate) * 2 / rate
      cosine += y * Math.cos(2 * Math.PI * hz * i / rate) * 2 / rate
      power += y * y / rate
    }
    const note = (sine ** 2 + cosine ** 2) / 2
    near(Math.sqrt(2 * note), amp(-9), 0.001)
    // The limiter without lookahead left between 0.6 and 13% here.
    assert.ok(Math.sqrt(Math.max(0, power - note) / note) < 0.001, `${hz} Hz, ${release} ms`)
  }
})

test('release sets recovery, live bypass ramps back to exact unity, silence adds no noise', () => {
  const rate = 48000
  function render(release) {
    const dsp = m.limiterKernel(rate)
    const s = { ...m.limiter.defaults, audioLimiterBypass: 0, audioLimiterGain: 6, audioLimiterRelease: release }
    const l = new Float32Array(rate / 2).fill(0.04), r = new Float32Array(l.length)
    const dl = new Float32Array(l.length), dr = new Float32Array(l.length)
    l[0] = 0.9
    dsp.process(s, l, r, dl, dr)
    const after = dl[rate / 10]
    const previous = dl.at(-1)
    s.audioLimiterBypass = 1
    l[0] = l[1]
    dsp.process(s, l, r, dl, dr)
    near(dl[0], previous, 0.00015)
    assert.equal(dl.at(-1), l.at(-1))
    assert.ok(dr.every(v => !v))
    return after
  }
  assert.ok(render(10) > render(1500) * 2)
})

test('a low limiter ceiling survives a hot EQ, a broken sample and the next quiet cue', () => {
  const limit = amp(-36)
  const settings = { ...m.limiter.defaults, audioLimiterBypass: 0, audioLimiterGain: 18,
    audioLimiterCeiling: -36, audioLimiterRelease: 10 }
  for (const rate of [8000, 32000, 44100, 48000, 96000, 192000]) {
    const ahead = Math.round(m.limiterAhead * rate)
    const dsp = m.limiterKernel(rate)
    // Place the first attack at the very end of a render quantum.
    // The dry wire used to cancel the whole delayed note at these
    // levels. A zero buffer would also satisfy a peak-only test.
    for (const drive of [1e6, 1e12, 3e38]) {
      const l = new Float32Array(Math.ceil(0.35 * rate)), r = new Float32Array(l.length)
      const left = new Float32Array(l.length), right = new Float32Array(l.length)
      l[127] = drive
      r[127] = -drive / 4
      l[159] = NaN
      r[202] = Infinity
      const cue = Math.floor(0.30 * rate)
      r[cue] = 0.001
      for (let i = 0; i < l.length; i += 128) {
        const part = x => x.subarray(i, i + 128)
        dsp.process(settings, part(l), part(r), part(left), part(right))
      }
      assert.ok(left.every(x => Math.abs(x) <= limit + 1e-7))
      assert.ok(right.every(x => Math.abs(x) <= limit + 1e-7))
      near(left[127 + ahead], limit)
      near(right[127 + ahead], -limit / 4)
      near(right[cue + ahead], 0.001 * amp(18))
      assert.ok(Object.values(dsp.meter).every(Number.isFinite))
    }
  }
})

// The target also feeds recording, before the fixed speaker guard. Model
// disconnect(destination) strictly to catch teardown of a missing wire.
function limiterFixture(t, addModule = async () => {}) {
  const original = globalThis.AudioWorkletNode
  const units = [], faults = [], target = {}, wires = new Set()
  const ctx = { currentTime: 4, audioWorklet: { addModule } }
  const input = {
    context: ctx,
    connect(to) { assert.ok(!wires.has(to)); wires.add(to); return to },
    disconnect(to) { assert.ok(wires.delete(to)) },
  }
  t.after(m.onAudioKernelFailure(error => faults.push(error)))
  t.after(() => {
    if (original === undefined) delete globalThis.AudioWorkletNode
    else globalThis.AudioWorkletNode = original
  })
  globalThis.AudioWorkletNode = class {
    constructor(_, name, { processorOptions }) {
      assert.equal(processorOptions.immediate, true, name + ' starts limited on a running clock')
      units.push(this)
    }
    closed = 0
    parameters = { get: () => ({ setValueAtTime() {} }) }
    port = {
      postMessage(type) { assert.equal(type, 'close') },
      close: () => { this.closed++ },
    }
    connect(to) { assert.equal(to, target); return to }
    disconnect() {}
  }
  const stage = m.masterLimiter(input, target)
  t.after(() => stage.close())
  const enable = () => stage.update({ ...m.defaults, audioLimiterBypass: 0 })
  const disable = () => stage.update({ ...m.defaults, audioLimiterBypass: 1 })
  return { stage, enable, disable, wires, target, units, faults, ctx }
}

test('a limiter load failure mutes the enabled path and invalidates the render', async t => {
  let attempts = 0
  const blocked = Error('Unavailable')
  const { ctx, stage, enable, disable, target, wires, faults } =
    limiterFixture(t, async () => { attempts++; throw blocked })
  ctx.startRendering = () => {}
  disable()
  assert.equal(attempts, 0)
  assert.deepEqual([...wires], [target])
  enable()
  assert.equal(wires.size, 0)
  await stage.ready
  assert.equal(stage.meter.state, 'unavailable')
  assert.equal(faults.length, 1)
  assert.equal(faults[0].cause, blocked)
  assert.match(faults[0].message, /Master limiter.*Output muted/)
  assert.throws(() => m.checkAudioRender(ctx), /Master limiter stopped/)
  enable()
  assert.equal(wires.size, 0)
  disable()
  assert.deepEqual([...wires], [target])
  assert.equal(stage.meter, undefined)
  enable()
  assert.equal(wires.size, 0)
  assert.equal(faults.length, 1)
  assert.equal(attempts, 1)
})

for (const fault of ['setup', 'processor', 'control']) {
  test('a limiter ' + fault + ' fault cannot reconnect a direct signal', async t => {
    const { stage, enable, disable, target, wires, units, faults } = limiterFixture(t)
    if (fault === 'setup') {
      globalThis.AudioWorkletNode = class extends globalThis.AudioWorkletNode {
        parameters = { get: () => undefined }
      }
    }
    enable()
    await stage.ready
    const [unit] = units
    if (fault !== 'setup') {
      assert.deepEqual([...wires], [unit])
      if (fault === 'processor') unit.onprocessorerror()
      else {
        unit.parameters.get = () => undefined
        stage.update({ ...m.defaults, audioLimiterBypass: 0, audioLimiterGain: 7 })
      }
    }
    assert.equal(stage.meter.state, 'unavailable')
    assert.equal(unit.onprocessorerror, null)
    assert.equal(unit.port.onmessage, null)
    assert.equal(unit.closed, 1)
    assert.equal(stage.tail, 0)
    assert.equal(faults.length, 1)
    assert.equal(wires.size, 0)
    disable()
    assert.deepEqual([...wires], [target])
    stage.close()
    assert.equal(wires.size, 0)
    assert.equal(unit.closed, 1)
  })
}

test('limiter retirement, bypass and delayed callbacks cannot take over a newer activation', async t => {
  let release
  const install = new Promise(resolve => { release = resolve })
  const { stage, enable, disable, target, wires, units, faults, ctx } = limiterFixture(t, () => install)
  enable()
  const old = stage.ready
  disable()
  assert.deepEqual([...wires], [target])
  enable()
  assert.deepEqual([...wires], [target], 'the music goes on until the limiter is there')
  release()
  await Promise.all([old, stage.ready])
  assert.equal(units.length, 1)
  const [first] = units
  assert.deepEqual([...wires], [first])
  const stale = first.onprocessorerror
  disable()
  assert.deepEqual([...wires], [first])
  assert.equal(stage.tail, m.limiterAhead)
  ctx.currentTime += .2
  disable()
  assert.deepEqual([...wires], [target])
  assert.equal(first.closed, 1)
  enable()
  await stage.ready
  stale()
  assert.deepEqual([...wires], [units[1]])
  assert.equal(stage.meter.state, 'active')
  stage.retire()
  assert.equal(wires.size, 0)
  enable()
  const pending = stage.ready
  stage.close()
  await pending
  assert.equal(units.length, 2)
  assert.equal(faults.length, 0)
  assert.equal(wires.size, 0)
})

test('every strip tone survives links, files and A/B independently of the full EQ', async () => {
  const original=m.preset(0)
  const plain={...original}
  const keys = Object.keys(m.analog.defaults)
  assert.equal(keys.length,(m.mixerBuses.length+3)*6)
  for(const key of keys)delete plain[key]
  const legacy=m.validateSettings(plain)
  let next={...original}
  for(const [i,key] of keys.entries()){
    assert.equal(legacy[key],m.analog.defaults[key])
    assert.ok(m.assignable(key) && m.audioAdvice[key])
    const [,lo,hi]=m.controls[key]
    next[key]=i%2?hi:lo
  }
  next.audioToneDroneModel=1
  next.audioToneDroneLow=4.73
  next.audioToneDroneHz=512
  next={...next,...m.editMapping(next,{key:'audioToneDroneHz',bit:2,amount:.32})}
  const rig=new m.CameraRig(),sim=new m.Simulation()
  const saved=m.sceneJSON(next,rig,sim,0)
  const url=await m.shareURL(saved,'https://example.org/')
  const slot=new m.Crossfader({index:0,settings:next})
  for (const copy of [m.restoreScene(saved,rig,sim).settings,
    m.restoreScene(await m.readShare(new URL(url).hash),rig,sim).settings,
    m.Crossfader.restore(slot.serialize()).slot('A').settings]){
    for(const key of keys) assert.equal(copy[key],next[key],key)
    assert.equal(copy.routes.audioToneDroneHz,2)
    assert.equal(copy.audioMixDroneMidHz,original.audioMixDroneMidHz)
    assert.deepEqual(copy.effectChains,original.effectChains)
  }
  for (const {name,patch} of m.soundPrograms) {
    const reset = name==='Reset strips and returns'
    for (const key of keys)
      assert.equal(patch[key],reset&&m.analog.owners.get(key)!=='Master'?m.analog.defaults[key]:undefined)
  }
  assert.throws(()=>m.validateSettings({...next,audioToneMasterModel:m.analogModels.length}))
})

test('vintage passive banks retain node order and model loaded coils and switched taps', () => {
  const points = id => m.analogBands(id, 6, 3.4, 930, 5)
  const types = id => points(id).map(b => b.type)
  for (const id of m.analogModels) {
    assert.deepEqual(types(id), types('Clean'))
    assert.ok(points(id).every(b => b.q > 0 && b.hz > 0 && Number.isFinite(b.gain)))
  }
  const flat = m.coil('LC', 1000, .1, 600, 0)
  const loaded = m.coil('LC', 1000, .1, 600, -6)
  near(flat.q, 2 * Math.PI * 1000 * .1 / 600)
  near(loaded.q, flat.q / 10 ** (6/40))
  assert.equal(points('Broadcast')[3].hz, 1000)
  assert.equal(points('Broadcast')[3].gain, 4)
  assert.equal(points('Cinema')[3].gain, 3.4)
  assert.ok(points('Program')[1].gain < 0)
  assert.equal(points('Air Coil')[4].hz, 14200)
})

test('landscape effects listen to the world on one source without starting instruments or replacing a chain', () => {
  const programs = m.soundPrograms.filter(item => item.group === 'Landscape effects')
  assert.equal(programs.length, 8)
  const base = {
    ...m.preset(0), routes: {}, routeAmounts: {}, routeRanges: {}, chainLanes: {}, macroMap: [],
    effectChains: { Master: ['Glue', 'Tape'] }, audioLevel: 24, audioTempo: 117,
  }
  const seen = new Set()
  for (const program of programs) {
    const owners = new Set(Object.keys(program.patch).map(k => m.insertOwners.get(k)?.id))
    assert.equal(owners.size, 1, program.name)
    const [id] = owners
    assert.ok(id && !seen.has(id))
    seen.add(id)
    const before = { ...base, effectChains: { ...base.effectChains, [id]: ['EQ', 'Gate'] } }
    const s = { ...before, ...program.resolve(before) }
    assert.ok(program.matches(s), program.name)
    assert.deepEqual(s.effectChains.Master, base.effectChains.Master)
    assert.deepEqual(s.effectChains[id].slice(0, 2), ['EQ', 'Gate'])
    assert.ok(s.effectChains[id].length >= 3)
    assert.equal(new Set(s.effectChains[id]).size, s.effectChains[id].length)
    for (const key of Object.keys(program.patch)) {
      assert.ok(s.effectChains[id].includes(m.insertOwners.get(key).device))
      assert.equal(s[key], program.patch[key])
    }
    assert.equal(s.audioLevel, 24)
    assert.equal(s.audioTempo, 117)
    assert.equal(s.audioSynth, base.audioSynth)
    assert.equal(s.audioBeat, base.audioBeat)
    const quiet = m.modulate(s, 0, { value: 0, lane: () => 0 })
    const full = m.modulate(s, 0, { value: 0, lane: () => 1 })
    assert.equal(Object.keys(s.routes).length, 2)
    for (const [key, mask] of Object.entries(s.routes)) {
      // Same destination and amount, different source travel. Keep
      // the learned connection, but release the stock program name.
      const range = { ...s.routeRanges[key][16], sourceMin: 65, sourceMax: 95 }
      const custom = { ...s, routeRanges: { ...s.routeRanges, [key]: { 16: range } } }
      assert.ok(!program.matches(custom), key)
      assert.equal(({ ...custom, ...program.resolve(custom) }).routeRanges[key][16], range)
      const { min, max } = s.routeRanges[key][16]
      const direction = s.routeAmounts[key][16]
      assert.equal(mask, 16)
      assert.equal(m.insertOwners.get(key).id, id)
      near(quiet[key], direction > 0 ? min : max)
      near(full[key], direction > 0 ? max : min)
      near(quiet[key], s[key])
    }
    assert.equal(program.resolve(s).effectChains, undefined)
    assert.deepEqual(program.resolve(s), {})
    assert.equal(program.matches(m.validateSettings(s)), true)
  }
  assert.deepEqual(base.routes, {})
  assert.deepEqual(base.effectChains, { Master: ['Glue', 'Tape'] })
})

test('landscape programs keep active, parked, linked and manually assigned controls', () => {
  const wind = m.soundPrograms.find(p => p.name === 'Falls · Wind coast')
  const gain = 'audioFxFallsFlightMix', cutoff = 'audioFxFallsFlightCutoff'
  const s = { ...m.preset(0), [gain]: 28, [cutoff]: 5411,
    routes: { [gain]: 17 }, chainLanes: { [gain]: 7, [cutoff]: 14 },
    routeAmounts: { [gain]: { 16: -.2 } }, routeRanges: { [cutoff]: { 16: { min: 410, max: 6700, scale: .3, curve: 2 } } },
  }
  const next = { ...s, ...wind.resolve(s) }
  assert.equal(next[gain], 28)
  assert.equal(next[cutoff], 5411)
  assert.equal(next.routes, s.routes)
  assert.equal(next.chainLanes, s.chainLanes)
  assert.equal(next.routeAmounts, s.routeAmounts)
  assert.equal(next.routeRanges, s.routeRanges)
  assert.ok(!wind.matches(next))
  const source = 'audioFxFallsFlightDrive', end = 'audioFxFallsFlightDepth'
  const linked = { ...s, octopus: { ...s.octopus, source, targets: [{ key: end }] },
    macroMap: [{ targets: [{ key: 'audioFxFallsFlightGrid' }] }] }
  const apply = wind.resolve(linked)
  for (const key of [source, end, 'audioFxFallsFlightGrid']) assert.ok(!Object.hasOwn(apply, key))
})

test('eight landscape effects travel together in a named scene, a link and an A/B slot', async () => {
  const programs = m.soundPrograms.filter(p => p.group === 'Landscape effects')
  let s = { ...m.preset(0), routes: {}, routeAmounts: {}, routeRanges: {}, chainLanes: {}, effectChains: {} }
  for (const program of programs) s = { ...s, ...program.resolve(s) }
  const rig = new m.CameraRig(), sim = new m.Simulation()
  const saved = m.sceneJSON(s, rig, sim, 0)
  const address = await m.shareURL(saved, 'https://example.org/')
  const slots = new m.Crossfader({ index: 0, settings: s })
  for (const copy of [m.restoreScene(saved, rig, sim).settings,
    m.restoreScene(await m.readShare(new URL(address).hash), rig, sim).settings,
    m.Crossfader.restore(slots.serialize()).slot('A').settings]) {
    assert.deepEqual(copy.effectChains, s.effectChains)
    assert.equal(Object.keys(copy.chainLanes).length, 16)
    assert.deepEqual(copy.routeRanges, s.routeRanges)
    for (const item of programs) assert.ok(item.matches(copy), item.name)
  }
})


test('relative room automation keeps the original bank while explicit ranges reach the new rooms', () => {
  for (const key of ['audioRoom', 'audioFxMasterRoom', 'audioFxBirdsRoom']) {
    assert.equal(m.combineRoutes(key, 2, 0, 0, .4, false), 10)
    assert.equal(m.combineRoutes(key, 18, 0, 0, .9, false), 19)
    assert.equal(m.combineRoutes(key, 20, 0, 0, .2, false), 25)
    assert.equal(m.combineRoutes(key, 3, 25, 1, 0, true), 25)
  }
})
