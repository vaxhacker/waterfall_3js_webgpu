import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('examples/mixer'),
    contents: `
      export { reactiveOutput } from '@waterfallmusic/sdk/guitar/reactive'
      export { powerSpec } from '@waterfallmusic/sdk/guitar/power'
    `,
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
})
const { reactiveOutput, powerSpec } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)
const rate = 192000
const stiffness = 0.03 * (2 * Math.PI * 100) ** 2
const types = [0, 1, 2, 3]

test('the first push-pull solve reflects the coil into both plate knees at the current sample', () => {
  // Independent bracketed reference at idle with the ideal transformer.
  // The first companion resistance includes both the coil and the moving mass.
  const z = 6.4 + 2 * rate * 0.00036 + 7.2 ** 2 / (1.8 + 2 * rate * 0.03 + stiffness / (2 * rate))
  for (const tube of types) {
    const { plate, bias, gm, ia, knee, raa } = powerSpec(tube)
    const turns = Math.sqrt(raa / 32)
    const natural = (2 * turns ** 2 * ia * knee) / (plate * (plate + knee))
    function plateAmps(grid, volts) {
      const excess = Math.max(0, grid - (bias - 1))
      const limited = grid - excess + (2 * excess) / (2 + excess)
      return (
        (ia * Math.max(0, 1 + (gm * limited) / (1.5 * ia)) ** 1.5 * (volts / (volts + knee))) /
        (plate / (plate + knee))
      )
    }
    for (const source of [0.1, 2, 6]) {
      for (const drive of [-3, -0.75, -0.25, 0, 0.1, 0.5, 1.5]) {
        const open = (2 * turns * gm * 0.82 * bias * drive) / (1 / 8 + natural)
        let high = plate / turns,
          low = -high
        for (let j = 0; j < 56; j++) {
          const v = (high + low) / 2
          const grid = ((open - v) / source + natural * v) / (2 * turns * gm)
          const amps = plateAmps(grid, plate - turns * v) - plateAmps(-grid, plate + turns * v)
          if (amps * turns > v / z) low = v
          else high = v
        }
        const stage = reactiveOutput(rate, tube, tube, 0, source, stiffness)
        stage.tick(drive)
        const { terminal, current, faults } = stage.inspect()
        assert.equal(faults, 0)
        assert.ok(Math.abs(terminal - high) < 1e-8, [tube, source, drive, terminal, high].join(' '))
        assert.ok(Math.abs(current - high / z) < 1e-10)
      }
    }
  }
})

test('the small-signal Source Ω is counted once through resonance and the inductive range', () => {
  // Compare to a separate Thevenin source and complex speaker impedance.
  const level = 1e-5
  for (const [hz, tube, source] of [
    [40, 0, 6],
    [100, 1, 0.1],
    [100, 0, 6],
    [1000, 3, 2],
    [6000, 2, 2],
  ]) {
    const stage = reactiveOutput(rate, 1, tube, 0, source, stiffness)
    const { raa, gm, bias, knee, plate, ia } = powerSpec(tube)
    const n = Math.sqrt(raa / 32)
    const g = (2 * n * n * ia * knee) / (plate * (plate + knee))
    const open = (2 * n * gm * bias * 0.82 * level) / (1 / 8 + g)
    const w = 2 * rate * Math.tan((Math.PI * hz) / rate)
    const x = 0.03 * w - stiffness / w
    const motion = 7.2 ** 2 / (1.8 ** 2 + x ** 2)
    const re = source + 6.4 + 1.8 * motion
    const im = 0.00036 * w - x * motion
    let error = 0
    for (let i = 0; i < rate / 4; i++) {
      const a = (2 * Math.PI * i * hz) / rate
      stage.tick(level * Math.cos(a))
      if (i < rate / 5) continue
      const { terminal, current } = stage.inspect()
      const expected = (open * (re * Math.cos(a) + im * Math.sin(a))) / (re ** 2 + im ** 2)
      const voltage = open * Math.cos(a) - source * expected
      error = Math.max(error, Math.abs(terminal - voltage), 8 * Math.abs(current - expected))
    }
    assert.ok(error / open < 1e-6, [hz, tube, source, error / open].join(' '))
    assert.equal(stage.inspect().faults, 0)
  }
})

