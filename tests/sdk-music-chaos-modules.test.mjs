// Module studies. Measure the described behavior on WaterfallMusic's own
// controls and generated signals. No host installation or reference audio.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { random, rounds, seed } from './music-chaos.mjs'
import { defaults, modules, rate, rms } from './music-dsp.mjs'
import { Device, Sound } from './transport/sound-desk.mjs'

const { ripple, watershed, cascade, bend, confluence, gyre } = await modules({
  gyre: 'constellation/gyre',
  ripple: 'constellation/ripplewell',
  watershed: 'constellation/watershed',
  cascade: 'constellation/cascade8',
  bend: 'constellation/bendbank',
  confluence: 'constellation/confluence',
})

// Use the actual synthesis and the same instance across the edits. Capture
// each strike before mixing, so a stale buffer cannot hide behind a tail.
function strikes(t, device) {
  const ctx = new Device()
  ctx.createBuffer = (numberOfChannels, length, sampleRate) => new Sound({ numberOfChannels, length, sampleRate })
  const voice = device.create(ctx, ctx.destination)
  t.after(() => voice.close())
  return (patch, step = 0) => {
    const count = ctx.players.length
    voice.pulse(Object.freeze({ ...defaults(device), ...patch }), { step, time: 0, seconds: 0.1, root: 250 })
    assert.equal(ctx.players.length, count + 1)
    const { sides } = ctx.players.at(-1).buffer
    for (const channel of sides) assert.ok(channel.every(x => Math.abs(x) <= 1), device.title)
    return sides
  }
}

// Project just the three frequencies needed, over 25 complete cycles.
function amplitude(samples, hz) {
  let x = 0, y = 0
  for (const [i, s] of samples.entries()) {
    const phase = 2 * Math.PI * i * hz / rate
    x += s * Math.cos(phase)
    y += s * Math.sin(phase)
  }
  return 2 * Math.hypot(x, y) / samples.length
}

test('Ripple Well separates real, absolute and density projections and keeps B available for FM', t => {
  // Entanglement. Rectifying a frozen sine doubles its fundamental and
  // retains higher partials. Squaring it leaves only the octave after DC removal.
  const play = strikes(t, ripple.device)
  const patch = {
    ...ripple.seed('a', 'sine'), aspeed: 0, mix: 0, pulse: 1, span: 100,
    note0: 2, attack: 50, fm: 0, peaks: 0, steps: 0,
  }
  const [[real], [absolute], [density]] = [0, 1, 2].map(aview => play({ ...patch, aview }))
  const base = amplitude(real, 250)
  assert.ok(base > 0.08 && amplitude(real, 500) < base / 100, 'real projection lost its fundamental')
  for (const signal of [absolute, density]) {
    const octave = amplitude(signal, 500)
    assert.ok(octave > 0.06 && amplitude(signal, 250) < octave / 100, 'expected a dominant octave')
  }
  assert.ok(amplitude(absolute, 1000) > 0.008, 'lost fourth harmonic after rectification')
  assert.ok(amplitude(density, 1000) < 0.002, 'unexpected fourth harmonic after squaring')

  const changed = { ...patch, bfield: 4, bdepth: 100, bspeed: 100, interval: -12 }
  assert.deepEqual(play(changed)[0], real)
  const modulated = play({ ...changed, fm: 100 })[0]
  assert.ok(rms(modulated.map((v, i) => v - real[i])) > 0.02)
  // With B alone, changing FM or A cannot alter the sound.
  assert.deepEqual(play({ ...changed, mix: 100, fm: 100, aspeed: 100 }), play({ ...changed, mix: 100 }))
})

test('Watershed takes FM from either side of the source envelope, independently for A and C', t => {
  // TERRA. Silence both modulators in the mix and listen only to B.
  const play = strikes(t, watershed.device)
  const carrier = { Alevel: 0, Clevel: 0, Blevel: 100, ring: 0, fromA: 0, fromC: 0, echo: 0, stack: 1 }
  for (const bank of ['A', 'C']) {
    for (const fm of [0, 1]) {
      const note = (tap, attack) => play({
        ...carrier, fm, tap, [`from${bank}`]: fm ? -100 : 100, [`${bank}attack`]: attack,
      })[0]
      const label = bank + (fm ? ' exponential' : ' linear')
      assert.deepEqual(note(0, 1), note(0, 90), `${label} pickup before ADSR`)
      const fast = note(1, 1), slow = note(1, 90)
      assert.ok(rms(fast.map((v, i) => v - slow[i])) > 0.01, `${label} pickup after ADSR`)
    }
  }
})

