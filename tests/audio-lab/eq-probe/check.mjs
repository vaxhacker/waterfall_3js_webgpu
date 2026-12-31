import assert from 'node:assert/strict'
import { bandwidth, measure, pulses, rate, windowFrames } from './measure.mjs'

const frequencies = [
  20, 30, 40, 50, 60, 80, 100, 120, 150, 170, 180, 200, 250, 300, 400, 500, 600, 750, 800, 900, 1000, 1100, 1300, 1500,
  1800, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 10000, 12000, 14000, 16000, 18000, 20000,
]
const readings = []
const bells = []
const shelves = []

function capture(id, options) {
  const first = !readings.some(r => r.id === id)
  const run = measure(id, options, frequencies, first ? 'isolated' : true)
  readings.push(run.reading)
  return run
}

function near(name, actual, expected, tolerance = 0.001) {
  assert.ok(Math.abs(actual - expected) < tolerance, `${name} measured ${actual}, expected ${expected} ± ${tolerance}`)
}

function bell(id, options, centerHz, expectedQ) {
  const { db, reading } = capture(id, options)
  const width = bandwidth(db, centerHz)
  const label = `${reading.board} at ${options.b} dB, Q ${expectedQ}`
  near(`${label} peak`, width.peakDb, options.b)
  near(`${label} width`, width.q, expectedQ)
  bells.push({ board: reading.board, readingIndex: readings.length - 1, centerHz, ...width })
}

// The same starting width can be fixed, proportional to gain, or quadratic.
for (const b of [-14, -10, -5, -2, 2, 5, 10, 14]) {
  const mid = { bHz: 1000, b, bQ: 1 }
  bell('console', mid, 1000, 1 + Math.abs(b) / 10)
  bell('console', { ...mid, bQ: 2 }, 1000, 2 * (1 + Math.abs(b) / 10))
  bell('american', mid, 1000, 0.85 + (b * b) / 130)
  bell('master', mid, 1000, 1)
}
bell('tracking', { aIn: 0, bHz: 1300, b: 8 }, 1300, 0.83)
bell('tracking', { aIn: 0, bHz: 1300, b: -8 }, 1300, 3.7)

const bassIn = capture('tracking', { aHz: 120, aIn: 1 })
const bassOut = capture('tracking', { aHz: 120, aIn: 0 })
const bassOffsetDb = bassIn.db(120) - bassOut.db(120)
near('Asymmetric width zero-gain bass offset', bassOffsetDb, 0.45)

const rangeI = capture('american', { dHz: 10000, d: 10, dRange: 0 })
const rangeII = capture('american', { dHz: 10000, d: 5, dRange: 1 })
assert.ok(rangeI.db(16000) > 5, 'Quadratic width high shelf must be active')
assert.ok(
  rangeI.samples.every((v, i) => v === rangeII.samples[i]),
  'Quadratic width range equivalence',
)

// Keep termination and the neutral reference fixed across all passive runs.
const line = { source: 150, load: 1200 }
const bass = { ...line, bass: 60, shift: 0 }
const flat = capture('programEx', bass)
const joint = capture('programEx', { ...bass, lift: 5, dip: 5 })
const at60Db = joint.db(60) - flat.db(60)
function interaction(amount, both) {
  const lift = capture('programEx', { ...bass, lift: amount })
  const cut = capture('programEx', { ...bass, dip: amount })
  return both.db(60) - lift.db(60) - cut.db(60) + flat.db(60)
}
const interactionDb = interaction(5, joint)
const fullInteractionDb = interaction(10, capture('programEx', { ...bass, lift: 10, dip: 10 }))
near('Extended passive model bass', at60Db, -0.274)
near('Extended passive model interaction', interactionDb, 0.1805)
near('Extended passive model interaction at full settings', fullInteractionDb, -0.1097)

// Locate the bass dip from the rendered signal, independent of the summary grid.
let dipHz = 0
let dipDb = Infinity
for (let hz = 20; hz <= 500; hz++) {
  const delta = joint.db(hz) - flat.db(hz)
  if (delta < dipDb) {
    dipHz = hz
    dipDb = delta
  }
}
near('Extended passive model dip position', dipHz, 170, 2)
near('Extended passive model dip depth', dipDb, -1.95)

for (const [id, shelf, expected] of [
  ['program', -5, -2.2114],
  ['programEx', 5, 0],
]) {
  const top = { ...line, peak: 7, air: 10000, width: 5, roll: 7000 }
  const before = capture(id, top)
  const after = capture(id, { ...top, shelf })
  const changeDb = (hz) => after.db(hz) - before.db(hz)
  const { board } = before.reading
  near(`${board} peak`, before.db(10000), 5.5844)
  near(`${board} shelf at the peak`, changeDb(10000), expected)
  assert.ok(changeDb(7000) < -2, `${board} shelf must cut at 7 kHz`)
  shelves.push({ board, at7000Db: changeDb(7000), at10000Db: changeDb(10000) })
}

assert.equal(readings.filter(r => r.isolated).length, 6)
assert.equal(readings.length, 49)
if (process.argv.includes('--json')) {
  console.log(
    JSON.stringify({
      rate,
      pulses,
      windowFrames,
      readings,
      bells,
      shelves,
      bassOffsetDb,
      at60Db,
      interactionDb,
      fullInteractionDb,
      dipHz,
      dipDb,
    }),
  )
} else {
  console.log('Verified both levels at bins 7 through 6826 and checked each channel separately on six models.')
  console.log(
    `Equalizer passed ${readings.length} stereo renders at ${rate} Hz and ${frequencies.length} frequencies per level.`,
  )
  console.log(`Checked ${bells.length} bell widths, the bass switch and the shelf range.`)
  console.log(
    `Extended passive model dip ${dipDb.toFixed(3)} dB at ${dipHz} Hz, interaction at 60 Hz ${interactionDb.toFixed(3)} dB.`,
  )
  for (const s of shelves) {
    console.log(`${s.board} shelf change at 7 and 10 kHz is ${s.at7000Db.toFixed(3)} and ${s.at10000Db.toFixed(3)} dB.`)
  }
}
