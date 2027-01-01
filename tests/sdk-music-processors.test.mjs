import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { policy } from '../build/sdk-check.mjs'

// Resolve Music through its own public package map. Only the two peer packages
// use checkout aliases. Load the entire entry without a simulated browser.
const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
const consumer = process.env.WATERFALL_MUSIC_CONSUMER
const musicDir = consumer ? resolve(consumer, 'node_modules/@waterfallmusic/sdk') : resolve('examples/mixer')
const { outputFiles, metafile } = await build({
  absWorkingDir: consumer ?? process.cwd(),
  stdin: { contents: "export * from '@waterfallmusic/sdk/processors'", resolveDir: consumer ?? musicDir },
  alias: consumer ? {} : Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
  format: 'esm', platform: 'neutral', bundle: true, write: false, metafile: true,
  footer: { js: '//# sourceURL=music-processors.js' },
})
const url = 'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
const before = Object.getOwnPropertyNames(globalThis)
const api = await import(url)
const after = Object.getOwnPropertyNames(globalThis)

test('processors imports independently without a desktop, DOM, controller or scene registry', () => {
  const pkg = manifest(musicDir)
  assert.equal(pkg.exports['./processors'], './waterfallmusic/processors.ts')
  assert.ok(pkg.files.includes('waterfallmusic/processors.ts'))
  assert.deepEqual(after, before)
  assert.equal(typeof api.createRack, 'function')
  for (const path of Object.keys(metafile.inputs)) {
    if (consumer && path !== '<stdin>') assert.ok(path.startsWith('node_modules/'), path)
    if (consumer && /^node_modules\/@waterfallsim\/sdk\/(audio|input)\/[-a-z]+\.js$/.test(path)) continue
    const file = path.replace('node_modules/@waterfallmusic/sdk/', 'examples/mixer/')
      .replace('node_modules/@waterfallsim/studio/', '')
    if (file === '<stdin>' || file.startsWith('src/audio/')) continue
    // The offline barrier can report a processor failure without importing
    // a page, an AudioContext constructor or a browser adapter.
    if (file === 'src/sim/audio-render.ts') {
      assert.deepEqual(metafile.inputs[path].imports, [])
      continue
    }
    // Helpers that use no page either. held-sound, playback-batch and the two for drags and slider keys import nothing at all.
    if (/^src\/(sim\/(audio-module|audio-nodes|held-sound|note|playback-batch)|controls\/(pointer-hold|slide-key))\.ts$/.test(file)) continue
    assert.match(file, /^examples\/mixer\/waterfallmusic\/(processors|midi-effects|choice|(devices|generators|constellation|guitar)\/[a-z0-9-]+)\.ts$/)
    assert.doesNotMatch(file, /\/(audio|controls|face|panel|scheduler)\.ts$/)
  }
  assert.equal(api.deviceBank.get('millwheel').kind, 'generator')
  assert.equal(api.constellationDevices.millwheel.kind, 'effect')
  assert.ok(api.constellationIds.includes('cascade8'))
  assert.ok(api.generatorIds.includes('rill'))
})

test('generator, channel patch and MIDI chain edits stay local to each host', () => {
  const patch = api.generatorDefaults(api.generators.rill)
  const first = api.checkedGenerator({ active: 'rill', patches: { rill: patch } })
  const second = api.checkedGenerator(first)
  const notes = api.generate(first, 16)
  assert.ok(notes.length)
  first.patches.rill.root += 12
  assert.deepEqual(api.generate(first, 16).map(n => n.note), notes.map(n => n.note + 12))
  assert.deepEqual(api.generate(second, 16), notes)
  assert.deepEqual(patch, api.generatorDefaults(api.generators.rill))
  const device = api.deviceBank.get('airbrush')
  const fixed = api.patchFor(device, { floor: 54, ceiling: 54, amount: 100 })
  const score = { length: 16, tempo: 120, channel: 2, notes, controls: [] }
  const result = api.processDevice(device, fixed, score)
  assert.deepEqual(result.notes.map(n => n.velocity), notes.map(() => 54))
  const dry = api.editMidiChain(api.emptyMidiChain(), { add: 'pitch' })
  const up = api.editMidiChain(dry, { set: { semitones: 12 } })
  assert.deepEqual(api.processChain(up, result).notes.map(n => n.note), notes.map(n => n.note + 12))
  assert.deepEqual(api.processChain(dry, score).notes.map(n => n.note), notes.map(n => n.note))
  assert.deepEqual(score.notes, api.generate(second, 16))
  assert.throws(() => api.patchFor(device, { amount: 101 }))
})

