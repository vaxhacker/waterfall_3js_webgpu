// The four grain devices, Drift Bank, Cirrus Bay, Still Room and Frost Mill,
// against the originals they are modelled on. Songs made before the change must
// keep their sound to the last bit. New devices must be in tune and on the beat,
// move through their scenes and play on across the loop without a click.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { deviceBank, sdkAlias } from './midi/workstation.mjs'

// The host's own way of rendering a device that plays on, and the pieces that
// the four devices share.
const { outputFiles } = await build({
  stdin: {
    contents: [
      "export { renderOn } from '@waterfallmusic/sdk/devices/audio'",
      "export { patchFor, startFor } from '@waterfallmusic/sdk/devices/bank'",
      "export { between, journey, travelTime } from '@waterfallmusic/sdk/devices/driftbank'",
      "export { soundRun } from '@waterfallmusic/sdk/devices/types'",
    ].join('\n'),
    resolveDir: resolve('examples/mixer'),
  },
  alias: sdkAlias,
  bundle: true, write: false, platform: 'node', format: 'esm',
})
const { renderOn, patchFor, startFor, between, journey, travelTime, soundRun } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
const ids = ['driftbank', 'cirrusbay', 'stillroom', 'frostmill']
const grains = ids.map(id => deviceBank.get(id))
const device = id => deviceBank.get(id)

// One bar of 16 sixteenths at 120 BPM lasts 2 s. 12 kHz keeps the tests quick,
// the measurements of time and clicks use the 48 kHz of the app.
const low = 12000, high = 48000
// Instruments read one of sixteen pads. This one holds two tones for 2 s.
const pad = Float32Array.from({ length: 2 * low }, (_, i) => 0.4 * Math.sin(i * 0.137) + 0.2 * Math.sin(i * 0.31))
const sources = Array.from({ length: 16 }, (_, i) => ({ id: 'pad-' + (i + 1), rate: low, left: pad, right: pad }))
// Effects hear four struck tones a bar.
const struck = (rate, n) => Float32Array.from({ length: n }, (_, i) => {
  const beat = rate / 2, t = i % beat
  return 0.5 * Math.exp((-6 * t) / rate) * Math.min(1, t / 40) * Math.sin((i * 2 * Math.PI * [220, 277, 330, 440][Math.floor(i / beat) % 4]) / rate)
})
/** Renders so many bars from silence, as the host does for a restart. */
function play(d, patch, { rate = low, bars = 1, notes = [], tempo = 120, input } = {}) {
  const length = 16 * bars, n = Math.round((length * 15 * rate) / tempo)
  const signal = () => input ? Float32Array.from({ length: n }, (_, i) => input(i)) : d.kind === 'effect' ? struck(rate, n) : new Float32Array(n)
  const frame = { rate, tempo, length, bars, notes, controls: [], channel: 1, root: 440, sources, left: signal(), right: signal() }
  d.render(patch, frame)
  return frame
}
/** Renders the first pass and the one that repeats, joined as the host does. At
 * some tempos the first is a frame shorter. */
function playOn(d, patch, { rate = low, input, notes = [], tempo = 120 } = {}) {
  const bars = d.cycle(patch), frames = (240 * rate * bars) / tempo
  const signal = n => input ? Float32Array.from({ length: n }, (_, i) => input(i)) : d.kind === 'effect' ? struck(rate, n) : new Float32Array(n)
  const [early, later] = [Math.round(frames), Math.ceil(frames)]
  const frame = { rate, tempo, length: 16 * bars, bars, notes, controls: [], channel: 1, root: 440, sources, left: signal(later), right: signal(later) }
  const first = { left: signal(early), right: signal(early) }
  renderOn(d, patch, frame, first, d.carries(patch))
  return { first, frame }
}
const hash = ({ left, right }) => createHash('sha256')
  .update(new Uint8Array(left.buffer)).update(new Uint8Array(right.buffer)).digest('hex').slice(0, 16)