test('Watershed sums eight signed sends before clipping, then follows the clock on repeated notes', t => {
  const play = strikes(t, watershed.device)
  const patch = {
    Alevel: 0, Clevel: 0, Blevel: 90, Bpan: 50, stack: 3, spread: 40,
    stride: 1, hit1: 2, pitch1: 0, echo: 0,
  }
  // All four step lanes start at +100%. Saturating each positive send
  // immediately would leave the carrier silent after the opposing sends.
  const matrix = { ...patch }
  for (const row of [1, 2, 3, 4]) {
    const id = `mod${row}`
    matrix[`${id}source`] = 0
    matrix[`${id}period`] = 6
    matrix[`${id}to1`] = 5 // B level
    matrix[`${id}to2`] = 8 // B pan
    const depth = row < 3 ? 100 : -100
    matrix[`${id}depth1`] = depth
    matrix[`${id}depth2`] = depth
  }
  const dry = play(patch)
  assert.ok(rms(dry[1]) > 0.01)
  assert.deepEqual(play(matrix), dry)
  // A one-step change swaps the active pan end without changing pitch,
  // gate, accent or any dial. The cached strike must honor the new phase.
  Object.assign(matrix, {
    Bpan: 0, mod4depth2: 0, mod1period: 3, mod1step1: -100, mod1depth1: 0, mod3depth1: 0,
  })
  const right = play(matrix, 0), left = play(matrix, 1)
  const early = x => rms(x, 0, rate / 20)
  assert.ok(early(right[1]) > 0.01 && early(right[0]) < 1e-8)
  assert.ok(early(left[0]) > 0.01 && early(left[1]) < 1e-8)
  assert.deepEqual(play(matrix, 64), right)
})

test('Cascade Eight rotates snapped curves without redrawing, then scales them at a fractional attack', () => {
  // Multi Shaper. Eight points snapped to eighths force one point per cell.
  // Capture all eight curves at the four outlets before any rotation.
  const next = random('cascade8')
  const mod = cascade.device.modulate
  for (let round = 0; round < rounds; round++) {
    const patch = { ...defaults(cascade.device), manual: 1, snap: 1, points: 8, bend: 100, smooth: 100 }
    const label = `seed ${seed}, round ${round}`
    const lanes = Array.from({ length: 8 }, (_, i) => i)
    for (const i of lanes) patch[`roll${i}`] = Math.floor(next() * 65536)
    const read = (values, lane) => lanes.map(cell =>
      mod({ ...values, rotate: lane < 4 ? 0 : 4, scan: cell * 125 }, 0, lane % 4),
    )
    const originals = lanes.map(lane => read(patch, lane))
    for (const [lane, curve] of originals.entries()) {
      assert.equal(Math.min(...curve), 0, label)
      assert.equal(Math.max(...curve), 1, label)
      const key = `roll${lane}`
      const rerolled = { ...patch, [key]: (patch[key] + 1) % 65536 }
      assert.notDeepEqual(read(rerolled, lane), curve, `${label}, seed ignored on lane ${lane}`)
    }
    // Pin one known height in each lane. Rotation and bank selection
    // must still work if all the other points happen to look alike.
    const pinned = { ...patch, scan: 0 }
    for (const lane of lanes) pinned[`point${lane}_0`] = 10 * (lane + 1)
    for (const rotate of lanes) {
      for (let outlet = 0; outlet < 4; outlet++) {
        const cell = Math.floor(next() * 8)
        const index = (rotate + outlet) % 8
        const a = originals[index][cell], b = originals[(index + 4) % 8][cell]
        const context = `${label}, rotation ${rotate}, outlet ${outlet}, step ${cell}`
        for (const mix of [0, 100]) {
          const lane = mix ? (index + 4) % 8 : index
          const actual = mod({ ...pinned, rotate, mix }, 0, outlet)
          assert.ok(Math.abs(actual - (lane + 1) / 10) < 1e-12, `${context}, pinned lane ${lane}`)
        }
        const manual = { ...patch, rotate, scan: cell * 125 }
        assert.equal(mod(manual, 123.5, outlet), a, context)
        assert.ok(Math.abs(mod({ ...manual, mix: 100 }, 0, outlet) - b) < 1e-12, context)
        const midi = {
          ...manual, manual: 0, cycle: 1, mix: 50, amount: -100, noteSource: 1, velocityDepth: 100,
        }
        const at = 8.375
        for (const velocity of [1, 127]) {
          const value = mod(midi, at + cell / 8, outlet, undefined, 0, { note: 64, at, velocity })
          const expected = 0.5 - ((a + b) / 2 - 0.5) * velocity / 127
          assert.ok(Math.abs(value - expected) < 1e-12, `${context}, velocity ${velocity}`)
        }
      }
    }
  }
})

test('Bendbank traverses copied curves in opposite directions even with inverted destination ranges', () => {
  // Kurver. A single asymmetric peak distinguishes a reversed cursor
  // from merely inverting the output of one curve.
  const mod = bend.device.modulate
  const next = random('bendbank')
  for (let round = 0; round < rounds; round++) {
    const points = [0, 0, 100, 0, 0, 0, 0, 0, 0]
    const bends = Array.from({ length: 8 }, () => next() < 0.5 ? -100 : 100)
    const patch = {
      ...defaults(bend.device), ...bend.curveData('a', points, bends), ...bend.curveData('b', points, bends),
      travel: 0, alow: 90, ahigh: 10, blow: 20, bhigh: 80,
    }
    // Opposite bends must land on opposite sides of a straight rising segment.
    const rise = value => mod({ ...patch, sweep: 20, bbend1: value }, 0, 1)
    assert.ok(rise(-100) < rise(0) && rise(0) < rise(100))
    for (let sweep = 0; sweep <= 100; sweep++) {
      const a = mod({ ...patch, sweep }, 0, 0)
      const b = mod({ ...patch, sweep: 100 - sweep }, 0, 1)
      const context = `seed ${seed}, round ${round}, sweep ${sweep}`
      assert.ok(a >= 0.1 && a <= 0.9 && b >= 0.2 && b <= 0.8, context)
      assert.ok(Math.abs((0.9 - a) / 0.8 - (b - 0.2) / 0.6) < 1e-12, context)
      assert.equal(a === 0.1, sweep === 75, context)
    }
  }
})

