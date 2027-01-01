import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { bundle } from './music-device-facts.mjs'

const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { api: { deviceTags, deviceFolders, tagGroups }, inputs } =
  await bundle(`export * from '@waterfallmusic/sdk/device-tags'`)

// Which Studio windows Music offers is decided in the workstation, which needs
// a page. Run just that rule, so a window added there needs an entry here.
const workstation = readFileSync('examples/mixer/waterfallmusic/workstation.ts', 'utf8')
const rule = workstation.match(/^const sceneOnly[\s\S]*?^export const musicInstruments[\s\S]*?^\)$/m)?.[0]
assert.ok(rule, 'The list of Studio windows moved out of workstation.ts')
const { api: {
  deviceBank, defaultsFor, patchFor, processDevice, recording, devices, generators, midiDevices, musicInstruments, instruments, mixerBuses,
  stripEffects, effectInfo, rooms, vintageUnits, catalog, indexDevices, findDevices, synonyms, emptyMidiChain, editMidiChain, processChain,
} } = await bundle(`
  import { studioModulators } from '@waterfallmusic/sdk/studio-routes'
  import { instrumentIds, instruments, type InstrumentId } from '@waterfallsim/studio/ui/instrument-catalog'
  export { mixerBuses } from '@waterfallsim/studio/scene/mixer'
  export { deviceBank, defaultsFor, patchFor, processDevice } from '@waterfallmusic/sdk/devices/bank'
  export { recording } from '@waterfallmusic/sdk/devices/tape'
  export { devices } from '@waterfallmusic/sdk/constellation/bank'
  export { generators } from '@waterfallmusic/sdk/generators/bank'
  export { midiDevices, emptyMidiChain, editMidiChain, processChain } from '@waterfallmusic/sdk/midi-effects'
  export { catalog } from '@waterfallmusic/sdk/track-devices'
  export { rooms } from '@waterfallsim/studio/scene/reverb-design'
  export { stripEffects, effectInfo } from '@waterfallmusic/sdk/strip-effects'
  export { vintageUnits } from '@waterfallsim/studio/scene/vintage-design'
  export { indexDevices, findDevices, synonyms } from '@waterfallmusic/sdk/device-finder'
  export { instruments }
  ${rule}
`)

// Only Studio instruments with a strip can receive notes from a track.
const studioKind = id => mixerBuses.some(bus => bus.id === instruments[id].bus) ? 'instrument' : undefined

/** Everything Music offers, with the kind that its own code implies. */
const offered = new Map([
  ['roll', { title: 'Piano Roll', kind: 'midi' }],
  ['px', { title: 'PX-24XXL', kind: 'midi' }],
  ['wf33', { title: instruments.wf33.title, kind: 'instrument' }],
  ['sampler', { title: 'Sampler', kind: 'instrument' }],
  ...Object.entries(midiDevices).map(([id, d]) => ['chain:' + id, { title: d.name, kind: 'midi' }]),
  ...[...deviceBank.values()].map(d => ['chain:' + d.id, {
    title: d.title, help: d.help, kind: d.kind === 'effect' ? 'effect' : d.render ? 'instrument' : 'midi',
  }]),
  ...Object.entries(generators).map(([id, d]) => ['generator:' + id, { title: d.title, help: d.help, kind: 'midi' }]),
  ...Object.entries(devices).map(([id, d]) => ['constellation:' + id, d]),
  ...stripEffects.map(id => ['strip:' + id, { title: effectInfo[id][0], kind: 'effect' }]),
  ['strip:Avenue', { title: 'Waterfall Avenue', kind: 'effect' }],
  ...musicInstruments.filter(id => id !== 'wf33').map(id => ['studio:' + id, { title: instruments[id].title, kind: studioKind(id) }]).filter(([, { kind }]) => kind),
])
const keys = [...offered.keys()].sort()

test('every device in every bank has one entry and no entry is left over', () => {
  assert.equal(Object.keys(generators).length, 32)
  assert.equal(Object.keys(devices).length, 67)
  assert.deepEqual(Object.keys(deviceTags).sort(), keys)
  const listed = Object.values(deviceFolders).flatMap(folders => Object.values(folders).flatMap(Object.keys))
  assert.equal(listed.length, new Set(listed).size, 'A device is in two folders')
  assert.deepEqual(musicInstruments.filter(id => !studioKind(id)).sort(), ['lfo', 'octopus', 'sensor', 'spectra'])
})