const peak = x => x.reduce((most, v) => Math.max(most, Math.abs(v)), 0)
const level = x => 10 * Math.log10(x.reduce((sum, v) => sum + v * v, 0) / x.length)
/** The largest step from one sample to the next. */
const step = x => x.reduce((most, v, i) => (i ? Math.max(most, Math.abs(v - x[i - 1])) : 0), 0)
/** The largest bend, the change of the step. A click stands out more here. */
const bend = (x, from = 2) => {
  let most = 0
  for (let i = from; i < x.length; i++) most = Math.max(most, Math.abs(x[i] - 2 * x[i - 1] + x[i - 2]))
  return most
}

// Settings as older versions saved them, without any newer key, and the hash of
// what the code before this change made of them.
const chord = [{ at: 0, length: 6, note: 60, velocity: 100 }, { at: 5, length: 9, note: 52, velocity: 80 }]
const songs = {
  driftbank: [
    [{}, '85fb439538a87579'],
    [{ trigger: 0, count: 5, density1: 90, mix: 60, sweep: 2 }, 'f0f72a708c10adc5'],
  ],
  cirrusbay: [
    [{}, '2e3f6e8efd7d4625'],
    [{ source: 19, route: 1, gate: 2, density: 300, echo: 50, tide: 80 }, '5893ce0095c38240'],
  ],
  stillroom: [
    [{}, 'b65d9d7b8ac27897'],
    [{ snap1: 1, snap2: 1, reverse2: 1, feedback1: 60, freeze: 1, latch: 9, keyPitch: 1, split: 45 }, '23f8061c5b012ba9'],
  ],
  frostmill: [
    [{}, '66e59c76fe490df7'],
    [{ count: 8, sweep: 28, orbit: 70, focus: 59, recycleA: 60, keys: 1 }, '02204a1b65304593'],
  ],
}
for (const id of ids)
  test(device(id).title + ' in an older song sounds as before', () => {
    const d = device(id)
    for (const [saved, before] of songs[id]) {
      const patch = patchFor(d, saved)
      assert.equal(hash(play(d, patch, { notes: chord })), before, JSON.stringify(saved))
      assert.equal(d.carries(patch), 0)
      assert.equal(d.cycle(patch), 1)
    }
  })

test('an older song can leave every newer dial out', () => {
  // As many dials as each device had in 1.28. The song reader asks for those.
  const before = { driftbank: 109, cirrusbay: 76, stillroom: 140, frostmill: 78 }
  for (const d of grains) assert.equal(d.dials.filter(dial => !dial.added).length, before[d.id], d.id)
})

test('a new grain device starts on its first program, and every program is in range', () => {
  for (const d of grains) {
    assert.deepEqual(startFor(d), patchFor(d, d.presets[0].patch), d.id)
    for (const { name, patch } of d.presets)
      for (const [key, value] of Object.entries(patch)) {
        const dial = d.dials.find(x => x.key === key)
        assert.ok(dial, `${d.id} ${name} ${key}`)
        const steps = (value - dial.min) / dial.step
        assert.ok(value >= dial.min && value <= dial.max && Math.abs(steps - Math.round(steps)) < 1e-6, `${d.id} ${name} ${key} ${value}`)
      }
    // Picking any program gives the new engine.
    for (const { name, patch } of d.presets) assert.ok(patch.travel === 1 && patch[soundRun.key] > 0, `${d.id} ${name}`)
  }
})

