import './highmist-reverb.test.mjs'
import './embedded-room.test.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { defaults, hit, modules, rate, tone } from './music-dsp.mjs'

const paths = {
  fft: '@waterfallsim/sdk/audio/fourier', ion: 'devices/ionbath', veil: 'devices/spectraveil',
  fog: 'constellation/fogparlor', mist: 'constellation/highmist',
}

// Isolate the actual room loops at build time. Leave all delay reads, scattering,
// input polarities and output mixes in production code. Apply equal decay to
// the complete impulse below, instead of a separate damping filter per line.
const probe = {
  name: 'static-room-impulses',
  setup(builder) {
    builder.onLoad({ filter: /\/(ionbath|spectraveil|highmist|fogparlor)\.ts$/ }, ({ path }) => {
      let contents = readFileSync(path, 'utf8')
      function replace(before, after) {
        assert.ok(contents.includes(before), before)
        contents = contents.replace(before, after)
      }
      if (path.endsWith('ionbath.ts')) {
        replace('const damp = 0.86 - depth * 0.5', 'const damp = 1')
        replace('const feedback = 0.45 + 0.46 * size', 'const feedback = 1')
        contents += '\nexport { room }'
      } else if (path.endsWith('spectraveil.ts')) {
        contents += '\nexport { hall }'
      } else if (path.endsWith('fogparlor.ts')) {
        replace('const reflection = 0.42 + 0.505 * size', 'const reflection = 1')
        replace('const damping = 0.68 - 0.26 * size', 'const damping = 1')
        replace('return { update, process }', `return { update, process, impulse(left, right) {
          for (let i = 0; i < left.length; i++) {
            room(left[i])
            left[i] = wetL
            right[i] = wetR
          }
        }}`)
      } else {
        // With zero diffusion the two allpass chains still add unequal delays.
        replace('gate * spreadL(read(pre[0], entry - gap), p.diffuse)', 'a')
        replace('gate * spreadR(read(pre[1], entry - gap), p.diffuse)', 'b')
      }
      return { contents, loader: 'ts' }
    })
  },
}
const { fft, ion, veil, fog, mist } = await modules(paths, [probe])

function impulse(model, size) {
  const length = model === fog || model === ion ? 2 ** 19 : 2 ** 20
  const left = new Float32Array(length)
  left[0] = 1
  const right = left.slice()
  const patch = defaults(model.device)
  const frame = { rate, left, right, tempo: 120 }
  if (model === ion) ion.room({ ...patch, wet: 100, position: 0 }, frame)
  if (model === veil) veil.hall({ ...patch, room: 100, decay: Infinity, animate: 0, diffuse: 0, shade: -10 }, frame)
  if (model === fog) {
    const room = fog.fogKernel(rate, fft.fourier)
    room.update({ patch: { ...patch, space: 100 }, tempo: 120, root: 440 })
    room.impulse(left, right)
  }
  if (model === mist) {
    const room = mist.mistKernel(rate)
    const plan = mist.roomPlan({ ...patch, size, pitch: 0, decay: Infinity, mod: 0, pre: 0,
      damp: 0, diffuse: 0, width: 100, limit: 0 }, rate)
    room.update({ ...plan, filters: [] })
    room.process(left, right, left, right)
  }
  return [left, right]
}

const transforms = new Map()
function peaks(x) {
  const n = x.length
  if (!transforms.has(n)) transforms.set(n, fft.fourier(n))
  const re = new Float64Array(n), im = new Float64Array(n)
  const g = 1 - 2 * Math.PI / n
  let weight = 1
  for (let i = 0; i < n; i++, weight *= g) re[i] = x[i] * weight
  transforms.get(n)(re, im)
  const modes = []
  let a = 0, b = 0
  for (let i = 0; i < n / 2; i++) {
    const power = re[i] ** 2 + im[i] ** 2
    if (b > a && b >= power) modes.push(b)
    a = b
    b = power
  }
  modes.sort((x, y) => x - y)
  assert.ok(modes.length > 1000)
  return 10 * Math.log10(modes.at(-1) / modes[modes.length >> 1])
}

// How far the loudest mode may stand above the median, left and right, in dB. Just
// above what each room measures, so that a worse choice of delay lines fails.
const ceilings = {
  ionbath: [10.2, 10.2],
  fogparlor: [21.5, 21.7],
  spectraveil: [29.3, 28.5],
  highmist: [12.1, 11.7],
}
for (const model of [ion, fog, veil, mist]) {
  test(model.device.title + ' loudest mode above median in the static room', t => {
    for (const size of model === mist ? [30, 52, 68, 80, 100] : [defaults(model.device).size]) {
      const loudest = impulse(model, size).map(peaks)
      t.diagnostic(model.device.id + ' ' + size + ' left/right dB ' + loudest)
      for (let side = 0; side < 2; side++) assert.ok(loudest[side] < ceilings[model.device.id][side])
    }
  })
}

// Exercise unmodified instruments as well, with motion, interpolation and damping.
test('the four rooms play two different sides with every setting at its default', async () => {
  const { fft, ion, veil, fog, mist } = await modules(paths)
  for (const model of [ion, veil, fog, mist]) {
    function stereo() {
      const p = defaults(model.device)
      const left = new Float32Array(2 * rate), right = left.slice()
      if (model === ion || model === veil) {
        const frame = { rate, left, right, tempo: 120, channel: 1, length: 16, root: 440, loop: true,
          controls: [], sources: [], notes: [hit(60, 9), hit(66, 7, 9)] }
        model.device.render({ ...p, room: 75, space: 1, wet: 85 }, frame)
      } else if (model === fog) {
        const engine = fog.fogKernel(rate, fft.fourier)
        engine.update({ patch: p, tempo: 120, root: 440 })
        engine.process(left, right)
      } else {
        const engine = mist.mistKernel(rate)
        engine.update(mist.roomPlan(p, rate))
        engine.process(tone(337, left.length), tone(512, left.length), left, right)
      }
      return [left, right].map(x => {
        assert.ok(x.every(Number.isFinite) && x.some(Boolean))
        return Buffer.from(x.buffer)
      })
    }
    const [left, right] = stereo()
    assert.ok(!left.equals(right), model.device.id)
    // A second player starts from the same state.
    for (const [side, samples] of stereo().entries()) assert.ok(samples.equals([left, right][side]), model.device.id)
  }
})
