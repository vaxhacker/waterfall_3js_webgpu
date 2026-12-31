// Comparing one channel with another: the clash view and Match on real spectra.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { compareEQ } from './src/sim/eq-compare'
      export { eqCurve, outputEQControls, outputEQDefaults } from './src/sim/equalizer'
      export { spectrumDepth } from './src/audio/decibels'
    `,
  },
  bundle: true, write: false, format: 'esm', platform: 'node',
})
const { compareEQ, eqCurve, outputEQControls, outputEQDefaults, spectrumDepth } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const rate = 48000
// The reader gives 512 levels, 20 Hz to 20 kHz, as 0 to 1 over its depth in dB.
const hz = Array.from({ length: 512 }, (_, i) => 20 * 1000 ** ((i + .5) / 512))
const pink = hz.map(f => -34 - 10 * Math.log10(f / 100))
const add = (levels, change) => levels.map((db, i) => db + change[i])
const position = db => Math.max(0, Math.min(1, 1 + db / spectrumDepth))

/** A scope that shows fixed levels before and after its EQ. */
function scope(before, after = before) {
  const open = new Set()
  return {
    open, moves: new Map(), sampleRate: rate,
    scope: {
      open(pre) {
        const reader = {
          read(bins) {
            bins.set((pre ? before : after).map(position))
            return true
          },
          close: () => open.delete(reader),
        }
        open.add(reader)
        return reader
      },
    },
  }
}
function listen(session, seconds) {
  let regions = []
  for (let t = 0; t < seconds; t += .1) regions = session.read(.1)
  return regions
}

test('Match gives a channel the tone of the other one', () => {
  const change = eqCurve('audio', {
    ...outputEQDefaults, audioEqEngine: 5, audioEqAType: 1, audioEqAHz: 120, audioEqAGain: 5, audioEqAQ: .7,
    audioEqDType: 0, audioEqDHz: 2400, audioEqDGain: -6, audioEqDQ: 1.1,
  }, hz, rate, 0)
  // Ten dB louder as well. That part must not reach the dials.
  const mine = scope(pink), theirs = scope(pink, add(pink, change.map(db => db - 10)))
  const session = compareEQ(mine.scope, theirs.scope)
  listen(session, 2)
  assert.equal(session.ready, false, 'two seconds are too short')
  listen(session, 2)
  assert.equal(session.ready, true)
  const patch = session.match(rate, 0)
  for (const [key, value] of Object.entries(patch)) {
    const [, min, max] = outputEQControls[key]
    assert.ok(value >= min && value <= max, key + ' ' + value)
  }
  const played = eqCurve('audio', { ...outputEQDefaults, ...patch }, hz, rate, 0)
  const offset = played.reduce((sum, db, i) => sum + db - change[i], 0) / hz.length
  const worst = Math.max(...hz.map((f, i) => f > 40 && f < 14000 ? Math.abs(played[i] - change[i] - offset) : 0))
  assert.ok(worst < 1, 'the worst difference is ' + worst.toFixed(2) + ' dB')
  session.close()
  assert.equal(mine.open.size + theirs.open.size, 0, 'every reader is closed')
})

test('Match keeps the phase the player chose', () => {
  const session = compareEQ(scope(pink).scope, scope(pink).scope)
  listen(session, 4)
  const engines = Array.from({ length: 10 }, (_, engine) => session.match(rate, engine).audioEqEngine)
  assert.deepEqual(engines, [5, 5, 6, 7, 8, 5, 6, 7, 8, 9])
})

test('red shows where both channels are strong after their EQs, and only there', () => {
  // A bump around one frequency over a quiet floor
  const bump = center => hz.map(f => -90 + 66 * Math.exp(-2 * Math.log2(f / center) ** 2))
  const same = compareEQ(scope(bump(300)).scope, scope(bump(300)).scope)
  const found = listen(same, 4)
  assert.equal(found.length, 1)
  assert.ok(found[0].from < 300 && found[0].to > 300 && found[0].amount > .2, JSON.stringify(found))
  const apart = compareEQ(scope(bump(100)).scope, scope(bump(4000)).scope)
  assert.deepEqual(listen(apart, 4), [])
  // The first channel's own cut settles it.
  const cut = compareEQ(scope(bump(300), bump(300).map(db => db - 30)).scope, scope(bump(300)).scope)
  assert.deepEqual(listen(cut, 4), [])
})
