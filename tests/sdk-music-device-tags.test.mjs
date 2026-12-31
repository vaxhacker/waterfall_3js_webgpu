import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { policy } from '../build/sdk-check.mjs'

const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
async function bundle(contents) {
  const { metafile, outputFiles } = await build({
    stdin: { contents, resolveDir: resolve('examples/mixer'), loader: 'ts' },
    alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
    bundle: true, write: false, metafile: true, platform: 'node', format: 'esm',
    loader: { '.css': 'text', '.svg': 'text' },
  })
  const api = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
  return { api, inputs: Object.keys(metafile.inputs) }
}

const { api: { deviceTags, deviceFolders, tagGroups, tagSynonyms }, inputs } =
  await bundle(`export * from '@waterfallmusic/sdk/device-tags'`)

// Which Studio windows Music offers is decided in the workstation, which needs
// a page. Run just that rule, so a window added there needs an entry here.
const workstation = readFileSync('examples/mixer/waterfallmusic/workstation.ts', 'utf8')
const rule = workstation.match(/^const sceneOnly[\s\S]*?^export const musicInstruments[\s\S]*?^\)$/m)?.[0]
assert.ok(rule, 'The list of Studio windows moved out of workstation.ts')
const { api: { deviceBank, devices, generators, midiDevices, musicInstruments, instruments } } = await bundle(`
  import { instrumentIds, instruments, type InstrumentId } from '@waterfallsim/studio/ui/instrument-catalog'
  export { deviceBank } from '@waterfallmusic/sdk/devices/bank'
  export { devices } from '@waterfallmusic/sdk/constellation/bank'
  export { generators } from '@waterfallmusic/sdk/generators/bank'
  export { midiDevices } from '@waterfallmusic/sdk/midi-effects'
  export { instruments }
  ${rule}
`)

/** Everything Music offers, with the kind that its own code implies. */
const offered = new Map([
  ['px', { title: 'PX-24XXL', kind: 'midi' }],
  ['wf33', { title: instruments.wf33.title, kind: 'instrument' }],
  ['sampler', { title: 'Sampler', kind: 'instrument' }],
  ...Object.entries(midiDevices).map(([id, d]) => ['chain:' + id, { title: d.name, kind: 'midi' }]),
  ...[...deviceBank.values()].map(d => ['chain:' + d.id, {
    title: d.title, help: d.help, kind: d.kind === 'effect' ? 'effect' : d.render ? 'instrument' : 'midi',
  }]),
  ...Object.entries(generators).map(([id, d]) => ['generator:' + id, { title: d.title, help: d.help, kind: 'midi' }]),
  ...Object.entries(devices).map(([id, d]) => ['constellation:' + id, d]),
  ...musicInstruments.filter(id => id !== 'wf33').map(id => ['studio:' + id, { title: instruments[id].title }]),
])
const keys = [...offered.keys()].sort()

test('every device in every bank has one entry and no entry is left over', () => {
  assert.equal(Object.keys(generators).length, 32)
  assert.equal(Object.keys(devices).length, 66)
  assert.deepEqual(Object.keys(deviceTags).sort(), keys)
  const listed = Object.values(deviceFolders).flatMap(folders => Object.values(folders).flatMap(Object.keys))
  assert.equal(listed.length, new Set(listed).size, 'A device is in two folders')
})

test('folders sit inside the kind that the device code implies', () => {
  for (const [kind, folders] of Object.entries(deviceFolders))
    for (const [folder, entries] of Object.entries(folders))
      for (const key of Object.keys(entries)) {
        const actual = offered.get(key).kind
        if (actual) assert.equal(kind, actual, key)
        assert.equal(deviceTags[key].folder, folder, key)
      }
})

test('tags come from a small vocabulary, and each one separates some devices from the rest', () => {
  const vocabulary = Object.values(tagGroups).flatMap(Object.keys)
  assert.equal(new Set(vocabulary).size, vocabulary.length)
  assert.ok(vocabulary.length >= 25 && vocabulary.length <= 40, vocabulary.length + ' tags')
  const uses = new Map(vocabulary.map(tag => [tag, 0]))
  for (const [key, { tags }] of Object.entries(deviceTags)) {
    assert.ok(tags.length >= 2 && tags.length <= 5, key + ' has ' + tags.length + ' tags')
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

test('every device has its own help, and lines written here stay short', () => {
  const seen = new Map()
  for (const [key, source] of offered) {
    const written = deviceTags[key].help
    if (written) assert.ok(written.length <= 90, key)
    const help = { ...source, ...deviceTags[key] }.help
    assert.ok(help, key + ' has no help')
    assert.ok(!seen.has(help), key + ' repeats the help of ' + seen.get(help))
    seen.set(help, key)
  }
})

test('synonyms are plain lower-case words that lead to real tags', () => {
  const vocabulary = new Set(Object.values(tagGroups).flatMap(Object.keys))
  for (const [word, tags] of Object.entries(tagSynonyms)) {
    assert.match(word, /^[a-z0-9]+(?: [a-z0-9]+)*$/)
    assert.ok(!vocabulary.has(word), word + ' is already a tag')
    assert.ok(tags.length, word)
    for (const tag of tags) assert.ok(vocabulary.has(tag), word + ' leads to ' + tag)
  }
})

test('the module is data alone and is part of the public package', () => {
  assert.deepEqual(inputs.filter(path => path !== '<stdin>'), ['examples/mixer/waterfallmusic/device-tags.ts'])
  const music = manifest('examples/mixer')
  assert.equal(music.exports['./device-tags'], './waterfallmusic/device-tags.ts')
  assert.ok(music.files.includes('waterfallmusic/device-tags.ts'))
})
