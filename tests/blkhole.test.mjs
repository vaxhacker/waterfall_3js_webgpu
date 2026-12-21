import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      'blkhole-design', 'blkhole-processor', 'insert-design', 'effect-chains', 'rack-edit', 'settings', 'config',
      'modulation', 'crossfader', 'camera', 'dynamics', 'share',
    ].map(name => `export * from './src/sim/${name}'`).join('\n'),
  },
  bundle: true, minify: true, format: 'esm', platform: 'node', target: 'es2022', write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const defaults = m.blkhole.defaults

test('BLKH0LE stays optional with independent routable controls on all strips, returns and Master', async () => {
  const prior = m.preset(0)
  const seen = new Set()
  for (const id of [...m.channelIds, 'Master']) {
    assert.ok(m.availableEffects(id).includes('BLKH0LE'))
    assert.ok(!m.effectOrder(prior, id).includes('BLKH0LE'))
    assert.ok(!m.rackOrder(prior, id).includes('BLKH0LE'))
    for (const field of m.holeFields) {
      const key = m.deviceKeys(id)[field]
      assert.ok(!seen.has(key))
      seen.add(key)
      assert.equal(prior[key], defaults[field])
      assert.ok(m.assignable(key) && m.insertAdvice[key] && m.controls[key])
      assert.deepEqual(m.insertOwners.get(key), { id, device: 'BLKH0LE', key: field })
      delete prior[key]
    }
  }
  const legacy = m.validateSettings(prior)
  assert.equal(legacy.audioFxMasterHoleDecay, defaults.audioHoleDecay)
  for (const preset of Object.values(m.holePresets)) {
    for (const [field, value] of Object.entries(preset)) {
      const [, min, max] = m.blkhole.controls[field]
      assert.ok(value >= min && value <= max)
      assert.ok(!['audioHoleMix', 'audioHoleHold', 'audioHoleBypass'].includes(field))
    }
  }
  const s = { ...legacy, effectChains: { Master: ['Reverb'], TapeA: ['BLKH0LE'], Choir: ['Tape', 'BLKH0LE'] },
    ...m.localPatch('Choir', m.holePresets['Last transmission']),
    ...m.localPatch('TapeA', { audioHoleMix: 76.5, audioHoleHold: 1 }) }
  Object.assign(s, m.editRack(s, 'Master', { add: 'BLKH0LE' }))
  assert.deepEqual(m.effectOrder(s, 'Master'), ['Reverb', 'BLKH0LE'])
  assert.equal(m.editRack(s, 'Master', { add: 'BLKH0LE' }), undefined)
  Object.assign(s, m.editRack(s, 'Master', { move: 'BLKH0LE', to: 0 }))
  assert.deepEqual(m.effectOrder(s, 'Master'), ['BLKH0LE', 'Reverb'])
  Object.assign(s, m.editRack(s, 'Choir', { remove: 'BLKH0LE' }))
  Object.assign(s, m.editRack(s, 'Choir', { add: 'BLKH0LE' }))
  assert.equal(s.audioFxChoirHolePre, 12000)
  assert.notEqual(s.audioFxMasterHolePre, 12000)
  assert.throws(() => m.validateSettings({ ...s, effectChains: { Birds: ['BLKH0LE', 'BLKH0LE'] } }))
  assert.throws(() => m.validateSettings({ ...s, audioFxMasterHolePre: 16001 }))
  for (const [key, bit] of [['audioFxTapeAHoleMix', 16], ['audioFxMasterHoleSpin', 8]]) {
    Object.assign(s, m.editMapping(s, { key, bit, amount: -.31, lane: 3 }))
  }
  const camera = new m.CameraRig(), sim = new m.Simulation()
  const saved = m.sceneJSON(s, camera, sim, 0)
  const url = await m.shareURL(saved, 'https://example.org/')
  const linked = m.restoreScene(await m.readShare(new URL(url).hash), camera, sim).settings
  const slots = new m.Crossfader({ index: 0, settings: s })
  const ab = m.Crossfader.restore(slots.serialize()).slot('A').settings
  for (const copy of [linked, ab, m.restoreScene(saved, camera, sim).settings]) {
    assert.deepEqual(copy.effectChains, s.effectChains)
    assert.deepEqual(copy.routes, s.routes)
    assert.deepEqual(copy.chainLanes, s.chainLanes)
    for (const key of seen) assert.equal(copy[key], s[key], key)
  }
})

