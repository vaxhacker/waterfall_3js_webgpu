// Every factory preset has tags of its own, and the picker finds a device by them.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  addableDevices, catalog, findDevices, indexDevices, presetFinder, presetSheet, presetTags, presetWords,
  programsFor,
} from './midi/workstation.mjs'

/** What is wrong with the tags of one device, one line per preset. */
function mistakes({ key, title }, presets, tagged = presetTags(key)) {
  const about = name => `"${name}" of ${title} (${key})`
  return [
    ...presets.flatMap(name => {
      const tags = tagged.get(name)
      if (!tags) return [`${about(name)} has no tags. Add two to four in preset-tags.ts.`]
      return [
        ...(tags.length < 2 || tags.length > 4 ? [`${about(name)} has ${tags.length} tags instead of two to four.`] : []),
        ...tags.filter((tag, i) => tags.indexOf(tag) !== i).map(tag => `${about(name)} has ${tag} twice.`),
        ...tags.filter(tag => !presetWords.includes(tag)).map(tag => `${about(name)}: ${tag} is not in presetWords.`),
      ]
    }),
    ...[...tagged.keys()].filter(name => !presets.includes(name)).map(name => `${about(name)} has tags but is gone.`),
  ]
}

test('every factory preset has two to four tags', () => {
  const wrong = []
  let count = 0
  for (const entry of catalog()) {
    const list = programsFor(entry.key.startsWith('strip:') ? 'Falls' : 1, entry.key)
    const factory = list.filter(({ bank }) => bank === 'Factory')
    wrong.push(...mistakes(entry, factory.map(({ name }) => name)))
    for (const { id, name, tags } of factory) {
      assert.deepEqual(tags, presetTags(entry.key).get(name) ?? [], 'a program carries its tags')
      assert.equal(id, 'factory:' + name, 'the id by which the picker offers it')
    }
    count += factory.length
  }
  assert.deepEqual(wrong, [])
  assert.ok(count > 1600, count + ' presets')

  const keys = new Set(catalog().map(({ key }) => key))
  assert.deepEqual(Object.keys(presetSheet).filter(key => !keys.has(key)), [], 'devices that are gone')
  // A name that is written twice would hide its first tags.
  for (const [key, text] of Object.entries(presetSheet)) {
    const names = text.replace(/\n\s*/g, ' ').trim().split('; ').flatMap(row => row.split(': ')[0].split(', '))
    assert.deepEqual(names.filter((name, i) => names.indexOf(name) !== i), [], key + ' repeats a preset')
  }
  assert.equal(new Set(presetWords).size, presetWords.length)
  assert.deepEqual(presetWords.filter(word => !/^[a-z0-9]+$/.test(word)), [], 'the finder takes them as they are')
})

test('a preset without good tags is named', () => {
  const device = { key: 'x', title: 'Example' }
  assert.deepEqual(mistakes(device, ['New one'], new Map()),
    ['"New one" of Example (x) has no tags. Add two to four in preset-tags.ts.'])
  assert.deepEqual(mistakes(device, ['A', 'B'], new Map([['A', ['pad', 'purple']], ['B', ['dark']], ['Old', ['dark', 'soft']]])), [
    '"A" of Example (x): purple is not in presetWords.',
    '"B" of Example (x) has 1 tags instead of two to four.', '"Old" of Example (x) has tags but is gone.',
  ])
  assert.equal(presetTags('no:such').size, 0)
  assert.equal(presetTags('toString').size, 0)
  assert.equal(presetTags('strip:EQ+:tilt'), presetTags('strip:EQ+'), 'a unit has the presets of its device')
})

const devices = indexDevices(addableDevices())
// The picker reads the banks of the devices themselves. Their names and tags are these.
const finder = presetFinder(new Map(devices.map(({ entry: { key } }) => [
  key, [...presetTags(key)].map(([name, tags]) => ({ id: 'factory:' + name, name, bank: 'Factory', tags })),
])), devices)
const search = query => {
  const found = findDevices(devices, { query, tags: new Set(), place: 'all' }, { favorites: new Set() }, finder)
  return { ...found, presets: new Map([...found.presets].map(([key, { name }]) => [key, name])) }
}
/** Each row as `Title` or `Title → preset`. */
const answers = query => {
  const { rows, presets } = search(query)
  return rows.map(({ key, title }) => title + (presets.has(key) ? ' → ' + presets.get(key) : ''))
}

test('the whole name of a preset brings that preset, also where the device knows the word', () => {
  const rooms = [...presetTags('strip:Reverb').keys()].filter(name => name !== 'Default')
  assert.ok(rooms.includes('Silk plate'))
  for (const name of rooms) assert.equal(search(name).presets.get('strip:Reverb'), name)
  // A device's own name still asks for the device, and a part of a name for no room.
  assert.equal(search('reverb').presets.get('strip:Reverb'), undefined)
  assert.equal(search('plate').presets.get('strip:Reverb'), undefined)
})

