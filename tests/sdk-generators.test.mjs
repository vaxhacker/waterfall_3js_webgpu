import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

async function api(directory, contents) {
  const { outputFiles } = await build({
    stdin: { contents, resolveDir: resolve(directory) },
    bundle: true,
    write: false,
    platform: 'node',
    format: 'esm',
  })
  return import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
}

const { StepSequence, generators, generatorDefaults, generate } = await api(
  'examples/mixer',
  "export * from '@waterfallmusic/sdk/sequence'; export * from '@waterfallmusic/sdk/generators/bank'",
)
const { devices, destinations, fresh, readRack, routed } = await api(
  'src',
  "export * from '@waterfallsim/studio/scene/constellation/bank'",
)

test('each launcher has one model, title and public control key per parameter', () => {
  const specs = { ...generators, ...devices }
  assert.equal(Object.keys(specs).length, Object.keys(generators).length + Object.keys(devices).length)
  assert.equal(new Set(Object.values(specs).map(spec => spec.title)).size, Object.keys(specs).length)
  for (const [id, spec] of Object.entries(specs)) {
    assert.equal(spec.id, id)
    assert.equal(new Set(spec.dials.map(d => d.key)).size, spec.dials.length)
    assert.ok(spec.presets.length, id)
  }
})

test('The oscillator keeps its preview and playback controls without a separate download', async () => {
  const { model, face } = await api(
    'src',
    `export * as model from '@waterfallsim/studio/scene/constellation/foldwater'
     export { face } from '@waterfallsim/studio/ui/constellation/foldwater'`,
  )
  const { patch } = fresh('foldwater')
  const controls = face({ patch, tick: 0, targets: [], change() {} }).strings.join(' ')
  assert.ok(model.cycle(patch).some(x => x > 0))
  assert.match(controls, /Pulses/)
  assert.match(controls, /Hold root/)
  assert.doesNotMatch(controls + model.device.help, /export|download/i)
  assert.equal('waveFile' in model, false)
})

for (const [id, spec] of Object.entries(generators)) {
  test(id + ' runs without MIDI, repeats and gives back the unmodified steps', () => {
    const s = new StepSequence()
    s.setStep(1, 1, { note: 63, velocity: 121, gate: 75 })
    const original = s.messages()
    for (const { patch } of [{ patch: {} }, ...spec.presets]) {
      const state = {
        active: id,
        patches: { [id]: { ...generatorDefaults(spec), ...patch } },
      }
      s.setGenerator(1, state)
      assert.deepEqual(s.generator(1), state)
      for (let length = 1; length <= 24; length++) {
        s.clock(153, length)
        const hits = generate(state, length)
        assert.deepEqual(generate(state, length), hits)
        if (length === 24 && !Object.keys(patch).length) assert.ok(hits.length)
        const wire = s.messages().filter(e => e.voice !== undefined)
        assert.equal(wire.length, hits.length * 2)
        const open = new Set()
        for (const { seconds, voice, bytes } of wire) {
          assert.ok(seconds >= 0 && seconds <= s.seconds + 1e-9)
          if (bytes[0] === 0x90) open.add(voice)
          else assert.ok(open.delete(voice))
        }
        assert.equal(open.size, 0)
      }
    }
    const copy = new StepSequence()
    copy.replaceFrom(s)
    assert.deepEqual(s.messages(), copy.messages())
    const before = s.generator(1)
    assert.throws(() => s.setGenerator(1, { active: id, patches: { [id]: {} } }))
    assert.deepEqual(s.generator(1), before)
    s.setGenerator(1, { ...before, active: null })
    s.clock(new StepSequence().tempo, new StepSequence().length)
    assert.deepEqual(s.messages(), original)
  })
}
for (const [id, spec] of Object.entries(devices)) {
  test(id + ' is silent by default and restores its patches without transient modulation', () => {
    const slot = fresh(id)
    assert.equal(slot.on, false)
    for (const { patch } of [{ patch: {} }, ...spec.presets]) {
      const rack = { [id]: { ...slot, patch: { ...slot.patch, ...patch } } }
      assert.deepEqual(readRack(JSON.parse(JSON.stringify(rack))), rack)
      assert.deepEqual(routed(rack, 0), {})
    }
    assert.throws(() => readRack({ [id]: { ...slot, source: 'Grains' } }))
    if (!spec.modulate) return
    const name = destinations.keys().next().value
    if (!name) return
    const { id: to, dial } = destinations.get(name)
    const rack = {
      [id]: { ...slot, on: true },
      [to]: { ...fresh(to), on: true },
    }
    rack[id].destinations[0] = name
    const snapshot = structuredClone(rack)
    for (let k = 0; k < 64; k++) {
      const v = routed(rack, k / 2)[to][dial.key]
      assert.ok(v >= dial.min && v <= dial.max)
    }
    assert.deepEqual(rack, snapshot)
    rack[id].destinations[0] = ''
    assert.deepEqual(routed(rack, 0), {})
  })
}

test('preview MIDI file encodes tempo, release before retrigger, and the silent tail', async () => {
  const { clipBytes } = await api('examples/mixer', "export * from '@waterfallmusic/sdk/generators/clip'")
  const note = { at: 0, length: 1, note: 60, velocity: 96 }
  const bytes = clipBytes([note, { ...note, at: 1 }], 4, 120)
  assert.equal(new DataView(bytes.buffer).getUint32(18), bytes.length - 22)
  assert.deepEqual(
    [...bytes.slice(22)],
    [
      0, 255, 81, 3, 7, 161, 32, 0, 144, 60, 96, 120, 128, 60, 0, 0, 144, 60, 96, 120, 128, 60, 0, 129, 112,
      255, 47, 0,
    ],
  )
  assert.throws(() => clipBytes([{ ...note, note: 128 }], 4, 120))
})

test('A preview can change its patch without interrupting the playing generator', () => {
  const [active, idle] = Object.keys(generators)
  if (!idle) return
  const s = new StepSequence()
  s.setGenerator(1, { active, patches: {} })
  const before = s.messages()
  let events = 0
  s.addEventListener('change', () => events++)
  s.setGenerator(1, { active, patches: { [idle]: generatorDefaults(generators[idle]) } })
  assert.equal(events, 0)
  assert.deepEqual(s.messages(), before)
})
test('A pending generator recall follows transport without opening its panel', () => {
  const id = Object.keys(generators).find(key => generators[key].advance)
  if (!id) return
  const s = new StepSequence()
  const patch = { ...generatorDefaults(generators[id]), armed: 1, boundary: 2, cue: 1 }
  s.setGenerator(1, { active: id, patches: { [id]: patch } })
  s.advanceGenerators(15 / s.tempo)
  assert.equal(s.generator(1).patches[id].cue, 1)
  s.advanceGenerators(30 / s.tempo)
  assert.equal(s.generator(1).patches[id].cue, 0)
})
test('Rhythms round trip and accept only the six named bank positions', () => {
  for (const id of Object.keys(devices)) {
    for (let rhythm = 0; rhythm < 6; rhythm++) {
      const slot = { ...fresh(id), rhythm }
      assert.deepEqual(readRack({ [id]: slot })[id], slot)
    }
    for (const rhythm of [-1, 1.5, 6, NaN]) assert.throws(() => readRack({ [id]: { ...fresh(id), rhythm } }))
  }
})
