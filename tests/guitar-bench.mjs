// Run node tests/guitar-bench.mjs [--json] from the repository root.
// Deterministic offline probes of the Music render path. No audio device is opened.
import './background.mjs'
import assert from 'node:assert/strict'
import { guitarSource } from './guitar-source.mjs'
const { renderEffect, rigDesign, rigOptions, guitarDevices } = await guitarSource()

const rate = 48000
const samples = (ms) => (ms * rate) / 1000
const level = (db) => 10 ** (db / 20)
const db = (ratio) => 20 * Math.log10(Math.max(1e-12, ratio))
const tone = (hz, ms, peakDb) => {
  const peak = level(peakDb)
  return Float32Array.from({ length: samples(ms) }, (_, i) => peak * Math.sin((2 * Math.PI * hz * i) / rate))
}

function render(effect, patch, input) {
  const left = input.slice(),
    right = input.slice()
  renderEffect(effect, { ...rigDesign.defaults, ...patch }, { rate, left, right })
  assert.ok(left.every(Number.isFinite) && right.every(Number.isFinite), `Nonfinite ${effect} output`)
  return left
}

function magnitude(signal, hz, windowed) {
  const step = (2 * Math.PI) / signal.length
  let real = 0,
    imag = 0
  for (let i = 0; i < signal.length; i++) {
    const phase = (i * 2 * Math.PI * hz) / rate
    const sample = signal[i] * (windowed ? 1 - Math.cos(i * step) : 1)
    real += sample * Math.cos(phase)
    imag -= sample * Math.sin(phase)
  }
  return Math.hypot(real, imag)
}

// Integer cycles, a periodic Hann window with unity mean, and peak amplitudes.
// THD uses harmonics 2–10. This protocol cannot distinguish aliases in those bins.
function measure(signal, hz, startMs, endMs) {
  const window = signal.subarray(samples(startMs), samples(endMs))
  assert.ok(Number.isInteger((window.length * hz) / rate))
  const amplitude = (n) => (2 * magnitude(window, n * hz, true)) / window.length
  const fundamental = amplitude(1)
  assert.ok(fundamental > 1e-10, `Missing fundamental at ${hz} Hz`)
  let sum = 0
  for (let n = 2; n <= 10; n++) sum += amplitude(n) ** 2
  return {
    peakDb: db(fundamental),
    thdPct: (100 * Math.sqrt(sum)) / fundamental,
  }
}

const amp = {
  audioAmpValve: 0,
  audioAmpPower: 0,
  audioAmpCascade: 70,
  audioAmpIron: 65,
  audioAmpGrid: 12,
  audioAmpMaster: 6,
  audioAmpSag: 60,
  audioAmpFollow: 0,
  audioAmpTrim: 0,
  audioAmpMix: 100,
}
const quiet = tone(500, 400, -36)
const burst = quiet.slice()
burst.set(tone(500, 120, -6), samples(100))
const amps = [1, 2, 3, 4].map((audioAmpCircuit) => {
  const patch = { ...amp, audioAmpCircuit }
  const reference = render('Amp', patch, quiet)
  const output = render('Amp', patch, burst)
  const pilot = measure(reference, 500, 60, 100)
  const driven = measure(output, 500, 180, 220)
  // Compare with the uninterrupted pilot at the same instant on a fresh instance.
  const recovery = (a, b) => measure(output, 500, a, b).peakDb - measure(reference, 500, a, b).peakDb
  return {
    circuit: rigOptions.audioAmpCircuit[audioAmpCircuit],
    pilotGainDb: pilot.peakDb + 36,
    pilotThdPct: pilot.thdPct,
    hotGainDb: driven.peakDb + 6,
    hotThdPct: driven.thdPct,
    post4to24msDb: recovery(224, 244),
    post140to180msDb: recovery(360, 400),
  }
})

const cab = {
  audioCabSpeaker: 1,
  audioCabCapture: 0,
  audioCabMotion: 0,
  audioCabRoom: 0,
  audioCabBlend: 0,
  audioCabMic: 0,
  audioCabPosition: 0,
  audioCabMix: 100,
  audioCabTrim: 0,
}
const impulse = new Float32Array(samples(200))
impulse[0] = 0.25
function response(source, patch) {
  const output = render('Cabinet', { ...cab, ...patch }, impulse)
  const row = { source }
  for (const hz of [80, 160, 500, 1000, 3000, 6000]) {
    row[`dB@${hz}Hz`] = db(magnitude(output, hz, false) / impulse[0])
  }
  return row
}

