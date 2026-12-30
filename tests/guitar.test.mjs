import assert from 'node:assert/strict'
import { test } from 'node:test'
import { guitarSource } from './guitar-source.mjs'
import './guitar-physics.test.mjs'

const m = await guitarSource(
  "export {speakerLoad} from '@waterfallmusic/sdk/guitar/amp'\nexport {captures} from '@waterfallmusic/sdk/guitar/captures'",
)
const make = (effect, frame = {}, rate = 48000) => m.createProcessor(effect, frame, rate)
const rms = (a) => Math.sqrt(a.reduce((sum, x) => sum + x * x, 0) / a.length)
const delta = (a, b) => rms(a.map((v, i) => v - b[i]))
const peak = (data) => data.reduce((p, x) => Math.max(p, Math.abs(x)), 0)
const tone = (hz, samples = 4800, level = 0.14) =>
  Float32Array.from({ length: samples }, (_, i) => level * Math.sin((i * 2 * Math.PI * hz) / 48000))

function render(dsp, left, right = left) {
  const a = left.slice(),
    b = right.slice()
  dsp.process(a, b)
  return [a, b]
}

test('the Music rack appends three atomic effects and leaves existing or partial chains alone', () => {
  const ids = m.guitarDevices.map((d) => d.id)
  assert.deepEqual(ids, ['pedal', 'amp', 'cabinet'])
  const append = (prior, { add }) => ({
    ...prior,
    order: [...prior.order, add],
  })
  const first = { order: ['synth'], patches: { amp: { audioAmpGrid: 14 } } }
  const added = m.addGuitarRig(first, append)
  assert.deepEqual(added.order, ['synth', ...ids])
  assert.deepEqual(first.order, ['synth'])
  assert.deepEqual(added.patches, first.patches)
  assert.equal(m.addGuitarRig(added, append), undefined)
  for (const id of ids) assert.equal(m.addGuitarRig({ order: [id] }, append), undefined)
})

test('Music programs survive numeric patch recall and every effect accepts a dry in-place stereo pair', () => {
  const seen = new Set(),
    l = tone(607, 1337),
    r = tone(131, l.length)
  for (const d of m.guitarDevices) {
    assert.equal(d.kind, 'effect')
    for (const { key, choices, max, min, value } of d.dials) {
      assert.ok(!seen.has(key) && value >= min && value <= max)
      seen.add(key)
      if (choices) assert.equal(choices.length, max - min + 1)
    }
    const play = (patch) => {
      const frame = { rate: 48000, left: l.slice(), right: r.slice() }
      d.render(patch, frame)
      return frame
    }
    for (const { name, patch } of d.presets) {
      for (const key of Object.keys(patch)) {
        assert.ok(
          d.dials.some((dial) => dial.key === key),
          name,
        )
        assert.doesNotMatch(key, /Bypass|Mix|Mono/)
      }
      const one = play(patch)
      assert.ok(peak(one.left) < 5 && peak(one.left) > 1e-6, name)
      assert.deepEqual(play(JSON.parse(JSON.stringify(patch))), one)
    }
  }
  assert.equal(seen.size, 146)
  assert.throws(() => make('Amp', { audioAmpPower: 1.1 }), RangeError)
  assert.throws(() => make('Cabinet', { audioCabCapture: -1 }), RangeError)
  assert.throws(() => make('Pedal', { audioPedalGain: NaN }), RangeError)
  assert.throws(() => make('Amp', {}, NaN), RangeError)
})