test('folders sit inside the kind that the device code implies', () => {
  for (const [kind, folders] of Object.entries(deviceFolders))
    for (const [folder, entries] of Object.entries(folders))
      for (const key of Object.keys(entries)) {
        assert.equal(kind, offered.get(key).kind, key)
        assert.equal(deviceTags[key].folder, folder, key)
      }
})

test('tags come from a small vocabulary, and each one separates some devices from the rest', () => {
  const vocabulary = Object.values(tagGroups).flatMap(Object.keys)
  assert.equal(new Set(vocabulary).size, vocabulary.length)
  assert.ok(vocabulary.length >= 25 && vocabulary.length <= 45, vocabulary.length + ' tags')
  const uses = new Map(vocabulary.map(tag => [tag, 0]))
  for (const [key, { tags }] of Object.entries(deviceTags)) {
    assert.ok(tags.length >= 1 && tags.length <= 5, key + ' has ' + tags.length + ' tags')
    assert.equal(new Set(tags).size, tags.length, key)
    for (const tag of tags) {
      assert.ok(uses.has(tag), key + ' uses unknown tag ' + tag)
      uses.set(tag, uses.get(tag) + 1)
    }
  }
  for (const [tag, count] of uses)
    assert.ok(count >= 2 && count < keys.length / 2, tag + ' fits ' + count + ' devices')
})

test('the generator tag marks chain devices that make notes from an empty track', () => {
  for (const d of deviceBank.values()) {
    if (!d.process) continue
    const patch = Object.fromEntries(d.dials.map(dial => [dial.key, dial.value]))
    const { notes } = d.process(patch, { notes: [], controls: [], length: 16, tempo: 120, channel: 1 })
    assert.equal(deviceTags['chain:' + d.id].tags.includes('generator'), notes.length > 0, d.id)
  }
})

// No signposts. The picker shows what a device is.
const instruction = /(?:^|[.:!] )(?:Add|Aim|Blend|Capture a|Cast|Catch a|Choose|Click|Compare|Cycle|Drag|Draw|Feed|Hold (?:notes|the|Q)|Learn a|Load|Move|Open|Paint|Pick|Pin|Place|Play|Press|Pull the|Punch|Raise|Release to|Select|Set the|Slice|Stack|Start|Stretch colored|Switch|Tap|Train|Try|Turn|Use|Write)\b/
// Nor a note about tracks and songs. The row names the track that has a device.
const note = /\b(?:this|another|other|whole) (?:track|song)\b/i
test('every device says in its own words what it is, and gives no instructions', () => {
  const seen = new Map()
  for (const { key, help } of catalog()) {
    assert.ok(help, key + ' has no help')
    assert.ok(help.length <= 90, key + ' says too much')
    assert.doesNotMatch(help, instruction, key)
    assert.doesNotMatch(help, note, key)
    assert.ok(!seen.has(help), key + ' repeats the help of ' + seen.get(help))
    seen.set(help, key)
  }
})

// ── What the tags claim, tried out ───────────────────────────────────────

const line = [60, 63, 67, 70, 72, 65, 62, 58].map((note, i) => ({ at: i * 2 + 0.13, length: 0.8 + i * 0.1, note, velocity: 50 + i * 9 }))
const chords = [0, 8].flatMap(at => [48, 60, 64, 67].map((note, i) => ({ at: at + 0.13, length: 5, note, velocity: 60 + i * 12 })))
const near = (a, b) => Math.abs(a - b) < 1e-4
/** What a device can change about the notes that it gets. */
function changes(run, found) {
  for (const input of [line, chords]) {
    const notes = run(input.map(hit => ({ ...hit })))
    const at = n => input.filter(hit => near(hit.at, n.at))
    if (notes.some(n => at(n).length ? !at(n).some(hit => hit.note === n.note) : !input.some(hit => hit.note === n.note))) found.add('pitch')
    if (notes.some(n => !input.some(hit => near(hit.at, n.at)))) found.add('timing')
    for (const n of notes) {
      // Each pitch is in the line once, so a note that moved is still known by it.
      const from = input.find(hit => (input === line || near(hit.at, n.at)) && hit.note === n.note)
      if (from && !near(from.velocity, n.velocity)) found.add('velocity')
      if (from && !near(from.length, n.length)) found.add('length')
    }
  }
}
/** The factory settings, and each switch of them in every position. */
const settings = d => [defaultsFor(d), ...d.presets.map(p => patchFor(d, p.patch))].flatMap(patch =>
  [patch, ...d.dials.flatMap(({ key, choices }) => (choices ?? []).map((_, i) => ({ ...patch, [key]: i })))])

