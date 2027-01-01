import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { deflateSync } from 'node:zlib'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: ['settings', 'config', 'share', 'tours', 'crossfader', 'camera', 'dynamics', 'macros', 'modulation']
      .map(name => `export * from './packages/waterfall-core/src/sim/${name}'`).join('\n'),
  },
  platform: 'node', format: 'esm', bundle: true, write: false, minify: true, target: 'es2022',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const file = JSON.parse(await readFile('tests/fixtures/mix-v1.json', 'utf8'))
const index = m.presetIndex(file.preset)
const base = 'https://example.org/'
const hash = async url => new URL(await url).hash
const wire = (kind, data) => '#' + kind + '=1.' + deflateSync(JSON.stringify(data)).toString('base64url')
const scene = (patch, ...tail) => wire('scene', [file.preset, patch, file.camera, 7, 6, 12, true, ...tail])
const tour = data => ({
  name: 'Five independent voices', loop: true,
  cues: [{ scene: file.preset, hold: 12, mode: 'Cut', in: 1, out: 1, ...data }],
})
const read = text => m.restoreScene(text, new m.CameraRig(), new m.Simulation()).settings
const restore = patch => m.validateSettings(m.restorePatch(index, patch, () => Error('Invalid patch')))
const split = { Apollo: 'Field', Scripture: 'Field', Brin: 'Drone', City: 'Drone', Infinity: 'Drums' }
const voices = { audioApollo: 17, audioScripture: 42, audioBrin: 32, audioCity: 5, audioInfinity: 57 }
const range = { min: -62, max: 75, scale: 82, curve: 1.27 }
const legacy = {
  ...voices, worksEnabled: true,
  audioMixFieldDry: -13.125, audioMixFieldPan: -31, audioMixFieldMute: 1, audioMixFieldSolo: 1,
  audioMixFieldTapeA: -12, audioMixFieldTapeB: -17, audioMixFieldMidQ: 3.42,
  audioReturnEchoBypass: 0, audioReturnReverbBypass: 0,
  audioToneFieldModel: 3, audioToneFieldLow: -2, audioFxFieldTapeBypass: 0, audioFxFieldHoleSize: 77,
  audioMixDroneBass: 6.5, audioMixDroneDry: -60, audioFxDroneGlueMix: 43,
  audioMixDrumsMute: 1, audioMixDrumsTapeA: -28.125, audioToneDrumsHigh: -3,
  effectChains: { Field: ['BLKH0LE', 'Tape', 'EQ', 'Glue'], Drone: [], Drums: ['Reverb', 'Tape'] },
  routes: { audioMixFieldPan: 17, audioFxDroneGlueMix: 1, audioToneDrumsHigh: 2 },
  routeAmounts: { audioMixFieldPan: { 16: -.45 }, audioFxDroneGlueMix: { 1: .25 } },
  routeRanges: { audioMixFieldPan: { 1: range } }, chainLanes: { audioMixFieldPan: 2 },
}
const stripKeys = parent => Object.keys(m.controls).filter(key => ['Mix', 'Fx', 'Tone'].some(
  kind => key.startsWith('audio' + kind + parent),
))

function checkLegacy(s) {
  for (const [child, parent] of Object.entries(split)) {
    for (const key of stripKeys(parent)) {
      const to = key.replace(parent, child)
      assert.equal(s[to], legacy[key] ?? s[key], to)
      for (const field of ['routes', 'routeAmounts', 'routeRanges', 'chainLanes'])
        assert.deepEqual(s[field][to], s[field][key], field + '.' + to)
    }
    assert.deepEqual(s.effectChains[child], legacy.effectChains[parent])
  }
  assert.equal(s.audioScriptureCollection, 0)
  assert.equal(s.worksSpill, 8)
  assert.equal(s.worksSpeed, .48)
  assert.equal(s.worksGate, .61)
  assert.equal(s.worksDivider, false)
  assert.equal(s.audioReturnEchoBypass, 0)
  assert.equal(s.audioReturnReverbBypass, 0)
  assert.notEqual(s.routeRanges.audioMixApolloPan[1], s.routeRanges.audioMixFieldPan[1])
  assert.notEqual(s.routeAmounts.audioMixApolloPan, s.routeAmounts.audioMixScripturePan)
  const live = m.modulate(s, 1, { value: 0, lane: id => id === 2 ? .6 : 0 })
  assert.equal(live.audioMixScripturePan, live.audioMixFieldPan)
  assert.equal(live.audioFxCityGlueMix, live.audioFxDroneGlueMix)
}

