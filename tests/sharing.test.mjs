import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { sanctuary115 } from './fixtures/sanctuary-115.mjs'
import { deflateSync, inflateSync } from 'node:zlib'
import { build } from 'esbuild'
import { fallScene } from './fall-profile.mjs'
import { changedSettings, firstShift } from './release-compat.mjs'
import { savedControls } from './fixtures/scene.mjs'

test('a previous writer keeps every key, including zero and explicit blanks', () => {
  const saved = { flow: 0, choice: undefined, extra: { shown: false } }
  const loaded = { extra: { shown: false }, choice: undefined, flow: 0, added: 1 }
  assert.deepEqual(changedSettings(saved, loaded), [])
  assert.deepEqual(firstShift(Object.keys(saved), Object.keys(loaded)), { index: 0, expected: 'flow', actual: 'extra' })
  assert.equal(firstShift(['a', 'b'], ['a', 'b', 'c']), undefined)
  delete loaded.flow
  assert.deepEqual(changedSettings(saved, loaded), ['flow'])
  assert.deepEqual(changedSettings(saved, Object.assign(Object.create(saved), loaded), () => true), ['flow'])
  delete loaded.choice
  assert.deepEqual(changedSettings(saved, loaded), ['flow', 'choice'])
})

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { adjustLip, lipLayouts, lipName, readLipPlan } from './packages/waterfall-core/src/sim/lip-plan'
      export { smartLipPlan } from './packages/waterfall-core/src/sim/lip-placement'
      export { pasteSize } from './packages/waterfall-core/src/ui/snapshot'
      export { beginCopy } from './packages/waterfall-core/src/ui/clipboard'
      export { looks, preset, presets, controls, defaults } from './packages/waterfall-core/src/sim/settings'
      export { presetPatch, sparsePatch, skipUnused, presetIndex, restorePatch, formerScene, previousTitles, renamedScenes, readTourPatch, validateSettings, restoreScene, sceneJSON } from './packages/waterfall-core/src/sim/config'
      export { presetURL, readShare, readTour, shareURL, tourURL } from './packages/waterfall-core/src/sim/share'
      export { packText, readDocument, tourText } from './packages/waterfall-core/src/sim/shared-document'
      export { cue, saveTour, tourShelf } from './packages/waterfall-core/src/sim/tours'
      export { assignable } from './packages/waterfall-core/src/sim/destinations'
      export { activeFields } from './packages/waterfall-core/src/sim/legacy'
      export { laterDefaults } from './packages/waterfall-core/src/sim/later-settings'
      export { macros } from './packages/waterfall-core/src/sim/macros'
      export { macroPresets } from './packages/waterfall-core/src/sim/macro-presets'
      export { default as formerSettings } from './packages/waterfall-core/src/sim/removed-scenes.json'
      export { Crossfader } from './packages/waterfall-core/src/sim/crossfader'
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
      export { Simulation } from './packages/waterfall-core/src/sim/dynamics'
      export { modulate } from './packages/waterfall-core/src/sim/modulation'
      export { deviceKeys, eqFields, channelIds } from './packages/waterfall-core/src/sim/insert-design'
      export { eqPlan } from './packages/waterfall-core/src/sim/equalizer'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary' },
  bundle: true,
  target: 'es2022',
  write: false,
  platform: 'node',
  format: 'esm',
})
const {
  adjustLip, lipLayouts, lipName, readLipPlan, pasteSize, beginCopy, looks, preset, readTourPatch, validateSettings, readShare, readTour, Crossfader,
  restoreScene, shareURL, presetURL, CameraRig, Simulation, modulate, deviceKeys, eqFields, channelIds, eqPlan,
  smartLipPlan, presetPatch, sparsePatch, skipUnused, presetIndex, restorePatch, activeFields,
  presets, controls, defaults, sceneJSON, tourURL, packText, readDocument, tourText, cue, saveTour, tourShelf, assignable, laterDefaults, formerSettings, formerScene, previousTitles, renamedScenes, macros, macroPresets,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

test('Studio mic response follows the released controls and survives scene links', async () => {
  for (const table of [defaults, controls]) {
    const keys = Object.keys(table)
    const previous = keys.indexOf('audioReturnEchoStereo')
    assert.ok(previous >= 0)
    assert.equal(keys[previous + 1], 'audioFieldRigResponse')
  }
  const legacy = preset(0)
  delete legacy.audioFieldRigResponse
  assert.equal(validateSettings(legacy).audioFieldRigResponse, 0)
  const mix = { ...preset(0), audioFieldRigEnable: 1, audioFieldRigResponse: 1, audioFieldMic1Aim: -35 }
  const text = sceneJSON(mix, new CameraRig(), new Simulation(), 0)
  const hash = new URL(await shareURL(text, 'https://example.org/')).hash
  for (const value of [text, await readShare(hash)]) {
    const saved = restoreScene(value, new CameraRig(), new Simulation()).settings
    assert.equal(saved.audioFieldRigResponse, 1)
    assert.equal(saved.audioFieldMic1Aim, -35)
  }
})

test('sparse camera edits inherit each cliff and still save zero or the global defaults explicitly', () => {
  const keys = ['cliffFracture', 'cliffGrain', 'cliffLichen']
  const surface = s => keys.map(key => s[key])
  const invalid = () => Error('Invalid cliff patch')
  for (const name of ['Torrey Pines Falls', 'Upper Whitewater Falls']) {
    const index = presetIndex(name), original = preset(index)
    assert.notDeepEqual(surface(original), surface(defaults))
    const file = { ...original, bloom: 41 }, patch = presetPatch(index, file)
    for (const key of keys) {
      assert.ok(!Object.hasOwn(patch, key))
      delete file[key]
    }
    assert.deepEqual(surface(validateSettings(file)), surface(defaults))
    for (const old of [restorePatch(index, patch, invalid, name),
      { ...original, ...readTourPatch(patch, name) }]) {
      assert.equal(old.bloom, 41)
      assert.deepEqual(surface(old), surface(original))
    }
    for (const edited of [original, { ...original, cliffFracture: 0, cliffGrain: 0, cliffLichen: 0 },
      { ...original, ...Object.fromEntries(keys.map(key => [key, defaults[key]])) }]) {
      const saved = presetPatch(index, edited)
      const restored = restorePatch(index, saved, invalid, name)
      assert.deepEqual(surface(restored), surface(edited))
      assert.deepEqual(surface({ ...original, ...readTourPatch(saved, name) }), surface(edited))
    }
  }
})

test('old wildlife edits keep both voices in place and a new save can separate them again', () => {
  const name = 'Havasu Falls', index = presetIndex(name)
  const original = preset(index), invalid = () => Error('Invalid wildlife patch')
  const colony = s => [s.audioCricketDistance, s.audioCricketSeed]
  const perches = s => [s.audioNatureDistance, s.audioNatureSeed]
  assert.deepEqual(perches(original), [51, 304])
  const birds = { audioNatureDistance: 0, audioNatureSeed: 9999 }
  for (const edits of [{}, birds, { audioNatureSeed: 1 }, { audioNatureDistance: 100 }]) {
    const patch = { $mix: 1, ...edits }, file = { ...original, ...edits }
    delete file.audioCricketDistance
    delete file.audioCricketSeed
    const restored = restorePatch(index, patch, invalid, name)
    for (const settings of [restored, { ...original, ...readTourPatch(patch, name) }, validateSettings(file)]) {
      assert.deepEqual(colony(settings), perches(file))
      assert.deepEqual(perches(settings), perches(file))
    }
    const again = presetPatch(index, restored)
    assert.ok(!Object.hasOwn(again, 'audioCricketDistance') && !Object.hasOwn(again, 'audioCricketSeed'))
    assert.deepEqual(colony(restorePatch(index, again, invalid, name)), perches(file))
  }

  for (const edits of [birds, { ...birds, audioCricketDistance: 22, audioCricketSeed: 271 },
    { audioCricketDistance: 0, audioCricketSeed: 1 }, { audioNatureSeed: 574, audioCricketDistance: 65 }]) {
    const live = { ...original, ...edits }
    const patch = presetPatch(index, live)
    assert.deepEqual(sparsePatch(index, edits), patch)
    const file = JSON.parse(JSON.stringify({ settings: live }, skipUnused)).settings
    for (const settings of [restorePatch(index, patch, invalid, name),
      { ...original, ...readTourPatch(patch, name) }, validateSettings(file)]) {
      assert.deepEqual(colony(settings), colony(live))
      assert.deepEqual(perches(settings), perches(live))
    }
  }
})

test('custom lip layouts survive scene and link round trips while old scenes keep an open lip', async () => {
  const original = preset(0)
  const legacy = { ...original }
  for (const key of ['lipPlan', 'lipFoam', 'lipRocks']) delete legacy[key]
  const restored = validateSettings(legacy)
  assert.equal(restored.lipPlan, '')
  assert.equal(restored.lipRocks, 0)
  assert.equal(restored.lipFoam, 100)
  const moved = adjustLip(lipLayouts['Split chute'], 2, { across: 61, back: 95, width: 71, yaw: 317, height: 97 })
  const lipPlan = adjustLip(readLipPlan(moved), 5, { height: 0 })
  assert.equal(lipName(lipPlan), 'Custom')
  const settings = { ...original, lipPlan, lipFoam: 47, lipRocks: 85 }
  const text = sceneJSON(settings, new CameraRig(), new Simulation(), 0)
  const hash = new URL(await shareURL(text, 'https://example.org/')).hash
  for (const value of [text, await readShare(hash)]) {
    const saved = restoreScene(value, new CameraRig(), new Simulation()).settings
    for (const key of ['lipPlan', 'lipFoam', 'lipRocks', 'rocks']) assert.equal(saved[key], settings[key])
    const rocks = readLipPlan(saved.lipPlan)
    assert.deepEqual(rocks[2], { across: 61, back: 95, width: 71, yaw: 317, height: 97 })
    assert.equal(rocks[5].height, 0)
  }
  assert.throws(() => validateSettings({ ...original, lipPlan: 'broken' }))
})

test('Smart placement saves editable positions even when the channel changes before sharing', async () => {
  const channel = { ...preset(0), riverEnabled: true, lip: 1, lipRocks: 92 }
  const lipPlan = smartLipPlan(channel)
  const changed = { ...channel, lip: 1.5, lipPlan }
  assert.notEqual(smartLipPlan(changed), lipPlan)
  const text = sceneJSON(changed, new CameraRig(), new Simulation(), 0)
  const hash = new URL(await shareURL(text, 'https://example.org/')).hash
  for (const value of [text, await readShare(hash)]) {
    const saved = restoreScene(value, new CameraRig(), new Simulation()).settings
    assert.equal(saved.lipPlan, lipPlan)
    assert.equal(saved.lip, 1.5)
    assert.ok(adjustLip(readLipPlan(saved.lipPlan), 0, { height: 75 }))
  }
})

// Reconstruct the historical wire formats from a fixed, sparse v1 file.
// No current serializer or generated settings table supplies the input.
const wire = (kind, data) => '#' + kind + '=1.' + deflateSync(JSON.stringify(data)).toString('base64url')

test('Bass Fissure keeps its pulse and preserves the original mix in edited links and tour stops', async () => {
  const name = 'Bass Fissure', index = presetIndex(name)
  const fresh = preset(index)
  const before = {
    audioGrains: 39, audioGrainSize: 56, audioDensity: 23, audioReverse: 79, audioResonance: 71,
    audioEmbers: 54, audioFireRate: 1.45, audioSynthTone: 1320, audioSynthSweep: 91,
    audioSynthFM: 26, audioSynthPeak: 7.8, audioRing2Level: 75, audioRing3Level: 57,
  }
  assert.deepEqual([fresh.audioTempo, fresh.audioRoot, fresh.audioSynthTune], [144, 98, -12])
  assert.ok(fresh.audioGrains <= 12 && fresh.audioGrainSize >= 200 && fresh.audioDensity <= 10)
  const fields = s => Object.fromEntries(Object.keys(before).map(k => [k, s[k]]))
  const invalid = () => Error('Invalid Bass Fissure edit')
  const patch = { $mix: 1, audioEmbers: 0, bloom: 11 }
  const { camera } = JSON.parse(sceneJSON(fresh, new CameraRig(), new Simulation(), index))
  const saved = JSON.parse(await readShare(wire('scene', [name, patch, camera, 0, 0, 0, false])))
  for (const restored of [saved.settings, restorePatch(index, patch, invalid, name),
    { ...fresh, ...readTourPatch(patch, name) }]) {
    assert.deepEqual(fields(restored), { ...before, audioEmbers: 0 })
    assert.equal(restored.bloom, 11)
  }
  const edited = { ...fresh, audioGrains: 7 }
  const written = presetPatch(index, edited)
  assert.deepEqual(fields(restorePatch(index, written, invalid, name)), fields(edited))
  assert.deepEqual(fields({ ...fresh, ...readTourPatch(written, name) }), fields(edited))
})

test('Retired Bitcrusher filter slots remain readable in old links and tours', async () => {
  const { preset: name, camera } = JSON.parse(await readShare('#p=lgc8c5'))
  const old = {}
  for (const prefix of ['audio', ...channelIds.map(id => 'audioFx' + id)]) {
    for (const field of ['Filter', 'Position', 'Cutoff', 'Resonance']) {
      const key = prefix + 'Converter' + field
      assert.ok(key in controls)
      old[key] = field === 'Cutoff' ? 1250 : 1
    }
  }
  const arm = { low: 2, high: 12, home: 6, at: 50, curve: 1 }
  const patch = {
    ...old, audioConverterBits: 6, audioFxTapeAConverterRate: 9000,
    routes: { audioFxFallsConverterFilter: 2, audioConverterBits: 1 },
    routeAmounts: { audioConverterCutoff: { 1: .2 } },
    octopus: { source: 'audioConverterRate', targets: [
      { ...arm, low: 100, high: 4000, home: 1250, key: 'audioFxFallsConverterCutoff' }, { ...arm, key: 'audioConverterBits' },
    ] },
  }
  const linked = JSON.parse(await readShare(wire('scene', [name, patch, camera, 0, 0, 0, false])))
  for (const s of [linked.settings, readTourPatch({ ...patch, $mix: 1 }), validateSettings({ ...preset(0), ...patch })]) {
    assert.equal(s.audioConverterBits, 6)
    assert.equal(s.audioFxTapeAConverterRate, 9000)
    for (const key in old) assert.equal(s[key], old[key], key)
    assert.deepEqual(s.routes, patch.routes)
    assert.deepEqual(s.routeAmounts, patch.routeAmounts)
    assert.deepEqual(s.octopus, patch.octopus)
  }
  assert.equal(validateSettings({ ...preset(0), octopus: { ...patch.octopus, source: 'audioConverterFilter' } }).octopus.source, 'audioConverterFilter')
  assert.throws(() => readTourPatch({ $mix: 1, audioFxTypoConverterFilter: 2 }))
})

test('pre-insert file, link, A/B and tour keep the old mix and automate the same EQ bands', async () => {
  const file = await readFile('tests/fixtures/mix-v1.json', 'utf8')
  const { preset: name, settings, camera } = JSON.parse(file)
  const patch = Object.fromEntries(Object.entries(settings).filter(([key]) =>
    key.startsWith('audio') || ['routes', 'routeAmounts', 'chainLanes'].includes(key)))
  const tuple = [name, patch, camera, 7, 6, 12, true]
  const mix = {
    a: { preset: name, patch }, b: { preset: name, patch: { audioMixFallsBass: -11.5 } },
    position: 0.25, swapped: false, mode: 'Soft morph', shape: {}, seconds: 4, loop: false,
  }
  const linked = await readShare(wire('scene', tuple))
  const paired = await readShare(wire('scene', [...tuple, mix]))
  const tour = await readTour(wire('tour', {
    name: 'Older mix', loop: true, cues: [{ scene: name, hold: 8, mode: 'Cut', in: 1, out: 1, patch }],
  }))
  function check(s) {
    for (const [key, value] of Object.entries(patch)) assert.deepEqual(s[key], value, key)
    for (const voice of ['Steel', 'Didgeridoo', 'Spirit', 'Tekher', 'Rainmaker', 'Sankyoku', 'PanFord'])
      assert.equal(s['audio' + voice], 0, voice)
    for (const id of channelIds) {
      assert.equal(s['audioFx' + id + 'GlueMix'], 0, id)
      if (id !== 'TapeA' && id !== 'TapeB') assert.equal(s['audioFx' + id + 'TapeBypass'], 1, id)
    }
    const plan = (id) => eqPlan('audio', Object.fromEntries(eqFields.map(k => [k, s[deviceKeys(id)[k]]])))
    const falls = plan('Falls')
    assert.equal(falls.wet, 1)
    assert.equal(falls.mode, 0)
    assert.deepEqual(falls.lanes[0].filters.map(({ type, hz, gain }) => [type, hz, gain]), [
      ['lowshelf', 170, 4.5], ['peaking', 1147, -7.5], ['highshelf', 6200, 2.25],
    ])
    assert.equal(falls.lanes[0].filters[1].q, 1.25)
    assert.equal(plan('Field').wet, 0)
    assert.equal(plan('TapeB').lanes[0].filters[0].gain, 8)
    // A half-strength key on lane 2 moves bass by -40% × 0.5 × 36 dB.
    const frame = modulate(s, 0, { value: 0, lane: (id) => id === 2 ? 0.5 : 0 })
    assert.ok(Math.abs(frame.audioMixFallsBass + 2.7) < 1e-6)
  }
  const saved = new URL(await shareURL(file, 'https://example.org/')).hash
  for (const json of [file, linked, paired, await readShare(saved)]) {
    const rig = new CameraRig(), sim = new Simulation()
    check(restoreScene(json, rig, sim).settings)
    assert.deepEqual(rig.target.toArray(), [1, 2, -1])
    assert.deepEqual([sim.time, sim.signalTime, sim.riverTravel, sim.paused], [7, 6, 12, true])
  }
  check(tour.cues[0].settings)
  const restored = Crossfader.restore(JSON.parse(paired).crossfader)
  check(restored.slot('A').settings)
  assert.equal(restored.slot('B').settings.audioMixFallsBass, -11.5)
})

test('invalid insert settings fail in every compressed patch, including an inactive B slot', async () => {
  const name = 'Hidden Sanctuary'
  const { camera } = JSON.parse(await readFile('tests/fixtures/mix-v1.json', 'utf8'))
  const tuple = [name, {}, camera, 0, 0, 0, false]
  for (const patch of [
    { audioFxFallsGlueSource: 1.25 }, { audioFxTapeAGlueMix: 100.5 },
    { audioFxUnknownEqCGain: 4 }, { routes: { audioFxBirdsGlueMix: 32 } },
  ]) {
    await assert.rejects(readShare(wire('scene', [name, patch, ...tuple.slice(2)])))
    const mix = {
      a: { preset: name, patch: {} }, b: { preset: name, patch },
      position: 0, swapped: false, mode: 'Soft morph', shape: {}, seconds: 4, loop: false,
    }
    await assert.rejects(readShare(wire('scene', [...tuple, mix])))
    await assert.rejects(readTour(wire('tour', {
      name: 'Broken mix', loop: true, cues: [{ scene: name, hold: 8, mode: 'Cut', in: 1, out: 1, patch }],
    })))
  }
})

test('chat copies keep small images pixel exact and bound widescreen, square and portrait images', () => {
  for (const [w, h] of [
    [1, 1],
    [640, 480],
    [1920, 1080],
    [1080, 1920],
    [924, 453],
  ])
    assert.deepEqual(pasteSize(w, h), { width: w, height: h })
  for (const [w, h] of [
    [3840, 2160],
    [2160, 3840],
    [16384, 16384],
    [15360, 8640],
    [15360, 10],
    [150, 14300],
    [3440, 1440],
  ]) {
    const { width, height } = pasteSize(w, h)
    assert.ok(width > 0 && height > 0 && width <= 4096 && height <= 4096)
    assert.ok(width * height <= 1920 * 1080)
    assert.ok(Math.abs(width * h - height * w) <= Math.max(w, h))
  }
})
test('the most recent copy gesture cancels a link still being compressed', () => {
  const link = beginCopy()
  assert.equal(link(), true)
  const png = beginCopy()
  assert.equal(link(), false)
  assert.equal(png(), true)
})
test('retired paint modes migrate in files, routed controls, compact links and A/B snapshots', async () => {
  assert.equal(looks.filter((look) => look === 'Anime').length, 1)
  assert.ok(looks.includes('80s cartoon'))
  const previous = ['Anime cel', 'Modern anime']
  for (const look of previous) {
    assert.ok(!looks.includes(look))
    const next = validateSettings({
      ...preset(0),
      look,
      celHue: 87,
      routes: { celHue: 1, flow: 2 },
      routeAmounts: { celHue: { 1: 0.4 } },
      routeRanges: { celHue: { 1: { min: 0, max: 80, scale: 80, curve: 1 } } },
    })
    assert.ok(looks.includes(next.look))
    assert.equal(next.look, 'Anime')
    assert.equal(next.celEra, look === previous[0] ? 0 : 100)
    assert.equal(next.celHue, 87)
    assert.deepEqual(next.routes, { celHue: 1, flow: 2 })
    assert.equal(next.routeAmounts.celHue[1], 0.4)
    assert.equal(next.routeRanges.celHue[1].max, 80)
  }
  assert.throws(() => validateSettings({ ...preset(0), look: 'Missing' }))
  assert.throws(() => validateSettings({ ...preset(0), routes: { celBogus: 1 } }))
  const sample = JSON.parse(await readShare('#p=lgc8c5'))
  const patch = { look: previous[0], celHue: 142, grain: 4 }
  const make = (p) => wire('scene', [sample.preset, p, sample.camera, 0, 0, 0, false])
  const migrated = JSON.parse(await readShare(make(patch)))
  assert.equal(migrated.settings.look, 'Anime')
  assert.equal(migrated.settings.grain, 4)
  await assert.rejects(readShare(make({ celBogus: 1 })))
  assert.equal((await readTour('#t=3yus5b')).name, 'Light in Transit')
  const slot = { preset: sample.preset, patch }
  const mix = Crossfader.restore({
    a: slot,
    b: slot,
    position: 0.5,
    swapped: false,
    mode: 'Soft morph',
    shape: {},
    seconds: 4,
    loop: false,
  })
  assert.equal(mix.slot('B').settings.look, 'Anime')
})

test('300% Electronica keeps old scene and tour bookmarks and named custom cues', async () => {
  const current = '300% Electronica'
  const old = '100% Electronica'
  const scene = JSON.parse(await readShare('#p=77307a'))
  assert.equal(scene.preset, current)
  assert.deepEqual(scene, JSON.parse(await readShare('#p=z3asz8')))
  const tour = await readTour('#t=77307a')
  assert.equal(tour.name, current)
  assert.equal(tour.cues[0].scene, current)
  assert.deepEqual(tour, await readTour('#t=z3asz8'))
  const saved = await readTour(wire('tour', {
    name: 'Local test', loop: false, cues: [{ scene: old, hold: 6, mode: 'Cut', in: 0, out: 0 }],
  }))
  assert.equal(saved.cues[0].scene, current)
  assert.equal(saved.name, 'Local test')
})

test('fall review finds the original Fault Line camera and lava after the gallery changes', () => {
  const model = { presetIndex, formerScene, preset, restorePatch }
  const fault = fallScene(model, 'Fault Line')
  assert.equal(presets[fault.index].name, 'Caldera')
  assert.equal(fault.title, 'Fault Line')
  assert.equal(fault.settings.liquid, 'Magma')
  assert.equal(fault.settings.pattern, 'Origami')
  for (const key of ['frameX', 'frameY', 'frameZ', 'frameYaw', 'framePitch', 'frameRadius'])
    assert.equal(fault.settings[key], formerSettings['Fault Line'][key], key)
  assert.deepEqual(fallScene(model, 'Hidden Sanctuary').settings, preset(presetIndex('Hidden Sanctuary')))
  assert.throws(() => fallScene(model, 'Unknown fall'), /Unknown fall scene/)
})

test('links and saved tours with a scene that was taken out open the one that took its place', async () => {
  const gone = [
    ['A Wizard’s Palace', '1g421vt', 'The Ibis Gate'],
    ['The Missing Astronomer', 'jch3mc', 'The Fourteenth Mark'],
    ['Winter Orrery', 'xtq3c9', 'Ice Cathedral'],
    ['The Bronze Meridian', '1j2p5bf', 'The Fourteenth Mark'],
    ['The Orchard Is Weightless', 'e86c46', 'Catchment'],
    ['Two Bodies, One Shadow', 'ul9tef', 'Nickel Orchard'],
    ['A Ribbon with One Side', 'g2t6df', 'Nickel Orchard'],
    ['Rain Made of Mirrors', 'di1xsl', 'Catchment'],
    ['Spare Parts for the Sun', '12qdcs0', 'Twelve Places at Midnight'],
    ['Static in the Fruit Bowl', 'u1tii5', 'Twelve Places at Midnight'],
    ['Capacitor Beach', '1u5qac8', 'Radio at the Narrows'],
    ['Pocket Archipelago', 'h4aoae', 'Two Signals West'],
    ['Runout Groove', 'utwzy4', 'Black on Chrome'],
    ['Salt on the Needle', '1v92or8', 'Black on Chrome'],
    ['The Mirror Gives Way', '1mwwbny', 'Motor Oil Mirage'],
    ['The Last Chord', '161t57q', 'Dial-Up Paradise'],
    ['Inside the Petal', '18cn33i', 'The Apricot Sea'],
    ['Amber Lens', 'vkkcm4', 'The Singing Spine'],
    ['The Brine Organ', '1w09kx3', 'Weld Light'],
    ['Salvage Weather', '1i90reu', 'The Last Dry Dock'],
    ['Mind Your Head on the Hatch', '1l7oj96', 'Check the Loop for Leaks'],
    ['Soft Circuit', '1sqmbe6', 'The Night Crew'],
    ['Neon Mycelium', 'e6ghhg', 'The Lacquer Garden'],
    ['Sunken Keep', '1u6papi', 'Temple of Tides'],
    ['White Ribbon', '1swxcva', 'Porcelain Thread'],
    ['Saddle of Stars', 'bk0n8i', 'Beat Frequency'],
    ['Alien Spring', '1evkqip', 'Motor Oil Mirage'],
    ['The Gorge Breathes', '15np2nm', 'Helical Spring'],
    ['Lissajous Falls', '1bz3by2', 'Mooncap Grotto'],
    ['Nix • Methane Sea', 'tkco3x', 'Saffron Moon'],
    ['Chain Reaction', 'ahnj2t', 'Storm Organ'],
    ['Neon Negative', 'rz2q3c', 'Missing Macaws'],
    ['Scarlet Flyway', 'wae6pb', 'Macaw Crossing'],
    ['Night Watch', '12xja42', 'A Fire in the Snow'],
    ['Silver Nitrate', '1rmdzrx', 'The Red Comes Back'],
    ['Thundersnow', '4y5cau', 'Hailstone'],
    ['Three Against Two', '1btef1y', 'The Mercurial Well'],
    ['Fault Line', 'rsxzgf', 'Caldera'],
    ['The Pale Choir', '95246r', 'Ice Cathedral'],
    ['Harvest of Cinders', 'lflff5', 'Blood Moon'],
    ['Jade Cathedral', '1clsrx3', 'Through the Ferns'],
    ['Last Flight Out', 'a1qsth', 'Scarlet in Profile'],
    ['Ruby Narrows', '16hotll', 'Cherry Rush'],
    ['Furnace of Stars', '1jl90nh', 'Obsidian Forge'],
    ['Lotus Engine', '180r2xq', 'Liquid Mandala'],
    ['Palette Thief', '1rp6uh4', 'Mode 13h'],
    ['Bad Registration', '1w1eta1', 'Postcard, Second Printing'],
    ['Four Shades of Moss', '1naodr4', 'Low Battery, High Water'],
    ['Lantern Hollow', '10ej55y', 'Moth Light'],
    ['Last Light', '2iin7p', 'Golden Hour'],
    ['Amber Thread', '1gb7sb4', 'Heather Honey'],
    ['Lunar Tide', '1shf3tl', 'Lunar Falls'],
    ['Mercury Loop', 'r7tqns', 'Black on Chrome'],
    ['Event Horizon', '1q1rxg0', 'The Red Sacrament'],
    ['Quiet Current', '1jn0ju', 'Firefly Garden'],
    ['Wind Through Reeds', '1j1o20z', 'Silver Meadow'],
    ['Rain in Stillness', 'nx3esz', 'Bamboo Downpour'],
    ['π = 4', '1e7obv0', 'Liquid Mandala'],
    ['Negative Time', '1vv827b', 'Gravity Rose'],
    ['Strange Attractor', 'b5kkqj', 'Helical Spring'],
    ['Hot Springs', 't36ela', 'Yellowstone · Sky Vent'],
    ['Thunderhead', '1moruxr', 'Storm Organ'],
    ['River Glass', 'jj999l', 'Havasu Falls'],
    ['The Ninth Bath', 'cxmjq6', 'Autumn Takes the Floor'],
    ['Black Transit', 'gbtav7', 'Caldera'],
    ['Terminal Velocity', '1aexw38', 'The Sysop Breaks In'],
    ['Bonus Lagoon', 'uonaxg', 'Macaw Crossing'],
    ['Kiln Run', '1wjq46', 'Bass Fissure'],
    ['Under the Ice Shelf', '17wqvvt', 'The Melt Line'],
    ['Sandstone Oasis', '18m1fz9', 'Palm Spring'],
    ['Camp at Blue Hour', '1yq8lif', 'Ember Grotto'],
    ['Time Is a River', '1fyrpz5', 'Before the Plunge'],
    ['Three Lanterns', 'sdaua8', 'Ice Cathedral'],
    ['Florida Electric', '4kotyt', 'Jade Monsoon'],
    ['Single Thread', '1rqmpcz', 'Please Do Not Pull the Thread'],
    ['Three Measures of Chalk', 'i47isi', 'Mosquito Falls'],
    ['Red at a Distance', 'xsl3ex', 'Uranus · Sideways Light'],
    ['Unbroken Silver', '19h7dw4', 'Silver Before Breakfast'],
    ['Blue by Degrees', 'c20sz3', 'Ice Cathedral'],
    ['A Green Interval', 'b2rf4w', 'The Emerald Window'],
    ['Amber in the Bell Jar', '1mcxzo0', 'Worth Its Weight'],
    ['Burning through the Glass', 'r09ogu', 'Keeper of the Coals'],
    ['Ultraviolet Orchard', '17yig2d', 'Last Call at the Spillway'],
    ['Runway beneath the Tide', 'ta394j', 'Each Skip a Lantern'],
    ['Executive Aquarium', 't0q56s', 'The Gilded Shoal'],
    ['The Diner at Light Speed', '1fztvq2', 'Butter Beyond Orion'],
    ['Ninety-Nine Open Windows', 'z5xhhu', 'Breakfast at 3 AM'],
    ['Last Screen before Sleep', '1fmtoql', 'Rose Plotter'],
    ['The Threadbare Sky', '1o5y1c1', 'Autumn Takes the Floor'],
    ['The Bell of Rime', 'a9fk2h', 'Neptune · Eye of the Wind'],
    ['The Mourning Mantle', 'x86klk', 'Moth Light'],
    ['The Pale Flood', 'j5r04g', 'The Blue Inheritance'],
    ['Rain at the Narrows', 'xato77', 'Off Air at Dawn'],
    ['Ice in the Blue Hour', 'ouck1i', 'The Melt Line'],
    ['Cold Flow', '1kt03v1', 'Clear Over the Lip'],
    ['Heather Under Glass', '4077ro', 'Heather Honey'],
    ['The Last Molasses', 'jf9xh9', 'Blackstrap Nocturne'],
    ['A Bow by Moonlight', 'wdon6q', 'Moon Crossing the Spray'],
  ]
  const saved = await readTour(wire('tour', {
    name: 'Local test', loop: false, cues: gone.map(([scene]) => ({ scene, hold: 6, mode: 'Cut', in: 0, out: 0 })),
  }))
  for (const [i, [old, code, instead]] of gone.entries()) {
    assert.ok(presets.every(({ name }) => name !== old), old)
    assert.ok(presets.some(({ name }) => name === instead), instead)
    assert.equal(JSON.parse(await readShare('#p=' + code)).preset, instead, old)
    assert.equal(saved.cues[i].scene, instead, old)
  }
  assert.deepEqual(gone.map(([name]) => name).sort(), Object.keys(formerSettings).sort())
  // Its ratings were for its own picture, so no other scene gets them.
  assert.ok(gone.every(([old]) => previousTitles.has(old) && !renamedScenes.has(old)))
})

test('edited machine scenes drop the retired parts and keep the water, lights and live routes', async () => {
  const { camera } = JSON.parse(sceneJSON(preset(0), new CameraRig(), new Simulation(), 0))
  const patch = {
    $mix: 1, flow: 7.25, machineLightHue: 124, machineRobot: 3, machineRobotZ: 5,
    machineIris: 4, machineArmor: 18, machineScale: 1.2, machinePods: 5,
    routes: { machineRobot: 1, flow: 2 }, chainLanes: { machineIris: 1 },
    routeAmounts: { machinePods: { 1: .75 } },
  }
  for (const old of ['Amber Lens', 'The Brine Organ', 'Salvage Weather', 'Mind Your Head on the Hatch']) {
    const linked = JSON.parse(await readShare(wire('scene', [old, patch, camera, 0, 0, 0, false])))
    assert.equal(linked.preset, previousTitles.get(old))
    const cue = { scene: old, hold: 5, mode: 'Cut', in: 0, out: 0, patch }
    const tour = await readTour(wire('tour', { name: 'Local test', loop: false, cues: [cue] }))
    const full = validateSettings({ ...defaults, ...formerSettings[old], ...patch })
    if (old !== 'Salvage Weather') {
      const light = macros(full).find(({ label }) => label === 'Breathing light')
      assert.deepEqual(light.targets.filter(t => !t.key.startsWith('audio')).map(t => t.key), ['machinePulse', 'machineCycle'])
    }
    for (const saved of [linked.settings, tour.cues[0].settings, full]) {
      assert.doesNotMatch(JSON.stringify(saved), /machine(Robot|Iris|Armor|Scale|Pods)/)
      assert.equal(saved.flow, 7.25)
      assert.equal(saved.machineLightHue, 124)
      assert.equal(saved.frameRadius, formerSettings[old].frameRadius ?? defaults.frameRadius)
      assert.deepEqual(saved.routes, { flow: 2 })
    }
  }
})

test('old observatory saves drop the prop and its routes without losing edits or live targets', async () => {
  assert.equal((await readTour('#t=1g421vt')).name, 'The Sunken Meridian')
  const old = 'The Missing Astronomer'
  const target = key => ({ key, low: 0, high: 2, home: 1, at: 50, curve: 1 })
  const patch = {
    $mix: 1, flow: 8.25, palaceLight: 2,
    wizardHat: 2.49, wizardHatX: .11, wizardHatZ: 3.32, wizardHatYaw: -12,
    wizardHatDrift: .16, wizardHatHue: 238, wizardHatGem: .49,
    routes: { wizardHatDrift: 1, flow: 2 }, chainLanes: { wizardHatGem: 1 },
    routeRanges: { wizardHatYaw: { 1: { min: -10, max: 10, scale: 20, curve: 1 } } },
    routeAmounts: { wizardHatDrift: { 1: .5 } },
    macroMap: Array.from({ length: 8 }, (_, i) => ({
      label: 'Slot ' + i, targets: i ? [] : [target('wizardHat'), target('flow')],
    })),
  }
  const { camera } = JSON.parse(sceneJSON(preset(0), new CameraRig(), new Simulation(), 0))
  const linked = JSON.parse(await readShare(wire('scene', [old, patch, camera, 0, 0, 0, false])))
  assert.equal(linked.preset, 'The Fourteenth Mark')
  const stop = { scene: old, hold: 6, mode: 'Cut', in: 0, out: 0, patch }
  const tour = readDocument(JSON.stringify({ name: 'Local test', loop: false, format: 2, shots: [stop] })).tours[0]
  for (const settings of [linked.settings, tour.cues[0].settings, validateSettings({ ...defaults, ...formerSettings[old], ...patch })]) {
    assert.doesNotMatch(JSON.stringify(settings), /wizardHat/)
    assert.equal(settings.flow, 8.25)
    assert.equal(settings.palaceLight, 2)
    assert.equal(settings.frameRadius, 8.4)
    assert.deepEqual(settings.routes, { flow: 2 })
    assert.deepEqual(settings.macroMap[0].targets, [target('flow')])
  }
  await assert.rejects(readShare(wire('scene', [old, { ...patch, wizardHatTypo: 1 }, camera, 0, 0, 0, false])))
})

test('a title from before leads straight to a scene, and one that was taken out kept its settings', () => {
  for (const [old, now] of previousTitles) {
    assert.ok(!presets.some(({ name }) => name === old), old)
    assert.ok(presets.some(({ name }) => name === now), `${old} leads to ${now}`)
    assert.ok(renamedScenes.has(old) || formerSettings[old], old)
  }
})

// Some scenes were revised before leaving the browser. A 1.14 link
// included the changes, but a much older edit could leave them all out.
const revised = {
  'Executive Aquarium': { was: { impactMist: 22, fillY: 2 }, edit: { fillY: 3 }, dial: 'Air pump' },
  'Lunar Tide': { was: { reach: 1, fallGather: 0 }, edit: { reach: .93 }, dial: 'Moonrise' },
  'Event Horizon': { was: { reach: 1 }, edit: { fallGather: 35 }, dial: 'Fold space' },
  'River Glass': {
    was: { bloomReach: 0, sunRelief: 0, contactShade: 0, localContrast: 0 },
    edit: { contactShade: 20 }, dial: 'Still pool',
  },
  'Bonus Lagoon': { was: { sun: 8 }, edit: { sun: 19 }, dial: 'Snap to grid' },
  'Camp at Blue Hour': {
    was: { frameYaw: 18.4, frameX: -1.39, lensMm: 27, backdrop: 'Violet dusk', skyPower: .48 },
    edit: { frameX: -1.8 }, dial: 'Stoke',
  },
}

// Until 1.13 the banks continued around every pool and the room cleared
// only its own floor. These are the values a historical patch omitted.
const fitted = { hallCut: 1, resortReplace: 0 }

// In older saves both voices used the same two values. Check the original
// sound even if today’s scene or its replacement has different wildlife.
function formerWildlife(settings) {
  return { ...settings, audioCricketDistance: settings.audioNatureDistance, audioCricketSeed: settings.audioNatureSeed }
}

test('an edited copy of a scene that was taken out looks as it did', async () => {
  const { camera } = JSON.parse(sceneJSON(preset(0), new CameraRig(), new Simulation(), 0))
  for (const [old, former] of Object.entries(formerSettings)) {
    const patch = { $mix: 1, flow: 7.25 }, was = validateSettings(formerWildlife({ ...defaults, ...fitted, ...former, ...revised[old]?.was, flow: 7.25 }))
    const side = { preset: old, patch }
    const mix = { a: side, b: side, position: 0, swapped: false, mode: 'Soft morph', shape: {}, seconds: 4, loop: false }
    const linked = JSON.parse(await readShare(wire('scene', [old, patch, camera, 0, 0, 0, true, mix])))
    assert.deepEqual(validateSettings(linked.settings), was, old)
    assert.deepEqual(Crossfader.restore(linked.crossfader).slot('B').settings, was, old)
    const stop = { scene: old, hold: 6, mode: 'Cut', in: 0, out: 0, patch }
    const tour = await readTour(wire('tour', { name: 'Local test', loop: false, cues: [stop] }))
    assert.deepEqual(tour.cues[0].settings, was, old)
    const { tours: [stored] } = readDocument(JSON.stringify({ name: 'Local test', loop: false, format: 2, shots: [stop] }))
    assert.deepEqual(stored.cues[0].settings, was, old)
  }
  // It keeps its macros too, by the names people know, and what their panel wears.
  const dial = { ...defaults, ...formerSettings['The Bronze Meridian'] }
  assert.deepEqual(macros(dial).slice(0, 3).map(({ label }) => label), ['Draw wire', 'Broken ledge', 'Stretch the light'])
  assert.equal(macroPresets(dial)[0].name, 'Ring of hours')
  assert.equal(formerScene('The Last Chord').macroLook.wallpaper, 'Neon')
})

test('retired scenes keep edits from either side of a revision through another save', async () => {
  const { camera } = JSON.parse(await readFile('tests/fixtures/mix-v1.json', 'utf8'))
  const site = 'https://example.com/'
  const open = json => restoreScene(json, new CameraRig(), new Simulation()).settings
  for (const [name, { was, edit, dial }] of Object.entries(revised)) {
    const latest = savedControls(name)
    for (const changes of [{}, edit, latest, { ...latest, ...edit }]) {
      const patch = { $mix: 1, bloom: 41, ...changes }
      const expected = formerWildlife({ ...defaults, ...fitted, ...activeFields(formerSettings[name]), ...was, bloom: 41, ...changes })
      const stop = { scene: name, hold: 8, mode: 'Cut', in: 1, out: 1, patch }
      const tour = await readTour(wire('tour', { name: 'Earlier', loop: false, cues: [stop] }))
      const side = { preset: name, patch }
      const mix = { a: side, b: side, position: .25, swapped: false, mode: 'Soft morph', shape: {}, seconds: 4, loop: false }
      const json = await readShare(wire('scene', [name, patch, camera, 7, 6, 12, true, mix]))
      const sent = await readShare(new URL(await shareURL(json, site)).hash)
      for (const file of [json, sent]) {
        assert.deepEqual(open(file), expected, name)
        assert.deepEqual(Crossfader.restore(JSON.parse(file).crossfader).slot('B').settings, expected, name)
      }
      assert.deepEqual(tour.cues[0].settings, expected, name)
      assert.deepEqual(tourShelf(saveTour(null, tour)).tours[0].cues[0].settings, expected, name)
      assert.equal(macros(open(sent))[0].label, dial, name)
    }
  }
})

test('scene files keep the original macro panel when their scene was retired', () => {
  const file = JSON.parse(sceneJSON(preset(0), new CameraRig(), new Simulation(), 0))
  const custom = { wallpaper: 'Graphite', control: 'Slider', label: 'Masking tape' }
  for (const [name, original] of Object.entries(formerSettings)) {
    // The file stored the user's choice only when they overrode the automatic panel.
    file.preset = name
    for (const macroLook of [undefined, custom]) {
      file.settings = { ...defaults, ...original, flow: 7.25, macroLook }
      const saved = JSON.stringify(file)
      const restored = restoreScene(saved, new CameraRig(), new Simulation())
      assert.deepEqual(restored.settings.macroLook, macroLook ?? original.macroLook, name)
      assert.equal(restored.settings.flow, 7.25, name)
    }
  }
})

test('a long tour of scenes that were taken out opens without a wait', () => {
  // Only what sets such a scene apart is added to a stop, and it is worked out once.
  for (const title of previousTitles.keys()) assert.ok(Object.keys(formerScene(title) ?? {}).length < 400, title)
  assert.equal(formerScene('The Bronze Meridian'), formerScene('The Bronze Meridian'))
  assert.equal(formerScene('The Fourteenth Mark'), undefined)
})

test('compact stops leave unused instrument strips on the preset and keep explicit edits', () => {
  const name = 'Ribbon Candy, Still Warm'
  const base = preset(presets.findIndex(p => p.name === name))
  // The standalone foundation identifies this edit as a copy of the revised scene.
  const edits = { resortReplace: 1, audioWf33X: 45, audioMixWf33TapeA: -15, audioWf33: 42, audioWf33Sound: 0 }
  const patch = readTourPatch({ $mix: 1, ...edits }, name)
  // Keep the old dye, but don't expand the defaults of the new instrument
  // into every stop. A file can still explicitly select a factory value.
  assert.equal(patch.dyeCurls, laterDefaults.dyeCurls)
  assert.ok(!Object.hasOwn(patch, 'audioWf33Bright'))
  for (const [key, value] of Object.entries(edits)) assert.equal(patch[key], value)
  assert.deepEqual({ ...base, ...patch }, { ...base, ...laterDefaults, ...edits })
  assert.throws(() => readTourPatch({ $mix: 1, audioWf33X: -101 }, name), /invalid number/)
})

test('Spheres keeps a zero morph distinct from a missing 1.25 value in both slots and tour stops', () => {
  const name = presets[0].name
  const old = { preset: name, patch: { $mix: 1 } }
  const zero = { preset: name, patch: { $mix: 1, orbMorph: 0 } }
  for (const [a, b, expected] of [[old, zero, [100, 0]], [zero, old, [0, 100]]]) {
    const mix = Crossfader.restore({ a, b, position: .25, swapped: false, mode: 'Soft morph', shape: {}, seconds: 4, loop: false })
    const shots = [a, b].map(({ patch }) => ({ scene: name, hold: 8, mode: 'Cut', in: 1, out: 1, patch }))
    const shelf = tourShelf(JSON.stringify([{ name: 'Spheres', loop: false, format: 2, shots }]))
    assert.deepEqual(['A', 'B'].map(side => mix.slot(side).settings.orbMorph), expected)
    assert.deepEqual(shelf.tours[0].cues.map(cue => cue.settings.orbMorph), expected)
  }
})

test('the four Spheres controls follow the last 1.25 input and stored setting', () => {
  for (const [bank, count, last] of [[controls, 25110, 'audioWaterInput'], [defaults, 25295, 'stoppedVoices']]) {
    assert.deepEqual(Object.keys(bank).slice(count - 1, count + 4), [last, 'orbMorph', 'orbSpikes', 'orbSpikeCount', 'orbMorphHz'])
  }
})

test('The Sun columns dial follows all 1.16 settings without renumbering the light or mixer controls', () => {
  assert.equal(Object.keys(controls)[229], 'sunRelief')
  assert.equal(Object.keys(defaults)[246], 'contactShade')
  // Eight fixed Dry controls and the Night Glass level retired before the LeakyPipe bank.
  for (const [table, count] of [[controls, 11976 - 9], [defaults, 12138 - 9]]) {
    const keys = Object.keys(table)
    assert.match(keys[count - 1], /LeakyPipe/)
    assert.equal(keys[count], 'rockScan')
    assert.ok(keys.indexOf('sunColumns') > count)
    assert.equal(keys[keys.indexOf('sunColumns') + 1], 'audioBreakKit')
    for (const key of keys.slice(count)) assert.deepEqual(laterDefaults[key], defaults[key], key)
  }
})

test('the four scene inputs follow the 1.23 controls and saved settings', () => {
  for (const [table, count] of [[controls, 25106], [defaults, 25290]]) {
    const keys = Object.keys(table)
    for (const input of ['audioHammerStrike', 'audioMacawStrike', 'audioDiveInput', 'audioWaterInput']) {
      assert.ok(keys.indexOf(input) >= count, input)
      assert.equal(laterDefaults[input], 0)
    }
  }
})

test('a connection survives every way of saving, also where its number is the default of its setting', async () => {
  const keys = Object.keys(controls).filter(assignable)
  // LFO A to D and the sidechain are the bits of one number. A lane is a
  // number too. Give each setting its own default for both where it can.
  const number = (key, most) => Number.isInteger(defaults[key]) && defaults[key] > 0 && defaults[key] <= most ? defaults[key] : 1
  const equal = keys.filter(key => number(key, 31) === defaults[key])
  for (const key of ['audioWf2080Attack', 'audioWf2080Speed', 'magmaFlame', 'rootSpread']) assert.ok(equal.includes(key), key)
  const connect = some => {
    const map = value => Object.fromEntries(some.map(key => [key, value(key)])), input = key => number(key, 31) & -number(key, 31)
    return {
      routes: map(key => number(key, 31)),
      chainLanes: map(key => number(key, 4)),
      routeAmounts: map(key => ({ [input(key)]: 0.5 })),
      routeRanges: map(key => ({ [input(key)]: { min: controls[key][1], max: controls[key][2], scale: 0, curve: 1 } })),
    }
  }
  const file = (settings, mix) => sceneJSON(settings, new CameraRig(), new Simulation(), 0, mix)
  const open = json => restoreScene(json, new CameraRig(), new Simulation()).settings
  const slot = json => Crossfader.restore(JSON.parse(json).crossfader).slot('A').settings
  const stop = tour => tour.cues[0].settings
  const share = async json => readShare(new URL(await shareURL(json, 'https://example.com/')).hash)
  async function save(some, links) {
    const asked = connect(some), settings = { ...preset(0), ...asked }
    const json = file(settings), mixed = file(settings, new Crossfader({ index: 0, settings }).serialize(0))
    const tour = { name: 'Mine', loop: false, cues: [{ ...cue(presets[0].name, 8, 'Cut'), settings }] }
    const pack = readDocument(packText({ scene: json, tours: [tour], favorites: [] }))
    const opened = links ? {
      link: open(await share(json)),
      'link with two scenes': slot(await share(mixed)),
      'tour link': stop(await readTour(new URL(await tourURL(tour, 'https://example.com/')).hash)),
    } : {
      file: open(json),
      'file with two scenes': slot(mixed),
      'tour file': stop(readDocument(tourText(tour, 'file')).tours[0]),
      gist: stop(readDocument(tourText(tour)).tours[0]),
      'saved tour': stop(tourShelf(saveTour(null, tour)).tours[0]),
      pack: open(pack.scene.json),
      'tour in a pack': stop(pack.tours[0]),
    }
    for (const [way, got] of Object.entries(opened))
      for (const [map, value] of Object.entries(asked)) assert.deepEqual(got[map], value, `${map} in a ${way}`)
  }
  // Every setting at once, in two scenes, is more than a file may hold.
  const half = Math.ceil(keys.length / 2)
  await save(keys.slice(0, half), false)
  await save(keys.slice(half), false)
  // A link holds fewer connections. Try the settings that are left out while unused.
  // Bound each URL independently of the number of strips while covering every key.
  const linked = equal.filter(key => Object.hasOwn(laterDefaults, key))
  // The A/B case saves the routes twice, so leave room for both copies.
  const group = 120
  for (let i = 0; i < linked.length; i += group) await save(linked.slice(i, i + group), true)
})

test('edited dye scenes keep the original flow, camera, pigment outlets and modulation', async () => {
  const porcelain = 'Porcelain Eddy', ribbon = 'Ribbon Candy, Still Warm'
  await checkEarlierScene(porcelain, {
    frameRadius: 3.08, focus: 3.08, timeScale: 1, foamDrift: 1.53, dyeLead: 7.2, dyeVeins: 92,
  }, { timeScale: 0.55, focus: 3.2 })
  // A 1.11.0 link already carried the eddy controls even if only Bloom changed.
  const eddies = {
    dyeCurls: 90, dyeSplash: 90, dyeSplashSize: 0.105, dyeThrow: 0.5,
    dyeSplashReach: 2.6, dyePairs: 70, dyeFoot: 70, dyeCrisp: 80,
  }
  await checkEarlierScene(ribbon, {
    ...eddies, lip: 0.62, fallSpread: 0.12, dyeStation: 26, dyeWidth: 1.45, dyeSplit: 92, dyeVeins: 40, dyeSweep: 22,
    routeAmounts: { dyeSweep: { 1: 0.5 }, audioSteelBloom: { 4: 0.7 } },
  }, { dyeStation: 15, routeAmounts: { dyeSweep: { 1: 0.3 } } }, eddies)

  // Already-sent edits of the revised scenes may still omit all the values above.
  const standalone = { hallCut: 2, resortReplace: 1 }
  const revised = { ...eddies, dyeCrisp: 65 }
  await checkEarlierScene(porcelain, standalone, { timeScale: 1 }, standalone)
  await checkEarlierScene(ribbon, revised, { dyeSweep: 22 }, revised)
})

test('new dye edits can use the old foundations and any Crisp borders value', async () => {
  for (const name of ['Porcelain Eddy', 'Ribbon Candy, Still Warm']) {
    const index = presets.findIndex(p => p.name === name)
    const settings = { ...preset(index), ...fitted, dyeCrisp: 57 }
    const file = sceneJSON(settings, new CameraRig(), new Simulation(), index)
    const shared = await readShare(new URL(await shareURL(file, 'https://example.com/')).hash)
    assert.deepEqual(restoreScene(shared, new CameraRig(), new Simulation()).settings, settings, name)
    const tour = { name: 'Mine', loop: false, cues: [{ ...cue(name, 8, 'Cut'), settings }] }
    const saved = tourShelf(saveTour(null, tour)).tours[0]
    assert.deepEqual(tourShelf(saveTour(null, saved)).tours[0].cues[0].settings, settings, name)
  }
})

test('Ribbon Candy links and tours made before the landing eddies keep their smooth dye', async () => {
  const name = 'Ribbon Candy, Still Warm', index = presets.findIndex(p => p.name === name)
  const eddies = Object.keys(laterDefaults).filter(key => /^dye/.test(key))
  assert.equal(eddies.length, 14)
  assert.ok(preset(index).dyeCurls > 0, 'the scene itself has them')
  // The changes an edited link or a tour stop held, with one slider moved.
  const patch = { $mix: 1, dyeDose: 1.5 }
  const { camera } = JSON.parse(await readFile('tests/fixtures/mix-v1.json', 'utf8'))
  const old = {
    link: restoreScene(await readShare(wire('scene', [name, patch, camera, 7, 6, 12, true])), new CameraRig(), new Simulation()).settings,
    tour: (await readTour(wire('tour', { name: 'Older', loop: false, cues: [{ scene: name, hold: 8, mode: 'Cut', in: 1, out: 1, patch }] }))).cues[0].settings,
  }
  for (const [way, s] of Object.entries(old)) {
    assert.equal(s.dyeDose, 1.5, way)
    for (const key of eddies) assert.equal(s[key], laterDefaults[key], `${key} in an old ${way}`)
  }
  // One made today keeps the eddies it was made with.
  const now = { ...preset(index), dyeDose: 1.5, dyeThrow: 0.7 }
  const url = await shareURL(sceneJSON(now, new CameraRig(), new Simulation(), 0), 'https://example.com/')
  const opened = restoreScene(await readShare(new URL(url).hash), new CameraRig(), new Simulation()).settings
  for (const key of eddies) assert.equal(opened[key], now[key], key)
})

test('snow and copper keep their original landings in old edits and tours', async () => {
  const { camera } = JSON.parse(await readFile('tests/fixtures/mix-v1.json', 'utf8'))
  const open = async hash => restoreScene(await readShare(hash), new CameraRig(), new Simulation()).settings
  const site = 'https://example.com/'
  for (const [name, width, oldWidth] of [['First Snow', 'fallSpread', .12], ['Where the Pennies Went', 'fallFlare', 1]]) {
    const index = presets.findIndex(p => p.name === name)
    const current = preset(index)
    assert.ok(current.reach > 1 && current[width] < oldWidth, name)
    assert.deepEqual(await open(new URL(presetURL(index, site)).hash), current)
    for (const patch of [{ $mix: 1, bloom: 41 }, { $mix: 1, bloom: 41, reach: .95 }]) {
      const old = await open(wire('scene', [name, patch, camera, 7, 6, 12, true]))
      const stop = { scene: name, hold: 8, mode: 'Cut', in: 1, out: 1, patch }
      const tour = await readTour(wire('tour', { name: 'Older', loop: false, cues: [stop] }))
      for (const saved of [old, tour.cues[0].settings])
        assert.deepEqual([saved.reach, saved[width], saved.bloom], [patch.reach ?? 1, oldWidth, 41], name)
    }
    const edited = { ...current, bloom: 41 }
    const file = sceneJSON(edited, new CameraRig(), new Simulation(), index)
    assert.deepEqual(await open(new URL(await shareURL(file, site)).hash), edited, name)
  }
})

test('side streams keep their old paths in saved edits and tours and use the new ones in preset bookmarks', async () => {
  const { camera } = JSON.parse(await readFile('tests/fixtures/mix-v1.json', 'utf8'))
  const open = async hash => restoreScene(await readShare(hash), new CameraRig(), new Simulation()).settings
  const site = 'https://example.com/'
  const name = 'The Spores Have Clocks'
  const index = presets.findIndex(p => p.name === name)
  const now = preset(index)
  assert.ok(now.reach > 1 && now.sideJets > 0, name)
  assert.deepEqual(await open(new URL(presetURL(index, site)).hash), now, name)
  for (const edits of [{}, { reach: 0.93 }, { fallGather: 35 }]) {
    const patch = { $mix: 1, bloom: 41, ...edits }
    const old = await open(wire('scene', [name, patch, camera, 7, 6, 12, true]))
    const stop = { scene: name, hold: 8, mode: 'Cut', in: 1, out: 1, patch }
    const tour = await readTour(wire('tour', { name: 'Older', loop: false, cues: [stop] }))
    for (const saved of [old, tour.cues[0].settings])
      assert.deepEqual([saved.reach, saved.fallGather, saved.bloom], [edits.reach ?? 1, edits.fallGather ?? 0, 41], name)
    const current = { ...now, ...edits }
    const file = sceneJSON(current, new CameraRig(), new Simulation(), index)
    assert.deepEqual(await open(new URL(await shareURL(file, site)).hash), current, name)
  }
})

test('older edits of live scenes open without the depth and glow of 1.8', async () => {
  const flat = { bloomReach: 0, sunRelief: 0, contactShade: 0, localContrast: 0 }, site = 'https://example.com/'
  const { camera } = JSON.parse(await readFile('tests/fixtures/mix-v1.json', 'utf8'))
  const open = json => restoreScene(json, new CameraRig(), new Simulation()).settings
  const sent = url => JSON.parse(inflateSync(Buffer.from(url.split('=1.')[1], 'base64url')))
  for (const name of ['The Sunken Forum', 'The Only Warm Thing']) {
    const index = presets.findIndex(p => p.name === name), scene = preset(index)
    for (const key of Object.keys(flat)) assert.ok(scene[key] > 0, `${name} has ${key} itself`)
    // One slider moved, as 1.7 wrote it.
    const patch = { $mix: 1, bloom: 0.41 }, tuple = [name, patch, camera, 7, 6, 12, true]
    const other = { preset: presets[0].name, patch: { $mix: 1 } }
    const mix = { a: { preset: name, patch }, b: other, position: .25, swapped: false, mode: 'Soft morph', shape: {}, seconds: 4, loop: false }
    const stop = { scene: name, hold: 8, mode: 'Cut', in: 1, out: 1, patch }
    const link = await readShare(wire('scene', tuple)), pair = await readShare(wire('scene', [...tuple, mix]))
    const tour = await readTour(wire('tour', { name: 'Older', loop: false, cues: [stop] }))
    const shelf = tourShelf(JSON.stringify([{ name: 'Older', loop: false, format: 2, shots: [stop] }]))
    const old = {
      link: open(link),
      'A/B link': Crossfader.restore(JSON.parse(pair).crossfader).slot('A').settings,
      'tour link': tour.cues[0].settings,
      'saved tour': shelf.tours[0].cues[0].settings,
    }
    const gaps = name === 'The Sunken Forum' ? { fallGap: -26, routes: {}, chainLanes: {}, routeAmounts: {} } : {}
    for (const [way, s] of Object.entries(old)) assert.deepEqual(s, { ...scene, ...fitted, ...flat, ...gaps, bloom: 0.41 }, `${name}, ${way}`)
    // Sent on or saved again untouched, each still holds the same.
    assert.deepEqual(sent(await shareURL(link, site))[1], patch, name)
    assert.deepEqual(sent(await shareURL(pair, site))[7].a, mix.a, name)
    assert.deepEqual(sent(await tourURL(tour, site)).cues[0].patch, patch, name)
    assert.deepEqual(JSON.parse(saveTour(null, shelf.tours[0]))[0].shots[0].patch, patch, name)
    const file = sceneJSON(old.link, new CameraRig(), new Simulation(), index)
    for (const key of Object.keys(flat)) assert.ok(!file.includes(key), `${name}: ${key} in a file from before it`)
    // Made today, the scene keeps its depth, and the sliders their values.
    for (const depth of [{}, { contactShade: 20 }, flat]) {
      const now = { ...scene, bloom: 0.41, ...depth }
      const url = await shareURL(sceneJSON(now, new CameraRig(), new Simulation(), index), site)
      assert.deepEqual(open(await readShare(new URL(url).hash)), now, name)
      assert.deepEqual(Crossfader.restore(new Crossfader({ index, settings: now }).serialize()).slot('A').settings, now, name)
      const mine = { ...tour, cues: [{ ...tour.cues[0], settings: now }] }
      assert.deepEqual((await readTour(new URL(await tourURL(mine, site)).hash)).cues[0].settings, now, name)
    }
  }
})

test('older morning edits keep their ring pulse while new links follow the softened preset', async () => {
  const name = 'The Low Ceiling of Morning', index = presets.findIndex(p => p.name === name)
  const { camera } = JSON.parse(await readFile('tests/fixtures/mix-v1.json', 'utf8'))
  const open = async hash => restoreScene(await readShare(hash), new CameraRig(), new Simulation()).settings
  const pulse = s => [s.rings, s.ringShade, s.shapeD, s.phaseD, s.routeRanges.rings[8].min]
  for (const patch of [{ $mix: 1, bloom: 41 }, { $mix: 1, rings: .6, phaseD: 45 }]) {
    const scene = await open(wire('scene', [name, patch, camera, 7, 6, 12, true]))
    const stop = { ...preset(index), ...readTourPatch(patch, name) }
    for (const s of [scene, stop])
      assert.deepEqual(pulse(s), [patch.rings ?? .85, 0, 'Saw', patch.phaseD ?? 0, .72])
  }
  const now = preset(index), site = 'https://example.com/'
  const edited = sceneJSON({ ...now, bloom: 41 }, new CameraRig(), new Simulation(), index)
  for (const url of [presetURL(index, site), await shareURL(edited, site)])
    assert.deepEqual(pulse(await open(new URL(url).hash)), pulse(now))
})

test('Horseshoe Falls clears the banks in the gallery and keeps the old bank and lip in edited links', async () => {
  const name = 'Niagara · Horseshoe Falls', index = presets.findIndex(p => p.name === name)
  const { camera } = JSON.parse(await readFile('tests/fixtures/mix-v1.json', 'utf8'))
  const site = 'https://example.com/'
  const open = async hash => restoreScene(await readShare(hash), new CameraRig(), new Simulation()).settings
  for (const patch of [{ bloom: 41 }, { bloom: 41, reach: 1.08 }, { bankStart: 1 }]) {
    const old = await open(wire('scene', [name, { $mix: 1, ...patch }, camera, 7, 6, 12, true]))
    assert.equal(old.reach, patch.reach ?? .79)
    assert.equal(old.bankStart, patch.bankStart ?? .3)
  }
  const now = preset(index)
  assert.equal(now.reach, 1.3)
  assert.equal(now.bankStart, 0)
  assert.equal((await open(new URL(presetURL(index, site)).hash)).reach, now.reach)
  const modern = sceneJSON({ ...now, bloom: 41 }, new CameraRig(), new Simulation(), index)
  const reopened = await open(new URL(await shareURL(modern, site)).hash)
  assert.equal(reopened.reach, now.reach)
  assert.equal(reopened.bankStart, now.bankStart)
})

test('a lighthouse that somebody moved stands where they put it, in links from before and after the scenes moved theirs', async () => {
  const { camera } = JSON.parse(await readFile('tests/fixtures/mix-v1.json', 'utf8')), site = 'https://example.com/'
  const place = ({ signalTower, towerX, towerZ, keyX, keyY, keyZ, fillX, fillY, fillZ }) => ({ signalTower, towerX, towerZ, keyX, keyY, keyZ, fillX, fillY, fillZ })
  const open = async (hash) => restoreScene(await readShare(hash), new CameraRig(), new Simulation()).settings
  const cliff = { towerX: -5.21, towerZ: -4.33 }
  for (const [name, old] of Object.entries({
    'Escape Key Observatory': { signalTower: 0.88, ...cliff }, 'The Last Ferryman': { signalTower: 0.78, ...cliff },
    'A Place for the Mist': { signalTower: 0.96, ...cliff }, 'Tide at Daybreak': { signalTower: 0.98, ...cliff },
    'The Pier Keeps Time': { signalTower: 1, towerX: -6.2, towerZ: -1, keyX: -6.2, keyY: 11.6, keyZ: -1, fillX: -6.2, fillY: 11.6, fillZ: -1 },
  })) {
    const index = presets.findIndex(p => p.name === name), now = preset(index)
    assert.notEqual(now.towerZ, old.towerZ, name)
    // A link holds only what differs from the scene. Moved along X alone, the rest is as it was then.
    for (const moved of [{}, { towerX: 3.2 }, { towerZ: 2.5 }, { signalTower: 1.3 }, { towerX: 3.2, towerZ: 2.5, signalTower: 1.3 }])
      assert.deepEqual(place(await open(wire('scene', [name, { $mix: 1, bloom: 41, ...moved }, camera, 7, 6, 12, true]))), place({ ...now, ...old, ...moved }), name)
    // One sent today, also with the tower put back into the cliff. Files hold every value.
    for (const moved of [{}, { towerX: 3.2 }, old]) {
      const s = { ...now, ...moved }, json = sceneJSON(s, new CameraRig(), new Simulation(), index)
      assert.deepEqual(place(await open(new URL(await shareURL(json, site)).hash)), place(s), name)
      assert.deepEqual(place(restoreScene(json, new CameraRig(), new Simulation()).settings), place(s), name)
    }
    assert.deepEqual(place(await open(new URL(presetURL(index, site)).hash)), place(now), name)
  }
})

test('old edits keep omitted scene values and new shares retain the current framing and light', async () => {
  const { camera } = JSON.parse(await readFile('tests/fixtures/mix-v1.json', 'utf8'))
  const open = async hash => restoreScene(await readShare(hash), new CameraRig(), new Simulation()).settings
  const omitted = {
    'Pinholes in the Cream': { frameX: 0.81, frameY: 6.12, frameYaw: 14, framePitch: 15, frameRadius: 2.1, focus: 2.1 },
    'Pepper in the Pink': { frameX: 0.81, frameY: 6.12, frameYaw: 14, framePitch: 15, frameRadius: 2.1, focus: 2.1 },
    'The Drowned Arcade': { sideJets: 1 },
    'Parrot Patrol': {
      skyBlur: 0, skyYaw: 106, skyPower: 0.57, skyDrift: 0.37,
      routes: {}, routeAmounts: {}, chainLanes: {},
    },
    'The Crimson Oath': { pulseLight: 0.43, fallBands: 4 },
    'Memory Card Sea': { longitude: -13.8, latitude: 31.2, planetPhase: 33 },
    'After the Test Card': {
      frameRadius: 8.65, frameYaw: 8, framePitch: 14.8, frameX: -0.45, frameY: 2.36,
      checkerX: 1.2, checkerHeight: 2.37, checkerReach: 2.06, checkerRate: 0.15, checkerSpin: 0.3, gravity: 9.81,
    },
    'Maple After Rain': { skyYaw: 0 },
    'Tithe of Gold': { frameYaw: 30, frameX: -0.93, sun: -42 },
    'Porcelain Thread': { laminar: 0, laminarReach: 76, ao: true },
    'Black Mass': { frameYaw: 7.4, framePitch: -5.2 },
    'Moth Light': { frameRadius: 7.3, frameYaw: 23, frameX: -1.87, skyContrast: 1, sunHalo: 1, skyPower: 0.49 },
    'Customs on Europa': {
      frameRadius: 15.5, frameX: -1.77, fov: 56, panArc: 3.2,
      longitude: 26, latitude: 19.1, planet: 9.7,
    },
    'Havasu Falls': { zoneSheetSaturation: 0, efflorescence: 0.94, mineralHeight: 1.18, frameX: 0.61, frameYaw: -18 },
  }
  for (const [name, values] of Object.entries(omitted)) {
    const index = presets.findIndex(p => p.name === name)
    const current = { ...preset(index), bloom: 41 }
    const patch = { $mix: 1, bloom: 41, ...(current.hardFloor && { hardFloor: true }) }
    const expected = { ...current, ...fitted, ...values }
    const old = await open(wire('scene', [name, patch, camera, 7, 6, 12, true]))
    assert.deepEqual(old, expected, name)
    // Edited saves override the old defaults, including an edit back to today's value.
    const key = Object.keys(values)[0]
    const override = { ...patch, [key]: current[key] }
    const stop = { scene: name, hold: 8, mode: 'Cut', in: 1, out: 1, patch: override }
    const tour = tourShelf(JSON.stringify([{ name: 'Older', loop: false, format: 2, shots: [stop] }]))
    assert.deepEqual(tour.tours[0].cues[0].settings, { ...expected, [key]: current[key] }, name)
    const mix = { a: { preset: name, patch }, b: { preset: name, patch: override },
      position: .25, swapped: false, mode: 'Soft morph', shape: {}, seconds: 4, loop: false }
    const slots = Crossfader.restore(mix)
    assert.deepEqual(slots.slot('A').settings, expected, name)
    assert.deepEqual(slots.slot('B').settings, { ...expected, [key]: current[key] }, name)
    const json = sceneJSON(current, new CameraRig(), new Simulation(), index)
    assert.deepEqual(await open(new URL(await shareURL(json, 'https://example.com/')).hash), current, name)
  }
})

test('Sanctuary edits retain the original crest, light and mix while bookmarks follow the current scene', async () => {
  const name = 'Hidden Sanctuary', index = presets.findIndex(p => p.name === name)
  const { camera } = JSON.parse(await readFile('tests/fixtures/mix-v1.json', 'utf8'))
  const open = async hash => restoreScene(await readShare(hash), new CameraRig(), new Simulation()).settings
  const old = await open(wire('scene', [name, { $mix: 1, bloom: 41 }, camera, 7, 6, 12, true]))
  assert.deepEqual([old.spray, old.realLight, old.realFootLine, old.realGlow], [129, 0, 0, 0])
  // 1.15 wrote its spray and Real falls values, but left the sun and ribbon gaps implicit.
  const patch = {
    $mix: 1, hallCut: 2, realLight: .6, realAir: .65, realShade: 1.25,
    realFootLine: .4, realGlow: .5, spray: 75, resortReplace: 1,
  }
  const saved = await open(wire('scene', [name, patch, camera, 7, 6, 12, true]))
  const now = preset(index)
  for (const [key, value] of Object.entries(sanctuary115)) {
    assert.deepEqual(old[key], value, key)
    assert.deepEqual(saved[key], value, key)
  }
  assert.deepEqual(saved, { ...now, ...sanctuary115 })
  assert.ok(now.fallGather > saved.fallGather)
  assert.equal(now.spray, 75)
  assert.ok(now.fallGap > saved.fallGap)
  assert.notEqual(now.sun, saved.sun)
  assert.deepEqual(await open(new URL(presetURL(index, 'https://example.com/')).hash), now)
  // Removing a Matrix row keeps its lane and amount for reconnection.
  const onlyDrops = { ...now, routes: { audioDrops: 16 } }
  const disconnected = { ...now, routes: {}, routeAmounts: {}, chainLanes: {} }
  for (const s of [old, saved, now, onlyDrops, disconnected, { ...now, bloom: 41, spray: 25, fallGap: -12, sun: -4 }]) {
    const json = sceneJSON(s, new CameraRig(), new Simulation(), index)
    assert.deepEqual(await open(new URL(await shareURL(json, 'https://example.com/')).hash), s)
  }
})

test('edited falls keep their old banks and cameras while preset bookmarks open the new views', async () => {
  const site = 'https://example.org/'
  const { camera } = JSON.parse(await readFile('tests/fixtures/mix-v1.json', 'utf8'))
  const open = async hash => restoreScene(await readShare(hash), new CameraRig(), new Simulation()).settings
  for (const [name, old] of Object.entries({
    'Iguazú Falls': { lip: 1.54, opening: 2.3, frameYaw: -21, fallBands: 7, mistRise: 3.15 },
    'Dettifoss': { lip: 1.64, rockHeight: 0.57, frameYaw: 29, fallBands: 0, riverEnabled: false },
  })) {
    const index = presets.findIndex(p => p.name === name), now = preset(index)
    const patch = { $mix: 1, flow: 7.25, frameX: 0.5 }
    const edited = await open(wire('scene', [name, patch, camera, 0, 0, 0, false]))
    for (const [key, value] of Object.entries(old)) assert.equal(edited[key], value, name + ' ' + key)
    assert.equal(edited.frameX, patch.frameX)
    assert.equal(edited.flow, patch.flow)
    assert.notEqual(now.lip, old.lip)
    assert.deepEqual(await open(new URL(presetURL(index, site)).hash), now, name)
    const current = { ...now, flow: patch.flow }
    const file = sceneJSON(current, new CameraRig(), new Simulation(), index)
    assert.deepEqual(await open(new URL(await shareURL(file, site)).hash), current, name)
  }
})

test('links, tours and A/B slots of Hemp Garden from before its close-up open as they were sent', async () => {
  const far = { frameRadius: 6.1, frameYaw: 16.8, framePitch: 4, frameX: -4.05, frameY: 2.2, focus: 5.6, aperture: 20, ao: true, hempForm: 'Classic fans', hempFlower: 72 }
  await checkEarlierScene('Hemp Garden', far)
})

test('older curtain and macaw edits keep their original stage and flight in links, tours and A/B slots', async () => {
  for (const [name, earlier, override] of [
    ['The House Lights Go Down', { terrainSeed: 0 }, { terrainSeed: 14 }],
    ['Rinse Until Blue', { spacing: 1.2, flight: .5 }, { spacing: .7 }],
  ]) {
    const index = presets.findIndex(p => p.name === name)
    // These scenes already wrote their newer lighting and instrument controls in 1.25.
    const saved = presetPatch(index, formerWildlife({ ...preset(index), ...fitted, ...earlier }))
    for (const key of Object.keys(earlier)) assert.ok(!Object.hasOwn(saved, key), key)
    await checkEarlierScene(name, earlier, override, saved)
  }
})

test('earlier Gold Visor edits keep their original projection and spray', async () => {
  await checkEarlierScene('Water Supply, Oxygen, One Gold Visor',
    { reach: 1, fallSpread: .12, rockSpray: 0 }, { reach: 1.1, rockSpray: .3 })
})

test('earlier Soft Landing edits keep their close-up and metal strands', async () => {
  await checkEarlierScene('Soft Landing', {
    frameY: .4, frameZ: -1.4, framePitch: 5, basin: 33, metalCords: 18, timeScale: .17,
    fov: 28, swell: .63, spray: 85, normal: 108, metalRough: .114,
    keyPower: 0, keyY: 6, keyColor: .34, keyRadius: .8, keyCone: 65,
    zoneSheetBrightness: 0, zoneSheetSaturation: 0, sheetLocal: 0, sheetBlur: .15, sheetLuster: 1,
    metalRise: .14, metalMouth: .92, foam: 85, aperture: 7, skySaturation: 1,
    tintWaterHue: 182, tintWaterSaturation: 78, tintWaterLightness: 46, tintWaterAmount: 0,
  }, { frameY: .5, metalCords: 9, zoneSheetBrightness: 1, zoneSheetSaturation: -70, sheetLocal: .6 })
})

test('the radio presets keep their side streams only in earlier edits', async () => {
  for (const name of ['Radio at the Narrows', 'Two Signals West']) {
    const index = presets.findIndex(p => p.name === name)
    assert.equal(preset(index).sideJets, 0, name)
    await checkEarlierScene(name, { sideJets: 0.12 }, { sideJets: 0.37 })
  }
})

test('narrower factory gaps keep the original ribbon spacing in edited links, A/B slots and tours', async () => {
  // The other controls written with a bloom edit include the Forum lighting
  // and the surges in the two forest scenes. The original gap was implicit.
  const saved = {
    'The Sunken Forum': { bloomReach: 60, sunRelief: 100, contactShade: 100, localContrast: 100 },
    'Bamboo Downpour': { realHeight: 40, realPace: 1, realSurges: 1, surgeSize: 1.1, surgeRate: 1.1 },
    'October Narrows': { realHeight: 45, realPace: 1, realSurges: 1, surgeRate: .9, surgeBetween: .6 },
  }
  for (const [name, previous, current] of [
    ['The Sunken Forum', -26, -39],
    ['Temple of Tides', 0, -27],
    ['Periapsis', -23, -39],
    ['Bamboo Downpour', -17, -28],
    ['October Narrows', -31, -40],
    ['A Room for Noon', -24, -39],
    ['Voices Under Deansgate', -16, -27],
  ]) {
    assert.equal(preset(presetIndex(name)).fallGap, current, name)
    assert.equal(readTourPatch({ $mix: 1, fallGap: 7 }, name).fallGap, 7, name)
    const wiring = name === 'The Sunken Forum' ? { routes: {}, chainLanes: {}, routeAmounts: {} } : {}
    await checkEarlierScene(name, { fallGap: previous, ...wiring }, { fallGap: 7 }, saved[name])
  }
  // These quest scenes start from the Forum and October Narrows respectively.
  assert.equal(preset(presetIndex('The Silent Bell')).fallGap, 35)
  assert.equal(preset(presetIndex('The Ferryman’s Toll')).fallGap, -25)
})

test('three wide falls keep the original water paths in edited links, A/B and tours', async () => {
  const previous = {
    'Victoria Falls': { reach: 1.01, fallSpread: 0.12, fallFlare: 0.93, fallWaist: 0.86 },
    'Gullfoss': { lip: 1.48, reach: 0.82, fallSpread: 0.12, fallWaist: 1 },
    'Shoshone Falls': { reach: 1, fallSpread: 0.12, fallFlare: 1.13, fallWaist: 0.86 },
  }
  // A bloom-only edit exported by 1.12.0 includes these Real falls controls.
  // Without them an earlier link correctly opens on the pre-Real waterfall.
  const saved = {
    'Victoria Falls': {
      realLight: 1, realAir: 0.6, realCoarsen: 0.4, realGaps: 0.4, realClumps: 0.8, realSurges: 1,
      surgeSize: 1.2, realHeight: 108, realPlume: 0.6, realVeil: 0.5, realPace: 1, surgeKind: 'Billows',
    },
    'Shoshone Falls': { realSurges: 1, surgeSize: 1.1, surgeRate: 1.1, realHeight: 65, realPace: 1, surgeBetween: 0.6 },
  }
  for (const [name, old] of Object.entries(previous)) {
    const now = preset(presets.findIndex(p => p.name === name))
    assert.ok(now.reach > old.reach, name)
    assert.ok(now.fallSpread < 0, name)
    const legacy = readTourPatch({ $mix: 1, bloom: 41 }, name)
    for (const [key, value] of Object.entries(old)) assert.equal(legacy[key], value, name + ' ' + key)
    await checkEarlierScene(name, old, { reach: 1.21, fallSpread: 0.2 }, saved[name])
  }
})

test('Green Wall edits keep their light and moss when the factory look changes', async () => {
  // A 1.12.1 link with only Bloom edited already included the depth and Real
  // falls controls. The other light and moss values came from the preset.
  const saved = {
    sunRelief: 80, contactShade: 80, localContrast: 30, rockSpray: 0.5,
    realLight: 1, realShade: 1.3, realCoarsen: 1, realGaps: 0.3, realClumps: 0.9,
    realHeight: 84, realPlume: 0.5, realVeil: 0.4, realGlow: 0.4, realPace: 1,
    rocks: '2BoAADp', mossDepth: 1.5, mossHang: 1.5, mossKind: 'Curtain',
  }
  await checkEarlierScene('Straight Down the Green Wall', {
    ...saved, mossCover: 1.8, mossScale: 1, mossHue: 86, mossShoots: 1, mossHabitat: 0.7,
    ambient: 0.9, toneMix: 0, toneGrey: 25, toneSlope: 23, toneToe: 2.64, toneFloor: 0.12,
  }, { mossCover: 1.1, ambient: 1.2, toneMix: 33 }, saved)
})

test('the grotto keeps its old shelves in edits and opens the banks in new scenes', async () => {
  const name = 'A School of Lanterns'
  const now = preset(presets.findIndex(p => p.name === name))
  assert.equal(now.shelter, 'Open bank')
  assert.equal(now.bankStart, 0)
  await checkEarlierScene(name, {
    shelter: 'Landscape', bankStart: 1.8, reach: 1, fallFlare: 1.16, frameX: -0.72, frameYaw: -5, fov: 52,
  }, { bankStart: 0.5, reach: 1.32, frameX: 0 })
})

test('the pier keeps both previous light positions and the new beams follow the tower', async () => {
  const name = 'The Pier Keeps Time'
  const now = preset(presets.findIndex(p => p.name === name))
  assert.equal(now.towerZ, 2.65)
  assert.equal(now.keyZ, now.towerZ)
  assert.equal(now.fillZ, now.towerZ)
  // Since 1.11 the links include the tower and lamps, but still omit the original camera.
  await checkEarlierScene(name, {
    frameX: -1.6, frameRadius: 16, signalTower: 1, towerX: -6.2, towerZ: -1,
    keyX: -6.2, keyY: 11.6, keyZ: -1, fillX: -6.2, fillY: 11.6, fillZ: -1,
  }, {
    signalTower: 0.93, towerX: -4.58, towerZ: 1.27,
    keyX: -4.58, keyY: 10.83, keyZ: 1.27, fillX: -4.58, fillY: 10.83, fillZ: 1.27,
  })
})

async function checkEarlierScene(name, earlier, override, saved = {}) {
  const index = presets.findIndex(p => p.name === name), site = 'https://example.com/'
  const { camera } = JSON.parse(await readFile('tests/fixtures/mix-v1.json', 'utf8'))
  const patch = { $mix: 1, ...saved, bloom: 41 }, tuple = [name, patch, camera, 7, 6, 12, true]
  const other = { preset: presets[0].name, patch: { $mix: 1 } }
  const mix = { a: { preset: name, patch }, b: other, position: .25, swapped: false, mode: 'Soft morph', shape: {}, seconds: 4, loop: false }
  const stop = { scene: name, hold: 8, mode: 'Cut', in: 1, out: 1, patch }
  const open = json => restoreScene(json, new CameraRig(), new Simulation()).settings
  const link = await readShare(wire('scene', tuple)), tour = await readTour(wire('tour', { name: 'Older', loop: false, cues: [stop] }))
  const shelf = tourShelf(JSON.stringify([{ name: 'Older', loop: false, format: 2, shots: [stop] }]))
  const old = {
    link: open(link),
    'B slot': Crossfader.restore({ ...mix, a: other, b: mix.a }).slot('B').settings,
    'A/B link': Crossfader.restore(JSON.parse(await readShare(wire('scene', [...tuple, mix]))).crossfader).slot('A').settings,
    'tour link': tour.cues[0].settings,
    'saved tour': shelf.tours[0].cues[0].settings,
  }
  const expected = formerWildlife({ ...preset(index), ...fitted, ...earlier, bloom: 41 })
  for (const [way, s] of Object.entries(old)) assert.deepEqual(s, expected, `${name} ${way}`)
  if (override) {
    const edited = [name, { ...patch, ...override }, ...tuple.slice(2)]
    assert.deepEqual(open(await readShare(wire('scene', edited))), { ...expected, ...override }, name)
  }
  // Sent on untouched, it is the same link still, and the same tour.
  const sent = JSON.parse(inflateSync(Buffer.from((await shareURL(link, site)).split('=1.')[1], 'base64url')))
  assert.deepEqual(sent[1], patch)
  for (const each of [tour, shelf.tours[0]]) assert.deepEqual(JSON.parse(saveTour(null, each))[0].shots[0].patch, patch)
  // Factory links follow today's scene. New edits also keep that scene's settings.
  assert.deepEqual(open(await readShare(new URL(presetURL(index, site)).hash)), preset(index), name)
  const now = { ...preset(index), bloom: 41 }, json = sceneJSON(now, new CameraRig(), new Simulation(), index)
  assert.deepEqual(open(await readShare(new URL(await shareURL(json, site)).hash)), now)
  assert.deepEqual(Crossfader.restore(new Crossfader({ index, settings: now }).serialize()).slot('A').settings, now)
  const today = { name: 'Mine', loop: false, cues: [{ ...cue(name, 8, 'Cut'), settings: now }] }
  assert.deepEqual((await readTour(new URL(await tourURL(today, site)).hash)).cues[0].settings, now)
  assert.deepEqual(tourShelf(saveTour(null, today)).tours[0].cues[0].settings, now)
}

test('Nine Hours per Frame keeps saved views of the pavilion while bookmarks follow the new camera', async () => {
  const name = 'Nine Hours per Frame', index = presets.findIndex(p => p.name === name)
  const { camera } = JSON.parse(await readFile('tests/fixtures/mix-v1.json', 'utf8'))
  const open = async hash => restoreScene(await readShare(hash), new CameraRig(), new Simulation()).settings
  const site = 'https://example.com/', now = preset(index)
  assert.deepEqual(await open(new URL(presetURL(index, site)).hash), now)
  const previous = {
    bankStart: 1.8, frameX: 0, frameRadius: 17, panArc: 9, tiltArc: 2.4,
    vrTemple: 1.2, vrShrineX: -4.6, vrShrineZ: 3, vrOrb: 0.43, vrOrbLight: 3, vrMachYaw: 0, vrMachGloss: 0.55,
  }
  for (const edit of [{ flow: 6.5 }, { frameX: -0.12, vrShrineZ: 3.7 }]) {
    const patch = { $mix: 1, ...edit }
    const saved = await open(wire('scene', [name, patch, camera, 7, 6, 12, true]))
    const stop = { scene: name, hold: 8, mode: 'Cut', in: 1, out: 1, patch }
    const tour = await readTour(wire('tour', { name: 'Older', loop: false, cues: [stop] }))
    for (const restored of [saved, tour.cues[0].settings])
      for (const [key, expected] of Object.entries({ ...previous, ...edit })) assert.equal(restored[key], expected, key)
    const current = { ...now, ...edit }
    const file = sceneJSON(current, new CameraRig(), new Simulation(), index)
    assert.deepEqual(await open(new URL(await shareURL(file, site)).hash), current)
  }
})

test('scene files from before seasonal runoff open with catchment effects off', async () => {
  const off = { floorErosion: 0, seasonStrength: 0, seasonLength: 120, debrisRate: 0 }
  const saved = settings => sceneJSON(settings, new CameraRig(), new Simulation(), 0)
  const open = text => restoreScene(text, new CameraRig(), new Simulation()).settings
  const original = { ...preset(0), hardFloor: true, floorDrain: 18, floorRelief: 4 }
  const old = JSON.parse(saved(original))
  for (const key of Object.keys(off)) delete old.settings[key]
  const restored = open(JSON.stringify(old))
  assert.equal(restored.floorDrain, 18)
  assert.equal(restored.floorRelief, 4)
  assert.equal(restored.hardFloor, true)
  const resaved = JSON.parse(saved(restored))
  for (const [key, value] of Object.entries(off)) {
    assert.equal(restored[key], value, key)
    assert.ok(!Object.hasOwn(resaved.settings, key), key)
  }

  const edits = { floorErosion: 38, seasonStrength: 75, seasonLength: 90, debrisRate: 12 }
  const file = saved({ ...original, ...edits })
  const url = await shareURL(file, 'https://example.com/')
  for (const scene of [open(file), open(await readShare(new URL(url).hash))])
    for (const [key, value] of Object.entries(edits)) assert.equal(scene[key], value, key)
})

test('VRML edits restore the old model, while new links preserve independent finishes', async () => {
  const { camera } = JSON.parse(await readFile('tests/fixtures/mix-v1.json', 'utf8'))
  const open = async hash => restoreScene(await readShare(hash), new CameraRig(), new Simulation()).settings
  for (const [name, form, finish] of [
    ['Annex D', 'vrStudyForm', 'vrStudyFinish'],
    ['Temple of the Glowing Orb', 'vrTempleForm', 'vrTempleFinish'],
    ['The Windmill Demo', 'vrMillForm', 'vrMillFinish'],
    ['Towers on 28.8', 'vrTowerForm', 'vrTowerFinish'],
    ['Space Two', 'vrShipForm', 'vrShipFinish'],
    ['Nine Hours per Frame', 'vrTempleForm', 'vrTempleFinish'],
    ['Low Battery, High Water', 'vrMillForm', 'vrMillFinish'],
    ['Somebody Left the Lights On', 'vrShipForm', 'vrShipFinish'],
  ]) {
    const index = presets.findIndex(p => p.name === name)
    const old = await open(wire('scene', [name, { $mix: 1, flow: 8 }, camera, 7, 6, 12, true]))
    assert.equal(old[form], 0, name)
    assert.equal(old[finish], 0, name)
    assert.equal(old.flow, 8)
    const now = preset(index)
    assert.ok(now[finish], name)
    if (name === 'Somebody Left the Lights On') assert.equal(now[form], 0)
    else assert.ok(now[form], name)
    if (name === 'Space Two') {
      assert.equal(old.longitude, -33.6)
      assert.equal(old.vrShipSize, 1.55)
      assert.equal(old.frameYaw, 7.6)
    }
    const edited = { ...now, vrTempleFinish: 2, vrMillFinish: 5, vrShipFinish: 6 }
    const file = sceneJSON(edited, new CameraRig(), new Simulation(), index)
    assert.deepEqual(await open(new URL(await shareURL(file, 'https://example.org/')).hash), edited)
  }
})

test('a known release recovers omitted values in scenes, both A/B slots and tour stops', async () => {
  const { camera } = JSON.parse(await readFile('tests/fixtures/mix-v1.json', 'utf8'))
  const site = 'https://example.com/'
  const open = async hash => JSON.parse(await readShare(hash))
  const patch = { $mix: 1, bloom: 41 }
  const a = { preset: 'The Sunken Forum', patch: { ...patch, contactShade: 0 } }
  const b = { preset: 'River Glass', patch }
  const mix = { a, b, position: .25, swapped: true, mode: 'Soft morph', shape: {}, seconds: 4, loop: false }
  const hash = wire('scene', ['The Only Warm Thing', patch, camera, 7, 6, 12, true, mix])
  const depth = s => [s.bloomReach, s.sunRelief, s.contactShade, s.localContrast, s.bloom]
  assert.deepEqual(depth((await open(hash)).settings), [0, 0, 0, 0, 41])
  for (const version of ['1.8.0', '1.9.0', '1.10.2']) {
    const saved = await open(hash + '&from=' + version)
    const shared = await open(new URL(await shareURL(JSON.stringify(saved), site)).hash)
    for (const file of [saved, shared]) {
      const deck = Crossfader.restore(file.crossfader)
      assert.deepEqual(depth(file.settings), [60, 60, 100, 100, 41])
      assert.deepEqual(depth(deck.slot('A').settings), [60, 100, 0, 100, 41])
      assert.deepEqual(depth(deck.slot('B').settings), [50, 70, 70, 50, 41])
    }
  }

  const stop = (scene, edits) => ({ scene, hold: 8, mode: 'Cut', in: 1, out: 1, patch: edits })
  const tour = wire('tour', { name: 'Older', loop: false, cues: [
    stop('Porcelain Eddy', { ...patch, focus: 3.2 }),
    stop('Ribbon Candy, Still Warm', { ...patch, dyeCrisp: 65 }),
    stop('Ribbon Candy, Still Warm', { ...patch, dyeCrisp: 80 }),
    stop('River Glass', undefined),
  ] })
  for (const [version, speed, width] of [['1.11.1', .2, 1.45], ['1.12.0', .2, 1.6], ['1.12.1', .2, 1.6]]) {
    const loaded = await readTour(tour + '&from=' + version)
    for (const result of [loaded, await readTour(new URL(await tourURL(loaded, site)).hash)]) {
      const [eddy, first, second, plain] = result.cues
      assert.deepEqual([eddy.settings.timeScale, eddy.settings.focus], [speed, 3.2])
      assert.deepEqual([first.settings.dyeWidth, second.settings.dyeWidth], [width, width])
      assert.deepEqual([first.settings.dyeCrisp, second.settings.dyeCrisp], [65, 80])
      assert.equal(plain.settings, undefined)
    }
  }
})

test('early links recover the original Macros panel along with lighting and keep explicit panel choices', async () => {
  const { camera } = JSON.parse(await readFile('tests/fixtures/mix-v1.json', 'utf8'))
  const link = (preset, patch) => wire('scene', [preset, { $mix: 1, bloom: 41, ...patch }, camera, 7, 6, 12, true])
  const open = async hash => JSON.parse(await readShare(hash)).settings
  const glass = link('River Glass')
  const crimson = { wallpaper: 'Crimson', control: 'Gloss knob', label: 'Print' }
  for (const v of ['1.7.0', '1.8.0', '1.8.1', '1.9.0']) {
    const s = await open(glass + '&from=' + v)
    assert.deepEqual(s.macroLook, crimson)
    assert.equal(s.bloom, 41)
    if (v !== '1.7.0') assert.equal(s.sunRelief, 70)
  }
  const recent = await open(glass + '&from=1.10.0')
  assert.equal(recent.sunRelief, 70)
  assert.equal(recent.macroLook.wallpaper, 'Ruins')
  assert.deepEqual((await open(glass)).macroLook, recent.macroLook)
  const own = { wallpaper: 'Ice', control: 'Slider', label: 'Masking tape' }
  const custom = await open(link('Single Thread', { macroLook: own }) + '&from=1.8.1')
  assert.deepEqual(custom.macroLook, own)
  const tour = wire('tour', { name: 'Original panels', loop: false, cues: [
    { scene: 'Lantern Hollow', hold: 8, mode: 'Cut', in: 1, out: 1, patch: { $mix: 1, bloom: 41 } },
  ] })
  assert.equal((await readTour(tour + '&from=1.9.0')).cues[0].settings.macroLook.wallpaper, 'Lava')
})

test('release hints use one exact version and still validate the original edits', async () => {
  const { camera } = JSON.parse(await readFile('tests/fixtures/mix-v1.json', 'utf8'))
  const link = patch => wire('scene', ['Inside the Plume', patch, camera, 7, 6, 12, true])
  const hash = link({ $mix: 1, spray: 82 })
  const before = JSON.parse(await readShare(hash + '&from=1.7.0')).settings
  assert.deepEqual([before.framePitch, before.lensMm, before.spray], [7, 85, 82])
  for (const extra of ['&from=', '&from=1.8', '&from=1.8.0&from=1.9.0', '&from=1.8.9', '&from=constructor'])
    await assert.rejects(readShare(hash + extra))
  for (const bad of [null, [], { $mix: 2 }, { $mix: 1, wrong: 1 }, { $mix: 1, spray: -50 }])
    await assert.rejects(readShare(link(bad) + '&from=1.7.0'))
})

test('a dated mix keeps its original sends while an undated scene gets the new balance', async () => {
  const { camera } = JSON.parse(await readFile('tests/fixtures/mix-v1.json', 'utf8'))
  const name = 'Lunar Dub'
  const old = { $mix: 1, audioEcho: 90, audioOrbit: 73, bloom: 41 }
  const hash = wire('scene', [name, old, camera, 7, 6, 12, true])
  const current = JSON.parse(await readShare(hash)).settings
  for (const version of ['1.20.0', '1.21.0', '1.22.0']) {
    const dated = JSON.parse(await readShare(hash + '&from=' + version)).settings
    assert.equal(current.audioMixGrainsTapeA, preset(presetIndex(name)).audioMixGrainsTapeA)
    assert.ok(current.audioMixGrainsTapeA > -60)
    assert.equal(dated.audioMixGrainsTapeA, -60)
    for (const s of [current, dated]) {
      assert.equal(s.bloom, 41)
      assert.ok(!('audioEcho' in s || 'audioOrbit' in s))
    }
    const patch = { ...old, audioMixGrainsTapeA: -7.25, audioReturnEchoBypass: 0 }
    const stop = { scene: name, hold: 8, mode: 'Cut', in: 1, out: 1, patch }
    const tour = await readTour(wire('tour', { name: 'Old mix', loop: false, cues: [stop] }) + '&from=' + version)
    assert.equal(tour.cues[0].settings.audioMixGrainsTapeA, -7.25)
    assert.equal(tour.cues[0].settings.audioReturnEchoBypass, 0)
  }
})