test('a tag for what happens to notes is true for some setting of the device', () => {
  const claims = ['pitch', 'timing', 'velocity', 'length']
  const wrong = []
  const check = (key, found) => {
    for (const tag of claims) if (deviceTags[key].tags.includes(tag) && !found.has(tag)) wrong.push(key + ' ' + tag)
  }
  const extremes = { pitch: { semitones: 7 }, range: { lowNote: 61 }, velocity: { curve: 50 }, length: { gateScale: 50 }, timing: { offsetMs: 50 } }
  for (const [id, set] of Object.entries(extremes)) {
    const chain = editMidiChain(editMidiChain(emptyMidiChain(), { add: id }), { set })
    const found = new Set()
    changes(notes => processChain(chain, { notes, controls: [], length: 16, tempo: 120, channel: 1 }).notes, found)
    check('chain:' + id, found)
  }
  for (const d of deviceBank.values()) {
    if (d.render || d.kind === 'generator' || !claims.some(tag => deviceTags['chain:' + d.id].tags.includes(tag))) continue
    const found = new Set()
    for (const patch of settings(d))
      changes(notes => processDevice(d, patch, { notes, controls: [], length: 16, tempo: 120, channel: 1 }).notes, found)
    check('chain:' + d.id, found)
  }
  // What plays a pattern of its own has no notes to change, unless it reads the steps.
  for (const [id, g] of Object.entries(generators))
    check('generator:' + id, new Set(g.dials.some(({ key }) => key === 'stepSource') ? claims : []))
  assert.deepEqual(wrong, [])
})

test('one voice is tagged lead, and what plays a chord is tagged keys', () => {
  const rate = 8000
  const sources = Array.from({ length: 16 }, (_, i) => recording(i + 1))
  const play = (d, notes) => {
    const score = { notes: notes.map(note => ({ at: 0, length: 8, note, velocity: 100 })), controls: [], length: 16, tempo: 240, channel: 1 }
    const left = new Float32Array(rate)
    d.render(defaultsFor(d), { ...score, scheduled: true, loop: false, rate, root: 440, sources, left, right: new Float32Array(rate) })
    return left
  }
  const same = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < 1e-4)
  let tried = 0
  for (const d of deviceBank.values()) {
    const { tags } = deviceTags['chain:' + d.id]
    const [lead, keys] = [tags.includes('lead'), tags.includes('keys')]
    if (!lead && !keys) continue
    const [both, low, high] = [play(d, [60, 67]), play(d, [60]), play(d, [67])]
    assert.ok(!same(low, high), d.id + ' follows the pitch')
    assert.equal(same(both, low) || same(both, high), lead, d.id)
    tried++
  }
  assert.ok(tried >= 5)
  // A device that hears no notes has no keys to play.
  for (const [key, { tags }] of Object.entries(deviceTags)) {
    if (!tags.includes('keys')) continue
    const [bank, id] = key.split(':')
    assert.ok(id === undefined || bank === 'chain' || devices[id]?.midi, key)
  }
})

// ── The catalog that the picker shows ────────────────────────────────────

const shelf = { favorites: new Set() }
const find = query => findDevices(indexDevices(catalog()), { query, tags: new Set(), place: 'all' }, shelf).rows

test('every entry of the real catalog has its folder, tags and help, in picker order', () => {
  const entries = catalog()
  assert.equal(entries.length, offered.size + vintageUnits.length)
  // A circuit inside EQ+ has the folder and tags of EQ+ and comes after it.
  const holder = key => key.split(':', 2).join(':')
  for (const { key, folder, tags, help, kind } of entries) {
    const row = deviceTags[holder(key)]
    assert.equal(folder, row.folder, key)
    assert.ok(Object.hasOwn(deviceFolders[kind], folder), key)
    assert.deepEqual(tags, row.tags, key)
    assert.ok(tags.length && help, key)
  }
  assert.deepEqual([...new Set(entries.map(({ key }) => holder(key)))], Object.keys(deviceTags))
  assert.equal(entries.findIndex(({ key }) => key === 'strip:EQ+') + 1, entries.findIndex(({ key }) => key.startsWith('strip:EQ+:')))
})

