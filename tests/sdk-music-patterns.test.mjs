import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles, metafile } = await build({
  stdin: {
    contents: [
      "export * from '@waterfallmusic/sdk/generators/bank'",
      "export * from '@waterfallmusic/sdk/generators/clip'",
      "export { snapshot as foamMemory } from '@waterfallmusic/sdk/generators/foamreader'",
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
        const expected = id === 'notemotel' ? pattern.generate(patch, length, undefined, length) : pattern.generate(patch, length)
        assert.deepEqual(notes, expected, id)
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

test('Four Falls always exports both note edges on the mixer channel', () => {
  const spec = generators.fourfalls
  const patch = generatorDefaults(spec)
  assert.ok(!spec.dials.some(d => /^(routing|port[0-9]|channel[0-9])$/.test(d.key)))
  const notes = generate(checkedGenerator(state(spec.id, patch)), 16)
  assert.ok(notes.length && notes.every(n => n.channelOverride === undefined))
  for (let channel = 1; channel <= 16; channel++) {
    // Even a note supplied by an outside host cannot reroute a single edge.
    const input = { ...notes[0], at: 0, length: 1, channelOverride: 17 - channel }
    const bytes = clipBytes([input], 16, 120, channel)
    assert.equal(bytes[30], 143 + channel)
    assert.equal(bytes[34], 127 + channel)
  }
  for (const channel of [0, -1, 16.5, 17, NaN, null])
    assert.throws(() => clipBytes(notes, 4, 120, channel))
})

test('Jungle Gym editor and MIDI include the fourth page even when the host has short or odd bars', () => {
  const patch = generatorDefaults(generators.junglegym)
  for (const field of Object.keys(patch)) if (field.startsWith('hit')) patch[field] = -1
  patch.hit0_48 = 100
  const source = state('junglegym', patch)
  for (const length of [7, 12, 16, 24]) {
    const preview = api.generatorPreview({ length }, 1, source).notes
    assert.deepEqual(preview.map(n => [n.at, n.note, n.velocity]), [[48, 36, 100]])
    const played = Array.from({ length: Math.ceil(64 / length) }, (_, bar) =>
      generateForTrack({ length }, 1, source, bar).map(n => ({ ...n, at: n.at + bar * length }))).flat()
    assert.deepEqual(played, preview)
    const bytes = clipBytes(preview, 64, 120)
    assert.deepEqual([...bytes.slice(29, 34)], [173, 0, 144, 36, 100]) // 5,760 ticks
  }
})

test('Note Water Motel waits for a real previous lap before previewing a delayed trigger', () => {
  const patch = { ...generatorDefaults(generators.notemotel), stepSource: 1, mute0: 0, pitch0: 0 }
  const source = state('notemotel', patch)
  const steps = Array.from({ length: 16 }, () => ({ note: 60, velocity: 0, gate: 60 }))
  Object.assign(steps[15], { velocity: 100, delayMs: 150 })
  const seq = { length: 16, tempo: 120, trackDelay: () => 0, notePattern: () => ({ steps, baseNote: 60 }) }
  const preview = lap => api.generatorPreview(seq, 1, source, 0, lap).notes
  assert.deepEqual(preview(), [])
  assert.equal(preview(1).length, 1)
  assert.ok(Math.abs(preview(1)[0].at - 0.2) < 1e-8)
  steps[15].velocity = 0
  assert.deepEqual(preview(), generate(source, 16))
})

test('Track keys follow chord changes and releases while Internal preserves standalone generation', () => {
  const chord = [
    { at: 1, length: 5, note: 60, velocity: 94 },
    { at: 3, length: 4, note: 67, velocity: 99 },
    { at: 11, length: 1, note: 76, velocity: 96 },
  ]
  for (const id of ['catchwater', 'ebb', 'mistcell', 'acidrain', 'hexaflow', 'patchcreek']) {
    const patch = generatorDefaults(generators[id])
    assert.deepEqual(generate(state(id, patch), 16, chord), generate(state(id, patch), 16), id)
    const source = state(id, { ...patch, stepSource: 1 })
    assert.deepEqual(generate(source, 16), [], id)
    const output = generate(source, 16, chord)
    assert.deepEqual(output, generate(source, 16, [...chord].reverse()), id)
    assert.ok(output.length && output.some(n => n.at >= 11), id)
    for (const n of output) {
      // Patch Creek can distribute one pitch class across several octaves.
      assert.ok(chord.some(key => key.at <= n.at && n.at + n.length <= key.at + key.length + 1e-9 &&
        (n.note - key.note) % 12 === 0), id + ' ' + JSON.stringify(n))
    }
  }
})

test('New inputs, bend output and Catchwater source migrate complete old patches only', () => {
  for (const id of ['catchwater', 'ebb', 'mistcell', 'acidrain', 'hexaflow', 'patchcreek', 'spinrack', 'foamreader']) {
    const patch = generatorDefaults(generators[id])
    const older = { ...patch }
    for (const dial of generators[id].dials) if (dial.extension) delete older[dial.key]
    assert.deepEqual(checkedGenerator(state(id, older)), state(id, patch), id)
    delete older[Object.keys(older)[0]]
    assert.throws(() => checkedGenerator(state(id, older)), id)
  }
})

test('Rock Skip samples through the last bounce at overload', () => {
  const patch = { ...generatorDefaults(generators.ricochet), launch: 1, emitters: 4, speed: 94, interval: 0, grid: 0, bounces: 16 }
  const notes = generate(state('ricochet', patch), 24)
  assert.equal(notes.length, 96)
  assert.ok(notes[0].at < 1 && notes.at(-1).at > 23)
  assert.deepEqual(notes, generate(state('ricochet', patch), 24))
})

test('Split generators keep part numbers in the multitrack file, including empty lanes', () => {
  for (const [id, count] of Object.entries({ forklight: 4, braided: 5, fourfalls: 4, pebblegrid: 16, roadbook: 4 })) {
    const source = state(id, generatorDefaults(generators[id]))
    const parts = api.generatorParts(source, 16)
    assert.equal(parts.length, count, id)
    assert.ok(parts.flat().length, id)
    const bytes = api.partsBytes(parts, 16, 120, 16)
    assert.deepEqual([...bytes.slice(8, 12)], [0, 1, 0, count + 1], id)
    assert.equal(Buffer.from(bytes).toString('latin1').match(/MTrk/g).length, count + 1)
  }
})

test('A restrike replaces the tie, and the earlier release does not restart the remaining key', () => {
  const patch = { ...generatorDefaults(generators.acidrain), stepSource: 1, density: 100, ties: 100, gate: 100 }
  const source = state('acidrain', patch)
  const line = generate(source, 16, [
    { at: 1, length: 5, note: 0, velocity: 100 },
    { at: 3, length: 4, note: 0, velocity: 88 },
    { at: 8, length: 1.25, note: 127, velocity: 80 },
  ])
  assert.deepEqual(line.map(h => [h.at, h.length, h.note]), [[1, 2, 0], [3, 4, 0], [8, 1.25, 127]])
})

test('Foam-O-Vision saves its bend output in each local memory', () => {
  const patch = { ...generatorDefaults(generators.foamreader), bendMode: 1 }
  Object.assign(patch, api.foamMemory(patch, 'I', true))
  patch.bendMode = 0
  Object.assign(patch, api.foamMemory(patch, 'II', true))
  assert.equal(api.foamMemory(patch, 'I', false).bendMode, 1)
  assert.equal(api.foamMemory(patch, 'II', false).bendMode, 0)
})
