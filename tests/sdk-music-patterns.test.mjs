import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles, metafile } = await build({
  stdin: {
    contents: [
      "export * from '@waterfallmusic/sdk/generators/bank'",
      "export * from '@waterfallmusic/sdk/generators/clip'",
      "export * as rainradar from '@waterfallmusic/sdk/constellation/rainradar'",
      "export * as junglegym from '@waterfallmusic/sdk/constellation/junglegym'",
      "export * as notemotel from '@waterfallmusic/sdk/constellation/notemotel'",
    ].join('\n'),
    resolveDir: resolve('examples/mixer'),
  },
  bundle: true,
  write: false,
  metafile: true,
  platform: 'node',
  format: 'esm',
})
const api = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const { generatorIds, generators, generatorDefaults, checkedGenerator, generate, generateForTrack, clipBytes } = api

const original = [
  'catchwater', 'oxbow', 'foamreader', 'sunbreak', 'splitcurrent', 'forklight', 'floodgate', 'springheads',
  'onedrop', 'patchcreek', 'lockstep', 'pebblegrid', 'negspace', 'braided', 'fishladder', 'millrace',
]
const added = [
  'rill', 'ricochet', 'fourfalls', 'ebb', 'mistcell', 'acidrain', 'tributary', 'meander', 'pitchpool',
  'roadbook', 'spinrack', 'luckycrate', 'hexaflow', 'rainradar', 'junglegym', 'notemotel',
]
const state = (id, patch) => ({ active: id, patches: { [id]: patch } })

test('Music appends 16 generators without adding browser or simulator dependencies to the numeric bank', () => {
  assert.deepEqual(generatorIds, [...original, ...added])
  for (const path of Object.keys(metafile.inputs))
    assert.doesNotMatch(path, /(?:^|\/)(?:src\/(?:sim|ui|audio)|node_modules\/lit[^/]*|constellation\/faces)\//)
  for (const id of added) {
    const spec = generators[id]
    assert.equal(spec.id, id)
    assert.equal(typeof spec.face, 'function')
    assert.ok(spec.dials.every(d => !/^(tempo|bpm|swing|referencePitch|transport|loop)$/i.test(d.key)), id)
    const base = generatorDefaults(spec)
    for (const { patch } of [{ patch: {} }, ...spec.presets]) {
      const saved = JSON.parse(JSON.stringify(state(id, { ...base, ...patch })))
      const restored = checkedGenerator(saved)
      assert.deepEqual(restored, saved, id)
      assert.notEqual(restored.patches[id], saved.patches[id])
      assert.deepEqual(generate(restored, 17), generate(saved, 17), id)
      assert.deepEqual(restored, saved, id)
    }
  }
})

test('Music pattern editors and the three pulse models agree on partial bars and program boundaries', () => {
  for (const id of ['rainradar', 'junglegym', 'notemotel']) {
    const spec = generators[id]
    const pattern = api[id]
    assert.equal(spec.sharedFace, pattern.device.id)
    for (const preset of pattern.device.presets) {
      const patch = { ...generatorDefaults(spec), ...preset.patch }
      for (const length of [1, 7, 16, 23, 24]) {
        const notes = generate(state(id, patch), length)
        assert.deepEqual(notes, pattern.generate(patch, length), id)
        assert.ok(notes.every(n => n.at >= 0 && n.length > 0 && n.at + n.length <= length))
      }
    }
  }
})

test('Note Water Motel advances past muted input attacks without editing, swinging or transposing the PX row twice', () => {
  const patch = {
    ...generatorDefaults(generators.notemotel), stepSource: 1, advance: 0, transpose: 0,
    pitchLength: 3, pitch0: 2, pitch2: -4, durationLength: 1, duration0: 0,
    velocityLength: 1, velocity0: 5, muteLength: 2, mute0: 0, mute1: 1,
  }
  const source = state('notemotel', patch)
  const row = {
    baseNote: 62,
    durationMs: 0,
    steps: Array.from({ length: 16 }, () => ({ note: 63, gate: 75, velocity: 0 })),
  }
  const sequence = {
    length: 16, tempo: 120, trackDelay: () => 0,
    notePattern(track) {
      assert.equal(track, 3)
      return row
    },
  }
  assert.deepEqual(generateForTrack(sequence, 3, source), generate(source, 16))
  for (const i of [0, 3, 4]) row.steps[i].velocity = 100
  const before = structuredClone(row)
  assert.deepEqual(generateForTrack(sequence, 3, source), [
    { at: 0, note: 67, velocity: 105, length: 0.75 },
    { at: 4, note: 61, velocity: 105, length: 0.75 },
  ])
  assert.deepEqual(row, before)
  for (const cell of row.steps) cell.bar = 2
  assert.deepEqual(generateForTrack(sequence, 3, source, 1), [], 'a conditional rest is not an empty track')
  assert.deepEqual(generateForTrack(sequence, 3, state('notemotel', { ...patch, stepSource: 0 })), generate(source, 16))
})

test('Four Falls restores old direct patches and exports both note edges on each assigned receiver', () => {
  const spec = generators.fourfalls
  const legacy = Object.fromEntries(spec.dials.filter(d => d.legacyValue === undefined).map(d => [d.key, d.value]))
  const direct = checkedGenerator(state(spec.id, legacy))
  assert.deepEqual(direct.patches.fourfalls, generatorDefaults(spec))
  assert.ok(generate(direct, 16).every(n => n.channelOverride === undefined))
  for (let channel = 1; channel <= 16; channel++) {
    const patch = { ...direct.patches.fourfalls, routing: 1, port0: 3, channel3: channel, on1: 0, on2: 0 }
    const notes = generate(checkedGenerator(state(spec.id, patch)), 16)
    assert.ok(notes.length && notes.every(n => n.channelOverride === channel))
    const bytes = clipBytes([{ ...notes[0], at: 0, length: 1 }], 16, 120, 8)
    assert.equal(bytes[30], 143 + channel)
    assert.equal(bytes[34], 127 + channel)
  }
  for (const channelOverride of [0, -1, 16.5, 17, NaN, null])
    assert.throws(() => clipBytes([{ at: 0, length: 1, note: 60, velocity: 96, channelOverride }], 4, 120, 8))
})
