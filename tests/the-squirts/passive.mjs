import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'
import { render } from './lab.mjs'
import { block } from './probes.mjs'

// Exercise the minified audio thread, including the old automation entry
// point. A graph with no source must not speak even if a stale dial fires.
function cloud(bench, sampleRate) {
  let Processor
  runInNewContext(bench.holeSource(), {
    sampleRate,
    AudioWorkletProcessor: class { port = { postMessage() {} } },
    registerProcessor(name, Worklet) {
      assert.equal(name, 'cascade-blkh0le')
      Processor = Worklet
    },
  })
  const defaults = { ...bench.blkhole.defaults, audioHolePre: 0, audioHoleMix: 100 }
  const node = new Processor({ processorOptions: { settings: defaults } })
  const zero = new Float32Array(block), l = zero.slice(), r = zero.slice()
  const legacy = { strike: Float32Array.of(33), level: Float32Array.of(1) }
  const output = [[l, r]]
  function peak(input) {
    l.fill(NaN)
    r.fill(NaN)
    assert.ok(node.process(input, output, legacy))
    let value = 0
    for (let i = 0; i < block; i++) value = Math.max(value, Math.abs(l[i]), Math.abs(r[i]))
    return value
  }
  const patches = Object.entries(bench.holePresets)
  assert.ok(patches.length)
  for (const [name, settings] of patches) {
    node.port.onmessage({ data: { ...defaults, ...settings, audioHoleSing: 100 } })
    for (const hold of [0, 1, 0]) {
      node.port.onmessage({ data: { ...defaults, ...settings, audioHolePre: 0,
        audioHoleRoot: hold ? 84 : 24, audioHoleSing: 100, audioHoleInfinite: 1, audioHoleHold: hold } })
      for (let i = 0; i < 24; i++) {
        legacy.strike[0] += 32
        assert.equal(peak(i % 2 ? [[zero, zero]] : []), 0, 'BLKH0LE idle leak at ' + name)
      }
    }
  }
  assert.ok(!Processor.parameterDescriptors?.some(p => p.name === 'strike'))
  node.port.onmessage({ data: defaults })
  const impulse = zero.slice()
  impulse[0] = .25
  let response = peak([[impulse]])
  for (let i = 0; i < sampleRate / block; i++) response = Math.max(response, peak([]))
  assert.ok(response > 1e-5 && response <= 1, 'BLKH0LE must still respond to external input')
  node.port.onmessage({ data: 'close' })
  assert.equal(node.process([], output, legacy), false)
  return { sampleRate, presets: patches.length, response }
}

export function passiveEffects(bench, seed, full) {
  const rates = full ? [32000, 44100, 48000, 96000] : [48000]
  const clouds = rates.map(rate => cloud(bench, rate))
  let sweeps = 0, maxIdlePeak = 0
  for (const [family, models] of Object.entries(bench.banks)) {
    for (let id = 1; id <= models.length; id++) {
      for (const rate of rates) for (const motion of full ? ['sweep', 'jump'] : ['sweep']) {
        // A fresh device has no stored tail. Move its controls
        // while both input channels carry digital silence.
        const { rows } = render(bench, { id: ++sweeps, seed, rate, chain: [[family, id]],
          motion, field: 'stereo', probe: 'silence', active: .12, seconds: .35 })
        maxIdlePeak = Math.max(maxIdlePeak, rows[0][0])
      }
    }
  }
  return { clouds, sweeps, maxIdlePeak }
}