const cabinets = rigOptions.audioCabSpeaker.map((name, audioCabSpeaker) =>
  response(name, { audioCabSpeaker }),
)
for (const [audioCabCapture, name] of rigOptions.audioCabCapture.entries()) {
  if (audioCabCapture > 0) cabinets.push(response(name, { audioCabCapture }))
}

// Subtract the cold linear path at each level so cabinet EQ cancels out.
const motion = [-36, -12, -3].map((inputDbFS) => {
  const input = tone(100, 3000, inputDbFS)
  const fixed = render('Cabinet', cab, input)
  const moving = render('Cabinet', { ...cab, audioCabMotion: 100 }, input)
  const early = measure(moving, 100, 100, 200)
  const late = measure(moving, 100, 2800, 3000)
  return {
    inputDbFS,
    earlyDeltaDb: early.peakDb - measure(fixed, 100, 100, 200).peakDb,
    lateDeltaDb: late.peakDb - measure(fixed, 100, 2800, 3000).peakDb,
    lateThdPct: late.thdPct,
  }
})

// Each preset retains stock Mix, stereo and bypass. One channel pair
// passes through the entire rack. Check both ears of the stereo mic layout and watch the
// final 128 samples after a 150 ms decay.
function sweep(rate) {
  const [pedal, amp, box] = guitarDevices
  const sound = 0.12 * rate
  const stimulus = Float32Array.from({ length: Math.floor(0.27 * rate) }, (_, i) => {
    if (i >= sound) return 0
    const t = i / rate,
      phase = (2 * Math.PI * 55 * Math.expm1(40 * t)) / 40
    return 0.25 * Math.sin(phase) * Math.min(1, t * 500, ((sound - i) / rate) * 500)
  })
  const peak = (data) => data.reduce((p, x) => Math.max(p, Math.abs(x)), 0)
  function processDevice(device, program, input) {
    const left = input.slice(),
      right = input.slice()
    device.render(program.patch, { left, right, rate })
    if (program.name !== 'Field session') assert.deepEqual(left, right)
    assert.ok(peak(left) > 1e-6 && peak(left) < 12, program.name)
    return device.id === 'cabinet' ? [left, right] : left
  }
  let count = 0,
    maximum = 0,
    tail = 0
  for (const p of pedal.presets) {
    const first = processDevice(pedal, p, stimulus)
    for (const a of amp.presets) {
      const second = processDevice(amp, a, first)
      for (const c of box.presets) {
        for (const out of processDevice(box, c, second)) {
          maximum = Math.max(maximum, peak(out))
          tail = Math.max(tail, peak(out.subarray(-128)))
          assert.ok(peak(out) < 1 && tail < 1e-4, [rate, p.name, a.name, c.name].join(' / '))
        }
        count++
      }
    }
  }
  return { rate, count, peakDbFS: db(maximum), tailDbFS: db(tail) }
}

const sweeps = process.argv.includes('--sweep') ? [44100, 48000, 96000].map(sweep) : []
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ rate, settings: { amp, cab }, amps, cabinets, motion, sweeps }, null, 2))
} else {
  const table = (rows) =>
    console.table(
      rows.map((row) =>
        Object.fromEntries(
          Object.entries(row).map(([k, v]) => [k, typeof v === 'number' ? Number(v.toFixed(4)) : v]),
        ),
      ),
    )
  console.log('48 kHz • 500 Hz pilot at −36 dBFS, driven to −6 dBFS for 120 ms')
  console.log('Gain and THD (H2–H10) at both levels. Post-burst dB relative to uninterrupted pilot.')
  table(amps)
  console.log('Cabinet impulse gain in dB with room, second mic and motion off')
  table(cabinets)
  console.log(
    `${rigOptions.audioCabSpeaker[cab.audioCabSpeaker]} • 100 Hz • full motion versus off at 100–200 ms and 2800–3000 ms`,
  )
  table(motion)
  if (sweeps.length) table(sweeps)
}
