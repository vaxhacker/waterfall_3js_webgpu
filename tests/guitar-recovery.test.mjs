import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('packages/waterfall-core/music'),
    contents: `
      export { triode as music } from '@waterfallmusic/sdk/guitar/triode'
      export { triode as studio } from '../src/audio/triode'
      export { speakerLoad } from '@waterfallmusic/sdk/guitar/amp'
      export { createProcessor } from '@waterfallmusic/sdk/guitar/kernel'
    `,
  },
  bundle: true,
  minify: true,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  write: false,
})
const { music, studio, speakerLoad, createProcessor } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

const db = ratio => 20 * Math.log10(ratio)
const host = 48000
const rate = host * 4

function fundamental(samples, start, period) {
  let c = 0, s = 0
  for (let i = start; i < samples.length; i++) {
    const angle = 2 * Math.PI * i / period
    c += samples[i] * Math.cos(angle)
    s += samples[i] * Math.sin(angle)
  }
  return 2 * Math.hypot(c, s) / (samples.length - start)
}

// Match the valve fixture through the burst. At 41 ms, a zero crossing after
// the ramp, silence the 75 mV probe in the second run. Subtract its tail
// before measuring the response to the continuing probe in the first run.
function recoveryLoss(factory, hz, model, sag, recovery) {
  const ms = hz / 1000
  const pilot = factory(hz, recovery)
  const tail = factory(hz, recovery)
  for (const tube of [pilot, tail]) tube.set(model, 18, 1, sag)
  const supply = pilot.meter.supply
  let motion = 0
  const plate = new Float64Array(61 * ms)
  for (let i = 0; i < plate.length; i++) {
    const t = i / ms
    const unit = Math.sin(2 * Math.PI * t) / (1.2 * 10 ** 0.9)
    const burst = Math.max(0, Math.min(1, (t - 5) * 20, (40.05 - t) * 20))
    const x = (0.075 + 7.425 * burst) * unit
    pilot.tick(x)
    tail.tick(t < 41 ? x : 0)
    plate[i] = pilot.meter.plate - (t < 41 ? 0 : tail.meter.plate)
    motion = Math.max(motion, Math.abs(pilot.meter.supply - supply))
  }
  assert.equal(pilot.meter.faults + tail.meter.faults, 0)
  assert.ok(pilot.meter.grid > 0.00002)
  assert.ok(sag ? motion > 0.1 : motion < 1e-9)
  const quiet = fundamental(plate.subarray(0, 5 * ms), ms, ms)
  return db(quiet / fundamental(plate, 41 * ms, ms))
}

test('smaller coupling capacitors shorten blocking after overload even with a stiff supply', () => {
  // 192 and 384 kHz are the Amp's internal rates with a 48 kHz host.
  for (const [factory, hz, sag] of [[studio, rate, 0], [music, 2 * rate, 0.6]]) {
    const losses = [0, 0.5, 1].map(x => recoveryLoss(factory, hz, 1, sag, x))
    assert.ok(losses[0] > 14 && losses[0] < 18, losses)
    assert.ok(losses[1] > 4 && losses[1] < 7, losses)
    assert.ok(losses[2] > 1 && losses[2] < 2, losses)
  }
})

test('the differential pilot follows the ngspice 42 circuit with all three input capacitors', () => {
  // tests/fixtures/valves.cir with the two envelopes in docs/audio/VALVES.md.
  // Each row is loss in dB at 22, sqrt(22 * 4.7) and 4.7 nF.
  const reference = [[16.358607, 5.463430, 1.557517], [0.296878, 0.136784, 0.005047]]
  for (const [kind, row] of reference.entries()) {
    for (const [i, expected] of row.entries()) {
      const loss = recoveryLoss(music, rate, kind + 1, 0.6, i / 2)
      assert.ok(Math.abs(loss - expected) < 0.01, [kind, i, loss, expected].join(' '))
    }
  }
})