for (const effect of m.guitarRig) {
  const prefix = `audio${effect === 'Cabinet' ? 'Cab' : effect}`
  test(`${effect} keeps stereo histories independent, block boundaries transparent and bypass exactly dry`, () => {
    const l = tone(440, 3317),
      r = tone(401, l.length)
    const [ref, silent] = render(make(effect), l, new Float32Array(l.length))
    assert.equal(peak(silent), 0)
    assert.ok(rms(ref) > 0.001 && delta(ref, l) > 0.001)
    const dsp = make(effect),
      target = new Float32Array(l.length)
    for (let i = 0; i < l.length; i += 73)
      target.set(render(dsp, l.subarray(i, i + 73), r.subarray(i, i + 73))[0], i)
    assert.deepEqual(target, ref)
    for (const frame of [{ [`${prefix}Bypass`]: 1 }, { [`${prefix}Mix`]: 0 }])
      assert.deepEqual(render(make(effect, frame), l, r), [l, r])
    if (effect !== 'Pedal') {
      const [a, b] = render(make(effect, { [`${prefix}Mono`]: 1 }), l, r)
      assert.ok(delta(a, b) < 1e-7)
      const [nullSum] = render(
        make(effect, { [`${prefix}Mono`]: 1 }),
        l,
        l.map((v) => -v),
      )
      assert.equal(peak(nullSum), 0)
    }
  })
  test(`${effect} remains finite through extreme settings, presets and silent tails at four rates`, () => {
    const frames = [1, 2].map((end) =>
      Object.fromEntries(m.rigFields[effect].map((k) => [k, m.rigDesign.controls[k][end]])),
    )
    const input = tone(1270, 1203, 1.7)
    for (const rate of [32000, 44100, 48000, 96000]) {
      for (const patch of [...frames, ...Object.values(m.rigPrograms[effect])]) {
        const active =
          patch.audioCabCapture === m.fieldCapture && patch.audioCabMic8Mute
            ? {
                audioCabMic8Mute: 0,
                audioCabMic8Model: 5,
                audioCabMic8Level: 0,
              }
            : {}
        const dsp = make(
          effect,
          {
            ...patch,
            ...active,
            [`${prefix}Bypass`]: 0,
            [`${prefix}Mix`]: 100,
          },
          rate,
        )
        const [a, b] = render(dsp, input)
        const top = Math.max(peak(a), peak(b))
        assert.ok(top < 100 && top > 0, `${effect} at ${rate}`)
      }
      const tail = new Float32Array(rate / 2)
      const dsp = make(effect, {}, rate)
      render(dsp, input)
      dsp.process(tail, new Float32Array(tail.length))
      assert.ok(peak(tail) < 100 && peak(tail.subarray(-128)) < 0.001)
    }
  })
}

test('feedback passes the direct input, shunt limits it, and the biased fuzz is asymmetric', () => {
  const x = tone(600, 9600, 0.8)
  const outputs = [0, 1, 2].map((audioPedalType) =>
    render(
      make('Pedal', {
        audioPedalType,
        audioPedalGain: 16,
        audioPedalDynamics: 100,
        audioPedalWidth: 100,
        audioPedalMid: 0,
      }),
      x,
    )[0].slice(-2400),
  )
  const asymmetry = (data) => rms(data.slice(40).map((v, i) => v + data[i]))
  assert.ok(rms(outputs[0]) > 1.65 * rms(outputs[1]))
  assert.ok(asymmetry(outputs[1]) < 0.001 && asymmetry(outputs[2]) > 0.02)
})

test('driving Master changes the waveform after matching levels, while Trim scales the same breakup', () => {
  const x = tone(300, 9600)
  const play = (audioAmpMaster, audioAmpTrim = 0) =>
    render(make('Amp', { audioAmpMaster, audioAmpTrim }), x)[0].slice(-4800)
  const low = play(-12),
    high = play(19),
    quieter = play(19, -6)
  const normalize = (a) => {
    const gain = 1 / rms(a)
    return a.map((v) => v * gain)
  }
  assert.ok(delta(normalize(low), normalize(high)) > 0.12)
  assert.ok(delta(normalize(quieter), normalize(high)) < 1e-6)
  assert.ok(Math.abs(rms(quieter) / rms(high) - 10 ** (-6 / 20)) < 0.00001)
})

test('the reactive load raises terminal voltage near resonance as source impedance rises', () => {
  const response = (hz, ohms) => {
    const speaker = m.speakerLoad(48000)
    return rms(
      tone(hz, 12000)
        .map((v) => speaker.tick(v, ohms, 0.03 * (2 * Math.PI * 100) ** 2))
        .slice(-4800),
    )
  }
  assert.ok(response(100, 6) / response(500, 6) > 1.4)
  assert.ok(response(100, 0.1) / response(500, 0.1) < 1.03)
})

test('the cabinet has five distinct responses, softer off-axis highs and a time-aligned second mic at zero offset', () => {
  const x = new Float32Array(2048)
  x[0] = 1
  const play = (patch, input = x) => render(make('Cabinet', { audioCabRoom: 0, ...patch }), input)[0]
  const responses = Array.from({ length: 5 }, (_, audioCabSpeaker) => play({ audioCabSpeaker }))
  for (const [i, a] of responses.entries())
    for (const b of responses.slice(0, i)) assert.ok(delta(a, b) > 0.0001)
  const high = tone(5300)
  assert.ok(rms(play({ audioCabPosition: 1 }, high)) < 0.5 * rms(play({}, high)))
  assert.deepEqual(play({ audioCabDelay: 3 }), play({}))
  const second = play({ audioCabBlend: 100 }),
    delayed = play({ audioCabBlend: 100, audioCabDelay: 2 })
  assert.equal(peak(delayed.slice(0, 96)), 0)
  assert.deepEqual(delayed.slice(96), second.slice(0, -96))
  const room = play({ audioCabRoom: 100 })
  assert.deepEqual(room.slice(0, 206), responses[1].slice(0, 206))
  assert.ok(delta(room, responses[1]) > 0.001)
})

