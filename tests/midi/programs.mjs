import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { workerModule } from '../gpu-command-bundle.mjs'
import { policy } from '../../build/sdk-check.mjs'
import { browserTest, ownElements } from './shared-process.mjs'

const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
const compile = async () => (await build({
  stdin: {
    contents: ['project', 'track-devices', 'programs', 'pattern-slot', 'chain-place', 'device-launcher', 'documents', 'transport', 'history']
      .map(name => "export * from '@waterfallmusic/sdk/" + name + "'")
      .concat(
        "export { deviceBank, patchFor } from '@waterfallmusic/sdk/devices/bank'",
        "export * as padVoice from '@waterfallmusic/sdk/devices/pad-voice'",
        "export { padSound } from '@waterfallmusic/sdk/devices/legowelt-pads'",
        "export * as prepared from '@waterfallmusic/sdk/constellation/legowelt'",
        "export * as breaks from '@waterfallmusic/sdk/devices/breaks'",
        "export { devices as constellation } from '@waterfallmusic/sdk/constellation/bank'",
        "export { renderDevices } from '@waterfallmusic/sdk/devices/audio'",
        "export { avenueKernel } from '@waterfallsim/studio/scene/avenue-kernel'",
        "export { createInsert } from '@waterfallsim/studio/scene/insert'",
      ).join('\n'),
    resolveDir: resolve('examples/mixer'),
  },
  alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
  bundle: true, write: false, platform: 'node', format: 'esm', banner: ownElements, footer: { js: '//# sourceURL=music-programs.js' }, loader: { '.css': 'text', '.svg': 'text', '.webp': 'empty', '.bin': 'empty', '.wgsl': 'empty' },
})).outputFiles[0].contents
export const {
  deviceBank, patchFor, padVoice, padSound, prepared, breaks, constellation, renderDevices, MusicHistory, MusicDocuments, MusicTransport, addStripDevice, addable, avenueKernel, canMoveTo, createInsert, deviceNames, devicesOn, stripDevices,
  MusicProject, catalog, trackDevices, addDevice, programSource, programsFor, stepProgram, forgetPrograms, takeOff, DevicePrograms, holdPattern,
} = await workerModule('programs.mjs', compile)

export const prefix = 'waterfallmusic.presets.v1.'
export { memory, useStorage } from './shared-process.mjs'
export let storage
export const test = browserTest(fresh => {
  storage = fresh
})

/** Make an edit and return the Undo of the bottom toolbar for it. */
export function undoOf(t, docs, edit) {
  const history = new MusicHistory(docs)
  t.after(() => history.close())
  edit()
  return () => assert.ok(history.undo(), 'There is nothing to undo')
}

export function device(key, project = new MusicProject()) {
  while (!project.tracks.midi.includes(1)) project.addMidiTrack()
  const on = trackDevices(project, 1).find(d => d.entry.key === key)
  const uid = on?.uid ?? addDevice(project, 1, key)
  const find = () => trackDevices(project, 1).find(d => d.uid === uid)
  return { project, find, source: () => programSource(find()), read: () => find().settings.read(), write: patch => find().settings.write(patch) }
}
export const now = ({ source }) => {
  const list = source().list(), { id, edited } = source().current()
  return [list.find(p => p.id === id)?.name, edited]
}
export const names = ({ source }, bank) => source().list().filter(p => p.bank === bank).map(p => p.name)

/** Every device in turn takes seconds, so three files share the catalog. */
export const sweep = (part, parts) => test('every device on a track starts on Default, and each factory program loads exactly and can be found again · part ' + part, () => {
  let programs = 0
  const rows = catalog()
  assert.ok(rows.length > 150)
  for (const { key, title } of rows.filter((_, i) => i % parts === part - 1)) {
    const d = device(key)
    if (!d.find().settings) {
      assert.equal(d.source(), undefined, title)
      continue
    }
    const initial = d.read()
    const list = d.source().list()
    // The picker lists them before the device is on the track.
    assert.deepEqual(programsFor(1, key), list, title + ' in the picker')
    assert.equal(list[0].name, 'Default', title)
    assert.equal(new Set(list.map(p => p.id)).size, list.length, title + ' repeats a program')
    // One device can be in the list several times, each with another model to start on.
    const { edited, id: first } = d.source().current()
    assert.equal(edited, false, title)
    if (d.find().entry.key === key) assert.equal(first, list[0].id, title)
    for (const { id, name, bank } of list.toReversed()) {
      assert.equal(bank, 'Factory')
      d.source().load(id)
      assert.deepEqual(d.source().current(), { id, edited: false }, title + ' · ' + name)
      programs++
    }
    forgetPrograms(d.find())
    // Whatever was loaded before, Default goes all the way back, with the level that the device came in with.
    // EQ+ is in the list once for each of its circuits, and Default is the first of them.
    const start = first === list[0].id ? initial : d.find().settings.factory[0].patch
    for (const [field, value] of Object.entries(start)) assert.deepEqual(d.read()[field], value, title + ' · ' + field)
  }
  assert.ok(programs > 300 / parts, programs + ' programs')
})