test('the six Soundscapes still accept instrument inputs and are easy to find', () => {
  const beds = ['birds', 'city', 'crickets', 'falls', 'field', 'fire'].map(id => 'studio:' + id)
  const rows = catalog().filter(entry => entry.folder === 'Soundscapes')
  assert.deepEqual(rows.map(entry => entry.key).sort(), beds)
  assert.ok(rows.every(entry => entry.kind === 'instrument' && entry.scope === 'song'))
  for (const word of ['soundscapes', 'soundscape'])
    assert.deepEqual(find(word).slice(0, beds.length).map(entry => entry.key).sort(), beds)
  for (const entry of rows) assert.equal(find(entry.title)[0]?.key, entry.key)
  assert.equal(deviceTags['studio:panford'].folder, 'Synths')
  assert.equal(deviceTags['studio:leakypipe'].folder, 'Drums and percussion')
  assert.equal(deviceTags['studio:rainmaker'].folder, 'Drums and percussion')
})

test('other words find a device and are no filter', () => {
  const vocabulary = new Set(Object.values(tagGroups).flatMap(Object.keys))
  for (const { key, words = [] } of catalog())
    for (const word of words) {
      assert.match(word, /^[a-z0-9][a-z0-9-]*$/, key)
      assert.ok(!catalog().some(entry => entry.tags.includes(word) && !vocabulary.has(word)), key + ' ' + word)
    }
  const first = query => find(query)[0]?.title
  assert.equal(first('1176'), 'Glue compressor')
  assert.equal(first('RE-201'), 'SPACEDUB')
  assert.equal(first('bitcrusher'), 'Bitcrusher')
  assert.equal(first('multiband gate'), 'UNDERTOW')
  assert.deepEqual(find('euclidean').slice(0, 2).map(({ key }) => key).sort(), ['chain:jetsteps', 'chain:millwheel'])
})

test('room names and alternate spellings find the effect that owns them', () => {
  for (const { name } of rooms)
    assert.ok(find(name).some(entry => entry.key === 'strip:Reverb'), name)
  for (const query of ['impulse response', 'convolution', 'chamber'])
    assert.equal(find(query)[0]?.key, 'strip:Reverb', query)
  for (const query of ['black hole', 'Blackhole', 'BLKH0LE', 'black hole reverb'])
    assert.equal(find(query)[0]?.key, 'strip:BLKH0LE', query)
})

test('synonyms are plain words that find every device they stand for', () => {
  const vocabulary = new Set(Object.values(tagGroups).flatMap(Object.keys))
  const entries = catalog()
  for (const [words, means] of Object.entries(synonyms)) {
    assert.match(words, /^[a-z0-9]+(?: [a-z0-9]+)*$/)
    assert.ok(!means.includes(words), words + ' leads to itself')
    for (const word of means) assert.ok(vocabulary.has(word), words + ' leads to ' + word)
    const found = new Set(find(words))
    for (const entry of entries)
      if (entry.tags.some(tag => means.includes(tag))) assert.ok(found.has(entry), `${words} finds ${entry.key}`)
  }
})

test('phrases of several words work in the real catalog', () => {
  const titles = query => find(query).map(({ title }) => title)
  assert.ok(titles('drum machine').includes('Pulse Forge'))
  assert.ok(titles('beat repeat').includes('Slipgate'))
  assert.ok(titles('lo-fi').length && titles('Lo Fi').length)
  assert.ok(titles('303').includes('Acid Rain') && titles('fm bells').includes('Glassfin') && titles('909').includes('Pulse Forge'))
  // A phrase narrows other words, and other words narrow a phrase.
  const some = titles('drum machine random')
  assert.ok(some.length && some.length < titles('drum machine').length)
  for (const { tags, folder } of find('drum machine random'))
    assert.ok(tags.includes('random') && (tags.includes('drums') || folder.startsWith('Drum')))
})

test('the module is data alone and is part of the public package', () => {
  assert.deepEqual(inputs.filter(path => path !== '<stdin>'), ['examples/mixer/waterfallmusic/device-tags.ts'])
  const music = manifest('examples/mixer')
  assert.equal(music.exports['./device-tags'], './waterfallmusic/device-tags.ts')
  assert.ok(music.files.includes('waterfallmusic/device-tags.ts'))
})
