// Compare public device behavior with independent rules or paired renders.
// All audio inputs are generated here. No recorded output or host is needed.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { random, rounds, seed } from './music-chaos.mjs'
import { hit, modules, rate, render, rms, tone } from './music-dsp.mjs'
import { drawnKeys } from './music-key.mjs'

const { bank } = await modules({ bank: 'devices/bank' })
const score = { tempo: 120, length: 8, bars: 1, channel: 1, notes: [], controls: [] }
const tag = (strings, ...values) => ({ strings, values })

// Count neighbors individually, including corners and the end of a 31-bit row.
// This deliberately shares no packed-row arithmetic with the sequencer.
function life(board, joined) {
  const n = board.length
  const wrap = i => joined ? (i + n) % n : i
  return board.map((row, y) => row.map((alive, x) => {
    let count = 0
    for (let j = y - 1; j <= y + 1; j++)
      for (let i = x - 1; i <= x + 1; i++)
        if ((i !== x || j !== y) && board[wrap(j)]?.[wrap(i)]) count++
    return count === 3 || (alive && count === 2)
  }))
}

const packed = board => board.map(row => row.reduce((sum, on, x) => sum + (on ? 2 ** x : 0), 0))

test('Cellarium Next evolves the loaded board while a different drawing waits for Load', () => {
  const d = bank.deviceBank.get('cellarium')
  const draw = random(d.id)
  for (let round = 0; round < rounds; round++) {
    for (const size of [5, 31]) {
      const loaded = Array.from({ length: size }, () => Array.from({ length: size }, () => draw() < 0.38))
      const drawing = Object.fromEntries(packed(loaded).map((bits, i) => [`seed${i}`, bits]))
      let patch = bank.patchFor(d, { ...drawing, seedSize: size, copy: 0, run: 0, strike: 1 })
      const press = name => {
        const view = d.face({
          ...score, patch, tick: -1, html: tag, svg: tag,
          change: edits => { patch = bank.patchFor(d, { ...patch, ...edits }) },
        })
        drawnKeys(view).find(k => k.name === name).press()
      }
      press('Load')
      for (const [i, edge] of [0, 1, 1, 0].entries()) {
        // Edit the waiting drawing and the lane controls together between steps.
        patch = bank.patchFor(d, { ...patch, edge, seed0: 0, wrapX: edge * 797, wrapY: (1 - edge) * 797 })
        // Next holds a generation number. Switching edge modes must replay
        // that many generations from the loaded board under the new rule.
        let board = loaded
        for (let step = 0; step <= i; step++) board = life(board, edge)
        press('Next')
        assert.equal(patch.seed0, 0)
        press('Capture')
        const label = `seed ${seed} round ${round} grid ${size} edge ${edge} age ${patch.heldAge}`
        assert.equal(patch.heldAge, i + 1, label)
        assert.deepEqual(board.map((_, i) => patch[`seed${i}`]), packed(board), label)
        assert.equal(patch.run, 0, label)
      }
    }
  }
})

test('Orbit Loom delays each of 512 crossings toward the next grid line, including the seam', () => {
  const d = bank.deviceBank.get('orbitloom')
  const draw = random(d.id)
  for (let round = 0; round < rounds; round++) {
    // Four turns per object. Pick a phase off the grid, so snapping backward
    // or rounding to the nearest line cannot pass as forward quantization.
    const launch = 1 + Math.floor(draw() * 179)
    const tonic = Math.floor(draw() * 12)
    const patch = bank.patchFor(d, {
      objects: 128, cycle: 0, speed: 200, ladder: 0, spiral: 0, launch, fan: 180,
      grid: 4, curve: 0, unison: 0, tonic, scale: 1, fit: 1, pitch: 64, span: 12,
      shift: -12, step: 24, velocity: 64, range: 63, bias: -63, rise: 63,
    })
    for (const depth of [0, 1, 50, 99, 100]) {
      const hits = d.process({ ...patch, depth }, score).notes
      const label = `seed ${seed} round ${round} launch ${launch} depth ${depth}`
      assert.equal(hits.length, 512, label)
      const times = Array.from({ length: 128 }, () => [])
      for (const h of hits) {
        times[h.lane].push(h.at)
        // Pitch reverses every path, velocity every two. Fit the pitch up
        // into the chosen major scale without moving the velocity ladder.
        let note = h.lane % 2 ? 76 : 52
        while (![0, 2, 4, 5, 7, 9, 11].includes((note - tonic) % 12)) note++
        assert.equal(h.note, note, label)
        assert.equal(h.velocity, [1, 64, 127, 64][h.lane % 4], label)
      }
      const offset = launch / 180 * (1 - depth / 100)
      // Alternate paths start half a turn ahead and never wrap on this grid.
      const even = depth === 100 ? [0, 2, 4, 6] : [2, 4, 6, 8].map(t => t - offset)
      const odd = [1, 3, 5, 7].map(t => t - offset)
      for (const [lane, at] of times.entries()) {
        const expected = lane % 2 ? odd : even
        assert.equal(at.length, 4, `${label} path ${lane}`)
        assert.ok(at.every((t, i) => Math.abs(t - expected[i]) < 1e-8), `${label} path ${lane} at ${at}`)
      }
    }
  }
})