test('PX-24XXL patterns can be found by full name or by the words after the family', () => {
  for (const name of ['Bass · Keel weight', 'Beats · House keys', 'Ambient · Kite string']) {
    assert.equal(search(name).presets.get('px'), name)
    assert.equal(search(name.split(' · ')[1]).presets.get('px'), name)
  }
})

test('real words find devices by their presets, after titles and device tags', () => {
  const includes = (query, expected) => {
    const found = answers(query)
    for (const row of expected) assert.ok(found.includes(row), `${query}: ${row} is not in ${found.join(', ')}`)
  }
  includes('bass', ['Acid Rain', 'Millrace', 'WF-33 → Engine', 'Amp → Deep current'])
  includes('dark pad', ['Cirrus Bay → Night mooring', 'WF-33 → Brine', 'Choir → Round · oo'])
  includes('kick', ['Rock Skip → Pebble kick', 'Jet Steps → Hot rivets', 'Agate → Four floor'])
  assert.deepEqual(answers('slapback').filter(row => row.startsWith('Reverb') || row.startsWith('SPACEDUB')),
    ['SPACEDUB → 201 · Short slap', 'Reverb → Far wall'])
  includes('bells', ['Belfry', 'WF-33 → Chimes', 'One Wave → Tine drop'])
  includes('frequency modulation', ['DRUMWELT → FM Arcade'])
  includes('fm', ['DRUMWELT → FM Arcade'])
  // Drum pads are no synth pads.
  assert.ok(!answers('dark pad').some(row => row.startsWith('DRUMWELT')))
  includes('slow', ['Timing → Behind', 'Etch Box → Slow Distillate', 'BLKH0LE → Rack · Midnight hall'])

  for (const query of ['bass', 'dark pad', 'kick', 'bells', 'slow', 'dark', 'glass']) {
    const { rows, presets } = search(query)
    const words = query.split(' ')
    const own = ({ title, tags, folder, words: more = [] }) => [title, ...tags, folder, ...more].join(' ').toLowerCase()
    const first = rows.findIndex(({ key }) => presets.has(key))
    const last = rows.findLastIndex(({ key }) => presets.has(key))
    assert.ok(first >= 0, query)
    rows.forEach((row, i) => {
      const preset = presets.get(row.key)
      const itself = words.every(word => own(row).includes(word.replace(/s$/, '')))
      if (i < first) assert.ok(itself && !preset, `${query}: ${row.title} answers by itself`)
      else if (i <= last) {
        const all = `${own(row)} ${preset} ${presetTags(row.key).get(preset)?.join(' ')}`.toLowerCase()
        assert.ok(preset && words.every(word => all.includes(word.replace(/s$/, ''))), `${query}: ${row.title} → ${preset}`)
      } else assert.ok(!preset && row.help, `${query}: only the help of ${row.title} comes later`)
    })
  }

  // The name of a folder or device is not buried.
  const reverbs = addableDevices().filter(({ folder }) => folder === 'Reverb').length
  const { rows, presets } = search('reverb')
  assert.ok(reverbs > 1 && rows.slice(0, reverbs).every(({ key, folder }) => folder === 'Reverb' && !presets.has(key)))
  assert.deepEqual(answers('pulse forge'), ['Pulse Forge'])
  assert.deepEqual(answers('pulse forge bells'), ['Pulse Forge → Porcelain'])
  assert.ok(!answers('default').some(row => row.endsWith('Default')))
  // One unit of EQ+ opens on its own model, so it offers no other.
  // Avenue also carries the EQ tag and now has a drive preset.
  assert.deepEqual(answers('EQ+ dirty'), ['EQ+ → Red Room', 'Waterfall Avenue → Pink riot'])
  assert.deepEqual([...search('#dark').presets.keys()].sort(), [...search('#dark').rows].map(({ key }) => key).sort())
})

test('a search over every preset takes less than 5 ms', () => {
  assert.ok(devices.reduce((sum, { entry }) => sum + presetTags(entry.key).size, 0) > 1000)
  for (const query of ['d', 'bass', 'dark pad', 'slapback', 'qqqq']) {
    // The best of twenty, because other work on the machine only adds time.
    const times = Array.from({ length: 20 }, () => {
      const start = performance.now()
      search(query)
      return performance.now() - start
    })
    assert.ok(Math.min(...times) < 5, `${query}: ${Math.min(...times).toFixed(2)} ms`)
  }
})
