import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

// Feed the mic stages directly, with cabinet coloration, room returns and final
// trims out of the signal path. Each desk gets the same static placement.
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { capsules, fieldMics, fieldFrame } from './packages/waterfall-core/src/sim/field-mic-design'
      export { fieldRoomSource } from './packages/waterfall-core/src/audio/field/room-processor'
      export { deskMix, deskPatch } from './packages/waterfall-core/music/waterfallmusic/guitar/design'
      export { micDesk } from './packages/waterfall-core/music/waterfallmusic/guitar/mics'
    `,
  },
  bundle: true, minify: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
})
const { capsules, fieldMics, fieldFrame, fieldRoomSource, deskMix, deskPatch, micDesk } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

test('the standalone SDK packages the same voicing as the Field worklet', async () => {
  // Neither distribution imports from the other. Catch drift in parameters
  // and state handling, including branches missed by our acoustic probes.
  const source = path => readFile(new URL('../' + path + '/voicing.ts', import.meta.url), 'utf8')
  assert.equal(await source('packages/waterfall-core/music/waterfallmusic/guitar'), await source('packages/waterfall-core/src/audio/field'))
})

const rate = 48000
const block = 128
const phase = 2 * Math.PI / block // 375 Hz, coherent in every full block
const channel = (frames, fill) => Float32Array.from({ length: frames }, (_, i) => fill(i))
const mix = (model, response) => ({
  ...fieldMics.defaults, audioFieldRigEnable: 1, audioFieldRigWet: 0, audioFieldRigResponse: response,
  audioFieldMic1Model: model, audioFieldMic1Send: 0,
})
const patch = s => ({ ...deskPatch(s), audioCabRoom: 0 })

function guitar(settings, [left, right]) {
  const desk = micDesk(rate, settings)
  const output = [new Float32Array(left.length), new Float32Array(left.length)]
  for (let i = 0; i < left.length; i++) {
    desk.tick(left[i], right[i])
    output[0][i] = desk.left
    output[1][i] = desk.right
  }
  return output
}

let Processor
class Worklet {
  constructor() { this.port = { postMessage() {} } }
}
new Function('sampleRate', 'AudioWorkletProcessor', 'registerProcessor', fieldRoomSource())(
  rate, Worklet, (_, type) => { Processor = type },
)

function field(settings, input) {
  const worklet = new Processor({ processorOptions: { ...fieldFrame(settings), live: false } })
  const output = input.map(x => new Float32Array(x.length))
  for (let i = 0; i < input[0].length; i += block) {
    const slice = x => x.subarray(i, i + block)
    assert.ok(worklet.process([input.map(slice), []], [output.map(slice)]))
  }
  return output
}

// Measure the last half only, allowing filters to settle before taking ratios.
function line(samples, harmonic) {
  let re = 0, im = 0
  const start = samples.length / 2
  for (let i = start; i < samples.length; i++) {
    re += samples[i] * Math.cos(i * phase * harmonic)
    im += samples[i] * Math.sin(i * phase * harmonic)
  }
  return 2 * Math.hypot(re, im) / start
}

test('Cabinet preserves the original tone on older patches and maps Studio in both directions', () => {
  const original = patch(mix(5, 0))
  const studio = patch(mix(5, 1))
  assert.equal(original.audioCabResponse, 0)
  assert.equal(studio.audioCabResponse, 1)
  assert.equal(deskMix(studio).audioFieldRigResponse, 1)
  const old = { ...original }
  delete old.audioCabResponse
  assert.equal(deskMix(old).audioFieldRigResponse, 0)
  const tones = channel(8192, i => .03 * (Math.sin(i * phase) + Math.sin(i * phase * 16)))
  const input = [tones, tones]
  const classic = guitar(old, input)
  assert.deepEqual(guitar(original, input), classic)
  const tilt = ([left]) => 20 * Math.log10(line(left, 16) / line(left, 1))
  const change = tilt(guitar(studio, input)) - tilt(classic)
  assert.ok(Number.isFinite(change) && Math.abs(change) > .01, '375 Hz to 6 kHz balance changed by ' + change + ' dB')
})

test('Studio valve adds upper harmonics at high drive without overwhelming the fundamental', () => {
  const sine = channel(12288, i => .85 * Math.sin(i * phase))
  function distortion(response) {
    const [out] = guitar(patch(mix(2, response)), [sine, sine])
    const fundamental = line(out, 1)
    assert.ok(fundamental > .01)
    return Math.hypot(line(out, 2), line(out, 3)) / fundamental
  }
  const classic = distortion(0)
  const studio = distortion(1)
  assert.ok(studio > Math.max(1e-6, 10 * classic) && studio < .1, 'H2/H3 ratios ' + [classic, studio])
})

test('Cabinet and Field Recorder agree on signed stereo pickup without room returns', () => {
  // Independent channels reveal swapped ears, polarity errors and delayed crossfeed.
  // Stay below the separate Field output soft knee.
  const input = [
    channel(2048, i => i === 0 ? .1 : .02 * (Math.sin(i * phase) + Math.sin(16 * i * phase))),
    channel(2048, i => i === 7 ? -.08 : .03 * Math.cos(3 * i * phase)),
  ]
  for (const response of [0, 1]) {
    for (let model = 1; model < capsules.length; model++) {
      const settings = { ...mix(model, response), audioFieldMic1Aim: -31, audioFieldMic1Across: 37, audioFieldMic1Tilt: 9 }
      const actual = guitar(patch(settings), input)
      const expected = field(settings, input)
      let peak = 0, error = 0
      for (const ear of [0, 1]) {
        for (let i = 0; i < input[ear].length; i++) {
          peak = Math.max(peak, Math.abs(expected[ear][i]))
          error = Math.max(error, Math.abs(actual[ear][i] - expected[ear][i]))
        }
      }
      const name = capsules[model].name + ' response ' + response
      assert.ok(peak > 1e-6 && peak < .88, name + ' test level ' + peak)
      assert.ok(error < 2e-6, name + ' max sample error ' + error)
    }
  }
})

test('Studio valve keeps gain staging separate from harmonic drive and rejects high-frequency foldback', () => {
  const size = 4800
  const tone = hz => channel(size * 2, i => .70794578 * Math.sin(i * 2 * Math.PI * hz / rate))
  const bin = (data, hz) => {
    let x = 0, y = 0
    for (let i = size; i < size * 2; i++) {
      x += data[i] * Math.cos(i * 2 * Math.PI * hz / rate)
      y -= data[i] * Math.sin(i * 2 * Math.PI * hz / rate)
    }
    return Math.hypot(x, y)
  }
  const render = (hz, trim) => {
    const input = tone(hz)
    return guitar(patch({ ...mix(2, 1), audioFieldMic1Level: trim }), [input, input])[0]
  }
  const hot = render(1000, 0), quiet = render(1000, -18)
  assert.ok(hot.every((x, i) => Math.abs(x - quiet[i] * 10 ** .9) < 1e-6))
  assert.ok(bin(hot, 3000) > .002 * bin(hot, 1000))
  for (const hz of [8100, 10700, 15700, 18900]) {
    const y = render(hz, 0)
    const folded = Math.abs(3 * hz - rate)
    const ratio = bin(y, folded) / bin(y, hz)
    assert.ok(ratio < .00032, hz + ' Hz folded third harmonic ' + 20 * Math.log10(ratio) + ' dBc')
  }
})

test('Studio valve keeps bass harmonics while limiting intermodulation in both ears', () => {
  const size = 48000
  const bass = channel(size, i => .70794578 * Math.sin(2 * Math.PI * 110 * i / rate))
  const witness = channel(size, i => .70794578 / 8 * Math.sin(2 * Math.PI * 6300 * i / rate))
  function level(x, hz) {
    let a = 0, b = 0
    for (let j = size / 2; j < size; j++) {
      const angle = 2 * Math.PI * hz * j / rate
      a += x[j] * Math.cos(angle)
      b -= x[j] * Math.sin(angle)
    }
    return Math.hypot(a, b)
  }
  // Both ears also see the same bass and treble. A split-channel test
  // alone can miss excessive modulation within a single channel.
  const shared = channel(size, i => {
    const t = 2 * Math.PI * i / rate
    return .70794578 * (.875 * Math.sin(70 * t) + .125 * Math.sin(4170 * t))
  })
  const s = mix(2, 1)
  for (const render of [x => field(s, x), x => guitar(patch(s), x)]) {
    const [, right] = render([bass, witness])
    const ref = level(right, 6300)
    assert.ok(ref > 1)
    assert.ok(Math.hypot(level(right, 6080), level(right, 6520)) / ref < .0032)
    const [mono] = render([bass, bass])
    const h3 = level(mono, 330) / level(mono, 110)
    assert.ok(h3 > .02 && h3 < .04)

    const [both] = render([shared, shared])
    const carrier = level(both, 4170)
    const sidebands = Math.hypot(level(both, 4030), level(both, 4310))
    assert.ok(carrier > 1 && sidebands / carrier < .017, '70 Hz modulation of the 4170 Hz tone')
  }
})