test('the sounds that were recorded 8.85 semitones flat play C at note 60', () => {
  // The best period of 8 cycles, searched a semitone around the expected note.
  const pitch = (x, rate, expected) => {
    const cycles = 8, middle = (cycles * rate) / (440 * 2 ** ((expected - 69) / 12))
    let best = -Infinity, at = 0
    for (let lag = Math.floor(middle * 0.94); lag <= middle * 1.06; lag++) {
      let ab = 0, aa = 0, bb = 0
      for (let i = 0; i < 12000; i++) {
        const a = x[24000 + i], b = x[24000 + i + lag]
        ab += a * b
        aa += a * a
        bb += b * b
      }
      const alike = ab / Math.sqrt(aa * bb)
      if (alike > best) [best, at] = [alike, lag]
    }
    return 69 + 12 * Math.log2((cycles * rate) / at / 440)
  }
  const plain = {
    driftbank: d => ({ source: d.dials.find(x => x.key === 'source').choices.indexOf('Rain veil'), hold: 1, scene: 1, start1: 30, size1: 420, transpose1: 0, shift1: 0, jitter1: 0, trigger: 0, spray: 0, mix: 0, width: 0 }),
    cirrusbay: () => ({ source: 19, route: 2, focus: 1, startA: 30, sizeA: 300, pitchA: 0, dustA: 0, gate: 2, scatter: 0, echo: 0, width: 0 }),
  }
  for (const [id, settings] of Object.entries(plain)) {
    const d = device(id), at = intune => play(d, patchFor(d, { ...settings(d), intune }), { rate: high })
    const before = pitch(at(0).left, high, 51.15), after = pitch(at(1).left, high, 60)
    assert.ok(Math.abs(before - 51.15) < 0.3, `${id} as recorded ${before}`)
    assert.ok(Math.abs(after - 60) < 0.3, `${id} in tune ${after}`)
  }
})

test('Travel moves the number of the scene on the glide of the original', () => {
  // One pole tuned to the key 48 - 128 × glide: 49 ms at 50 %, 2 s at 100 %.
  assert.ok(Math.abs(travelTime(50) - 0.049) < 0.001, String(travelTime(50)))
  assert.ok(Math.abs(travelTime(100) - 1.97) < 0.05, String(travelTime(100)))
  // From the first scene to the third at 50 %, with sixteenths of 125 ms.
  const place = journey([{ at: 0, scene: 0, glide: 50 }, { at: 4, scene: 2, glide: 50 }], 0.125)
  assert.equal(place(3.9), 0)
  assert.ok(Math.abs(place(4 + travelTime(50) / 0.125) - 2 * (1 - Math.exp(-1))) < 1e-6)
  // On the way it passes the second scene, whatever that holds.
  assert.equal(between([{ size: 10 }, { size: 90 }, { size: 20 }], 1).size, 90)
  assert.equal(between([{ size: 10 }, { size: 90 }, { size: 20 }], 1.5).size, 55)
})

// When a click comes back, in sixteenths.
function comesBack(d, patch, at, tempo) {
  const sixteenth = (15 * high) / tempo, from = Math.round(at * sixteenth)
  const { left } = play(d, patchFor(d, patch), { rate: high, bars: 4, tempo, input: i => (i >= from && i < from + 48 ? 0.9 : 0) })
  let most = 0, found = 0
  for (let i = from + 200; i < left.length; i++) if (Math.abs(left[i]) > most) [most, found] = [Math.abs(left[i]), i]
  assert.ok(most > 0.05, 'the click is heard')
  return (found - from) / sixteenth
}
// One scene, wet alone, without anything that moves the read point.
const room = { mix: 100, mode: 2, scene: 1, filter: 0, echo: 0, position1: 50, size1: 20, smear1: 8, jitter1: 0, transpose1: 0, shift1: 0, feedback1: 0, scatter: 0, pan: 0 }
const mill = { hold: 1, positionA: 50, grainA: 20, windowA: 20, shiftA: 0, recycleA: 0, waver: 0, scatter: 0, sweep: 0, width: 0, filter: 0, echo: 0 }

test('Still Room comes back on the beat', () => {
  const d = device('stillroom'), near = (value, wanted) => assert.ok(Math.abs(value - wanted) < 0.02, `${value} for ${wanted}`)
  // The case of the report: 2 s of memory at 123 BPM. Step stays as it was.
  near(comesBack(d, { ...room, history: 2, snap1: 1 }, 40, 123), 8.48)
  near(comesBack(d, { ...room, history: 2, snap1: 2 }, 40, 123), 8)
  // Delay: half of four seconds is 16 sixteenths at 120 BPM and 16.4 at 123.
  near(comesBack(d, { ...room, read: 1, window1: 20 }, 12, 120), 16)
  near(comesBack(d, { ...room, read: 1, window1: 20 }, 12, 123), 16.4)
  near(comesBack(d, { ...room, read: 1, window1: 20, snap1: 2 }, 12, 123), 16)
  // Uneven grains stay on the beat too.
  near(comesBack(d, { ...room, read: 1, window1: 20, snap1: 2, spread1: 20 }, 12, 123), 16)
})