test('Brackish brightness acts on Reed reflections, Foam attacks and the Glass waveform', () => {
  const d = bank.deviceBank.get('brackish')
  const draw = random(d.id)
  for (let round = 0; round < rounds; round++) {
    const pressure = {}
    for (let i = 1; i <= 8; i++) {
      pressure[`air${i}`] = i % 2 ? 100 : Math.floor(101 * draw())
      pressure[`tube${i}`] = i % 2 ? 0 : 100
    }
    // All bores have the same pitch. Even the shortest reflection takes
    // over 20 ms at this reach, so the first 10 ms isolates the exciter.
    const play = (source, tone, returnGain) => render(d, {
      ...pressure, source, tone, returnGain, spread: 0, reach: 100, coupling: 100, current: 100,
    }, { length: 1, notes: [] }).left
    for (const source of [0, 1, 2]) {
      const dark = play(source, 0, 100), bright = play(source, 100, 100)
      const first = dark.findIndex((x, i) => Math.abs(x - bright[i]) > 1e-6)
      const label = `seed ${seed} round ${round} exciter ${source} first change ${first}`
      assert.ok(first >= 0 && (source === 0 ? first > rate / 100 : first < rate / 100), label)
      assert.ok(dark.every((x, i) => Math.abs(x) < 1 && Math.abs(bright[i]) < 1), label)
    }
    const a = play(0, 0, 0), b = play(0, 100, 0)
    assert.ok(a.every((x, i) => x === b[i]), `Reed without recirculation, seed ${seed} round ${round}`)
  }
})

test('Still Room rejects live input until overlapping keys and the pedal have all released', () => {
  const d = bank.deviceBank.get('stillroom')
  const frames = rate / 8
  const patch = {
    mix: 100, echo: 0, filter: 0, keyFreeze: 1, mode: 2, scene: 1,
    position1: 0, feedback1: 100, level1: 125, pan: 0,
  }
  // Key 1 releases at step 2, key 2 at 3. The pedal holds until 3.5.
  const notes = [hit(60, 1, 1), hit(60, 1.5, 1.5)]
  const controls = [{ cc: 64, at: 2.5, value: 64 }, { cc: 64, at: 3.5, value: 63 }]
  const play = (from, to) => {
    const left = tone(431, 4 * frames)
    left.fill(0, 0, frames * from)
    left.fill(0, frames * to)
    return render(d, patch, { notes, controls, left }).left
  }
  assert.ok(rms(play(0, 1), 0, frames) > 0.01, 'live before keys')
  assert.equal(rms(play(1, 3.5)), 0, 'no input leaks through either release')
  assert.ok(rms(play(3.5, 4), 3.5 * frames) > 0.01, 'live again after pedal up')
})

test('Drift Bank scene keys select the same stereo grains as manual recall across all eight slots', () => {
  const d = bank.deviceBank.get('driftbank')
  const sources = [{ id: 'pad-1', rate, left: tone(241), right: tone(521) }]
  const patch = { trigger: 1, hold: 1, mix: 0, width: 100, spray: 120, source: 5 }
  const play = (edits, note) => render(d, { ...patch, ...edits }, { sources, length: 1, notes: [hit(note, 1)] })
  for (const [i, key] of [0, 2, 4, 5, 7, 9, 11, 12].entries()) {
    const scene = i + 1
    const octave = i % 2 ? 8 : -1
    const travel = i % 2
    const keyed = play({ travel, keySelect: 1, octave, scene: 8 - i }, key + 12 * (octave + 1))
    const manual = play({ travel, scene }, 60)
    const silent = play({ travel, scene, [`gain${scene}`]: 0 }, 60)
    for (const side of ['left', 'right']) {
      assert.equal(rms(silent[side]), 0, `zero gain in scene ${scene}`)
      assert.ok(rms(manual[side]) > 0.001, `manual scene ${scene}`)
      assert.ok(keyed[side].every((x, j) => x === manual[side][j]), `scene ${scene} ${side}`)
    }
  }
})

test('Buffer Bend routes six simultaneous triggers in the same order as six separate inserts', () => {
  const d = bank.deviceBank.get('bufferbend')
  const draw = random(d.id)
  const triggers = [60, 62, 64, 65, 67, 69]
  for (let round = 0; round < rounds; round++) {
    const keys = triggers.slice()
    for (let i = keys.length - 1; i > 0; i--) {
      const j = Math.floor(draw() * (i + 1))
      const key = keys[i]
      keys[i] = keys[j]
      keys[j] = key
    }
    const patch = {
      steps: 0, amount: 100, grain: 8, width: 8, feed: 94, time: 0.25,
      bend: 100, scrub: 400, slice: 0.125, slide: 100, fragment: 0.125,
    }
    const input = { left: tone(211, rate / 4), right: tone(719, rate / 4) }
    const play = (order, { left, right }) => render(d, patch, {
      length: 2, left: left.slice(), right: right.slice(), notes: order.map(key => hit(key, 2)),
    })
    const combined = play(keys, input)
    // Arm each block directly, independently of the MIDI note lookup. A
    // missing key must fail even if two other blocks still care about order.
    const series = keys.reduce((signal, key) => {
      const block = triggers.indexOf(key)
      const held = render(d, { ...patch, [`hold${block}`]: 1, midi: 0 }, {
        length: 2, left: signal.left.slice(), right: signal.right.slice(), notes: [],
      })
      for (const side of ['left', 'right']) {
        assert.ok(held[side].some((x, i) => Math.abs(x - signal[side][i]) > 1e-6),
          `seed ${seed} round ${round} key ${key} did not affect ${side}`)
      }
      return held
    }, input)
    const reversed = play(keys.toReversed(), input)
    for (const side of ['left', 'right']) {
      const label = `seed ${seed} round ${round} order ${keys} ${side}`
      // Single inserts write Float32 after each stage, the chain only at output.
      assert.ok(combined[side].every((x, i) => Math.abs(x - series[side][i]) < 1e-6), label)
      assert.ok(combined[side].some((x, i) => Math.abs(x - reversed[side][i]) > 0.001), label)
    }
  }
})
