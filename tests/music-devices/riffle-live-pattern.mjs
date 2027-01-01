import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaults } from '../music-dsp.mjs'
import { engine, map, live, state } from './riffle-fixture.mjs'

const rate = 8000
const beat = rate / 2
const step = beat / 4
const patch = (extra = {}) => ({
  ...defaults(live.device), ...map.resetLive(), steps: 4, beats: 1, smooth: 0, gateFade: 0, ...extra,
})
const edit = (p, values) => Object.freeze({ ...p, ...values })
const select = (p, slot) => edit(p, map.selectPattern(p, slot))
const write = (p, lane, values) => edit(p, map.writeRows(p, lane, values))

// Four constant, distinguishable slices per beat, with an independent right input.
const markers = (offset = 0) => Float32Array.from({ length: beat }, (_, i) =>
  (offset + 1 + Math.floor(i / step)) / 32)
// Normalize -0 from muted negative samples for the marker comparison.
const read = output => [0, 1, 2, 3].map(i => output[i * step + 500] * 32 + 0)
function stream(p) {
  let at = 0, trace
  const kernel = engine.captureKernel(rate, map.roll, t => { trace = structuredClone(t) })
  const set = patch => kernel.command({ plan: map.livePlan(patch), tempo: 120 })
  set(p)
  return {
    set,
    play(from = 0, late = 0) {
      for (let i = 0; i < 16; i++)
        kernel.command({ at: at + i * step, step: from + i, seconds: step / rate })
      at += late
    },
    stop: () => kernel.command({ reset: true }),
    get trace() { return trace },
    pass(input = markers()) {
      const left = new Float32Array(input.length), right = new Float32Array(input.length)
      kernel.process(input, input.map(x => -.5 - x), left, right, at / rate)
      at += input.length
      return [left, right]
    },
  }
}

test('Hold keeps the whole take, Freeze only the chosen column, and live recording resumes intact', () => {
  const p = patch({ lock: 1 })
  const deck = stream(p)
  const a = markers(), b = markers(4), c = markers(8)
  assert.deepEqual(deck.pass(a)[0], a)
  assert.deepEqual(deck.pass(b)[0], a)
  const held = write(edit(p, { freeze: 3 }), 5, [8, 0, 8, 0])
  deck.set(held)
  assert.deepEqual(read(deck.pass(b)[0]), [3, 0, 3, 0])
  deck.set(edit(held, { freezeFx: 1 }))
  const [left, right] = deck.pass(b)
  assert.deepEqual(read(left), [3, 3, 3, 3])
  assert.deepEqual(read(right), [-19, -19, -19, -19])
  deck.set(p)
  assert.deepEqual(deck.pass(c.subarray(0, 1763))[0], a.slice(0, 1763))
  deck.set(edit(p, { lock: 0 }))
  assert.deepEqual(deck.pass(c.subarray(1763))[0], a.slice(1763))
  assert.deepEqual(deck.pass(b)[0], c)
  assert.deepEqual(deck.pass()[0], b)
})

test('Play discards monitored stutter history unless the take was explicitly held', () => {
  for (const lock of [0, 1]) {
    const p = write(patch({ lock, pitchVar: 100, tail: 0 }), 4, [1, 1, 1, 1])
    const deck = stream(p)
    const monitor = new Float32Array(beat).fill(.125)
    const fresh = new Float32Array(beat).fill(.375)
    deck.pass(monitor)
    deck.pass(monitor)
    deck.play()
    deck.pass(fresh)
    const [left, right] = deck.pass()
    const expected = lock ? monitor[0] : fresh[0]
    for (let i = 200; i < beat; i += 500) {
      assert.equal(left[i], expected)
      assert.equal(right[i], -.5 - expected)
    }
  }
})

// A new audio output starts the song where it was, which is rarely on the first step.
test('Riffle waits for a full pass when the song starts inside one', () => {
  for (const [mode, expected, next] of [
    [{}, [5, 6, 7, 8], [9, 10, 11, 12]],
    [{ lock: 1 }, [5, 6, 7, 8], [5, 6, 7, 8]],
    [{ freeze: 1 }, [5, 5, 5, 5], [5, 5, 5, 5]],
  ]) {
    const deck = stream(patch(mode))
    const half = markers().subarray(2 * step), first = markers(4), later = markers(8)
    deck.play(2)
    assert.deepEqual(deck.pass(half)[0], half)
    assert.deepEqual(deck.pass(first)[0], first)
    assert.equal(deck.trace.count, 0, 'still filling the first complete pass')
    assert.deepEqual(read(deck.pass(later)[0]), expected)
    assert.equal(deck.trace.count, 1)
    assert.deepEqual(read(deck.pass(later)[0]), next)
  }
})

