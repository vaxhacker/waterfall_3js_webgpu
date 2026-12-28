import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

// Separate bundles keep the studio's address adapter and reference processor
// outside the SDK. Neither import needs a DOM or an audio context.
async function bundle(entry) {
  const { outputFiles, metafile } = await build({
    ...entry, bundle: true, write: false, metafile: true, format: 'esm', target: 'es2022',
  })
  const code = Buffer.from(outputFiles[0].contents).toString('base64')
  return { api: await import(`data:text/javascript;base64,${code}`), inputs: Object.keys(metafile.inputs) }
}

const entry = 'packages/sdk/audio/eq.ts'
const { api, inputs } = await bundle({ entryPoints: [entry] })
const { createEqualizer, eqCurve, eqPresets, outputEQControls, outputEQDefaults, readEQSetup, writeEQSetup } = api
const { api: studio } = await bundle({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { equalizerAddress } from './src/ui/eq-address'
      export { eqCurve } from './src/sim/equalizer'
    `,
  },
})

test('the EQ entry imports only the four studio processor files', () => {
  assert.deepEqual(inputs.sort(), [
    entry, 'src/sim/audio-nodes.ts', 'src/sim/eq-graph.ts', 'src/sim/eq-presets.ts', 'src/sim/equalizer.ts',
  ])
})

test('edited Falls presets reopen on Master with the same curves on both lanes', () => {
  const falls = studio.equalizerAddress('audio', 'Falls')
  const master = studio.equalizerAddress('audio', 'Master')
  assert.equal(falls.at('Trim'), 'audioFxFallsEqTrim')
  assert.equal(master.at('Trim'), 'audioEqTrim')
  const presets = eqPresets('audio')
  assert.equal(presets.length, 16)
  const fields = Object.keys(outputEQControls).sort()
  assert.equal(fields.length, 89)
  const hz = Array.from({ length: 721 }, (_, i) => 20 * 1000 ** (i / 720))
  for (const { name, patch } of presets) {
    const strip = falls.presets.find(preset => preset.name === name).patch
    const settings = { ...strip, [falls.at('LowCut')]: 80, [falls.at('Trim')]: -4.5, flow: 7 }
    const original = falls.snapshot(settings).data
    assert.deepEqual(original, { ...patch, audioEqLowCut: 80, audioEqTrim: -4.5 })
    const file = JSON.parse(JSON.stringify(writeEQSetup(original)))
    assert.deepEqual(Object.keys(file.values).sort(), fields)
    const restored = readEQSetup(file)
    assert.deepEqual(master.snapshot({ ...settings, ...restored }).data, original)
    for (const rate of [32000, 44100, 48000]) {
      for (const lane of [0, 1]) {
        const expected = studio.eqCurve('audio', original, hz, rate, lane)
        assert.ok(expected.every(Number.isFinite))
        assert.deepEqual(eqCurve('audio', restored, hz, rate, lane), expected, `${name} ${rate} lane ${lane}`)
      }
    }
  }
})

test('saved edits stay independent, including bypass and inactive bands between slider steps', () => {
  const original = {
    ...outputEQDefaults, audioEqTrim: -4.537, audioEqBypass: 1, audioEqMix: 63.72,
    audioEqSideHOn: 0, audioEqSideHHz: 530.75, audioEqSideHQ: 1.231, audioEqSideHGain: 3.452,
  }
  const file = writeEQSetup(original)
  assert.deepEqual(file, { kind: 'waterfall.eq', schema: 1, values: original })
  const first = readEQSetup(file)
  const second = readEQSetup({ ...file, implementationVersion: '1.0.0' })
  assert.deepEqual(first, original)
  assert.deepEqual(second, original)
  original.audioEqTrim = -8
  first.audioEqTrim = 1
  file.values.audioEqTrim = 0
  assert.equal(second.audioEqTrim, -4.537)
  assert.equal(first.audioEqTrim, 1)
  assert.equal(original.audioEqTrim, -8)
})

test('partial, foreign and invalid settings fail before any edit is applied', () => {
  const file = writeEQSetup(outputEQDefaults)
  const live = { ...outputEQDefaults }
  for (const bad of [
    null, [], {}, Object.create(file), { ...file, kind: 'another.eq' }, { ...file, schema: '1' }, { ...file, schema: 2 },
    { ...file, implementationVersion: 1 }, { ...file, values: null }, { ...file, values: [] },
  ]) assert.throws(() => readEQSetup(bad), TypeError)

  const { audioEqSideHOn, ...partial } = file.values
  const inherited = Object.assign(Object.create({ audioEqSideHOn }), partial, { solo: 1 })
  const reject = values => {
    assert.throws(() => Object.assign(live, readEQSetup({ ...file, values })), TypeError)
    assert.throws(() => writeEQSetup(values), TypeError)
    assert.deepEqual(live, outputEQDefaults)
  }
  reject(partial)
  reject(inherited)
  reject({ ...file.values, flow: 7 })
  reject({ ...file.values, audioEqTrim: -6, audioEqSideHOn: 0.25 })
  for (const value of [null, true, '1', NaN, Infinity, -Infinity, undefined])
    reject({ ...file.values, audioEqTrim: value })
  for (const key of [
    'audioEqMode', 'audioEqAdaptive', 'audioEqBypass', 'audioEqAType', 'audioEqBOn', 'audioEqSideHType',
  ])
    reject({ ...file.values, [key]: 0.5 })
  for (const [key, [, min, max]] of Object.entries(outputEQControls)) {
    reject({ ...file.values, [key]: min - 1 })
    reject({ ...file.values, [key]: max + 1 })
    for (const edge of [min, max]) {
      const values = { ...file.values, [key]: edge }
      assert.deepEqual(readEQSetup(writeEQSetup(values)), values)
    }
  }
})

test('disconnecting one EQ leaves its sibling connected and editable', () => {
  // Record Web Audio connections only. No device, clock or sample rendering.
  const node = () => ({
    context, gain: {}, frequency: {}, Q: {}, outputs: new Set(),
    connect(to) {
      this.outputs.add(to)
      return to
    },
    disconnect(to) {
      if (to) this.outputs.delete(to)
      else this.outputs.clear()
    },
  })
  const context = {
    sampleRate: 48000, currentTime: 0, createGain: node, createBiquadFilter: node,
    createChannelMerger: node, createChannelSplitter: node,
  }
  const first = createEqualizer(context, 'audio')
  const second = createEqualizer(context, 'audio')
  const sink = node()
  const wide = eqPresets('audio').find(preset => preset.name === 'Wide banks').patch
  for (const eq of [first, second]) {
    eq.update(wide)
    assert.equal(eq.processing, true)
    assert.equal(eq.output.outputs.size, 0)
    eq.output.connect(sink)
  }
  first.scope.monitor({ lane: 1 })
  assert.equal(first.observed, true)
  assert.equal(second.observed, false)
  first.disconnect()
  assert.equal(first.output.outputs.size, 0)
  assert.ok(second.output.outputs.has(sink))
  second.update({ ...wide, audioEqBypass: 1 })
  assert.equal(second.processing, false)
  second.update(wide)
  assert.equal(second.processing, true)
  second.disconnect()
})
