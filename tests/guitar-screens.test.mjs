import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('packages/waterfall-core/music'),
    contents: `
      export { powerPair, powerSpec, screenCurrent, supplySpec } from '@waterfallmusic/sdk/guitar/power'
      export { reactiveOutput } from '@waterfallmusic/sdk/guitar/reactive'
    `,
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
})
const { powerPair, powerSpec, screenCurrent, supplySpec, reactiveOutput } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

// From the manufacturer tables in docs/audio/POWER-TUBES.md. Each row
// contains the output tube, plate and screen volts, bias magnitude,
// peak grid drive per side, primary ohms, pair mA (plate, screen) and W.
// EL84 uses 130 ohms shared bias. EL34 uses a common screen resistor.
const rmsToPeak = Math.SQRT2
const fitted = [
  [0, 285, 285, 19, 19, 8000, 92, 13.5, 14],
  [1, 450, 400, 37, 35, 5600, 210, 22, 55],
  [2, 300, 300, 130 * 0.114, 10 * rmsToPeak, 8000, 92, 22, 17],
  [3, 400, 425 - 1000 * 0.05, 38, 27 * rmsToPeak, 3400, 240, 50, 55],
]
const otherLoads = [
  [0, 250, 250, 15, 15, 10000, 79, 13, 10],
  [1, 360, 270, 22.5, 22.5, 6600, 132, 15, 26.5],
  [1, 360, 270, 22.5, 22.5, 3800, 140, 11, 18],
  [2, 250, 250, 130 * 0.09, 8 * rmsToPeak, 8000, 75, 15, 11],
  [3, 350, 375 - 470 * 0.05, 32, 22.7 * rmsToPeak, 2800, 240, 50, 44],
  [3, 375, 400 - 1000 * 0.05, 38, 27 * rmsToPeak, 4000, 200, 50, 45],
]
// Extra examples held back while choosing the form and fitting the constants.
// The last four columns in the Philips Class B table use 750 ohms on g2.
const heldOut = [
  [1, 250, 250, 16, 16, 5000, 140, 16, 14.5],
  [1, 270, 270, 17.5, 17.5, 5000, 155, 17, 17.5],
  [2, 250, 250, 11.6, 8 * rmsToPeak, 8000, 75, 15, 11],
  [2, 300, 300, 14.7, 10 * rmsToPeak, 8000, 92, 22, 17],
  [3, 475, 400 - 750 * 0.05, 36, 25.8 * rmsToPeak, 4000, 250, 50, 70],
  [3, 450, 375 - 750 * 0.05, 36, 25.8 * rmsToPeak, 5000, 204, 50, 58],
  [3, 775, 400 - 750 * 0.038, 39, 23.4 * rmsToPeak, 11000, 182, 38, 100],
  [3, 725, 375 - 750 * 0.038, 39, 23.4 * rmsToPeak, 11000, 168, 38, 90],
]

// Independent resistive load line. Fix the electrodes at their full-drive DC
// values to isolate the current law from the moving speaker and supply model.
function sweep([tube, rail, g2, offset, peak, load], standard = false) {
  const spec = powerSpec(tube)
  const { bias, screen, ia, ig, knee } = spec
  const gm = standard ? spec.referenceGm : spec.gm
  const span = (1.5 * ia) / gm
  const shift = offset - bias + (1 - g2 / screen) * (bias + span)
  function beforeKnee(input) {
    const threshold = offset - 1
    const excess = Math.max(0, input - threshold)
    const grid = Math.min(input, threshold) + (2 * excess) / (2 + excess)
    return ia * Math.max(0, 1 + (grid - shift) / span) ** 1.5
  }
  // Standard linearizes the high-voltage plate and diverts 22% of
  // the current lost from the low-voltage side to the screen.
  function scale(v) {
    if (standard && v > rail) return 1 + ((v - rail) * knee) / (rail * (rail + knee))
    return ((1 + knee / rail) * v) / (v + knee)
  }
  const steps = 1024
  let plate = 0
  let screenSum = 0
  let watts = 0
  for (let i = 0; i < steps; i++) {
    const x = Math.abs(peak * Math.sin((2 * Math.PI * i) / steps))
    const a = beforeKnee(x)
    const b = beforeKnee(-x)
    let low = 0
    let high = rail
    for (let j = 0; j < 44; j++) {
      const trial = (low + high) / 2
      const current = a * scale(rail - trial) - b * scale(rail + trial)
      if (trial > (load * current) / 4) high = trial
      else low = trial
    }
    const drop = (low + high) / 2
    const left = a * scale(rail - drop)
    const right = b * scale(rail + drop)
    plate += left + right
    screenSum += standard
      ? ((a + b) * ig) / ia + 0.22 * (a - left)
      : screenCurrent(tube, a, left, rail - drop, g2) + screenCurrent(tube, b, right, rail + drop, g2)
    watts += (4 * drop * drop) / load
  }
  return [(1000 * plate) / steps, (1000 * screenSum) / steps, watts / steps]
}