const rate = 48000
function renderer(initial) {
  const dsp = m.holeKernel(rate, { ...defaults, ...initial })
  const l = new Float32Array(128), r = new Float32Array(128), input = new Float32Array(128)
  let elapsed = 0
  function render(seconds, signal = 0) {
    let power = 0, stereo = 0, peak = 0, first = -1, high = 0, previous = 0
    const count = Math.round(seconds * rate / 128)
    for (let i = 0; i < count; i++) {
      if (signal) {
        for (let j = 0; j < 128; j++) input[j] = signal * Math.sin((elapsed + j) * .23)
      }
      dsp.process(signal ? input : undefined, undefined, l, r)
      elapsed += 128
      for (let j = 0; j < 128; j++) {
        const a = l[j], b = r[j]
        power += a * a + b * b
        high += (a - previous) ** 2
        previous = a
        stereo += (a - b) ** 2
        peak = Math.max(peak, Math.abs(a), Math.abs(b))
        if (first < 0 && peak) first = i * 128 + j
      }
    }
    assert.ok(Number.isFinite(power) && peak < 1)
    return { rms: Math.sqrt(power / (2 * 128 * count)), stereo, high, peak, first }
  }
  return { dsp, render }
}

test('BLKH0LE predelay reaches sixteen seconds and its bright stereo tail decays on the declared time scale', () => {
  const test = renderer({ audioHolePre: 16000, audioHoleDecay: 240, audioHoleLight: 100,
    audioHoleDuck: 0, audioHoleSpin: 0, audioHoleSing: 0 })
  assert.equal(test.render(.16, .3).peak, 0)
  assert.equal(test.render(15.84).peak, 0)
  const arrival = test.render(1)
  assert.equal(arrival.first, 1)
  const early = test.render(2)
  test.render(58)
  const late = test.render(2)
  const db = 20 * Math.log10(late.rms / early.rms)
  console.log('BLKH0LE 240 s setting, dB after 60 s', db)
  assert.ok(db < -12 && db > -18, db)
  assert.ok(late.stereo > 0 && late.high > 0)
})

test('BLKH0LE holds, releases and ducks without pumping energy into a held cloud', () => {
  const state = { ...defaults, audioHolePre: 0, audioHoleDecay: 2, audioHoleLight: 100,
    audioHoleDuck: 0, audioHoleSpin: 0, audioHoleSing: 0 }
  const { dsp, render } = renderer(state)
  dsp.excite(0)
  const note = render(.5)
  assert.ok(note.peak > .01 && note.stereo > 0)
  const hold = { ...state, audioHoleHold: 1 }
  dsp.update(hold)
  render(.5)
  const before = render(1)
  render(10, .8)
  const after = render(1)
  assert.ok(Math.abs(20 * Math.log10(after.rms / before.rms)) < 1)
  dsp.update({ ...hold, audioHoleDuck: 100, audioHoleRelease: 100 })
  const dipped = render(.8, .5)
  assert.ok(dipped.rms < after.rms * .10)
  render(1.5)
  assert.ok(render(.5).rms > after.rms * .8)
  dsp.update(state)
  render(3)
  assert.ok(render(.5).rms < after.rms * .001)
})

test('BLKH0LE has a true mono fold and survives rapid live retuning and retriggering', () => {
  const { dsp, render } = renderer({ audioHoleWidth: 0, audioHolePre: 0 })
  assert.equal(render(.25, .5).stereo, 0)
  for (let i = 0; i < 180; i++) {
    dsp.update({ ...defaults, audioHoleRoot: i % 2 ? 24 : 84, audioHoleSpin: 100, audioHoleLight: 100,
      audioHoleSing: 100, audioHoleWidth: 160, audioHolePre: i % 2 ? 16000 : 0 })
    dsp.excite(i % 15)
    const block = render(.01, 2)
    assert.ok(block.peak < .96)
  }
})