test('rack recall detaches nested state and resolves modulation without rewriting the saved patch', () => {
  const voice = api.freshSlot('foreverfalls')
  const mod = api.freshSlot('cascade8')
  voice.on = mod.on = true
  mod.channel = 4
  mod.patch.noteSource = 1
  mod.patch.point0_0 = 100
  mod.destinations[0] = 'foreverfalls/pitch'
  const rack = api.readRack({ foreverfalls: voice, cascade8: mod })
  const saved = JSON.stringify(rack)
  const other = api.readRack(JSON.parse(saved))
  mod.destinations[0] = ''
  voice.patch.pitch = 1
  other.cascade8.patch.point0_0 = 0
  const grid = { length: 16, channels: new Map([[4, [{ at: 1, note: 60, velocity: 127 }]]]) }
  const pitch = (value, tick) => api.routed(value, tick, undefined, grid).foreverfalls.pitch
  assert.equal(pitch(rack, 0), rack.foreverfalls.patch.pitch)
  assert.equal(pitch(rack, 1), 127)
  assert.equal(pitch(other, 1), 0)
  assert.equal(JSON.stringify(rack), saved)
  assert.throws(() => api.readRack({ ...rack, cascade8: { ...mod, channel: 17 } }))
  assert.equal(api.freshSlot('cascade8').destinations[0], '')
})

test('independent DSP instances retain phase across blocks and respect dry bypass', () => {
  const patch = { rate: 3, dropoff: 32, pitch: 60, interval: 12, gain: 0.8, root: 110 }
  const whole = api.liftKernel(48000)
  const stream = api.liftKernel(48000)
  whole.update(patch)
  stream.update(patch)
  const expected = new Float32Array(257)
  const actual = new Float32Array(expected.length)
  stream.process(actual.subarray(0, 73))
  whole.process(expected)
  stream.process(actual.subarray(73))
  assert.ok(expected.every(Number.isFinite) && expected.some(x => x !== 0))
  assert.deepEqual(actual, expected)
  const right = new Float32Array(expected.length)
  const pedal = api.createGuitarProcessor('Pedal', { audioPedalBypass: 1 }, 48000)
  pedal.process(actual, right)
  assert.deepEqual(actual, expected)
  assert.ok(right.every(x => x === 0))
  assert.throws(() => pedal.process(actual, right.subarray(1)), RangeError)
})

test('volume, pan and expression stay with the channel strip in every rack device', () => {
  const strip = [7, 10, 11]
  const score = {
    length: 16, tempo: 120, channel: 1,
    notes: [0, 4, 8].map(at => ({ at, length: 2, note: 60 + at, velocity: 100, pressure: 80, timbre: 70, bend: 1 })),
    controls: strip.map((cc, at) => ({ at, cc, value: 40 + cc })),
  }
  const heard = events => events.controls.filter(c => strip.includes(c.cc))
  const reserved = new Map()
  for (const d of api.deviceBank.values()) {
    if (!d.process) continue
    for (const { name, patch } of [{ name: 'Default', patch: {} }, ...d.presets])
      for (const c of heard(api.processDevice(d, api.patchFor(d, patch), score)))
        assert.ok(score.controls.some(e => e.at === c.at && e.cc === c.cc && e.value === c.value), d.title + ' · ' + name)
    // Some dials reserve non-MIDI values, such as Cellarium's board heights.
    // Use the actual CC labels or range, including one-based destination menus.
    const dials = []
    // A destination menu or CC field must leave the three controllers out.
    for (const f of d.dials) {
      const taken = strip.filter(cc => f.choices ? f.choices.includes('CC ' + cc) : f.unit === 'CC' && f.min <= cc && f.max >= cc)
      const kept = taken.map(cc => f.choices ? f.min + f.choices.indexOf('CC ' + cc) : cc)
      assert.deepEqual(kept.filter(v => !f.reserved?.includes(v)), [], d.title + ' · ' + f.label)
      if (kept.length) dials.push(f)
    }
    if (dials.length) reserved.set(d.id, dials)
  }
  assert.deepEqual([...reserved.keys()].sort(), ['conduit', 'foamcurve', 'tideglass', 'windsock'])
  // A host can still write one of them. It reads as Off, and the raw
  // processor ignores it too. The strip's own values pass through untouched.
  for (const [id, dials] of reserved) {
    const d = api.deviceBank.get(id)
    for (const f of dials) for (const value of f.reserved) {
      assert.equal(api.patchFor(d, { [f.key]: value })[f.key], f.min)
      const events = api.processDevice(d, { ...api.defaultsFor(d), [f.key]: value }, score)
      assert.deepEqual(heard(events), score.controls, d.title + ' · ' + f.label + ' ' + value)
    }
  }
})
