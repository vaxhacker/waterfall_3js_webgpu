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

const entry = 'packages/waterfall-core/sdk/audio/eq.ts'
const { api, inputs } = await bundle({ entryPoints: [entry] })
const { createEqualizer, eqCurve, eqPresets, outputEQControls, outputEQDefaults, readEQSetup, writeEQSetup } = api
const { plotCurve, plotFrequencies } = api
const { api: studio } = await bundle({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { equalizerAddress } from './packages/waterfall-core/src/ui/eq-address'
      export { eqCurve } from './packages/waterfall-core/src/sim/equalizer'
      export { plotPoints } from './packages/waterfall-core/src/sim/eq-plot'
    `,
  },
})

test('the EQ entry imports only public nodes, the processor and pure plot geometry', () => {
  assert.deepEqual(inputs.sort(), [
    entry, 'packages/waterfall-core/src/audio/decibels.ts', 'packages/waterfall-core/src/audio/dynamic-eq.ts', 'packages/waterfall-core/src/audio/envelope.ts', 'packages/waterfall-core/src/audio/fourier.ts', 'packages/waterfall-core/src/audio/kernel.ts',
    'packages/waterfall-core/src/audio/mastering-worklet.ts', 'packages/waterfall-core/src/audio/mastering.ts', 'packages/waterfall-core/src/audio/section-fit.ts', 'packages/waterfall-core/src/audio/spectral-eq.ts', 'packages/waterfall-core/src/audio/spectrum.ts',
    'packages/waterfall-core/src/audio/stereo-stats.ts', 'packages/waterfall-core/src/sim/audio-module.ts', 'packages/waterfall-core/src/sim/audio-nodes.ts', 'packages/waterfall-core/src/sim/audio-render.ts',
    'packages/waterfall-core/src/sim/eq-graph.ts', 'packages/waterfall-core/src/sim/eq-plot.ts', 'packages/waterfall-core/src/sim/eq-presets.ts',
    'packages/waterfall-core/src/sim/equalizer.ts', 'packages/waterfall-core/src/sim/mastering-path.ts', 'packages/waterfall-core/src/sim/moving-path.ts',
  ])
})

test('SVG paths share the studio grid, clipping and exact band positions', () => {
  assert.equal(plotFrequencies.length, 721)
  for (const [step, hz] of [20, 200, 2000, 20000].entries())
    assert.ok(Math.abs(plotFrequencies[step * 240] - hz) < 1e-9)
  const flat = eqCurve('audio', outputEQDefaults, plotFrequencies)
  const points = plotCurve(flat).slice(1).split(' ')
  assert.equal(points.length, 721)
  assert.equal(points[0], '4.00,50.00')
  assert.equal(points[360], '50.00,50.00')
  assert.equal(points[720], '96.00,50.00')
  assert.equal(studio.plotPoints([30, 12, -30], [20, 440, 20000]), '4.00,6.80 45.17,21.20 96.00,93.20')
  const bank = eqPresets('audio').find(preset => preset.name === 'Wide banks').patch
  const side = eqCurve('audio', bank, plotFrequencies, 44100, 1)
  assert.equal(plotCurve(side), `M${studio.plotPoints(side, plotFrequencies)}`)
  assert.throws(() => plotCurve(side.slice(1)), RangeError)
  assert.throws(() => plotCurve([NaN, ...side.slice(1)]), TypeError)
})

test('edited Falls presets reopen on Master with the same curves on both lanes', () => {
  const falls = studio.equalizerAddress('audio', 'Falls')
  const master = studio.equalizerAddress('audio', 'Master')
  assert.equal(falls.at('Trim'), 'audioFxFallsEqTrim')
  assert.equal(master.at('Trim'), 'audioEqTrim')
  const presets = eqPresets('audio')
  assert.equal(presets.length, 29)
  const fields = Object.keys(outputEQControls).sort()
  assert.equal(fields.length, 187)
  const hz = plotFrequencies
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

test('old 89-field setups use Classic, 91-field ones stand still, new files are complete', () => {
  const file = writeEQSetup({ ...outputEQDefaults, audioEqTrim: -2.5, audioEqEngine: 3, audioEqOversample: 1 })
  assert.deepEqual(readEQSetup(file), file.values)
  const still = Object.fromEntries(Object.entries(file.values).filter(([key]) => !/(?:Range|Threshold|Attack|Release|Spectral|Firm)$/.test(key)))
  assert.equal(Object.keys(still).length, 91)
  assert.deepEqual(readEQSetup({ ...file, values: still }), file.values)
  assert.throws(() => writeEQSetup(still), TypeError)
  assert.throws(() => readEQSetup({ ...file, values: { ...still, audioEqCRange: 3 } }), TypeError)
  const { audioEqEngine, audioEqOversample, ...old } = still
  assert.equal(Object.keys(old).length, 89)
  assert.deepEqual(readEQSetup({ ...file, values: old }), { ...outputEQDefaults, audioEqTrim: -2.5 })
  assert.throws(() => writeEQSetup(old), TypeError)
  for (const values of [{ ...old, audioEqEngine }, { ...old, audioEqOversample }, { ...old, flow: 1 }])
    assert.throws(() => readEQSetup({ ...file, values }), TypeError)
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
    'audioEqEngine', 'audioEqOversample', 'audioEqMode', 'audioEqAdaptive', 'audioEqBypass', 'audioEqAType', 'audioEqBOn', 'audioEqSideHType',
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

test('a complete 171-field file keeps its movement without adopting Firm', () => {
  const patch = { ...outputEQDefaults, audioEqCRange: -6, audioEqCThreshold: -28 }
  const file = writeEQSetup(patch)
  const old = Object.fromEntries(Object.entries(file.values).filter(([key]) => !key.endsWith('Firm')))
  assert.equal(Object.keys(old).length, 171)
  assert.deepEqual(readEQSetup({ ...file, values: old }), patch)
  assert.throws(() => readEQSetup({ ...file, values: { ...old, audioEqDFirm: 1 } }), TypeError)
  assert.throws(() => writeEQSetup({ ...patch, audioEqCFirm: .5 }), TypeError)
  const firm = { ...patch, audioEqCFirm: 1 }
  assert.deepEqual(readEQSetup(writeEQSetup(firm)), firm)
})