test('Music and Studio agree on driven socket voltage and charge and reject damaged frames', () => {
  for (const model of [1, 2]) {
    const a = music(rate, 0.5)
    const b = studio(rate, 0.5)
    for (const tube of [a, b]) tube.set(model, 36, 1, 0.6)
    const capacitance = Math.sqrt(22 * 4.7) * 1e-9
    let charge = a.inspect().inputCharge, current = 0
    for (let i = 0; i < 1024; i++) {
      const x = i < 512 ? 0.9 * Math.sin(i * 0.13) : 0
      const y = a.tick(x)
      assert.ok(Number.isFinite(y))
      assert.equal(y, b.tick(x))
      const state = a.inspect()
      assert.ok(i === 0 || (state.iterations > 0 && state.iterations <= 24))
      assert.ok(Math.abs(state.inputCapacitance - capacitance) < 1e-18)
      // Current through the 10 kΩ driver must supply the observed change
      // in charge, with the solver's 0.501 damped trapezoidal integration.
      const voltage = 1.2 * 10 ** 1.8 * x - state.gridCathode - state.cathode
      const amps = (voltage - state.inputVoltage) / 10000
      assert.ok(Math.abs(state.inputCharge - charge - (0.499 * current + 0.501 * amps) / rate) < 1e-18)
      current = amps
      charge = state.inputCharge
    }
    assert.deepEqual(a.inspect(), b.inspect())
    const reference = music(rate, 0.5)
    reference.set(model, 36, 1, 0.6)
    for (const tube of [a, b]) {
      const last = tube.inspect()
      assert.equal(tube.meter.faults, 0)
      tube.set(model, NaN, 1, 0)
      assert.ok(Number.isFinite(tube.tick(Infinity)))
      assert.equal(tube.meter.faults, 1)
      assert.deepEqual(tube.inspect(), last)
      tube.clear()
      reference.clear()
      assert.equal(tube.tick(0.001), reference.tick(0.001))
    }
  }
})

// At small signal the 22 nF to 4.7 nF change moves each input high-pass
// corner from about 7 to 34 Hz. With two Studio sockets the dB loss
// should double.
function lowGain(effect, patch, recovery) {
  const key = `audio${effect}Recovery`
  const amp = createProcessor(effect, { ...patch, [key]: recovery }, host)
  const left = new Float32Array(host / 8)
  const right = Float32Array.from(left, (_, i) => 0.0005 * Math.sin(2 * Math.PI * i * 40 / host))
  amp.process(left, right)
  return fundamental(right, host / 10, host / 40)
}

test('Recovery moves the input corner in both Studio sockets, vintage and the optional Pedal valve', () => {
  const loss = (effect, patch) => db(lowGain(effect, patch, 0) / lowGain(effect, patch, 100))
  const single = loss('Amp', {})
  assert.ok(single > 2 && single < 2.5, single)
  assert.ok(Math.abs(loss('Amp', { audioAmpPreamp: 2 }) - 2 * single) < 0.1)
  assert.ok(Math.abs(loss('Amp', { audioAmpCircuit: 1 }) - single) < 0.2)
  assert.ok(loss('Pedal', { audioPedalValve: 1 }) > 1.5)
  assert.equal(loss('Pedal', { audioPedalValve: 0 }), 0)
})

test('an overloaded left channel leaves a quiet right channel unchanged across block boundaries', () => {
  for (const patch of [{ audioAmpPreamp: 2 }, { audioAmpCircuit: 4 }]) {
    const run = level => {
      const amp = createProcessor('Amp', { ...patch, audioAmpGrid: 30, audioAmpRecovery: 75 }, host)
      const left = Float32Array.from({ length: 1600 }, (_, i) => i < 1023 ? level * Math.sin(i * 0.15) : 0)
      const right = Float32Array.from(left, (_, i) => i < 1023 ? 0 : 0.001 * Math.sin(i * 0.23))
      amp.process(left.subarray(0, 1023), right.subarray(0, 1023))
      amp.process(left.subarray(1023), right.subarray(1023))
      assert.ok(left.every(Number.isFinite) && right.every(Number.isFinite))
      if (level) assert.ok(left.subarray(1023).some(x => Math.abs(x) > 1e-5))
      assert.ok(right.some(x => Math.abs(x) > 1e-5))
      return right
    }
    assert.deepEqual(run(1), run(0))
  }
})

test('speaker terminal voltage and coil current follow the complex load through resonance', () => {
  // Independent frequency-domain model. Z = Re + jωL + (Bl)² / (Rm + j(ωM - K/ω)).
  // Trapezoidal integration maps a sampled sinusoid to ω = 2fs tan(πf/fs).
  const source = 2, stiffness = 0.03 * (2 * Math.PI * 100) ** 2
  for (const hz of [40, 100, 1000, 6000]) {
    const w = 2 * rate * Math.tan(Math.PI * hz / rate)
    const x = 0.03 * w - stiffness / w
    const motion = 7.2 ** 2 / (1.8 ** 2 + x ** 2)
    const re = source + 6.4 + 1.8 * motion
    const im = 0.00036 * w - x * motion
    const load = speakerLoad(rate)
    let error = 0
    for (let i = 0; i < rate * 0.25; i++) {
      const angle = 2 * Math.PI * i * hz / rate
      const drive = Math.cos(angle)
      const volts = load.tick(drive, source, stiffness)
      if (i < rate * 0.2) continue
      const amps = (re * drive + im * Math.sin(angle)) / (re ** 2 + im ** 2)
      error = Math.max(error, Math.abs(load.current - amps), Math.abs(volts - (drive - source * amps)))
    }
    assert.ok(error < 1e-8, `${hz} Hz, maximum absolute error ${error}`)
  }
})