test('screen current is continuous at the rail, bounded, and correct at each idle point', () => {
  assert.throws(() => powerSpec(4), RangeError)
  assert.throws(() => supplySpec(-1), RangeError)
  for (let tube = 0; tube < 4; tube++) {
    const { ia, ig, plate, screen } = powerSpec(tube)
    const read = (v, g2) => screenCurrent(tube, ia, 0.3 * ia, v, g2)
    assert.ok(Math.abs(screenCurrent(tube, ia, ia, plate, screen) - ig) < 1e-15)
    assert.equal(screenCurrent(tube, 0, 0, 0, screen), 0)
    assert.equal(read(0, 0), 0)
    assert.ok(read(0, 1e-10) < 1e-10)
    assert.ok(read(0, screen) > read(plate, screen))
    assert.ok(read(0, screen) < ig + 0.7 * ia)
    assert.ok(read(40, screen) > read(40, screen / 2))
    assert.equal(read(-1, screen), read(0, screen))
  }
})

test('the screen draw uses both solved plate voltages and the chosen tube, independently of the supply', () => {
  // On the first frame the DC nodes are still at idle. Undo each solved
  // knee to recover the potential current without duplicating the drive law.
  for (let tube = 0; tube < 4; tube++) {
    const { plate, screen, raa, knee } = powerSpec(tube)
    const draw = (v, amps) => {
      assert.ok(v > 0)
      const before = amps * (1 + knee / v) / (1 + knee / plate)
      return screenCurrent(tube, before, amps, v, screen)
    }
    for (const drive of [-0.52, 0, 0.48]) {
      const stage = reactiveOutput(192000, (tube + 1) % 4, tube, 0.5, 2, 0.03 * (200 * Math.PI) ** 2)
      stage.tick(drive)
      const { secondary, positive, negative, screens, faults } = stage.inspect()
      const swing = secondary * Math.sqrt(raa / 32)
      const pair = draw(plate - swing, positive) + draw(plate + swing, negative)
      assert.equal(faults, 0)
      assert.ok(Math.abs(screens - pair) < 1e-12)
    }
  }
})

test('four class AB and B operating points constrain the reactive plate and screen fits', () => {
  for (const row of fitted) {
    const [plate, screen, watts] = sweep(row)
    assert.ok(Math.abs(plate / row[6] - 1) < 0.065)
    assert.ok(Math.abs(screen - row[7]) < 0.01)
    assert.ok(Math.abs(watts / row[8] - 1) < 0.106)
  }
})

test('fourteen additional supplies and loads reduce mean screen and power error with the reactive fit', t => {
  const rows = [...otherLoads, ...heldOut]
  const original = [0, 0, 0]
  const reactive = [0, 0, 0]
  for (const row of rows) {
    const actual = sweep(row)
    const baseline = sweep(row, true)
    // Freeze the observed error envelope. Screen current at reduced
    // 6L6 screen voltage remains the largest discrepancy.
    for (const [i, limit] of [0.15, 0.29, 0.15].entries()) {
      const error = Math.abs(actual[i] / row[6 + i] - 1)
      assert.ok(error < limit, JSON.stringify({ row, actual, error }))
      original[i] += Math.abs(baseline[i] / row[6 + i] - 1) / rows.length
      reactive[i] += error / rows.length
    }
  }
  for (const [i, name] of ['plate current', 'screen current', 'power'].entries()) {
    const before = (100 * original[i]).toFixed(2)
    const after = (100 * reactive[i]).toFixed(2)
    t.diagnostic(`Mean absolute percentage error in ${name} went from ${before}% to ${after}%`)
  }
  assert.ok(reactive[0] < 0.06)
  assert.ok(reactive[1] < original[1] && reactive[2] < original[2])
})

test('Standard keeps its original output and supply response when the tube and family differ', () => {
  // Reference values recorded on 9a3e3740c.
  const expected = [0.3428732979757131, 0.3791006493817322, 0.1963075675208468, 0.27488261884338294]
  for (const [family, value] of expected.entries()) {
    const pair = powerPair(192000, family, (family + 1) % 4)
    let output = 0
    for (let i = 0; i < 2048; i++) output = pair.tick(i < 512 ? 1.35 : i < 1420 ? -0.47 : 0.305, output / 5)
    assert.ok(Math.abs(output - value) < 1e-12)
  }
})