test('a late first callback cannot freeze a missing attack on a short grid cell', () => {
  const slice = beat / 32
  for (const late of [slice, 1, 256, step / 2]) {
    const deck = stream(patch({ steps: 32, freeze: 1 }))
    deck.play(0, late)
    const partial = markers().subarray(late)
    const full = markers(4)
    assert.deepEqual(deck.pass(partial)[0], partial)
    const [left, right] = deck.pass(full)
    assert.deepEqual(left, full, 'first full pass stays dry')
    assert.deepEqual(right, full.map(x => -.5 - x))
    const held = deck.pass(markers(8))
    assert.ok(held[0].every(v => v === full[0]))
    assert.ok(held[1].every(v => v === -.5 - full[0]))
  }
})

test('Freeze FX pauses effect draws and resumes the same sequence when released', () => {
  const p = write(patch({ freeze: 2, auto0: 1, mode0: 6, auto9: 1, mode9: 6 }), 9, [8, 7, 6, 5])
  const deck = stream(p)
  deck.pass()
  assert.deepEqual(read(deck.pass(markers(4))[0]), [0, 2, 1.75, 1.5])
  assert.deepEqual(deck.trace.rows[0], [0, 1, 2, 3])
  const moving = deck.trace.rows[9]
  deck.set(edit(p, { freezeFx: 1 }))
  assert.deepEqual(read(deck.pass(markers(8))[0]), [2, 2, 2, 2])
  assert.deepEqual(deck.trace.rows[9], moving)
  deck.set(p)
  assert.deepEqual(read(deck.pass(markers(12))[0]), [.25, 0, 2, 1.75])
  assert.deepEqual(deck.trace.rows[9], [1, 0, 8, 7])
})

test('linked Auto mirrors the left decisions, split Auto respects each side’s rules', () => {
  const p = patch({
    auto0: 1, auto1: 1, auto2: 1, auto3: 1,
    mode0: 6, mode1: 7, mode2: 0, mode3: 0,
    rule0x0: 13, rule1x0: 11, rule2x1: 3, rule3x3: 3,
  })
  const deck = stream(p)
  deck.pass()
  assert.deepEqual(deck.pass().map(read), [[2, 0, 4, 1], [-18, 0, -20, -17]])
  assert.deepEqual(deck.trace.rows[0], deck.trace.rows[1])
  assert.deepEqual(deck.trace.rows[2], deck.trace.rows[3])
  const split = edit(p, state.setLink(p, false))
  deck.set(split)
  deck.pass()
  const rows = deck.trace.rows
  assert.equal(rows[0][0], 1)
  assert.equal(rows[1][0], 2)
  assert.equal(rows[2][1], 2)
  assert.equal(rows[3][3], 2)
  assert.notDeepEqual(rows[0], rows[1])
  deck.set(edit(split, state.setLink(split, true)))
  deck.pass()
  assert.deepEqual(deck.trace.rows[1], deck.trace.rows[0])
  assert.deepEqual(deck.trace.rows[3], deck.trace.rows[2])
})

test('automatic rows and random levels restart with the authored pattern on transport stop', () => {
  const p = write(patch({ auto0: 1, mode0: 6, ampVar: 70 }), 4, [1, 0, 1, 0])
  const deck = stream(p)
  deck.pass()
  const first = deck.pass()
  const order = deck.trace.rows[0]
  assert.deepEqual(order, [1, 2, 3, 0])
  deck.stop()
  deck.pass()
  const second = deck.pass()
  assert.deepEqual(deck.trace.rows[0], order)
  assert.ok(second.every((side, i) => side.every((x, j) => x === first[i][j])))
})

test('rolling an unrelated lane cannot switch a slice frozen from an automatic draw', () => {
  const p = patch({ auto0: 1, mode0: 6 })
  const deck = stream(p)
  deck.pass()
  deck.pass()
  const held = edit(p, { freeze: 1, lane: 5 })
  deck.set(held)
  const take = deck.pass()[0]
  assert.deepEqual(read(take), [2, 2, 2, 2])
  // Even reversing a fully open gate advances the manual dice seed.
  const edited = edit(held, map.rollEdit(held, 5, 0))
  assert.notEqual(edited.seed, p.seed)
  deck.set(edited)
  assert.deepEqual(read(deck.pass()[0]), read(take))
})

test('a manual move on the active Auto lane can restore its written order mid-pass', () => {
  const p = patch({ auto0: 1, mode0: 6, lane: 1, link: 1 })
  const deck = stream(p)
  deck.pass()
  deck.pass(markers().subarray(0, step))
  const lane = map.laneIndex(p, p.lane)
  assert.deepEqual(deck.trace.rows[lane], [1, 2, 3, 0])
  const down = edit(p, map.rollEdit(p, lane, 7, deck.trace.rows[lane]))
  assert.deepEqual(map.rowsFor(down, lane), [0, 1, 2, 3])
  deck.set(down)
  const [left, right] = deck.pass(markers().subarray(step))
  assert.deepEqual(deck.trace.rows[lane], [0, 1, 2, 3])
  assert.equal(left[0], 2 / 32)
  assert.equal(right[0], -18 / 32)
})

