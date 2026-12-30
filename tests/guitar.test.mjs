import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: ['guitar-design', 'guitar-kernel', 'guitar-amp', 'guitar-pedal', 'effect-chains',
      'rack-edit', 'insert-design', 'settings', 'camera', 'dynamics', 'config', 'share', 'modulation']
      .map(name => `export * from './src/sim/${name}'`).join('\n'),
  },
  bundle: true, minify: true, platform: 'node', format: 'esm', target: 'es2022', write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const { defaults } = m.rigDesign
const factories = Object.fromEntries(m.guitarRig.map(id => [id, Function(`return ${m.guitarSource(id)}`)()]))
const make = (effect, frame = {}, rate = 48000) => factories[effect](rate, { ...defaults, ...frame })
const rms = a => Math.sqrt(a.reduce((sum, x) => sum + x * x, 0) / a.length)
const delta = (a, b) => rms(a.map((v, i) => v - b[i]))
const peak = data => data.reduce((p, x) => Math.max(p, Math.abs(x)), 0)
const tone = (hz, samples = 4800, level = .14) =>
  Float32Array.from({ length: samples }, (_, i) => level * Math.sin(i * 2 * Math.PI * hz / 48000))

function render(dsp, left, right = left) {
  const a = new Float32Array(left.length), b = new Float32Array(left.length)
  dsp.process(0, left, right, a, b)
  return [a, b]
}

test('guitar inserts are opt-in on each strip, return and Master and retain independent settings through links', async () => {
  const scene = m.preset(0), cam = new m.CameraRig(), sim = new m.Simulation(), seen = new Set()
  assert.doesNotMatch(m.sceneJSON(scene, cam, sim, 0), /audioFx\w+(?:Pedal|AmpGrid|CabSpeaker)/)
  for (const id of [...m.channelIds, 'Master']) {
    const keys = m.deviceKeys(id)
    for (const effect of m.guitarRig) {
      assert.ok(m.availableEffects(id).includes(effect) && !m.rackOrder(scene, id).includes(effect))
      for (const key of m.rigFields[effect]) {
        const field = keys[key]
        assert.ok(!seen.has(field) && m.assignable(field) && m.insertAdvice[field], field)
        assert.deepEqual(m.insertOwners.get(field), { id, device: effect, key })
        assert.equal(scene[field], defaults[key])
        seen.add(field)
      }
    }
  }
  // Future setting groups can follow this contiguous bank.
  for (const table of [m.defaults, m.controls]) {
    const keys = Object.keys(table), start = keys.indexOf(m.deviceKeys('Falls').audioPedalType)
    assert.ok(start > 0)
    assert.deepEqual(new Set(keys.slice(start, start + seen.size)), seen)
  }
  for (const [i, id] of ['Falls', 'TapeA', 'TapeB', 'Master'].entries()) {
    Object.assign(scene, m.addGuitarRig(scene, id), m.localPatch(id, {
      audioPedalType: i % 3, audioAmpGrid: 8 + i, audioCabSpeaker: 4 - i, audioCabDelay: .21 + i,
    }))
    assert.deepEqual(m.rackOrder(scene, id).slice(-3), m.guitarRig)
    assert.equal(m.addGuitarRig(scene, id), undefined)
  }
  const saved = m.sceneJSON(scene, cam, sim, 0), url = await m.shareURL(saved, 'https://example.org/')
  for (const text of [saved, await m.readShare(new URL(url).hash)]) {
    const copy = m.restoreScene(text, cam, sim).settings
    assert.deepEqual(copy.effectChains, scene.effectChains)
    for (const key of seen) assert.equal(copy[key], scene[key], key)
  }
})

test('adding the rig preserves a preceding drive, parked settings and nonzero mixes, and keeps ordinary editing', () => {
  const scene = { ...m.defaults, effectChains: { Falls: ['Drive'] }, ...m.localPatch('Falls', {
    audioAmpBypass: 1, audioPedalMix: 0, audioCabMix: 36, audioAmpMid: 84,
  }) }
  Object.assign(scene, m.addGuitarRig(scene, 'Falls'))
  assert.deepEqual(m.rackOrder(scene, 'Falls'), ['Drive', ...m.guitarRig])
  assert.equal(scene.audioFxFallsAmpBypass, 0)
  assert.equal(scene.audioFxFallsPedalMix, 100)
  assert.equal(scene.audioFxFallsCabMix, 36)
  for (const edit of [{ remove: 'Amp' }, { add: 'Amp' }, { move: 'Cabinet', to: 0 }]) {
    Object.assign(scene, m.editRack(scene, 'Falls', edit))
  }
  assert.deepEqual(m.rackOrder(scene, 'Falls'), ['Cabinet', 'Drive', 'Pedal', 'Amp'])
  assert.equal(scene.audioFxFallsAmpMid, 84)
  assert.equal(m.addGuitarRig({ ...m.defaults, effectChains: { Falls: ['Cabinet'] } }, 'Falls'), undefined)
  assert.throws(() => m.readEffectChains({ Falls: ['GuitarRig'] }))
})