test('old files, cue JSON, links and both A/B slots inherit the original channel with its automation', async () => {
  const settings = { ...file.settings, ...legacy }
  const mix = {
    a: { preset: file.preset, patch: legacy }, b: { preset: file.preset, patch: { audioCity: 72, audioMixDronePan: 65 } },
    position: .25, swapped: false, mode: 'Soft morph', shape: {}, seconds: 4, loop: false,
  }
  const json = JSON.stringify({ ...file, settings, crossfader: mix })
  checkLegacy(read(json))
  checkLegacy(m.parseTour(JSON.stringify(tour({ settings }))).cues[0].settings)
  checkLegacy((await m.readTour(wire('tour', tour({ patch: legacy })))).cues[0].settings)
  for (const text of [await m.readShare(scene(legacy, mix)), await m.readShare(await hash(m.shareURL(json, base)))]) {
    checkLegacy(read(text))
    const restored = m.Crossfader.restore(JSON.parse(text).crossfader)
    checkLegacy(restored.slot('A').settings)
    assert.equal(restored.slot('B').settings.audioMixCityPan, 65)
  }
})

test('every historical mix, analog and insert dial migrates, with explicit child settings winning', () => {
  const patch = { ...voices }
  for (const parent of new Set(Object.values(split))) {
    assert.ok(stripKeys(parent).length > 60)
    for (const key of stripKeys(parent)) {
      const [, lo, hi] = m.controls[key]
      patch[key] = m.defaults[key] === hi ? lo : hi
    }
  }
  const all = restore(patch)
  for (const [child,parent] of Object.entries(split))
    for (const key of stripKeys(parent)) assert.equal(all[key.replace(parent,child)], patch[key], key)

  const partial = {
    ...legacy, audioMixApolloPan: 0, audioScriptureCollection: 4, worksSpill: 0,
    effectChains: { ...legacy.effectChains, Apollo: [] },
    routes: { ...legacy.routes, audioMixApolloPan: 4 },
    routeAmounts: { ...legacy.routeAmounts, audioMixApolloPan: { 4: .6 } },
  }
  const copy = structuredClone(partial)
  const s = restore(partial)
  assert.deepEqual(partial, copy)
  assert.equal(s.audioMixApolloPan, 0)
  assert.equal(s.audioMixScripturePan, -31)
  assert.equal(s.routes.audioMixApolloPan, 4)
  assert.deepEqual(s.routeAmounts.audioMixApolloPan, { 4: .6 })
  assert.deepEqual(s.effectChains.Apollo, [])
  assert.equal(s.audioScriptureCollection, 4)
  assert.equal(s.worksSpill, 0)
})

test('the legacy balance comes from the named preset even if its fader was absent from the patch', () => {
  const name = 'Event Horizon', i = m.presetIndex(name)
  const base = { ...m.preset(i), ...m.formerScene(name) }
  assert.notEqual(base.audioMixDronePan, m.defaults.audioMixDronePan)
  const old = m.restorePatch(i, { audioBrin: 23 }, assert.fail, name)
  assert.equal(old.audioMixBrinPan, base.audioMixDronePan)
  const current = { ...base, audioBrin: 23, audioMixDronePan: 40 }
  assert.deepEqual(m.restorePatch(i, m.presetPatch(i, current), assert.fail), current)
})

test('historical Room automation migrates to Return B before copying, with no new return path', () => {
  const s = restore({
    audioScripture: 8, audioMixFieldRoom: -8,
    routes: { audioMixFieldRoom: 1 }, routeRanges: { audioMixFieldRoom: { 1: { ...range, min: -59, max: -2 } } },
  })
  assert.equal(s.audioMixScriptureTapeB, -14)
  assert.equal(s.routes.audioMixScriptureTapeB, 1)
  assert.deepEqual(s.routeRanges.audioMixScriptureTapeB[1], { ...range, min: -60, max: -8 })
  assert.equal(s.audioReturnReverbBypass, 0)
  assert.equal(s.audioTapeBHeadBypass, 1)
  assert.ok(!('audioMixScriptureRoom' in s) && !('audioMixFieldRoom' in s.routes))
})