test('measured cabinets replace the complete speaker and mic response and retain the right companion', () => {
  const delta = new Float32Array(2600)
  delta[0] = 1
  for (const [i, capture] of m.captures.entries()) {
    const settings = {
      audioCabCapture: i + 1,
      audioCabRoom: 0,
      audioCabMotion: 0,
      audioCabTrim: 0,
    }
    const play = (more) => render(make('Cabinet', { ...settings, ...more }), delta)[0]
    const a = play({})
    assert.ok(peak(a.map((x, k) => x - (capture.samples[k] ?? 0) / 32768)) < 1e-7)
    assert.deepEqual(a, play({ audioCabPosition: 2, audioCabMic: 1, audioCabSpeaker: 4 }))
    const pair = m.captures[[2, 2, 0, 4, 3][i]]
    const b = play({ audioCabBlend: 100, audioCabDelay: 2 })
    assert.ok(peak(b.map((x, k) => x - (pair.samples[k - 96] ?? 0) / 32768)) < 1e-7)
  }
})

test('each circuit chooses its stock pair, supports swaps and recovers from overload', () => {
  const burst = tone(377, 2523, 0.85)
  for (const audioAmpCircuit of [1, 2, 3, 4]) {
    const base = { audioAmpCircuit, audioAmpGrid: 15, audioAmpMaster: 7 }
    const play = (options) => render(make('Amp', { ...base, ...options }), burst)[0]
    const stock = play({})
    assert.deepEqual(stock, play({ audioAmpPower: audioAmpCircuit }))
    for (const option of [
      { audioAmpPower: (audioAmpCircuit % 4) + 1 },
      { audioAmpIron: 0 },
      { audioAmpCascade: 0 },
    ])
      assert.ok(delta(stock, play(option)) > 0.0001, JSON.stringify(option))
    const dsp = make('Amp', base)
    render(dsp, burst)
    const silence = new Float32Array(48000)
    const [tail] = render(dsp, silence)
    assert.ok(peak(tail.subarray(-512)) < 0.0001, String(audioAmpCircuit))
    assert.equal(peak(render(make('Amp', base), silence.subarray(0, 240))[0]), 0)
  }
})

test('measured and modeled paths preserve samples between calls with uneven block sizes', () => {
  const input = tone(511, 3107, 0.5),
    other = tone(79, input.length, 0.33)
  for (const [id, patch] of [
    ['Amp', { audioAmpCircuit: 3 }],
    ['Cabinet', { audioCabCapture: 4, audioCabMotion: 92, audioCabBlend: 40 }],
  ]) {
    const whole = render(make(id, patch), input, other)
    const l = input.slice(),
      r = other.slice(),
      dsp = make(id, patch)
    for (let i = 0; i < l.length; i += 93) dsp.process(l.subarray(i, i + 93), r.subarray(i, i + 93))
    assert.deepEqual([l, r], whole)
  }
})

test('each Music control changes an active path over a repeatable 8192-frame render', () => {
  const l = tone(93, 8192, 0.36),
    r = tone(791, 8192, 0.22)
  for (let i = 0; i < l.length; i++) {
    l[i] += 0.15 * Math.sin(i * 0.39) + 0.11 * Math.sin(i * 0.89)
    r[i] += 0.17 * Math.cos(i * 0.24)
  }
  const count = []
  for (const d of m.guitarDevices) {
    const check = (patch) => {
      const stereo = { rate: 48000, left: l.slice(), right: r.slice() }
      d.render(patch, stereo)
      return stereo.left
    }
    for (const { key, min, max } of d.dials) {
      const stand = key.match(/^audioCabMic([1-8])/)
      const reference = {
        ...(stand
          ? {
              audioCabCapture: m.fieldCapture,
              audioCabSolo: key.endsWith('Mute') ? 0 : +stand[1],
              [stand[0] + 'Model']: 5,
              [stand[0] + 'Pan']: 0,
              [stand[0] + 'Width']: 60,
              [stand[0] + 'Aim']: 10,
            }
          : {}),
        ...(key === 'audioCabSecond' ? { audioCabCapture: 1 } : {}),
        ...(key === 'audioCabSolo' ? { audioCabCapture: m.fieldCapture, audioCabMic8Model: 1 } : {}),
        audioAmpPreamp: key === 'audioAmpValve2' ? 2 : 0,
        audioCabBlend: 43,
        audioCabDelay: 0.54,
        audioPedalGain: 21,
        audioPedalWidth: 55,
        audioPedalMid: 6,
        audioAmpCircuit: key === 'audioAmpVoice' ? 0 : 1,
        audioAmpGrid: 10,
        audioAmpMaster: 4,
      }
      // Both ends of the aim control point straight back.
      const start = key.endsWith('Aim') ? 0 : min
      const lo = check({ ...reference, [key]: start })
      const hi = check({ ...reference, [key]: max })
      assert.deepEqual(lo, check({ ...reference, [key]: start }), key)
      assert.ok(delta(lo, hi) > 1e-6, key)
      count.push(key)
    }
  }
  assert.equal(count.length, 146)
})