for (const effect of m.guitarRig) {
  const prefix = `audio${effect === 'Cabinet' ? 'Cab' : effect}`
  test(`${effect} keeps stereo histories independent, block boundaries transparent and bypass exactly dry`, () => {
    const l = tone(440, 3317), r = tone(401, l.length)
    const [ref, silent] = render(make(effect), l, new Float32Array(l.length))
    assert.equal(peak(silent), 0)
    assert.ok(rms(ref) > .001 && delta(ref, l) > .001)
    const dsp = make(effect), target = new Float32Array(l.length)
    for (let i = 0; i < l.length; i += 73)
      target.set(render(dsp, l.subarray(i, i + 73), r.subarray(i, i + 73))[0], i)
    assert.deepEqual(target, ref)
    for (const frame of [{ [`${prefix}Bypass`]: 1 }, { [`${prefix}Mix`]: 0 }])
      assert.deepEqual(render(make(effect, frame), l, r), [l, r])
    if (effect !== 'Pedal') {
      const [a, b] = render(make(effect, { [`${prefix}Mono`]: 1 }), l, r)
      assert.ok(delta(a, b) < 1e-7)
      const [nullSum] = render(make(effect, { [`${prefix}Mono`]: 1 }), l, l.map(v => -v))
      assert.equal(peak(nullSum), 0)
    }
  })
  test(`${effect} remains finite through extreme settings, preset changes and disconnected inputs at four rates`, () => {
    const frames = [1, 2].map(end => Object.fromEntries(m.rigFields[effect].map(k => [k, m.rigDesign.controls[k][end]])))
    const input = tone(1270, 1203, 1.7)
    for (const rate of [32000, 44100, 48000, 96000]) {
      const dsp = make(effect, {}, rate)
      for (const patch of [...frames, ...Object.values(m.rigPrograms[effect])]) {
        dsp.update({ ...defaults, ...patch, [`${prefix}Bypass`]: 0, [`${prefix}Mix`]: 100 })
        const [a] = render(dsp, input)
        assert.ok(peak(a) < 100 && peak(a) > 0, `${effect} at ${rate}`)
      }
      const tail = new Float32Array(rate / 2)
      dsp.process(0, undefined, undefined, tail, new Float32Array(tail.length))
      assert.ok(peak(tail) < 100 && peak(tail.subarray(-128)) < .001)
    }
  })
}

test('feedback passes the direct input, shunt limits it, and the biased fuzz is asymmetric', () => {
  const x = tone(600, 9600, .8)
  const outputs = [0, 1, 2].map(audioPedalType => render(make('Pedal', {
    audioPedalType, audioPedalGain: 16, audioPedalDynamics: 100, audioPedalWidth: 100, audioPedalMid: 0,
  }), x)[0].slice(-2400))
  const asymmetry = data => rms(data.slice(40).map((v, i) => v + data[i]))
  assert.ok(rms(outputs[0]) > 1.65 * rms(outputs[1]))
  assert.ok(asymmetry(outputs[1]) < .001 && asymmetry(outputs[2]) > .02)
})

test('driving Master changes the waveform after matching levels, while Trim scales the same breakup', () => {
  const x = tone(300, 9600)
  const play = (audioAmpMaster, audioAmpTrim = 0) => render(make('Amp', { audioAmpMaster, audioAmpTrim }), x)[0].slice(-4800)
  const low = play(-12), high = play(19), quieter = play(19, -6)
  const normalize = a => { const gain = 1 / rms(a); return a.map(v => v * gain) }
  assert.ok(delta(normalize(low), normalize(high)) > .12)
  assert.ok(delta(normalize(quieter), normalize(high)) < 1e-6)
  assert.ok(Math.abs(rms(quieter) / rms(high) - 10 ** (-6 / 20)) < .00001)
})

test('the reactive load raises terminal voltage near resonance as source impedance rises', () => {
  const response = (hz, ohms) => {
    const speaker = m.speakerLoad(48000)
    return rms(tone(hz, 12000).map(v => speaker.tick(v, ohms, .03 * (2 * Math.PI * 100) ** 2)).slice(-4800))
  }
  assert.ok(response(100, 6) / response(500, 6) > 1.4)
  assert.ok(response(100, .1) / response(500, .1) < 1.03)
})

test('the cabinet has five distinct responses, softer off-axis highs and a time-aligned second mic at zero offset', () => {
  const x = new Float32Array(2048)
  x[0] = 1
  const play = (patch, input = x) => render(make('Cabinet', { audioCabRoom: 0, ...patch }), input)[0]
  const responses = Array.from({ length: 5 }, (_, audioCabSpeaker) => play({ audioCabSpeaker }))
  for (const [i, a] of responses.entries()) for (const b of responses.slice(0, i)) assert.ok(delta(a, b) > .0001)
  const high = tone(5300)
  assert.ok(rms(play({ audioCabPosition: 1 }, high)) < .5 * rms(play({}, high)))
  assert.deepEqual(play({ audioCabDelay: 3 }), play({}))
  const second = play({ audioCabBlend: 100 }), delayed = play({ audioCabBlend: 100, audioCabDelay: 2 })
  assert.equal(peak(delayed.slice(0, 96)), 0)
  assert.deepEqual(delayed.slice(96), second.slice(0, -96))
  const room = play({ audioCabRoom: 100 })
  assert.deepEqual(room.slice(0, 206), responses[1].slice(0, 206))
  assert.ok(delta(room, responses[1]) > .001)
})