test('selecting and auditioning patterns mid-pass keeps the recording and the working edit', () => {
  const one = patch()
  const two = write(edit(select(one, 2), { steps: 4, beats: 1, smooth: 0 }), 0, [3, 2, 1, 0])
  const deck = stream(one)
  const a = markers(), b = markers(4)
  assert.deepEqual(deck.pass(a.subarray(0, 1901))[0], a.slice(0, 1901))
  deck.set(two)
  assert.deepEqual(deck.pass(a.subarray(1901))[0], a.slice(1901))
  const first = deck.pass(b.subarray(0, 2000))[0]
  assert.equal(deck.trace.pattern, 2)
  assert.deepEqual([first[0], first[1000]], [a[3000], a[2000]])
  deck.set(edit(two, { recall: 1 }))
  assert.deepEqual(deck.pass(b.subarray(2000))[0], a.slice(2000))
  assert.equal(deck.trace.pattern, 1)
  const saved = JSON.parse(JSON.stringify(two))
  deck.set(saved)
  assert.deepEqual(read(deck.pass()[0]), [8, 7, 6, 5])
  assert.equal(deck.trace.pattern, 2)
  assert.deepEqual(map.rowsFor(select(select(saved, 1), 2), 0), [3, 2, 1, 0])
})

test('hidden rules and edits survive short grids, reload and all ten pattern memories', () => {
  let p = patch({ steps: 32, rows4: 32, rule4x0: 0x7fffffff, rule4x31: 0xfffffffe, lock: 1 })
  p = write(p, 4, Array(32).fill(30))
  const short = edit(p, { rows4: 3, steps: 3 })
  assert.equal(map.masks(short, 4)[0] & 7, 6)
  p = edit(short, map.rollEdit(short, 4, 4))
  assert.equal(map.rowsFor(p, 4)[0], 0)
  for (let i = 2; i <= 10; i++) {
    p = select(p, i)
    assert.equal(p.lock, 1)
    p = edit(p, { steps: i + 8, pitchMin: -i, auto6: i % 2 })
  }
  p = JSON.parse(JSON.stringify(p))
  for (let i = 2; i <= 10; i++) {
    p = select(p, i)
    assert.deepEqual([p.steps, p.pitchMin, p.auto6], [i + 8, -i, i % 2])
  }
  p = edit(select(p, 1), { steps: 32, rows4: 32 })
  assert.equal(map.rowsFor(p, 4)[31], 30)
  assert.equal(map.masks(p, 4)[0], 0x7fffffff)
  for (let mode = 0; mode < 9; mode++) {
    const row = map.rowsFor(edit(p, map.rollEdit(p, 4, mode)), 4)
    assert.equal(row[0], 31)
    assert.equal(row[31], 0)
  }
})

test('the window of each Riffle shows what its own device plays', t => {
  const scripts = [], node = () => ({ connect() {}, disconnect() {} })
  const ctx = { sampleRate: rate, createGain: node, createScriptProcessor: () => scripts[scripts.push(node()) - 1] }
  // The second one started last. It has more steps, and its own sound does not come in yet.
  const patches = [patch({ steps: 4 }), patch({ steps: 8 })]
  const units = patches.map(() => live.device.create(ctx, node()))
  const play = (i, block) => {
    units[i].stream(ctx, patches[i])
    units[i].update(patches[i], 110, 120)
    const buffer = { length: 512, getChannelData: () => new Float32Array(512) }
    scripts[i].onaudioprocess({ inputBuffer: buffer, outputBuffer: buffer, playbackTime: block * 512 / rate })
  }
  const steps = () => patches.map(p => live.readTrace(p)?.rows[0].length)
  play(0, 1)
  assert.deepEqual(steps(), [4, undefined])
  play(1, 1)
  assert.deepEqual(steps(), [4, 8])
  // An edit gives the device another patch.
  patches[0] = { ...patches[0] }
  play(0, 2)
  assert.deepEqual(steps(), [4, 8])
  units[1].close()
  assert.deepEqual(steps(), [4, undefined])
  units[0].close()
  assert.deepEqual(steps(), [undefined, undefined])
})

test('changing only a recalled bank updates the playing grid on the mounted processor', t => {
  let node
  const ctx = {
    sampleRate: rate,
    createGain: () => ({ connect() {}, disconnect() {} }),
    createScriptProcessor() { node = this.createGain(); return node },
  }
  const unit = live.device.create(ctx, ctx.createGain())
  t.after(() => unit.close())
  const loaded = steps => edit(select(patch({ steps }), 2), { recall: 1 })
  for (const [i, steps] of [4, 8].entries()) {
    const p = loaded(steps)
    unit.stream(ctx, p)
    unit.update(p, 110, 120)
    const buffer = { length: 512, getChannelData: () => new Float32Array(512) }
    node.onaudioprocess({ inputBuffer: buffer, outputBuffer: buffer, playbackTime: ((i + 1) * 512) / rate })
    assert.equal(live.readTrace(p).rows[0].length, map.livePlan(p).steps)
  }
})