test('only active or mapped sources inherit racks, including zero-level macro fade-ins', () => {
  const slot = { ...m.preset(index), audioMixDronePan: -24 }
  const target = key => m.makeTarget(slot, 'macro1', key)
  const bank = targets => Array.from({length: 8}, (_,i)=>({label:'Dial '+i, targets: i ? [] : targets}))
  const patch = {
    audioMixDronePan: -24, audioFxDroneHoleSize: 79, audioFxFieldTapeBypass: 0, audioScripture: 0, audioApollo: 0,
    audioCity: 0, audioBrin: 0, audioInfinity: 0, audioMixFieldMute: 1,
    effectChains: { Drone: ['BLKH0LE'], Field: ['Reverb', 'Tape'] },
    routes: { audioScripture: 1 }, macroMap: bank([target('audioCity'), target('audioMixDronePan')]),
  }
  const s = restore(patch)
  assert.deepEqual(s.effectChains.Scripture, patch.effectChains.Field)
  assert.equal(s.audioScriptureCollection, 0)
  assert.deepEqual(s.effectChains.City, ['BLKH0LE'])
  assert.equal(s.audioFxCityHoleSize, 79)
  assert.equal(s.effectChains.Apollo, undefined)
  assert.equal(s.effectChains.Brin, undefined)
  assert.equal(s.audioFxApolloTapeBypass, 1)
  assert.equal(s.audioMixApolloMute, 0)
  assert.equal(s.worksSpill, m.defaults.worksSpill)
  const targets = s.macroMap[0].targets
  assert.deepEqual(targets.map(t => t.key), ['audioCity','audioMixDronePan','audioMixCityPan'])
  assert.equal(m.targetValue(targets[1], 84), m.targetValue(targets[2], 84))
  const full = bank(stripKeys('Drone').slice(0,m.maxMacroTargets).map(target))
  assert.deepEqual(restore({ ...patch, audioCity: 20, macroMap: full }).macroMap, full)
})

test('modern sparse saves keep child defaults independent of edited parents in scenes, A/B and tours', async () => {
  const s = { ...m.preset(index), ...legacy }
  const patch = m.presetPatch(index, s)
  assert.equal(patch.$mix, 1)
  assert.equal(patch.audioMixScriptureMute, undefined)
  assert.equal(patch.audioScriptureCollection, undefined)
  assert.equal(patch.worksSpill, undefined)
  assert.deepEqual(restore(patch), s)
  const x = new m.Crossfader({ index, settings: s }, index)
  x.seek(1)
  x.edit({ ...s, audioMixCityPan: 44, audioMixBrinPan: -34 })
  const snapshot = x.serialize()
  assert.deepEqual(m.Crossfader.restore(snapshot).slot('A').settings, s)
  const json = m.sceneJSON(s, new m.CameraRig(), new m.Simulation(), index, snapshot)
  const share = await m.readShare(await hash(m.shareURL(json, base)))
  assert.deepEqual(read(share), read(json))
  const mix = m.Crossfader.restore(JSON.parse(share).crossfader)
  assert.deepEqual(mix.slot('A').settings, s)
  assert.deepEqual(mix.slot('B').settings, x.slot('B').settings)
  const cue = await m.readTour(await hash(m.tourURL(tour({ settings: s }), base)))
  assert.deepEqual(cue.cues[0].settings, s)
})

test('a version marker never masks invalid legacy rows, unknown settings or future revisions', async () => {
  for (const patch of [
    { $mix: 2 }, { $mix: true }, { $mix: 1, typo: 3 }, { ...legacy, routes: { audioMixFieldPan: 33 } },
    { ...legacy, effectChains: { Field: ['EQ','EQ'] } }, { ...legacy, audioFxDroneGlueSource: .5 },
  ]) await assert.rejects(m.readShare(scene(patch)))
})

test('authored mixes keep their original positioning and parallel tape sends on separate channels', () => {
  const state = name => m.preset(m.presetIndex(name))
  for (const [name, pan] of [['A Slower Signal', 3], ['Brïn Éo', 13]]) {
    assert.equal(state(name).audioMixBrinPan, pan, name)
  }
  for (const name of ['The Offshore Hours', 'Coral Interval', 'A School of Lanterns', 'Slow Water Radio']) {
    const settings = state(name)
    assert.equal(settings.audioMixInfinityTapeB, -17, name)
    assert.equal(settings.audioMixInfinityDry, -1, name)
    assert.equal(settings.audioMixBrinTapeB, -1.5, name)
  }
})

