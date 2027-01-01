// Comparing one channel with another: the clash view and Match on real spectra.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { compareEQ } from './packages/waterfall-core/src/sim/eq-compare'
      export { eqCurve, outputEQControls, outputEQDefaults } from './packages/waterfall-core/src/sim/equalizer'
      export { spectrumDepth } from './packages/waterfall-core/src/audio/decibels'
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
    play(levels) { before = after = levels },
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
  // Two of the eight bands are off by default. A fitted one has to play.
  for (const id of 'ABCDEFGH') if (patch[`audioEq${id}Gain`]) assert.equal(patch[`audioEq${id}On`], 1, id)
  assert.ok(!('audioEqBypass' in patch), 'a bypassed EQ stays bypassed')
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

test('a complex tone uses all eight bands, and all of them play', () => {
  const bumps = [[60, 6], [140, -7], [320, 6], [700, -6], [1500, 7], [3200, -7], [6500, 6], [12000, -6]]
  const change = hz.map(f => bumps.reduce((sum, [at, gain]) => sum + gain * Math.exp(-8 * Math.log2(f / at) ** 2), 0))
  const session = compareEQ(scope(pink).scope, scope(add(pink, change)).scope)
  listen(session, 4)
  const patch = session.match(rate, 0), used = [...'ABCDEFGH'].filter(id => patch[`audioEq${id}Gain`])
  assert.equal(used.length, 8)
  const played = eqCurve('audio', { ...outputEQDefaults, ...patch }, hz, rate, 0)
  const offset = played.reduce((sum, db, i) => sum + db - change[i], 0) / hz.length
  const worst = Math.max(...hz.map((f, i) => f > 40 && f < 14000 ? Math.abs(played[i] - change[i] - offset) : 0))
  assert.ok(worst < 2, 'the worst difference is ' + worst.toFixed(2) + ' dB')
  session.close()
})

test('two sounds that never share a range cannot be matched', () => {
  const only = (from, to) => hz.map(f => f > from && f < to ? -30 : -200)
  const session = compareEQ(scope(only(30, 200)).scope, scope(only(2000, 9000)).scope)
  listen(session, 6)
  assert.equal(session.ready, false)
  session.close()
})

test('Match leaves the dials alone when the two no longer share a range', () => {
  // They start together and soft. Then each keeps to its own side, much louder.
  const only = (from, to) => hz.map(f => f > from && f < to ? -10 : -200)
  const soft = hz.map(() => -72), mine = scope(soft), theirs = scope(soft), session = compareEQ(mine.scope, theirs.scope)
  listen(session, 4)
  assert.ok(session.match(rate, 0))
  mine.play(only(30, 200))
  theirs.play(only(2000, 9000))
  // Not one look at `ready` in between, as when the page is busy.
  listen(session, 400)
  assert.equal(session.match(rate, 0), undefined)
  assert.equal(session.ready, false)
  session.close()
})

test('red goes out when a channel stops playing', () => {
  const bump = hz.map(f => -90 + 66 * Math.exp(-2 * Math.log2(f / 300) ** 2)), theirs = scope(bump)
  let playing = true
  const open = theirs.scope.open
  theirs.scope.open = pre => {
    const reader = open(pre)
    return { read: bins => playing && reader.read(bins), close: reader.close }
  }
  const session = compareEQ(scope(bump).scope, theirs.scope)
  assert.equal(listen(session, 4).length, 1)
  playing = false
  assert.equal(session.read(.1).length, 1, 'one missed frame is no reason to flicker')
  assert.deepEqual(listen(session, 1), [])
  // What it heard before still counts, for a Match after Stop.
  assert.equal(session.ready, true)
  session.close()
})
