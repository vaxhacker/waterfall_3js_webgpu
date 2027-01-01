// Run from the project root with node tests/mastering-rates.mjs.
// This probes coefficients offline. No playback context or device is opened.
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: ['packages/waterfall-core/src/audio/mastering.ts'], format: 'esm', target: 'es2022',
  minify: true, bundle: true, write: false,
})
const { masterDelay, masterKernel } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

const sections = [
  { type: 'peaking', hz: 40, gain: 9, q: 4 },
  { type: 'highshelf', hz: 15000, gain: 8, q: Math.SQRT1_2 },
]
const rates = [44100, 48000, 88200, 96000, 176400, 192000]

// Evaluate the actual Float32 taps directly, independently of the plot FFT.
// Remove the reported delay to check that the two probes stay in phase.
function response(taps, rate, frames, hz) {
  const angle = 2 * Math.PI * hz / rate
  let re = 0, im = 0
  for (let i = 0; i < taps.length; i++) {
    const a = angle * (i - frames)
    re += taps[i] * Math.cos(a)
    im -= taps[i] * Math.sin(a)
  }
  assert.ok(re > 0 && Math.abs(im) < 1e-8, `Phase at ${hz} Hz, ${rate} samples/s`)
  return 20 * Math.log10(re)
}

function measure(engine, rate, twice) {
  const taps = masterKernel(sections, rate, engine, twice)
  const frames = masterDelay(rate, engine, twice)
  const scale = 2 ** Math.floor(rates.indexOf(rate) / 2)
  assert.equal(taps.length, 4096 * 2 ** (engine - 2) * scale)
  assert.equal(frames * 2, taps.length)
  return {
    frames, taps: taps.length, kib: taps.byteLength / 1024,
    bass: response(taps, rate, frames, 40), air: response(taps, rate, frames, 18000),
  }
}

const fixed = x => x.toFixed(4)
console.log('TIDEGLASS linear EQ · 40 Hz bell +9 dB Q 4 · 15 kHz shelf +8 dB Q 0.707')
console.log('Kernel storage is for one lane. Delay excludes the device and other effects.')
console.log('Delta = 2× design at the listed rate minus native design at twice that rate, in dB.')
console.log('Mode\tRate Hz\tTaps\tKiB\tDelay ms\t40 Hz\t18 kHz\t2× 40 Hz\t2× 18 kHz\tΔ40 Hz\tΔ18 kHz')
for (const [engine, name] of [[2, 'STD'], [3, 'High'], [4, 'Max']]) {
  const native = new Map(rates.map(rate => [rate, measure(engine, rate, false)]))
  for (const [rate, base] of native) {
    const twice = measure(engine, rate, true)
    const high = native.get(rate * 2)
    const deltas = ['—', '—']
    if (high) {
      assert.equal(high.frames, base.frames * 2)
      for (const [i, probe] of ['bass', 'air'].entries()) {
        const delta = twice[probe] - high[probe]
        assert.ok(Math.abs(delta) < .1, `${name} ${rate} Hz · ${probe} differs by ${delta} dB`)
        deltas[i] = fixed(delta)
      }
      if (rate <= 48000)
        assert.ok(Math.abs(twice.air - high.air) < Math.abs(base.air - high.air), '2× improves the upper shelf')
    }
    console.log([name, rate, base.taps, base.kib, fixed(1000 * base.frames / rate),
      fixed(base.bass), fixed(base.air), fixed(twice.bass), fixed(twice.air), ...deltas].join('\t'))
  }
}

// This deliberately asks for a much narrower correction than the linear
// windows can resolve. The independent tap sum includes truncation and the
// actual Float32 window. A long recursive response has no such time limit.
console.log('48 kHz · 2× · 20 Hz Q 20 stress test · dB at the band center')
console.log('Mode\tBell (+24 dB)\tNotch\tPre-center energy (% of bell impulse)')
for (const [engine, name] of [[2, 'STD'], [3, 'High'], [4, 'Max']]) {
  const center = masterDelay(48000, engine, true)
  const kernel = type => masterKernel([{ type, hz: 20, gain: 24, q: 20 }], 48000, engine, true)
  const bell = kernel('peaking')
  const gain = response(bell, 48000, center, 20)
  const notch = response(kernel('notch'), 48000, center, 20)
  const energy = samples => samples.reduce((sum, x) => sum + x * x, 0)
  const early = energy(bell.subarray(0, center))
  const late = energy(bell.subarray(center + 1))
  assert.ok(early > 0 && Math.abs(early - late) < 1e-10)
  console.log([name, fixed(gain), fixed(notch), fixed(100 * early / energy(bell))].join('\t'))
}