test('each capsule on every stand matches Field Recorder before room and limiting', async () => {
  const { micDesk, fieldFrame, fieldMics, micKey, stands, capsules, fieldRoomSource } = await guitarSource(`
    export {micDesk} from '@waterfallmusic/sdk/guitar/mics'
    export {fieldFrame,fieldMics,micKey,stands,capsules} from '@waterfallsim/studio/scene/field-mic-design'
    export {fieldRoomSource} from '@waterfallsim/studio/audio/field/room-processor'`)
  let Processor
  class Worklet {
    constructor() {
      this.port = { postMessage() {} }
    }
  }
  // This is the recorder's unmodified AudioWorklet, registered just as in field-room.test.
  new Function('sampleRate', 'AudioWorkletProcessor', 'registerProcessor', fieldRoomSource())(
    48000,
    Worklet,
    (_, type) => {
      Processor = type
    },
  )
  const a = tone(207, 512, 0.13),
    b = tone(1671, 512, 0.06)
  for (const n of stands)
    for (let id = 1; id < capsules.length; id++) {
      const mix = {
        ...fieldMics.defaults,
        audioFieldMic1Model: 0,
        audioFieldRigEnable: 1,
        audioFieldRigWet: 0,
        [micKey(n, 'Model')]: id,
        [micKey(n, 'Aim')]: n * 10 - 35,
        [micKey(n, 'Across')]: n * 11,
        [micKey(n, 'Tilt')]: -17,
        [micKey(n, 'Level')]: -4,
        [micKey(n, 'Pan')]: -20,
      }
      const dsp = micDesk(48000, { ...m.deskPatch(mix), audioCabRoom: 0 })
      const reference = new Processor({ processorOptions: fieldFrame(mix) })
      const stereo = [new Float32Array(a.length), new Float32Array(a.length)]
      reference.process([[a, b], []], [stereo])
      let error = 0
      for (let i = 0; i < a.length; i++) {
        dsp.tick(a[i], b[i])
        error = Math.max(error, Math.abs(stereo[0][i] - dsp.left), Math.abs(stereo[1][i] - dsp.right))
      }
      assert.ok(error < 1e-7, `${n} / ${capsules[id].name} / ${error}`)
    }
})

test('the eight-stand layout keeps its sound across blocks, with mute, solo and JSON recall', async () => {
  const { arrange } = await guitarSource(
    "export {arrange} from '@waterfallsim/studio/scene/field-mic-design'",
  )
  const input = tone(330, 4096)
  const patch = { ...m.deskPatch(arrange(5)), audioCabCapture: m.fieldCapture }
  const whole = render(make('Cabinet', patch), input)
  const dsp = make('Cabinet', JSON.parse(JSON.stringify(patch)))
  const split = [input.slice(), input.slice()]
  for (let i = 0; i < input.length; i += 117) dsp.process(...split.map((ch) => ch.subarray(i, i + 117)))
  assert.deepEqual(split, whole)
  const muted = { ...patch }
  for (let n = 1; n <= 8; n++) muted[m.standKey(n, 'Mute')] = 1
  assert.equal(peak(render(make('Cabinet', muted), input)[0]), 0)
  const solo = render(make('Cabinet', { ...muted, audioCabSolo: 8 }), input)
  assert.ok(peak(solo[0]) > 0)
  assert.deepEqual(solo, render(make('Cabinet', { ...patch, audioCabSolo: 8 }), input))
  assert.notDeepEqual(solo, whole)
})

test('a Studio socket matches the original preamp and V2 is active only in a Studio pair', () => {
  const signal = tone(84, 3072, 0.3)
  const run = (p) => render(make('Amp', p), signal)[0]
  assert.deepEqual(run({}), run({ audioAmpPreamp: 1 }))
  for (const audioAmpCircuit of [0, 1, 2, 3, 4]) {
    const patch = { audioAmpCircuit, audioAmpPreamp: 2 }
    assert.deepEqual(run(patch), run({ ...patch, audioAmpValve2: 1 }))
    assert.ok(delta(run(patch), run({ ...patch, audioAmpValve2: 2 })) > 1e-6)
    assert.deepEqual(run({ audioAmpCircuit }), run({ audioAmpCircuit, audioAmpValve2: 2 }))
  }
})