test('speaker energy and signed current balance across the transformer and coil solve', () => {
  // Use midpoint power for the trapezoidal network. At every instant all
  // energy delivered at the speaker must be stored or dissipated there.
  for (const [tube, source, iron] of [
    [1, 2, 0],
    [3, 2, 1],
    [0, 6, 0.5],
    [2, 0.1, 1],
  ]) {
    const stage = reactiveOutput(rate, 1, tube, iron, source, stiffness)
    const turns = Math.sqrt(powerSpec(tube).raa / 32)
    let last = stage.inspect(),
      position = 0,
      delivered = 0,
      losses = 0,
      returned = 0,
      error = 0
    let maxWindingError = 0,
      maxBalance = 0,
      maxCore = 0
    for (let i = 0; i < rate / 5; i++) {
      const tone = Math.sin((2 * Math.PI * i * 100) / rate)
      const output = stage.tick(i < rate / 10 ? (i < rate / 20 ? 0.1 : 1) * tone : 0)
      const now = stage.inspect()
      assert.ok(Math.abs(output * Math.sqrt(16 * powerSpec(tube).watts) - now.terminal) < 1e-12)
      assert.ok(now.clamp * now.secondary >= 0)
      const supply = turns * (now.positive - now.negative)
      const balance = supply - now.current - now.magnetizing - now.clamp
      maxBalance = Math.max(maxBalance, Math.abs(balance))
      maxCore = Math.max(maxCore, Math.abs(now.magnetizing))
      const volts = (now.terminal + last.terminal) / 2
      const amps = (now.current + last.current) / 2
      const speed = (now.speed + last.speed) / 2
      // The second family has 0.42 Ω winding resistance and 60 µH leakage.
      const winding = iron * (0.42 * amps + 60e-6 * rate * (now.current - last.current))
      const drop = (now.secondary + last.secondary) / 2 - volts
      maxWindingError = Math.max(maxWindingError, Math.abs(drop - winding))
      position += speed / rate
      delivered += (volts * amps) / rate
      losses += (6.4 * amps ** 2 + 1.8 * speed ** 2) / rate
      returned += Math.max(0, -volts * amps) / rate
      const stored = 0.5 * (0.00036 * now.current ** 2 + 0.03 * now.speed ** 2 + stiffness * position ** 2)
      error = Math.max(error, Math.abs(delivered - losses - stored))
      last = now
    }
    assert.equal(last.faults, 0)
    assert.ok(maxWindingError < 1e-11)
    assert.ok(maxBalance < 2e-11)
    assert.ok(iron ? maxCore > 0.01 : maxCore === 0)
    assert.ok(delivered > 0 && returned > 1e-3)
    assert.ok(error < 1e-10, [tube, source, iron, error].join(' '))
  }
})

test('the signed solve survives overload and rail movement for independent tube and supply choices', () => {
  for (const hz of [32000, 96000, 192000, 768000]) {
    for (const family of types)
      for (const tube of types) {
        const stage = reactiveOutput(hz, family, tube, family / 3, [0.1, 2, 6, 2][tube], stiffness)
        for (let i = 0; i < 3200; i++) {
          const wave = Math.sin((2 * Math.PI * i * 18000) / hz)
          const drive = i < 1800 ? 3 * wave : i < 2400 ? (i % 2 ? 20 : -20) : 0
          const output = stage.tick(drive)
          assert.ok(Math.abs(output) < 2)
          const { iterations, screens, positive, negative } = stage.inspect()
          assert.ok(iterations > 0 && iterations <= 32 && screens >= 0 && positive >= 0 && negative >= 0)
        }
        const last = stage.inspect()
        assert.equal(last.faults, 0, [hz, family, tube].join(' '))
        for (const bad of [NaN, Infinity, -Infinity]) stage.tick(bad)
        assert.deepEqual(stage.inspect(), { ...last, faults: 3 })
      }
  }
})

test('reactive flyback reaches both rails and accounts for the clamp current', () => {
  const tube = 1
  const turns = Math.sqrt(powerSpec(tube).raa / 32)
  const stage = reactiveOutput(rate, 3, tube, 0.74, 0.5, stiffness)
  // Force rapid reversals with energy still in the transformer and coil.
  // A sign test alone also passes with the clamp permanently at zero.
  let positive = false, negative = false
  for (let i = 0; i < 4096; i++) {
    stage.tick(i < 3072 ? (i % 64 < 32 ? 20 : -20) : 0)
    const s = stage.inspect()
    if (s.clamp > 0) positive = true
    if (s.clamp < 0) negative = true
    if (s.clamp) assert.ok(s.secondary * s.clamp > 0)
    const supply = turns * (s.positive - s.negative)
    assert.ok(Math.abs(supply - s.current - s.magnetizing - s.clamp) < 2e-11)
  }
  assert.equal(stage.inspect().faults, 0)
  assert.ok(positive && negative)
})