test('Frost Mill reaches further back and comes back on the beat', () => {
  const d = device('frostmill'), near = (value, wanted) => assert.ok(Math.abs(value - wanted) < 0.02, `${value} for ${wanted}`)
  near(comesBack(d, { ...mill, read: 1, memory: 32 }, 4, 120), 16)
  near(comesBack(d, { ...mill, read: 1, memory: 32, positionA: 47 }, 4, 123), 15.04)
  near(comesBack(d, { ...mill, read: 1, memory: 32, positionA: 47, snap: 1 }, 4, 123), 15)
})

test('a grain lasts its share of a quarter of the delay', () => {
  // One grain at a time over a steady level: it falls silent between two of them,
  // so the gaps lie as far apart as a grain is long. 40 % of 2 s / 4 is 200 ms.
  const gaps = (id, patch) => {
    const d = device(id), { left } = play(d, patchFor(d, patch), { rate: high, bars: 4, input: () => 0.5 })
    const found = []
    for (let i = 5 * high; i < 7 * high; i++) if (left[i] < 1e-4 && left[i - 1] >= 1e-4) found.push(i)
    return (found.at(-1) - found[0]) / (found.length - 1) / high
  }
  assert.ok(Math.abs(gaps('stillroom', { ...room, read: 1, window1: 40, smear1: 1 }) - 0.2) < 0.002)
  assert.ok(Math.abs(gaps('frostmill', { ...mill, read: 1, memory: 32, windowA: 40, density: 1 }) - 0.2) < 0.002)
})

test('Smear spreads the grains and keeps the level', () => {
  // Between grains of one length the output repeats. Smear breaks that up.
  for (const [id, one, key] of [['stillroom', { ...room, read: 1, window1: 40, smear1: 1 }, 'spread1'], ['frostmill', { ...mill, read: 1, memory: 32, windowA: 40, density: 1 }, 'smearA']]) {
    const d = device(id), at = amount => play(d, patchFor(d, { ...one, [key]: amount }), { bars: 4, input: i => 0.3 * Math.sin(i * 0.2) }).left.subarray(5 * low)
    // One grain has gaps, five have none, so the even one is the quieter.
    assert.ok(level(at(20)) > level(at(0)), id)
    assert.ok(level(at(20)) < level(at(0)) + 6, id)
    assert.notDeepEqual(at(20), at(50))
  }
  for (const [id, keys] of [['driftbank', '12345678'], ['cirrusbay', 'ABCDEFGH']]) {
    const d = device(id), amount = v => Object.fromEntries([...keys].map(k => ['smear' + k, v]))
    const at = v => play(d, { ...startFor(d), ...amount(v) }, { bars: 2 }).left
    assert.ok(Math.abs(level(at(13)) - level(at(0))) < 1.5, id)
    assert.notDeepEqual(at(13), at(0))
  }
})

test('First key moves the scene keys of a new Still Room and not its pitch', () => {
  const d = device('stillroom'), notes = [{ at: 0, length: 16, note: 60, velocity: 100 }]
  const at = (patch, split) => hash(play(d, { ...patch, keyPitch: 1, split }, { notes }))
  assert.equal(at(startFor(d), 48), at(startFor(d), 36))
  assert.notEqual(at(patchFor(d, {}), 48), at(patchFor(d, {}), 36))
})

test('a held key freezes Frost Mill', () => {
  // Nothing of the loud second half gets into the memory while the key is held.
  const d = device('frostmill'), patch = patchFor(d, { ...mill, keys: 3 })
  const heard = notes => peak(play(d, patch, { notes, input: i => (i < low ? 0 : 0.5) }).left)
  assert.equal(heard([{ at: 7, length: 9, note: 60, velocity: 100 }]), 0)
  assert.ok(heard([]) > 0.1)
})