test('Confluence preserves the learned slices when switching from points to clouds and paths', () => {
  // Coalescence. A path can jump or glide around a loop. At zero radius
  // each corner must play exactly the slice selected there in Point mode.
  const { device, position, trainMap } = confluence
  const patch = { ...defaults(device), speed: 3, radius: 0, A: 0, B: 7, C: 47, D: 40, leg: 12 }
  const trained = { ...patch, ...trainMap(patch, 'restart').patch }
  const continued = { ...trained, ...trainMap(trained, 'continue').patch }
  assert.ok(continued.passes > trained.passes)
  assert.deepEqual(trainMap(continued, 'restart').patch, trainMap(patch, 'restart').patch)
  const ids = new Set()
  for (const map of [0, 1]) {
    const pick = (mode, pulse, edits = {}) =>
      position({ ...continued, map, mode, ...edits }, pulse * 8)
    const layout = pick(0, 0).layout.map(s => s.id)
    assert.equal(new Set(layout).size, 48)
    ids.add(layout.join())
    for (let corner = 0; corner <= 4; corner++) {
      const point = pick(0, 0, { edit: corner % 4, radius: 4 })
      assert.equal(point.cell, [0, 7, 47, 40][corner % 4])
      assert.equal(pick(2, corner * patch.leg).slice.id, point.slice.id)
      assert.equal(pick(3, corner).slice.id, point.slice.id)
    }
    assert.deepEqual(pick(2, 6).center, { x: 3.5, y: 0 })
    const seen = new Set()
    for (let pulse = 0; pulse < 32; pulse++) {
      const { cell } = pick(1, pulse, { radius: 4 })
      assert.ok((cell % 8) ** 2 + Math.floor(cell / 8) ** 2 <= 16)
      seen.add(cell)
    }
    assert.ok(seen.size > 1)
  }
  assert.equal(ids.size, 2, 'timbre and envelope training produced the same map')
})

test(`Gyre keeps three oscillators in phase through speed edits and holds the sampled extrema · seed ${seed}`, () => {
  // Orbit uses three sine sources. Compare the two extrema with the individual
  // signals, and compare held outputs with the free ones at the sampling edge.
  const draw = random('gyre')
  const patch = { ...defaults(gyre.device), shape3: 0, bias: 0, jitter: 0, x: 50 }
  const signal = (path, time, shape = 0, depth = 100) =>
    gyre.signal({ ...patch, path0: path, shape0: shape, depth0: depth }, time, 0)
  for (let i = 0; i < rounds * 32; i++) {
    const time = i + draw()
    const paths = [0, 1, 2]
    const before = paths.map(path => signal(path, time))
    // Read phase before the edit. Advance from there using the requested
    // half or double speed, independently of Gyre's new stored correction.
    const turns = paths.map(path => patch[`phase${path}`] / 360 + patch[`anchor${path}`] / 1e6 +
      time * 2 ** ((patch.y - 50) / 50) / patch[`cycle${path}`])
    const change = { y: i % 2 ? 0 : 100, [`cycle${i % 3}`]: 2 + Math.floor(draw() * 63) }
    Object.assign(patch, gyre.move(patch, time, change))
    for (const [key, value] of Object.entries(change)) assert.equal(patch[key], value)
    const after = paths.map(path => signal(path, time))
    // Gyre saves phase to one millionth of a turn.
    for (const path of paths) {
      assert.ok(Math.abs(after[path] - before[path]) < 2e-6, `phase jump at ${time}`)
      const dt = 0.375
      const phase = turns[path] + dt * (change.y === 0 ? 0.5 : 2) / patch[`cycle${path}`]
      const expected = 0.5 + Math.sin(2 * Math.PI * phase) * patch[`radius${path}`] / 200
      assert.ok(Math.abs(signal(path, time + dt) - expected) < 2e-6, `path ${path} at ${time + dt}`)
    }
    assert.equal(signal(4, time), Math.min(...after))
    assert.equal(signal(5, time), Math.max(...after))
    const edge = Math.floor(time / patch.interval) * patch.interval
    for (const path of [4, 5]) {
      const held = signal(path, time, 1)
      assert.equal(held, signal(path, edge))
      assert.ok(Math.abs(held + signal(path, time, 1, -100) - 1) < 1e-12)
      assert.equal(signal(path, time, 3), Number(held >= 0.5))
    }
  }
})