test('old direct processing disappears without moving an insert, send or live assignment', async () => {
  const removed = {
    audioDrive: 95, audioCutoff: 320, audioEcho: 82, audioOrbit: 78,
    audioDriveOff: 1, audioCutoffOff: 0, audioEchoOff: 0, audioOrbitOff: 1,
  }
  const pan = m.rangedTarget('audioMixFallsPan', 0, 50)
  const targets = [{ ...pan, key: 'audioOrbit' }, pan]
  const patch = {
    $mix: 1, ...removed, audioMixFallsTapeA: -15, audioReturnEchoBypass: 0,
    effectChains: { Master: ['Dotted', 'EQ'] }, audioFxMasterDottedMix: 26,
    routes: { audioOrbit: 1, audioMixFallsPan: 1 },
    routeAmounts: { audioOrbit: { 1: .3 }, audioMixFallsPan: { 1: -.25 } },
    routeRanges: { audioOrbit: { 1: range }, audioMixFallsPan: { 1: range } },
    chainLanes: { audioEcho: 1, audioMixFallsPan: 2 },
    macroMap: m.macros(m.defaults).map(({ label }, i) => ({ label, targets: i ? [] : targets })),
    octopus: { source: 'flow', targets },
    explorerFolders: [{ id: 'first', parent: '', name: 'My knobs', note: '',
      links: [{ key: 'audioEcho' }, { key: 'audioMixFallsPan' }, { key: 'futureControl' }] }],
  }
  const mix = {
    a: { preset: file.preset, patch }, b: { preset: file.preset, patch },
    position: .25, swapped: false, mode: 'Soft morph', shape: {}, seconds: 4, loop: false,
  }
  const json = await m.readShare(scene(patch, mix))
  const saved = await m.readShare(await hash(m.shareURL(json, base)))
  const opened = m.Crossfader.restore(JSON.parse(saved).crossfader)
  for (const settings of [restore(patch), read(json), read(saved), opened.slot('A').settings, opened.slot('B').settings,
    (await m.readTour(wire('tour', tour({ patch })))).cues[0].settings, m.readTourPatch(patch, file.preset)]) {
    for (const key of Object.keys(removed)) assert.ok(!(key in settings || key in m.defaults || key in m.controls), key)
    assert.deepEqual(settings.effectChains.Master, ['Dotted', 'EQ'])
    assert.equal(settings.audioFxMasterDottedMix, 26)
    assert.equal(settings.audioMixFallsTapeA, -15)
    assert.equal(settings.audioReturnEchoBypass, 0)
    for (const name of ['routes', 'routeAmounts', 'routeRanges', 'chainLanes'])
      assert.deepEqual(settings[name], { audioMixFallsPan: patch[name].audioMixFallsPan })
    assert.deepEqual(settings.macroMap[0].targets, [pan])
    assert.deepEqual(settings.octopus, { source: 'flow', targets: [pan] })
    assert.deepEqual(settings.explorerFolders[0].links, [{ key: 'audioMixFallsPan' }, { key: 'futureControl' }])
  }
  assert.deepEqual(restore({ octopus: { source: 'audioEcho', targets: [pan] } }).octopus, m.defaults.octopus)
  const signal = {
    mode: 'Mix', solo: -1, bypass: false,
    sources: [{ lane: 'Manual', weight: 80, manual: 28, attack: 0, release: 0, mute: false }],
  }
  for (const source of ['flow', 'audioEcho', 'octopusInput']) {
    const before = { source, mix: signal, targets }
    const after = restore({ octopus: before, audioImageWidth: 160, audioImageBypass: 0 })
    assert.deepEqual(after.octopus, {
      source: source === 'audioEcho' ? m.defaults.octopus.source : source, mix: signal, targets: [pan],
    })
    assert.equal(after.audioImageWidth, 160)
    assert.equal(after.audioImageBypass, 0)
    assert.equal(before.targets.length, 2)
  }
  assert.throws(() => restore({ octopus: { source: 'audioEcho', targets, mix: { ...signal, solo: 4 } } }))
  const app = { ...removed, audioMixFallsPan: 7 }
  assert.deepEqual(m.readAppPatch(app, new Set(['audioMixFallsPan'])), { audioMixFallsPan: 7 })
  assert.throws(() => restore({ audioCutof: 900 }))
})