test('full feedback stays within full scale', () => {
  for (const [id, patch] of [
    ['stillroom', { ...startFor(device('stillroom')), ...Object.fromEntries([...'12345678'].map(k => ['feedback' + k, 100])), echo: 100, lowReturn: 100, highReturn: 100 }],
    ['frostmill', { ...startFor(device('frostmill')), ...Object.fromEntries([...'ABCDEFGH'].map(k => ['recycle' + k, 100])), echo: 100, bassTail: 100, airTail: 100 }],
    ['driftbank', { ...startFor(device('driftbank')), mix: 100, lowReturn: 100, highReturn: 100, resonance: 100, swell: 50 }],
    ['cirrusbay', { ...startFor(device('cirrusbay')), echo: 100, lowReturn: 100, highReturn: 100, resonance: 100, swell: 50 }],
  ]) {
    const { left, right } = play(device(id), patch, { bars: 8 })
    for (const x of [left, right]) assert.ok(x.every(Number.isFinite) && peak(x) <= 1, id)
  }
})

for (const d of grains)
  test('a new ' + d.title + ' plays on across the loop', () => {
    const patch = startFor(d)
    assert.ok(d.cycle(patch) > 1)
    assert.ok(d.carries(patch) > 0)
    const { first, frame } = playOn(d, patch, { rate: high })
    for (const side of ['left', 'right']) {
      const x = frame[side]
      assert.ok(x.every(Number.isFinite) && peak(x) < 0.7, d.id)
      assert.ok(level(x) > -45, d.id + ' is heard')
      // Both ways into the repeating pass are no larger a step than its own.
      const own = step(x)
      assert.ok(Math.abs(x[0] - x.at(-1)) <= own, d.id + ' loop')
      assert.ok(Math.abs(x[0] - first[side].at(-1)) <= own, d.id + ' first pass')
      // The walk, the memory and the echoes have gone on since the first pass.
      assert.notDeepEqual(x.subarray(0, 4800), first[side].subarray(0, 4800))
    }
  })

test('a latched note lasts through a pass whose first round is a frame shorter', () => {
  // A bar at 126 BPM has 22857.14 frames, 22857 the first time and then 22858.
  const d = device('cirrusbay')
  const patch = patchFor(d, { gate: 1, sustain: 100, echo: 0, [soundRun.key]: 1 })
  const { first, frame } = playOn(d, patch, { tempo: 126, notes: [{ at: 0, length: 1, note: 60, velocity: 100 }] })
  assert.equal(frame.left.length, first.left.length + 1)
  // Every quarter of both passes is heard, long after the key is up.
  for (const { left } of [first, frame])
    for (let k = 0; k < 4; k++) assert.ok(level(left.subarray(k * 5700, (k + 1) * 5700)) > -60, 'quarter ' + k)
})

test('grains, glides and a freeze leave a clean tone clean', () => {
  // 223.5 Hz fits a pass of 2 s in whole turns, but not the pieces a freeze cuts
  // out of it. A clean tone of the same level bends by its amplitude × (2π f / rate)².
  const tone = i => 0.4 * Math.sin((2 * Math.PI * 223.5 * i) / high)
  const own = x => peak(x) * ((2 * Math.PI * 223.5) / high) ** 2
  const one = { [soundRun.key]: 1 }
  for (const [id, plain, freeze] of [
    ['stillroom', { ...room, ...one, read: 1, position1: 20, window1: 80, spread1: 20, travel: 1 }, { freeze: 1, latch: 6 }],
    ['frostmill', { ...mill, ...one, read: 1, memory: 32, positionA: 20, windowA: 80, smearA: 20, travel: 1 }, { freeze: 1, capture: 40 }],
  ]) {
    const d = device(id)
    const { left } = playOn(d, patchFor(d, plain), { rate: high, input: tone }).frame
    assert.ok(bend(left) < 1.5 * own(left), id + ' ' + bend(left) / own(left))
    // A freeze joins old and new sound in the memory within 4 ms. Cut hard, the
    // bend there is 0.2 to 0.3.
    const cut = playOn(d, patchFor(d, { ...plain, ...freeze }), { rate: high, input: tone }).frame.left
    assert.ok(peak(cut) > 0.1 && bend(cut) < 0.01, id + ' frozen ' + bend(cut))
  }
})
