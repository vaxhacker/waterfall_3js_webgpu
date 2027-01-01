import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    contents: `
      export { assignable } from './packages/waterfall-core/src/sim/destinations'
      export { editRoute } from './packages/waterfall-core/src/sim/routing'
      export { readFolders } from './packages/waterfall-core/src/sim/control-folders'
      export { collect, paste, without } from './packages/waterfall-core/src/ui/folder-library'
      export { ExplorerFolders } from './packages/waterfall-core/src/ui/explorer-folders'
      export { sceneJSON, restoreScene } from './packages/waterfall-core/src/sim/config'
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
      export { Simulation } from './packages/waterfall-core/src/sim/dynamics'
      export { readShare, shareURL } from './packages/waterfall-core/src/sim/share'
      export { manualField, readRecent } from './packages/waterfall-core/src/ui/recent-settings'
      export { legacyControlKey } from './packages/waterfall-core/src/sim/legacy-controls'
      export { applyPatch, sceneRecipe } from './packages/waterfall-core/src/sim/recipe'
      export { controls, defaults, preset, presets } from './packages/waterfall-core/src/sim/settings'
      export { choices, searchSettings, settingEditor, switches, textSettings } from './packages/waterfall-core/src/ui/catalog'
      export { displayValue } from './packages/waterfall-core/src/ui/parameter-help'
      export { macros, readMacros } from './packages/waterfall-core/src/sim/macros'
      export { macroKeys } from './packages/waterfall-core/src/sim/macro-dials'
      export { availableEffects } from './packages/waterfall-core/src/sim/effect-chains'
      export { channelIds, deviceKeys } from './packages/waterfall-core/src/sim/insert-design'
      export { studioOptions, studioValue, studioBeats, beatTime } from './packages/waterfall-core/src/ui/studio-options'
      export { beatScale } from './packages/waterfall-core/src/ui/beat-scale'
      export { divisions } from './packages/waterfall-core/src/sim/px24'
      export { describeChanges, valueText } from './packages/waterfall-core/src/ui/setting-changes'
      export { missingInsert, searchRows } from './packages/waterfall-core/src/ui/setting-availability'
      export { editRack } from './packages/waterfall-core/src/sim/rack-edit'
      export { resetScene, resetSetting, sceneChanges, structureChanges } from './packages/waterfall-core/src/sim/scene-changes'
      export { folderPieces } from './packages/waterfall-core/src/ui/scene-folders'
      export { moteKeys } from './packages/waterfall-core/src/sim/mote-layers'
      export { settingPlace } from './packages/waterfall-core/src/ui/setting-place'
      export { namesMix } from './packages/waterfall-core/src/ui/mix-controls'
      export { mixerAddress } from './packages/waterfall-core/src/ui/mixer-address'
      export { settingLocations } from './packages/waterfall-core/src/ui/setting-locations'
      export { folderTrail, placeOf, SettingTree } from './packages/waterfall-core/src/ui/setting-tree'
      export { cleanTag, SettingTags, tagLength } from './packages/waterfall-core/src/ui/setting-tags'
      export { LoadedScenes } from './packages/waterfall-core/src/ui/loaded-scenes'
      export { KeepFocus } from './packages/waterfall-core/src/ui/keep-focus'
      export { openBodies, treeTrail } from './packages/waterfall-core/src/ui/tree-view'
      export { ExplorerTree, fieldsIn, foldersIn, pruned, tagId, trailTo } from './packages/waterfall-core/src/ui/explorer-nodes'
      export { settingLabel } from './packages/waterfall-core/src/ui/catalog'
      export { inspectorPath } from './packages/waterfall-core/src/ui/paths'
      export { moversOf, movedBy } from './packages/waterfall-core/src/ui/setting-facts'
      export { jumpTo } from './packages/waterfall-core/src/ui/setting-place'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.webp': 'dataurl' },
  platform: 'node',
  bundle: true,
  format: 'esm',
  write: false,
  target: 'es2022',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const { applyPatch, defaults, preset, presets, folderPieces, SettingTags } = m
const settings = Object.keys(defaults).filter((key) =>
  typeof defaults[key] !== 'object' && defaults[key] !== undefined && !m.legacyControlKey(key))
const places = ['Fluid', 'World', 'Motion', 'Render']
const tree = () => new m.SettingTree(folderPieces)
const flat = (nodes) => nodes.flatMap((node) => [node, ...flat(node.children)])

test('every numeric setting is registered and each live destination accepts A–D and SC together', () => {
  const numeric = Object.keys(defaults).filter(key => typeof defaults[key] === 'number')
  assert.deepEqual(new Set(Object.keys(m.controls)), new Set(numeric))
  for (const key of numeric) {
    if (m.legacyControlKey(key)) continue // retained for old files only
    const wire = { routes: {}, routeAmounts: {}, routeRanges: {}, chainLanes: {} }
    if (!m.assignable(key)) {
      for (const bit of [1, 16]) assert.throws(() => m.editRoute(wire, { key, bit, amount: 1 }), /Invalid route destination/, key)
      continue
    }
    for (const bit of [1, 2, 4, 8, 16]) {
      const edit = bit === 16 ? { key, bit, lane: 8, amount: -.25 } : { key, bit, amount: .5 }
      Object.assign(wire, m.editRoute(wire, edit))
    }
    assert.equal(wire.routes[key], 31, key)
    assert.equal(wire.chainLanes[key], 8, key)
    assert.deepEqual(wire.routeAmounts[key], { 1: .5, 2: .5, 4: .5, 8: .5, 16: -.25 }, key)
  }
})

test('every generic editor follows its parameter, including numeric choices and repeated insert ports', () => {
  const { settingEditor, displayValue, controls, choices, switches, textSettings } = m
  for (const key of Object.keys(controls)) {
    const editor = settingEditor(key)
    assert.equal(editor.key, key)
    const [, min, max, step] = controls[key]
    if (editor.kind === 'indexed') {
      assert.deepEqual([max - min + 1, step], [editor.options.length, 1], key)
      assert.ok(editor.options.every(name => typeof name === 'string' && name.trim()), key)
      assert.equal(displayValue(key, min), editor.options[0], key)
      assert.equal(displayValue(key, max), editor.options.at(-1), key)
    } else if (editor.kind === 'steps') {
      assert.deepEqual([min, max, step], [0, 65535, 1], key)
      assert.equal(displayValue(key, 3), '2 of 16 steps')
    } else if (editor.kind === 'switch') {
      assert.deepEqual([min, max, step], [0, 1, 1], key)
      assert.equal(displayValue(key, 0), 'off')
      assert.equal(displayValue(key, 1), 'on')
    } else assert.ok(editor.kind === 'slider' || editor.kind === 'number', key)
    if (key.endsWith('Seed')) assert.equal(editor.kind, 'number', key)
  }
  for (const [key, [, options]] of Object.entries(choices)) {
    assert.deepEqual(settingEditor(key), { key, kind: 'select', options })
  }
  for (const key of Object.keys(switches)) assert.equal(settingEditor(key).kind, 'switch', key)
  for (const key of Object.keys(textSettings)) assert.equal(settingEditor(key).kind, 'structured', key)
  for (const key of ['flow', 'lip', 'spray', 'foam', 'pines']) assert.equal(settingEditor(key).kind, 'slider', key)
  assert.equal(settingEditor('audioSpiritHold').kind, 'switch')
  assert.equal(settingEditor('terrainSeed').kind, 'number')
  assert.equal(settingEditor('audioBreakKit').kind, 'indexed')
  assert.equal(displayValue('audioBreakKit', 1), 'Legowelt · Punch')
  assert.equal(displayValue('audioSongType', 6), 'Keel-billed Toucan')
  for (const track of m.channelIds) {
    assert.equal(settingEditor(m.deviceKeys(track).audioFlightPattern).kind, 'steps')
    for (const key of ['audioConverterClock', 'audioEqAType', 'audioGlueLookahead']) {
      const editor = settingEditor(m.deviceKeys(track)[key])
      assert.equal(editor.kind, 'indexed')
      assert.equal(editor.options, settingEditor(key).options)
    }
  }
})

test('every setting has one place in the tree, and those of the scene keep their folder', () => {
  // Populate all twelve slots and every insert. The inventory still has to
  // contain every setting exactly once when all of them have a destination.
  const targets = m.macros(defaults).flatMap((slot) => slot.targets)
  const macroMap = m.readMacros(m.macroKeys.map((label, i) => ({ label, targets: [targets[i]] })))
  let full = { ...defaults, macroMap }
  for (const strip of tree().nodes(defaults).find((top) => top.id === 'Mixer').children)
    for (const device of strip.children) {
      if (!device.unused) continue
      const { track, device: effect } = m.mixerAddress(device.unused)
      full = { ...full, ...m.editRack(full, track, { add: effect }) }
    }
  const nodes = tree().nodes(full)
  assert.deepEqual(nodes.map((top) => top.label), [...places, 'Color', 'Mixer', 'Input', 'Macros', 'Apps', 'A/B'])
  const all = flat(nodes)
  assert.equal(new Set(all.map((node) => node.id)).size, all.length, 'Two folders share an id')
  assert.equal(all.filter((node) => node.unused).length, 0)
  const seen = new Map()
  for (const node of all) for (const key of places.includes(node.id.split(' › ')[0]) ? [] : node.fields) {
    assert.ok(!seen.has(key), `${key} is in ${seen.get(key)} and ${node.id}`)
    seen.set(key, node.id)
  }
  for (const key of settings) {
    const trail = m.folderTrail(nodes, key)
    const home = trail.at(-1)
    assert.ok(home, `No folder for ${key}`)
    if (places.includes(trail[0].id)) {
      assert.ok(!seen.has(key), key)
      assert.ok(home.named.includes(key), `${home.id} does not name ${key}`)
      // A section inside a folder is a list. The folder above draws it too.
      assert.ok(home.pieces.length || (home.inner && home.fields.includes(key)), `${home.id} has no controls for ${key}`)
    } else assert.equal(seen.get(key), home.id, key)
  }
  assert.equal(seen.size + settings.filter((key) => places.includes(m.placeOf(key).split(' › ')[0])).length, settings.length)
  for (const top of nodes) assert.equal(top.count, settings.filter((key) => m.placeOf(key).split(' › ')[0] === top.id).length, top.id)
})

test('Explorer folders contain settings, never standalone app launchers', () => {
  const nodes = tree().nodes(defaults)
  for (const folder of flat(nodes)) {
    if (!folder.pieces.length || folder.id === 'A/B') continue
    assert.ok(places.includes(folder.id.split(' › ')[0]), folder.id)
    assert.ok(flat([folder]).some(child => child.named.length), `${folder.id} has no settings`)
  }
  for (const key of [...m.moteKeys, 'orbCount', 'dropTaper', 'demo', 'julia', 'chainGain', 'audioLevel']) {
    const home = m.folderTrail(nodes, key).at(-1)
    assert.ok(home.fields.includes(key), `${key} needs an individual row`)
    if (m.moteKeys.includes(key)) assert.equal(m.settingPlace(key).app, 'dryft')
  }
})

test('every preset exposes exactly its assigned macros, including after scene changes', () => {
  const model = tree()
  const folder = (scene) => model.nodes(scene).find((node) => node.id === 'Macros')
  for (const [index, scene] of presets.entries()) {
    const s = preset(index)
    const assigned = m.macros(s).flatMap(({ targets }, i) => targets.length ? [m.macroKeys[i]] : [])
    assert.deepEqual(folder(s).fields, assigned, scene.name)
    assert.equal(folder(s).count, assigned.length, scene.name)
    assert.deepEqual(m.searchRows(s, m.macroKeys), assigned, scene.name)
  }
  // Two banks can have the same length and a hole in different positions.
  const s = preset(0)
  const without = (index) => ({
    ...s, macroMap: m.macros(s).map((slot, i) => i === index ? { label: 'Missing link', targets: [] } : slot),
  })
  const first = without(0)
  assert.equal(folder(first).fields[0], 'macro2')
  assert.ok(!m.searchSettings('Missing link', first).includes('macro1'))
  assert.ok(!m.searchSettings('macro 1', first).includes('macro1'))
  assert.deepEqual(folder(without(1)).fields.slice(0, 2), ['macro1', 'macro3'])
  assert.deepEqual(folder(s).fields.slice(0, 2), ['macro1', 'macro2'])
})

test('controller feedback lives in Motion and uses ordinary searchable sliders', () => {
  const nodes = tree().nodes(defaults)
  const home = 'Motion › Controller feedback'
  const keys = m.settingLocations[home].split(' ')
  assert.equal(keys.length, 7)
  const results = m.searchSettings('haptics', defaults)
  for (const key of keys) {
    assert.ok(results.includes(key), key)
    assert.equal(m.folderTrail(nodes, key).at(-1).id, home)
    assert.ok(m.assignable(key))
  }
})

test('the tree has the folders of the scene, in their order', () => {
  const nodes = tree().nodes(defaults)
  for (const place of places) {
    const titles = folderPieces.get(place).map(({ folder }) => folder).filter(Boolean)
    assert.deepEqual(nodes.find((top) => top.id === place).children.map((node) => node.label), titles)
    // A generated location that names no folder would be unreachable.
    const known = new Set(titles)
    for (const path of Object.keys(m.settingLocations)) {
      const [top, folder] = path.split(' › ')
      if (top === place && folder) assert.ok(known.has(folder), path)
    }
  }
})

test('Farbank is the only home of the mistfall settings', () => {
  const nodes = tree().nodes(defaults)
  const keys = Object.keys(defaults).filter(key => key.startsWith('mistfall'))
  for (const term of ['Farbank', 'mistfall', 'falling fog'])
    assert.equal(m.searchSettings(term, defaults)[0], 'mistfall', term)
  assert.deepEqual(new Set(m.settingLocations['Apps › Farbank'].split(' ')), new Set(keys))
  for (const key of keys) assert.equal(m.folderTrail(nodes, key).at(-1).id, 'Apps › Farbank', key)
  assert.ok(!folderPieces.get('Fluid').some(piece => piece.folder === 'Mistfall'))
})

test('a scene folder lists every control it draws, also those that belong to an app', () => {
  const nodes = new Map(flat(tree().nodes(defaults)).map((node) => [node.id, node]))
  const missing = []
  for (const [path, keys] of Object.entries(m.settingLocations)) {
    if (!places.includes(path.split(' › ')[0])) continue
    // A material in a path, such as Kool-Aid, is a condition and no folder.
    const node = nodes.get(path) ?? nodes.get(path.split(' › ')[0])
    missing.push(...keys.split(' ').filter((key) => settings.includes(key) && !node.named.includes(key)).map((key) => `${path}: ${key}`))
  }
  assert.deepEqual(missing, [])
  assert.deepEqual(nodes.get('Fluid').named.slice(0, 3), ['fluidity', 'vibrance', 'liquid'])
})

test('an effect outside its chain is one row until it is added', () => {
  const model = tree()
  const falls = (s) => model.nodes(s).find((top) => top.id === 'Mixer').children.find((strip) => strip.label === 'Falls')
  const before = model.nodes(defaults)
  assert.equal(model.nodes({ ...defaults, flow: 12 }), before, 'Ordinary edits must not rebuild the tree')
  const reverb = falls(defaults).children.find((node) => node.label === 'Reverb insert')
  assert.equal(reverb.note, 'not in use')
  assert.ok(reverb.unused)
  assert.deepEqual([reverb.fields, reverb.children, !!reverb.filled], [[], [], false])
  const added = falls({ ...defaults, ...m.editRack(defaults, 'Falls', { add: 'Reverb' }) }).children.find((node) => node.label === 'Reverb insert')
  assert.ok(added.fields.length > 5 && !added.unused && !added.note)
  // The scene's own rows stay few: rows, not hundreds of dead settings.
  const rows = flat(before.find((top) => top.id === 'Mixer').children)
  assert.ok(rows.filter((node) => node.unused).length > 80)
})

test('search offers exactly one preview per missing insert with numeric settings across every strip, then exposes its controls', () => {
  const strips = ['Master', ...m.channelIds]
  const scene = { ...defaults, effectChains: Object.fromEntries(strips.map((track) => [track, []])) }
  const full = { ...scene, effectChains: Object.fromEntries(strips.map((track) => [track, m.availableEffects(track)])) }
  const missing = settings.filter((key) => m.missingInsert(scene, key))
  const previews = m.searchRows(scene, missing)
  // EQ+ stores an entire circuit. Its preview belongs to Add effect,
  // without a made-up slider address in the settings search.
  const numeric = strips.flatMap(track => m.availableEffects(track)
    .filter(effect => effect !== 'EQ+').map(effect => `${track}/${effect}`))
  assert.deepEqual(new Set(previews.map((key) => m.missingInsert(scene, key))), new Set(numeric))
  assert.equal(previews.length, numeric.length)
  assert.deepEqual(m.searchRows(full, missing), missing)
  for (const key of ['audioLimiterGain', 'audioReturnReverbBypass', 'audioReturnEchoMs', 'audioLevel']) {
    assert.equal(m.missingInsert(scene, key), undefined, key)
  }
  const matches = m.searchSettings('falls reverb mix', scene)
  assert.equal(matches[0], 'audioFxFallsReverbMix')
  assert.deepEqual(m.searchRows(scene, matches), [matches[0]])
  const added = applyPatch(scene, m.editRack(scene, 'Falls', { add: 'Reverb' }))
  assert.deepEqual(m.searchRows(added, matches), matches)
  const removed = applyPatch(added, m.editRack(added, 'Falls', { remove: 'Reverb' }))
  assert.deepEqual(m.searchRows(removed, matches), [matches[0]])
})

const explore = (base, more = {}) => ({ base, scene: [], changed: [], favorites: [], tags: [], whole: false, ...more })
const every = (nodes) => nodes.flatMap((node) => [node, ...every(node.children ?? [])])

test('one tree holds the branches and every folder, down to each setting', () => {
  const model = new m.ExplorerTree()
  const base = { ...defaults }
  const nodes = model.nodes(explore(base, {
    scene: ['flow', 'bankStart'], changed: ['bankStart'], favorites: ['bloom', 'bankStart'],
    tags: [{ name: 'Night › shoot #1', keys: ['bankStart', 'wind'] }, { name: 'night', keys: ['flow'] }],
  }))
  assert.deepEqual(nodes.map((node) => node.label), ['This scene', 'Changed', 'Favorites', 'Tags', 'Recent', ...places, 'Color', 'Mixer', 'Input', 'Macros', 'Apps', 'A/B'])
  assert.deepEqual(nodes.slice(0, 4).map((node) => node.count), [2, 1, 2, 2])
  const held = new m.ExplorerTree().nodes(explore(base, { changed: ['bankStart', 'flow'], restored: new Set(['bankStart']) }))[1]
  assert.deepEqual([held.count, m.fieldsIn(held).length], [1, 2], 'a row that waits to go is not counted')
  const all = every(nodes)
  assert.equal(new Set(all.map((node) => node.id)).size, all.length, 'two rows share an id')
  assert.equal(all.filter((node) => node.field === 'bankStart').length, 5, 'one row in each branch and one in its folder')
  for (const node of all) {
    const trail = m.trailTo(nodes, node.id)
    assert.equal(trail.at(-1), node, node.id)
    if (node.field) assert.ok(!node.children, node.id)
  }
  const named = new Set(all.map((node) => node.field))
  const hidden = settings.filter((key) => !named.has(key) && !m.missingInsert(base, key) && !m.macroKeys.includes(key))
  assert.deepEqual(hidden, [], 'settings without a row')
  assert.deepEqual(m.trailTo(nodes, 'Fluid › Pool & shoreline › Gone').map(({ id }) => id), ['Fluid', 'Fluid › Pool & shoreline'], 'what is gone ends at the folder above')
  assert.deepEqual(m.fieldsIn(nodes[3]), ['bankStart', 'wind', 'flow'])
  assert.deepEqual(m.foldersIn(nodes[1]), ['~changed', '~changed › Fluid', '~changed › Fluid › Pool & shoreline'])
})

test('a jump to Turbulence goes to the app that owns it', () => {
  const model = new m.ExplorerTree()
  for (const riverEnabled of [false, true]) for (const riverLinked of [false, true]) {
    const s = { ...defaults, riverEnabled, riverLinked }, home = model.home(s, 'turbulence')
    assert.equal(home.id, 'Apps › Hydrodynamics')
    assert.ok(home.named.includes('turbulence'))
    // The path that a row prints names the same folder.
    assert.equal(m.inspectorPath('turbulence', riverLinked, riverEnabled), home.id)
  }
  assert.equal(m.inspectorPath('riverSpeed', true, false), 'Apps › Upstream River')
})

test('rack and Explorer use the same menu on every source, return and Master', () => {
  const mapped = Object.keys(m.controls).filter(key => m.studioOptions(key))
  for (const key of mapped) {
    const list = m.studioOptions(key)
    assert.deepEqual(m.controls[key].slice(1, 4), [0, list.length - 1, 1], key)
    assert.equal(new Set(list).size, list.length, key)
    for (const [i, label] of list.entries()) {
      assert.equal(m.studioValue(key, i), label, key)
      assert.equal(m.valueText(key, i), label, key)
    }
    assert.equal(m.studioValue(key, .5), undefined)
    assert.equal(m.studioValue(key, list.length), undefined)
  }
  const expected = {
    audioVentLength: '4 bars', audioEchoClock: '4 per beat',
    audioFlightBank: 'Studio', audioFlightValve: '12AX7', audioFlightLeft: '3 per beat', audioFlightRight: '3 per beat',
    audioConverterValve: '12AX7', audioConverterSockets: 'After', audioTankValve: '12AX7', audioTankModel: 'Clock hall',
    audioWarmValve: '12AX7', audioWarmStock: 'Ferric', audioTapeStock: 'Ferric', audioTapeRecordValve: '12AX7',
    audioTapePlayValve: '12AX7', audioEchoStock: 'Ferric', audioEchoRecordValve: '12AX7',
    audioEchoPlayValve: '12AX7', audioEchoCoils: 'Three springs',
  }
  for (const id of [...m.channelIds, 'Master']) {
    const keys = m.deviceKeys(id)
    for (const [field, label] of Object.entries(expected)) {
      assert.equal(m.studioOptions(keys[field])?.[1], label, keys[field])
    }
    assert.deepEqual(m.studioOptions(keys.audioGlueModel),
      ['Clean', 'Opto', 'FET', 'VCA', 'Vari-Mu', 'Vintage tube', 'Diode bridge'], keys.audioGlueModel)
    assert.equal(m.studioOptions(keys.audioWarmGrid), undefined)
  }
  for (const prefix of ['audioTape', 'audioTapeA', 'audioTapeB']) {
    assert.equal(m.studioValue(prefix + 'RecordValve', 2), '12AU7')
    assert.equal(m.studioValue(prefix + 'Stock', 2), 'High output')
  }
  assert.equal(m.studioValue('audioTankModel', 2), 'Steel plate')
  assert.equal(m.studioValue('audioReturnEchoGrid', 1), '6 per beat')
  assert.equal(m.studioValue('audioScriptureLeftNote', 4), '4 in 3 beats')
  assert.equal(m.studioValue('audioScriptureRightNote', 5), '1 beat')
  const key = m.deviceKeys('Falls').audioEchoPlayValve
  const change = m.describeChanges(defaults, { ...defaults, [key]: 2 }, [key]).get(key)
  assert.equal(change.was, 'Original')
  assert.equal(change.now, '12AU7')
})

test('beat strips get longer to the right, without rewriting the stored order or using fractions', () => {
  const check = scale => {
    const { beats, names, position } = scale
    let last = -1
    assert.equal(new Set(names).size, beats.length)
    for (let slot = 0; slot < beats.length; slot++) {
      const index = position(slot)
      assert.equal(position(index), slot)
      assert.ok(beats[index] > last, names[index])
      assert.doesNotMatch(names[index], /[/⁄¼½¾⅛⅜⅝⅞]/)
      last = beats[index]
    }
  }
  const mapped = Object.keys(m.controls).filter(key => m.studioBeats(key))
  for (const key of mapped) {
    const scale = m.studioBeats(key)
    check(scale)
    if (scale.stepsPerBeat) {
      const [, min, max, step] = m.controls[key]
      assert.equal(m.studioOptions(key), undefined)
      assert.equal(min, step)
      assert.equal(1 / step, scale.stepsPerBeat)
      assert.equal(scale.beats.length, max / step)
      for (const [i, n] of scale.beats.entries()) {
        assert.equal(n, (i + 1) * step)
        assert.equal(m.valueText(key, n), scale.names[i])
      }
      continue
    }
    assert.equal(m.studioOptions(key), scale.names)
    for (const [i, label] of scale.names.entries()) assert.equal(m.valueText(key, i), label)
  }
  check(m.beatScale(m.divisions.map(n => 1 / n)))
  assert.deepEqual(m.studioOptions('audioReturnEchoGrid'), ['8 per beat','6 per beat','4 per beat'])
  assert.equal(m.studioOptions('audioReturnEchoBeats').length, 17)
  assert.equal(m.studioValue('audioReturnEchoBeats', 7), '7 ticks')
  assert.equal(m.studioValue('audioDelayBeats', 0), 'Off')
  for (const id of [...m.channelIds, 'Master']) {
    const keys = m.deviceKeys(id)
    for (const field of ['audioFlightLeft', 'audioFlightRight', 'audioVentLength', 'audioEchoClock'])
      assert.ok(mapped.includes(keys[field]), keys[field])
    assert.equal(m.studioBeats(keys.audioVentLength).position(0), 8)
  }
})

test('long clocks count steps on the selected clock and respect inactive settings and repeat limits', () => {
  const s = { ...m.defaults, tempo: 90, audioTempo: 120, audioPanFordTail: 1, audioPanFordSync: 1 }
  const ms = (key, edit) => m.beatTime(key, m.studioBeats(key), { ...s, ...edit })
  assert.equal(ms('audioPanFordBeats', { audioPanFordBeats: 1.5 }), 750)
  assert.equal(ms('audioPanFordBeats', { audioPanFordBeats: 16, audioTempo: 40 }), 8000)
  assert.equal(ms('audioPanFordBeats', { audioPanFordTail: 0 }), undefined)
  assert.equal(ms('audioPanFordBeats', { audioPanFordSync: 0 }), undefined)
  for (const id of 'ABCD') {
    const key = `division${id}`, sync = `sync${id}`
    assert.equal(ms(key, { [sync]: true, [key]: 1.5 }), 1000)
    assert.equal(ms(key, { [sync]: false }), undefined)
    assert.equal(m.studioValue(key, 1.5), '1 beat + 2 steps')
    assert.equal(m.studioValue(key, 32), '8 bars')
    assert.equal(m.studioValue(key, 0.5), '2 per beat')
    assert.equal(m.studioValue(key, 0.1), undefined)
  }
})

test('rhythm readouts follow the right strip, free time, offsets, tempo and the SCRIPTURE limit', () => {
  const s = { ...m.defaults, audioTempo: 120, audioReturnEchoMs: 10, audioScriptureTiming: 1, audioScriptureLeft: 91 }
  const ms = (key, value) => m.beatTime(key, m.studioBeats(key), { ...s, [key]: value })
  const falls = m.deviceKeys('Falls'), master = m.deviceKeys('Master')
  s[falls.audioEchoTime] = 146
  s[master.audioEchoTime] = 233
  assert.equal(ms(falls.audioEchoClock, 0), 146)
  assert.equal(ms(master.audioEchoClock, 0), 233)
  assert.equal(ms(falls.audioEchoClock, 4), 375)
  assert.equal(ms(falls.audioFlightLeft, 3), 375)
  assert.equal(ms(falls.audioFlightRight, 4), 500)
  assert.equal(Math.round(ms(falls.audioFlightLeft, 1)), 167)
  assert.equal(ms(master.audioVentLength, 0), 16000)
  assert.equal(ms(master.audioVentLength, 8), 125)
  assert.equal(ms('audioScriptureLeftNote', 0), 91)
  for (let i = 0; i < 17; i++) {
    assert.equal(ms('audioReturnEchoBeats', i), Math.max(20, i * 62.5 + 10))
    if (i <= 8) assert.equal(ms('audioDelayBeats', i), i * 62.5)
  }
  s.audioTempo = 40
  assert.equal(ms('audioScriptureRightNote', 7), 1500)
  assert.equal(ms('audioReturnEchoGrid', 1), 250)
  assert.equal(ms(falls.audioEchoClock, 4), 1125)
  s.audioScriptureTiming = 0
  assert.equal(ms('audioScriptureRightNote', 7), undefined)
})

test('a branch keeps its rows until its settings change', () => {
  const model = new m.ExplorerTree()
  const before = model.nodes(explore({ ...defaults }, { changed: ['flow'] }))
  assert.equal(model.nodes(explore({ ...defaults, flow: 12 }, { changed: ['flow'] })), before)
  const after = model.nodes(explore({ ...defaults, flow: 12 }, { changed: ['flow', 'wind'] }))
  assert.deepEqual(after.flatMap((node, i) => node === before[i] ? [] : [node.id]), ['~changed'])
  assert.equal(model.inside(defaults, ['bankStart', 'opening', 'bloom']).get('Fluid'), 2)
})

test('one column offers the tools of a folder that are no setting', () => {
  const whole = every(new m.ExplorerTree().nodes(explore({ ...defaults }, { whole: true }))).filter((node) => node.whole)
  const wide = every(new m.ExplorerTree().nodes(explore({ ...defaults }))).filter((node) => node.whole)
  assert.equal(wide.length, 0)
  assert.equal(whole.length, [...folderPieces.values()].flat().length)
})

test('a search leaves the folders that hold matches, with their numbers', () => {
  const nodes = new m.ExplorerTree().nodes(explore({ ...defaults }, { favorites: ['bankStart'] }))
  const found = m.pruned(nodes, new Set(['bankStart', 'opening', 'audioFxFallsReverbMix']), defaults)
  assert.deepEqual(found.map(({ label, count }) => [label, count]), [['Favorites', 1], ['Fluid', 2], ['Mixer', 1]])
  assert.equal(every(found).at(-1).label, 'Reverb insert', 'an insert that is not in use stands for its settings')
  assert.deepEqual(m.pruned(nodes, new Set(), defaults), [])
})

test('the A/B folder has the controls of the mix besides its settings', () => {
  const folder = tree().nodes(defaults).find(({ id }) => id === 'A/B')
  assert.deepEqual(folder.pieces, [{ place: 'Mix', folder: '' }])
  assert.equal(folder.filled, true)
  assert.equal(folder.count, 12, 'they are no scene settings, so no number includes them')
  assert.equal(folder.children[0].fields.length, 12)
  const [row] = new m.ExplorerTree().nodes(explore({ ...defaults }, { whole: true })).at(-1).children
  assert.deepEqual([row.id, row.label], ['A/B#', 'Mix controls'])
})

test('only a search for the mix finds it', () => {
  for (const query of ['A/B', 'ab', 'a/b mix', 'Mix', 'crossfader', 'sweep', ' Loop ', 'Toaster', 'Morpheus']) assert.ok(m.namesMix(query), query)
  for (const query of ['', 'a', 'flow', 'water', 'scene', 'material', 'time', 'loop range', 'mixer']) assert.ok(!m.namesMix(query), query)
  const nodes = new m.ExplorerTree().nodes(explore({ ...defaults }))
  assert.deepEqual(m.pruned(nodes, new Set(), defaults, 'A/B').map(({ id, count }) => [id, count]), [['A/B', undefined]])
})

test('only open folders are given bodies', () => {
  const nodes = [{ id: 'a', label: 'A', filled: true, children: [{ id: 'b', label: 'B', filled: true }] }, { id: 'c', label: 'C', filled: true }]
  assert.deepEqual(m.openBodies(nodes, new Set(['b'])).map((n) => n.id), [], 'A folder inside a closed one is not on screen')
  assert.deepEqual(m.openBodies(nodes, new Set(['a', 'b'])).map((n) => n.id), ['a', 'b'])
  assert.deepEqual(m.treeTrail(nodes, 'b').map((n) => n.id), ['a', 'b'])
  assert.deepEqual(m.treeTrail(nodes, 'x'), [])
})

const comparable = (s) => Object.fromEntries(Object.entries(s).filter(([key]) => key !== 'lfoClock' && key !== 'macroMap'))

test('changes and resets return exactly to the loaded scene', () => {
  const pick = (list, not) => list.find((value) => value !== not)
  for (let i = 0; i < presets.length; i += 7) {
    const scene = preset(i)
    const name = presets[i].name
    assert.deepEqual(m.sceneChanges(scene, scene), [])
    assert.deepEqual(m.sceneChanges(scene, { ...scene }), [], name)
    const edited = applyPatch(scene, { flow: scene.flow === 3 ? 4 : 3 })
    assert.ok(m.sceneChanges(scene, edited).includes('flow'), name)
    const back = applyPatch(edited, m.resetSetting(scene, edited, 'flow'))
    assert.deepEqual(m.sceneChanges(scene, back), [], name)

    // These move other settings with them.
    const loaded = comparable(scene)
    for (const [key, value] of [
      ['theme', pick(m.choices.theme[1], scene.theme)], ['liquid', pick(m.choices.liquid[1], scene.liquid)],
      ['path', scene.path === 'Upstream' ? 'Manual' : 'Upstream'], ['macro1', scene.macro1 === 90 ? 10 : 90],
    ]) {
      const moved = applyPatch(scene, { [key]: value })
      assert.ok(m.sceneChanges(scene, moved).includes(key), `${name} ${key}`)
      const reset = applyPatch(moved, m.resetSetting(scene, moved, key))
      assert.deepEqual(comparable(reset), loaded, `${name}: reset ${key}`)
    }
    const busy = applyPatch(applyPatch(applyPatch(scene, { theme: pick(m.choices.theme[1], scene.theme), liquid: 'Honey' }), { macro2: 80, macro1: 7 }), {
      flow: 1, routes: { ...scene.routes, flow: 3 }, path: 'Upstream', ...m.editRack(scene, 'Falls', { add: 'BLKH0LE' }),
    })
    const patch = m.resetScene(scene, busy)
    const restored = applyPatch(busy, patch)
    for (const key of Object.keys(defaults)) if (key !== 'lfoClock') assert.deepEqual(restored[key], scene[key], `${name}: ${key} after Reset all`)
    assert.deepEqual(m.structureChanges(scene, restored), [], name)
    assert.ok(!('lfoClock' in patch))
  }
})

test('Changed tracks authored macro mappings in both directions and ignores automatic pivots', () => {
  const s = preset(0)
  const bank = m.macros(s)
  const slot = bank[0]
  const [target, ...rest] = slot.targets
  const edit = (patch, header = {}) => ({
    ...s, macroMap: [{ ...slot, ...header, targets: [{ ...target, ...patch }, ...rest] }, ...bank.slice(1)],
  })
  const endpoint = edit({ high: 17.2 })
  assert.equal(applyPatch(endpoint, { macro1: 100 }).flow, 17.2)
  assert.notEqual(applyPatch(s, { macro1: 100 }).flow, 17.2)
  for (const edited of [
    endpoint, edit({ low: 4 }), edit({ curve: 1.8 }), edit({ scale: 'Linear' }),
    edit({ steps: 12, scale: 'Stairs' }), edit({}, { label: 'Inflow' }), edit({}, { section: 'Water' }),
  ]) {
    assert.deepEqual(m.structureChanges(s, edited), ['macro assignments'])
    assert.deepEqual(m.structureChanges(edited, s), ['macro assignments'])
    assert.deepEqual(applyPatch(edited, m.resetScene(s, edited)).macroMap, s.macroMap)
  }
  assert.deepEqual(m.structureChanges(edit({ scale: 'Stairs', steps: 6 }), edit({ scale: 'Stairs', steps: 7 })), ['macro assignments'])
  assert.deepEqual(m.structureChanges(s, edit({ at: 31, home: 7.2 })), [])
  assert.deepEqual(m.structureChanges(s, edit({ scale: 'Auto', steps: 8 })), [])
  assert.deepEqual(m.structureChanges(s, applyPatch(s, { macro1: 71 })), [])
  assert.deepEqual(m.structureChanges(s, applyPatch(edit({}), { flow: 7.2 })), [])
})

test('Changed keeps Reset all available when only an Octopus pivot has moved', () => {
  const arm = { key: 'mist', low: 0, high: 124, at: 50, home: 60, curve: 2 }
  const start = { ...preset(0), octopusInput: 50, mist: 60, macroMap: [],
    octopus: { source: 'octopusInput', targets: [arm] } }
  const loaded = applyPatch(start, { octopusInput: 75 })
  assert.equal(loaded.mist, 76)
  const moved = applyPatch(loaded, { mist: 90 })
  assert.deepEqual(m.sceneChanges(loaded, moved), ['mist'])
  assert.deepEqual(m.structureChanges(loaded, moved), [])
  const back = applyPatch(moved, { mist: loaded.mist })
  assert.deepEqual(m.sceneChanges(loaded, back), [])
  assert.deepEqual(m.structureChanges(loaded, back), ['Octopus assignments'])
  assert.deepEqual(m.structureChanges(back, loaded), ['Octopus assignments'])
  assert.equal(applyPatch(back, { octopusInput: 50 }).mist, 68)
  const reset = applyPatch(back, m.resetScene(loaded, back))
  assert.deepEqual(m.structureChanges(loaded, reset), [])
  assert.deepEqual(reset.octopus, loaded.octopus)
  assert.equal(applyPatch(reset, { octopusInput: 50 }).mist, 60)
})

test('automation is a change of its own', () => {
  const scene = preset(0)
  const mapped = { ...scene, routes: { ...scene.routes, flow: 1 }, routeAmounts: { ...scene.routeAmounts, flow: { 1: 0.5 } } }
  assert.deepEqual(m.sceneChanges(scene, mapped), ['flow'])
  const patch = m.resetSetting(scene, mapped, 'flow')
  assert.ok(!('flow' in patch.routes) && !('flow' in patch.routeAmounts))
  assert.deepEqual(m.sceneChanges(scene, applyPatch(mapped, patch)), [])
  assert.deepEqual(m.structureChanges(scene, { ...scene, ...m.editRack(scene, 'Falls', { add: 'BLKH0LE' }) }), ['the order of mixer effects'])
})

// Both lists are worked out again at every step of a slider drag.
test('a drag copies no settings to list the scene, and the list is right after any change of scene', () => {
  const selectors = ['theme', 'liquid', 'path']
  const listed = (s) => {
    let baseline = defaults
    const chosen = selectors.filter((key) => {
      if (s[key] === baseline[key]) return false
      baseline = applyPatch(baseline, { [key]: s[key] })
      return true
    })
    const others = Object.keys(defaults).filter((key) => typeof defaults[key] !== 'object' && key !== 'macroLook' && !selectors.includes(key))
    return [...chosen, ...others.filter((key) => s[key] !== baseline[key] || (s.routes[key] && !m.macroKeys.includes(key) && Object.hasOwn(m.controls, key)))]
  }
  // Every copy of the defaults reads each of them once.
  const { flow } = defaults
  let copies = 0
  Object.defineProperty(defaults, 'flow', {
    get() {
      copies++
      return flow
    },
    enumerable: true, configurable: true,
  })
  try {
    const scene = applyPatch(defaults, { theme: m.choices.theme[1].find((name) => name !== defaults.theme), liquid: 'Honey' })
    m.sceneRecipe(scene)
    copies = 0
    for (let i = 1; i <= 20; i++) assert.ok(m.sceneRecipe({ ...scene, crestRoll: i / 100 }).includes('liquid'))
    assert.equal(copies, 0, 'settings copied in 20 steps')
  } finally {
    Object.defineProperty(defaults, 'flow', { value: flow, enumerable: true, configurable: true, writable: true })
  }
  // Going back and forth must not leave another scene's list behind.
  for (let i = 0; i < presets.length; i += 3) {
    const [one, two] = [preset(i), preset((i + 1) % presets.length)]
    const edited = applyPatch(one, { flow: one.flow === 3 ? 4 : 3, macro1: 90, routes: { ...one.routes, slant: 2, macro2: 1 } })
    for (const s of [one, two, edited, two, one, applyPatch(one, { path: 'Upstream' }), applyPatch(one, { liquid: 'Methane' })])
      assert.deepEqual(m.sceneRecipe(s), listed(s), presets[i].name)
  }
})

test('comparing scenes looks for automation only where it differs', () => {
  const wiring = ['routes', 'routeAmounts', 'routeRanges', 'chainLanes']
  let looks = 0
  const counted = (scene) => new Proxy(scene, {
    get(target, key) {
      if (wiring.includes(key)) looks++
      return target[key]
    },
  })
  // A change to Flow must leave both the scene’s existing sensor routes
  // and the controller’s SC assignment alone.
  const initial = preset(0)
  const scene = { ...initial, routes: { ...initial.routes, slant: 1, padRumble: 16 },
    chainLanes: { ...initial.chainLanes, padRumble: 12 } }
  assert.deepEqual(m.sceneChanges(counted(scene), counted({ ...scene, flow: scene.flow + 1 })), ['flow'])
  assert.ok(looks <= 2 * wiring.length, `${looks} looks at the automation for one moved slider`)
  for (const [part, value] of [['routes', { slant: 1, flow: 1 }], ['routeAmounts', { flow: { 1: 0.5 } }], ['routeRanges', { flow: [1, 2] }], ['chainLanes', { flow: 2 }]])
    assert.deepEqual(m.sceneChanges(scene, { ...scene, [part]: { ...scene[part], ...value } }), ['flow'], part)
})

const disk = (text) => {
  const data = new Map(text === undefined ? [] : [['cascade.tags.v1', text]])
  return { data, getItem: (key) => data.get(key) ?? null, setItem: (key, value) => void data.set(key, value) }
}

test('tags are added, found, renamed, joined and deleted', () => {
  const store = disk()
  const tags = new SettingTags(() => store)
  let changes = 0
  tags.addEventListener('change', () => changes++)
  tags.add('flow', '  Night   shoot ')
  tags.add('flow', 'night shoot')
  tags.add('gravity', 'NIGHT SHOOT')
  tags.add('gravity', 'moon')
  tags.add('flow', '   ')
  assert.equal(changes, 4)
  assert.deepEqual(tags.of('flow'), ['Night shoot'])
  assert.deepEqual(tags.of('gravity'), ['moon', 'Night shoot'], 'One spelling for the same tag')
  assert.deepEqual(tags.all(), [{ name: 'moon', keys: ['gravity'] }, { name: 'Night shoot', keys: ['flow', 'gravity'] }])
  assert.deepEqual(JSON.parse(store.data.get('cascade.tags.v1')), { flow: ['Night shoot'], gravity: ['moon', 'Night shoot'] })
  tags.rename('night shoot', 'Dusk')
  assert.deepEqual(tags.of('flow'), ['Dusk'])
  tags.rename('Dusk', 'dusk')
  assert.deepEqual(tags.of('flow'), ['dusk'], 'Only the capitals can change')
  tags.rename('dusk', 'Moon')
  assert.deepEqual([tags.of('flow'), tags.of('gravity')], [['moon'], ['moon']], 'Two tags joined')
  tags.rename('moon', ' ')
  tags.remove('flow', 'MOON')
  assert.deepEqual([...tags.entries.keys()], ['gravity'])
  tags.delete('moon')
  assert.equal(store.data.get('cascade.tags.v1'), '{}')
  assert.equal([...m.cleanTag('x'.repeat(90))].length, m.tagLength)
  assert.equal(m.cleanTag('\u0000a\n\tb'), 'a b')
})

test('damaged, foreign and blocked storage are tolerated', () => {
  for (const text of ['{', 'null', '[]', '7', '"flow"', '{"flow":7,"gravity":{"0":"x"},"spin":[]}'])
    assert.deepEqual(new SettingTags(() => disk(text)).all(), [], text)
  const store = disk('{"flow":["good",7,null,""," Good "],"laterSetting":["keep"],"__proto__":["odd"]}')
  const tags = new SettingTags(() => store)
  assert.deepEqual(tags.of('flow'), ['good'])
  assert.deepEqual(tags.of('constructor'), [])
  assert.deepEqual(tags.of('__proto__'), ['odd'])
  tags.add('spin', 'good')
  const saved = store.data.get('cascade.tags.v1')
  assert.ok(saved.includes('"laterSetting":["keep"]') && saved.includes('"__proto__":["odd"]'), saved)

  const blocked = new SettingTags(() => { throw new DOMException('No', 'SecurityError') })
  blocked.add('flow', 'mine')
  blocked.add('spin', 'mine')
  assert.deepEqual(blocked.all()[0].keys, ['flow', 'spin'])
  // A full disk still reads. Do not let its old copy win over the edits.
  const full = disk('{"flow":["old"]}')
  full.setItem = () => { throw new DOMException('Full', 'QuotaExceededError') }
  const kept = new SettingTags(() => full)
  kept.add('spin', 'one')
  kept.add('gravity', 'two')
  assert.deepEqual([...kept.entries.keys()].sort(), ['flow', 'gravity', 'spin'])
  // Another tab saves. Its tags join the ones that exist only here.
  full.data.set('cascade.tags.v1', '{"flow":["old"],"wind":["theirs"]}')
  kept.receive('cascade.tags.v1')
  assert.deepEqual([...kept.entries.keys()].sort(), ['flow', 'gravity', 'spin', 'wind'])
  full.data.clear()
  kept.receive(null)
  assert.deepEqual(kept.all(), [])
})

test('personal folder retries keep local edits without overwriting another tab', t => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const folder = id => ({ id, parent: '', name: id, note: '', links: [] })
  let data = JSON.stringify([folder('start')]), full = false
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: () => data,
    setItem(_, value) {
      if (full) throw Error('full')
      data = value
    },
  } })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  })
  const open = () => {
    const host = Object.assign(new EventTarget(), { addController() {}, requestUpdate() {}, updateComplete: Promise.resolve() })
    return new m.ExplorerFolders(host, () => '~mine', () => {}, () => {})
  }
  const add = (tab, id) => tab.save('mine', [...tab.mine, folder(id)], '~mine')
  const here = open(), there = open(), clean = open()
  t.after(() => clearTimeout(here.timer))
  full = true
  add(here, 'mine')
  full = false
  add(there, 'theirs')
  assert.throws(() => add(clean, 'outdated'), /another tab/)
  assert.deepEqual(clean.mine, there.mine, 'a tab without unsaved edits can refresh and retry')
  here.load({ key: 'cascade.myFolders.v1' })
  add(here, 'another')
  assert.deepEqual(JSON.parse(data), [folder('start'), folder('theirs')])
  assert.deepEqual(here.mine, [folder('start'), folder('mine'), folder('another')])
  assert.match(here.message, /another tab/)
  assert.equal(here.memory, true)
  full = true
  add(there, 'pending')
  full = false
  add(there, 'next')
  assert.deepEqual(JSON.parse(data), ['start', 'theirs', 'pending', 'next'].map(folder))
  assert.equal(there.memory, false)
  add(here, 'last')
  assert.deepEqual(JSON.parse(data), there.mine)
})

test('two tabs do not lose each other’s tags', () => {
  const store = disk()
  const [here, there] = [new SettingTags(() => store), new SettingTags(() => store)]
  let heard = 0
  here.addEventListener('change', () => heard++)
  there.add('flow', 'theirs')
  here.add('spin', 'ours')
  assert.deepEqual([...here.entries.keys()].sort(), ['flow', 'spin'], 'Written before the storage event arrives')
  there.receive('cascade.tags.v1')
  assert.deepEqual([...there.entries.keys()].sort(), ['flow', 'spin'])
  here.receive('another.key')
  assert.equal(heard, 1)
  store.data.clear()
  here.receive(null)
  assert.deepEqual([heard, here.all()], [2, []])
})

test('a scene is remembered as it loaded, by side, and HDR the display refused is no edit', () => {
  let hdr = true
  const loaded = new m.LoadedScenes(() => hdr)
  const [a, b, later] = [{}, {}, {}]
  const first = { ...preset(0), hdr: true }
  const origin = loaded.of(a, first)
  assert.notEqual(origin, first)
  assert.equal(loaded.of(a, { ...first, flow: 9 }), origin, 'edits do not move it, and it stays one object')
  assert.equal(loaded.of(b, preset(3)).flow, preset(3).flow, 'the other side has its own')
  assert.equal(loaded.of(a, { ...first, hdr: false }).hdr, true, 'switching HDR off is an edit')
  hdr = false
  assert.equal(loaded.of(a, { ...first, hdr: false, flow: 9 }).hdr, false)
  assert.deepEqual(m.sceneChanges(loaded.of(a, first), { ...first, hdr: false, flow: 9 }), ['flow'])
  loaded.carry(a, later)
  assert.equal(loaded.of(later, preset(5)).flow, first.flow)
  loaded.set(later, preset(5))
  assert.equal(loaded.of(later, first).flow, preset(5).flow)
})

test('asking for a known scene lets a load of several steps finish', () => {
  const loaded = new m.LoadedScenes(() => true)
  const owner = {}
  assert.equal(loaded.known(owner), undefined)
  assert.equal(loaded.of(owner, { ...preset(5), elevation: 57 }).elevation, 57)
  assert.equal(loaded.known(owner).elevation, 57)
})

test('recovering a snapshot only falls back to the preset for a missing owner', () => {
  const loaded = new m.LoadedScenes(() => true)
  const [original, restored, withoutOriginal] = [{}, {}, {}]
  const imported = { ...preset(0), flow: 7.3 }
  const edit = { ...imported, flow: 5.2 }
  loaded.set(original, imported)
  loaded.usePresetIfMissing(original, 0, edit)
  assert.equal(loaded.of(original, edit).flow, 7.3, 'retain the loaded custom scene through Cancel')
  loaded.usePresetIfMissing(restored, 0, edit)
  assert.deepEqual(m.sceneChanges(loaded.of(restored, edit), edit), ['flow'])
  loaded.carry(restored, withoutOriginal)
  assert.equal(loaded.of(withoutOriginal, edit).flow, preset(0).flow, 'older snapshots can fall back to deck A')
})

test('reopening Explorer within a frame leaves a single focus check and closing cancels it', (t) => {
  const frames = new Map()
  let id = 0
  const stubs = {
    Element: EventTarget,
    requestAnimationFrame: (fn) => { frames.set(++id, fn); return id },
    cancelAnimationFrame: (key) => frames.delete(key),
  }
  for (const [name, value] of Object.entries(stubs)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name)
    t.after(() => {
      if (original) Object.defineProperty(globalThis, name, original)
      else delete globalThis[name]
    })
    globalThis[name] = value
  }
  const host = Object.assign(new EventTarget(), { addController() {} })
  const focus = new m.KeepFocus(host, () => assert.fail('closed window tried to take focus'))
  for (let i = 0; i < 2; ++i) {
    focus.hostConnected()
    host.dispatchEvent(new Event('focusin'))
    focus.hostUpdated()
    focus.hostUpdated()
    assert.equal(frames.size, 1)
    focus.hostDisconnected()
    assert.equal(frames.size, 0)
  }
})

test('the inspector can trace both sides of an Octopus arm and open it in its own window', () => {
  const target = key => ({ key, low: 0, high: 100, home: 50, at: 50, curve: 1 })
  const s = {
    ...defaults,
    routes: { octopusInput: 17, macro1: 2 },
    chainLanes: { octopusInput: 33 },
    macroMap: m.macroKeys.map((label, i) => ({
      label, targets: i ? [] : [target('octopusInput'), target('mist')],
    })),
    octopus: { source: 'octopusInput', targets: [target('mist'), target('audioTempo')] },
  }
  assert.deepEqual(m.movedBy(s, 'macro1'), ['octopusInput', 'mist', 'audioTempo'])
  assert.deepEqual(m.movedBy(s, 'octopusInput'), ['mist', 'audioTempo'])
  const [arm] = m.moversOf(s, 'audioTempo')
  assert.equal(arm.kind, 'octopus')
  assert.match(arm.detail, /LFO A, LFO B via macro1/)
  assert.match(arm.detail, /Picture input skipped/)
  assert.doesNotMatch(arm.detail, /Sidechain/)
  const mist = m.moversOf(s, 'mist')
  assert.deepEqual(mist.map(mover => mover.kind), ['macro', 'octopus'])
  assert.match(mist[1].detail, /Sidechain/)
  const from = new EventTarget()
  let jump
  from.addEventListener('open-instrument', event => { jump = event.detail })
  m.jumpTo(from, 'mist', 'octopus')
  assert.deepEqual(jump, { app: 'octopus', field: 'mist' })
})

test('Recent ignores programmatic edits with no control path', () => {
  const detail = { flow: 8 }
  assert.equal(m.manualField({ detail }), undefined)
  assert.equal(m.manualField(new CustomEvent('tune', { detail })), undefined)
})

test('recent controls are bounded, known, unique and safe to read after storage damage', () => {
  assert.deepEqual(m.readRecent('{'), { depth: 20, keys: [] })
  assert.deepEqual(m.readRecent(JSON.stringify({ keys: ['rain', 'rain', null, 'wind', 'gone'] })), { depth: 20, keys: ['rain', 'wind'] })
  assert.equal(m.readRecent(JSON.stringify({ depth: 10, keys: settings })).keys.length, 10)
})

const sampleFolders = [
  { id: 'a', parent: '', name: 'Storm', note: 'Start at the lip', links: [{key:'flow',alias:'Water'}], start:true },
  { id: 'b', parent: 'a', name:'Wind', note:'', links:[{key:'wind'}] },
]
test('a folder survives JSON and a full link, including a shortcut at the factory value', async () => {
  const camera = new m.CameraRig(), sim = new m.Simulation(), source = preset(0)
  const json = m.sceneJSON({ ...source, explorerFolders: sampleFolders }, camera, sim, 0)
  const link = await m.shareURL(json, 'https://example.org/')
  for (const text of [json, await m.readShare(new URL(link).hash)]) {
    const s = m.restoreScene(text, camera, sim).settings
    assert.deepEqual(s.explorerFolders, sampleFolders)
    assert.equal(s.flow, source.flow)
    assert.ok(m.structureChanges(source, s).includes('Explorer folders'))
    assert.deepEqual(m.resetScene(source, s).explorerFolders, [])
  }
  const old = JSON.parse(json)
  delete old.settings.explorerFolders
  assert.deepEqual(m.restoreScene(JSON.stringify(old), camera, sim).settings.explorerFolders, [])
})
test('copy between owners is independent, moves reject cycles and duplicate references', () => {
  const list = m.readFolders(sampleFolders)
  const cut = m.collect('shared', list, ['~shared › a'], true)
  assert.throws(() => m.paste('shared', list, 'b', cut))
  const copy = m.paste('mine', [], '', cut)
  assert.notEqual(copy[0].id,'a')
  assert.equal(copy[1].parent,copy[0].id)
  assert.equal(copy[0].start,undefined)
  assert.deepEqual(list,sampleFolders)
  assert.deepEqual(m.without(list,cut),[])
  const link = m.collect('shared', list, ['~shared › a#flow'], true)
  assert.equal(m.paste('shared', list, 'a', link, 'flow'), list, 'dropping a row on itself preserves order')
  assert.equal(m.paste('shared', list, '', cut, 'a'), list, 'dropping a folder on itself preserves order')
  assert.throws(() => m.readFolders([{...list[0],parent:'a'}]))
  assert.throws(() => m.readFolders([{...list[0],links:[{key:'wind'},{key:'wind'}]}]))
  assert.throws(() => m.readFolders([{...list[0],links:[{key:'__proto__'}]}]))
  assert.throws(() => m.readFolders(Array(101).fill(list[0])))
})
