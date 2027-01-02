// The four grain devices, Drift Bank, Cirrus Bay, Still Room and Frost Mill,
// against the originals they are modelled on. They must be in tune and on the
// beat, move through their scenes and play on across the loop without a click.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { deviceBank, sdkAlias } from './midi/workstation.mjs'
import { drawnKeys } from './music-key.mjs'

// The host's own way of rendering a device that plays on, and the pieces that
// the four devices share.
const { outputFiles } = await build({
  stdin: {
    contents: [
      "export { renderOn } from '@waterfallmusic/sdk/devices/audio'",
      "export { patchFor, defaultsFor } from '@waterfallmusic/sdk/devices/bank'",
      "export { between, journey, travelTime, tanh32 } from '@waterfallmusic/sdk/devices/driftbank'",
      "export { instrumentSurface } from '@waterfallmusic/sdk/constellation/faces/surface'",
      "export { device as glacier } from '@waterfallmusic/sdk/constellation/glaciermill'",
      "export { soundRun } from '@waterfallmusic/sdk/devices/types'",
    ].join('\n'),
    resolveDir: resolve('examples/mixer'),
  },
  alias: sdkAlias,
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
})
const { renderOn, patchFor, defaultsFor, between, journey, travelTime, tanh32, soundRun, instrumentSurface, glacier } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
test('grain feedback and final saturation choose the same Float32 sample at rounding edges', () => {
  function check(x) {
    assert.equal(Math.fround(tanh32(x)), Math.fround(Math.tanh(x)), String(x))
  }
  for (const x of [0, -0, NaN, Infinity, -Infinity, 1, -1, 1.1, -3, Number.MIN_VALUE]) check(x)
  const words = new Uint32Array(1)
  const values = new Float32Array(words.buffer)
  for (let i = 0; i <= 16384; i++) {
    check(i / 8192 - 1)
    // Invert the curve on both sides of the midpoint of adjacent
    // Float32 values, including the subnormal range.
    words[0] = Math.floor(i * 0x3f400000 / 16384)
    const a = values[0]
    words[0]++
    const x = Math.atanh((a + values[0]) / 2)
    for (const v of [x, x * (1 + 1e-12), x * (1 - 1e-12)]) {
      check(v)
      check(-v)
    }
  }
})

const ids = ['driftbank', 'cirrusbay', 'stillroom', 'frostmill']
const grains = ids.map(id => deviceBank.get(id))
const device = id => deviceBank.get(id)

// One bar of 16 sixteenths at 120 BPM lasts 2 s. 12 kHz keeps the tests quick,
// the measurements of time and clicks use the 48 kHz of the app.
const low = 12000,
  high = 48000
// Instruments read one of sixteen pads. This one holds two tones for 2 s.
const pad = Float32Array.from(
  { length: 2 * low },
  (_, i) => 0.4 * Math.sin(i * 0.137) + 0.2 * Math.sin(i * 0.31),
)
const sources = Array.from({ length: 16 }, (_, i) => ({
  id: 'pad-' + (i + 1),
  rate: low,
  left: pad,
  right: pad,
}))
// Effects hear four struck tones a bar.
const struck = (rate, n) =>
  Float32Array.from({ length: n }, (_, i) => {
    const beat = rate / 2,
      t = i % beat
    return (
      0.5 *
      Math.exp((-6 * t) / rate) *
      Math.min(1, t / 40) *
      Math.sin((i * 2 * Math.PI * [220, 277, 330, 440][Math.floor(i / beat) % 4]) / rate)
    )
  })
/** Renders so many bars from silence, as the host does for a restart. */
function play(
  d,
  patch,
  { rate = low, bars = 1, notes = [], tempo = 120, input, open = false, scheduled = false } = {},
) {
  const length = 16 * bars,
    n = Math.round((length * 15 * rate) / tempo)
  const signal = () =>
    input
      ? Float32Array.from({ length: n }, (_, i) => input(i))
      : d.kind === 'effect'
        ? struck(rate, n)
        : new Float32Array(n)
  const frame = {
    rate,
    tempo,
    length,
    bars,
    notes,
    open,
    scheduled,
    controls: [],
    channel: 1,
    root: 440,
    sources,
    left: signal(),
    right: signal(),
  }
  d.render(patch, frame)
  return frame
}
/** Renders the first pass and the one that repeats, joined as the host does. At
 * some tempos the first is a frame shorter. `again` counts more passes that are heard before it. */
function playOn(
  d,
  patch,
  { rate = low, input, notes = [], tempo = 120, steps = 16, laterInput = input, scheduled = false, again = 0 } = {},
) {
  const bars = d.cycle(patch),
    frames = (steps * 15 * rate * bars) / tempo
  const signal = (n, source = input) =>
    source
      ? Float32Array.from({ length: n }, (_, i) => source(i))
      : d.kind === 'effect'
        ? struck(rate, n)
        : new Float32Array(n)
  const [early, later] = [Math.round(frames), Math.ceil(frames)]
  const frame = {
    rate,
    tempo,
    length: steps * bars,
    bars,
    notes,
    loop: true,
    scheduled,
    controls: [],
    channel: 1,
    root: 440,
    sources,
    left: signal(later, laterInput),
    right: signal(later, laterInput),
  }
  const pass = () => ({ left: signal(early), right: signal(early) })
  const first = pass()
  renderOn(d, patch, frame, first, d.carries(patch), [], Array.from({ length: again }, pass))
  return { first, frame }
}
const hash = ({ left, right }) =>
  createHash('sha256')
    .update(new Uint8Array(left.buffer))
    .update(new Uint8Array(right.buffer))
    .digest('hex')
    .slice(0, 16)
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

const chord = [
  { at: 0, length: 6, note: 60, velocity: 100 },
  { at: 5, length: 9, note: 52, velocity: 80 },
]
test('a new grain device starts on its first program, and every program is in range', () => {
  for (const d of grains) {
    assert.deepEqual(defaultsFor(d), patchFor(d, d.presets[0].patch), d.id)
    for (const { name, patch } of d.presets)
      for (const [key, value] of Object.entries(patch)) {
        const dial = d.dials.find(x => x.key === key)
        assert.ok(dial, `${d.id} ${name} ${key}`)
        const steps = (value - dial.min) / dial.step
        assert.ok(
          value >= dial.min && value <= dial.max && Math.abs(steps - Math.round(steps)) < 1e-6,
          `${d.id} ${name} ${key} ${value}`,
        )
      }
    // Every program glides with Travel and plays on across the loop.
    for (const { name, patch } of d.presets) {
      const full = patchFor(d, patch)
      assert.ok(full.travel === 1 && full[soundRun.key] > 0, d.id + ' ' + name)
    }
  }
})

test('the sounds that were recorded 8.85 semitones flat play C at note 60', () => {
  // The best period of 8 cycles, searched a semitone around the expected note.
  const pitch = (x, rate, expected) => {
    const cycles = 8,
      middle = (cycles * rate) / (440 * 2 ** ((expected - 69) / 12))
    let best = -Infinity,
      at = 0
    for (let lag = Math.floor(middle * 0.94); lag <= middle * 1.06; lag++) {
      let ab = 0,
        aa = 0,
        bb = 0
      for (let i = 0; i < 12000; i++) {
        const a = x[24000 + i],
          b = x[24000 + i + lag]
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
    driftbank: d => ({
      source: d.dials.find(x => x.key === 'source').choices.indexOf('Rain veil'),
      hold: 1,
      scene: 1,
      start1: 30,
      size1: 420,
      transpose1: 0,
      shift1: 0,
      jitter1: 0,
      trigger: 0,
      spray: 0,
      mix: 0,
      width: 0,
    }),
    cirrusbay: () => ({
      source: 19,
      route: 2,
      focus: 1,
      startA: 30,
      sizeA: 300,
      pitchA: 0,
      dustA: 0,
      gate: 2,
      scatter: 0,
      echo: 0,
      width: 0,
    }),
  }
  for (const [id, settings] of Object.entries(plain)) {
    const d = device(id)
    const note = pitch(play(d, patchFor(d, settings(d)), { rate: high }).left, high, 60)
    assert.ok(Math.abs(note - 60) < 0.3, `${id} plays ${note}`)
  }
})

test('Travel moves the number of the scene on the glide of the original', () => {
  // One pole tuned to the key 48 - 128 × glide: 49 ms at 50 %, 2 s at 100 %.
  assert.ok(Math.abs(travelTime(50) - 0.049) < 0.001, String(travelTime(50)))
  assert.ok(Math.abs(travelTime(100) - 1.97) < 0.05, String(travelTime(100)))
  // From the first scene to the third at 50 %, with sixteenths of 125 ms.
  const place = journey(
    [
      { at: 0, scene: 0, glide: 50 },
      { at: 4, scene: 2, glide: 50 },
    ],
    0.125,
  )
  assert.equal(place(3.9), 0)
  assert.ok(Math.abs(place(4 + (0.001 + travelTime(50)) / 0.125) - 2 * (1 - Math.exp(-1))) < 1e-6)
  const fast = journey(
    [
      { at: 0, scene: 0, glide: 50 },
      { at: 4, scene: 2, glide: 0 },
    ],
    0.125,
  )
  assert.equal(fast(4 + 0.00099 / 0.125), 0)
  assert.ok(Math.abs(fast(4 + (0.001 + travelTime(0)) / 0.125) - 2 * (1 - Math.exp(-1))) < 1e-6)
  // When the first glide is still moving, the next rate acts on its
  // old target before the new target arrives.
  const turn = journey(
    [
      { at: 0, scene: 0, glide: 0 },
      { at: 1, scene: 2, glide: 100 },
      { at: 2, scene: 0, glide: 0 },
    ],
    0.125,
  )
  const start = turn(2),
    during = turn(2 + 0.0009 / 0.125)
  assert.ok(Math.abs(during - (2 + (start - 2) * Math.exp(-0.0009 / travelTime(0)))) < 1e-6)
  assert.ok(turn(2 + 0.002 / 0.125) < during)
  // On the way it passes the second scene, whatever that holds.
  assert.equal(between([{ size: 10 }, { size: 90 }, { size: 20 }], 1).size, 90)
  assert.equal(between([{ size: 10 }, { size: 90 }, { size: 20 }], 1.5).size, 55)
})

// When a click comes back, in sixteenths.
function comesBack(d, patch, at, tempo) {
  const sixteenth = (15 * high) / tempo,
    from = Math.round(at * sixteenth)
  const { left } = play(d, patchFor(d, patch), {
    rate: high,
    bars: 4,
    tempo,
    input: i => (i >= from && i < from + 48 ? 0.9 : 0),
  })
  let most = 0,
    found = 0
  for (let i = from + 200; i < left.length; i++)
    if (Math.abs(left[i]) > most) [most, found] = [Math.abs(left[i]), i]
  assert.ok(most > 0.05, 'the click is heard')
  return (found - from) / sixteenth
}
// One scene, wet alone, without anything that moves the read point. It reads a
// share of the memory, off the grid and with even grains.
const room = {
  read: 0,
  travel: 0,
  repeats: 0,
  snap1: 0,
  spread1: 0,
  mix: 100,
  mode: 2,
  scene: 1,
  filter: 0,
  echo: 0,
  position1: 50,
  size1: 20,
  smear1: 8,
  jitter1: 0,
  transpose1: 0,
  shift1: 0,
  feedback1: 0,
  scatter: 0,
  pan: 0,
}
const mill = {
  read: 0,
  memory: 8,
  snap: 0,
  travel: 0,
  repeats: 0,
  smearA: 0,
  hold: 1,
  positionA: 50,
  grainA: 20,
  windowA: 20,
  shiftA: 0,
  recycleA: 0,
  waver: 0,
  scatter: 0,
  sweep: 0,
  width: 0,
  filter: 0,
  echo: 0,
}

test('Still Room comes back on the beat', () => {
  const d = device('stillroom'),
    near = (value, wanted) => assert.ok(Math.abs(value - wanted) < 0.02, `${value} for ${wanted}`)
  // 2 s of memory at 123 BPM. Step counts from the oldest sound and lands beside the beat.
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
  const d = device('frostmill'),
    near = (value, wanted) => assert.ok(Math.abs(value - wanted) < 0.02, `${value} for ${wanted}`)
  near(comesBack(d, { ...mill, read: 1, memory: 32 }, 4, 120), 16)
  near(comesBack(d, { ...mill, read: 1, memory: 32, positionA: 47 }, 4, 123), 15.04)
  near(comesBack(d, { ...mill, read: 1, memory: 32, positionA: 47, snap: 1 }, 4, 123), 15)
})

test('a grain lasts its share of a quarter of the delay', () => {
  // One grain at a time over a steady level: it falls silent between two of them,
  // so the gaps lie as far apart as a grain is long. 40 % of 2 s / 4 is 200 ms.
  const gaps = (id, patch) => {
    const d = device(id),
      { left } = play(d, patchFor(d, patch), {
        rate: high,
        bars: 4,
        input: () => 0.5,
      })
    const found = []
    for (let i = 5 * high; i < 7 * high; i++) if (left[i] < 1e-4 && left[i - 1] >= 1e-4) found.push(i)
    return (found.at(-1) - found[0]) / (found.length - 1) / high
  }
  assert.ok(Math.abs(gaps('stillroom', { ...room, read: 1, window1: 40, smear1: 1 }) - 0.2) < 0.002)
  assert.ok(
    Math.abs(
      gaps('frostmill', {
        ...mill,
        read: 1,
        memory: 32,
        windowA: 40,
        density: 1,
      }) - 0.2,
    ) < 0.002,
  )
})

test('Smear spreads the grains and keeps the level', () => {
  // Between grains of one length the output repeats. Smear breaks that up.
  for (const [id, one, key] of [
    ['stillroom', { ...room, read: 1, window1: 40, smear1: 1 }, 'spread1'],
    ['frostmill', { ...mill, read: 1, memory: 32, windowA: 40, density: 1 }, 'smearA'],
  ]) {
    const d = device(id),
      at = amount =>
        play(d, patchFor(d, { ...one, [key]: amount }), {
          bars: 4,
          input: i => 0.3 * Math.sin(i * 0.2),
        }).left.subarray(5 * low)
    // One grain has gaps, five have none, so the even one is the quieter.
    assert.ok(level(at(20)) > level(at(0)), id)
    assert.ok(level(at(20)) < level(at(0)) + 6, id)
    assert.notDeepEqual(at(20), at(50))
  }
  for (const [id, keys] of [
    ['driftbank', '12345678'],
    ['cirrusbay', 'ABCDEFGH'],
  ]) {
    const d = device(id),
      amount = v => Object.fromEntries([...keys].map(k => ['smear' + k, v]))
    const at = v => play(d, { ...defaultsFor(d), ...amount(v) }, { bars: 2 }).left
    assert.ok(Math.abs(level(at(13)) - level(at(0))) < 1.5, id)
    assert.notDeepEqual(at(13), at(0))
  }
})

test('First key moves the scene keys of a new Still Room and not its pitch', () => {
  const d = device('stillroom'),
    notes = [{ at: 0, length: 16, note: 60, velocity: 100 }]
  const at = (patch, split) => hash(play(d, { ...patch, keyPitch: 1, split }, { notes }))
  assert.equal(at(defaultsFor(d), 48), at(defaultsFor(d), 36))
  // The other choice of Pitch root moves with First key.
  const follow = patchFor(d, { centre: 0 })
  assert.notEqual(at(follow, 48), at(follow, 36))
})

test('a held key freezes Frost Mill', () => {
  // Nothing of the loud second half gets into the memory while the key is held.
  const d = device('frostmill'),
    patch = patchFor(d, { ...mill, keys: 3 })
  const heard = notes => peak(play(d, patch, { notes, input: i => (i < low ? 0 : 0.5) }).left)
  assert.equal(heard([{ at: 7, length: 9, note: 60, velocity: 100 }]), 0)
  assert.ok(heard([]) > 0.1)
})

test('full feedback stays within full scale', () => {
  for (const [id, patch] of [
    [
      'stillroom',
      {
        ...defaultsFor(device('stillroom')),
        ...Object.fromEntries([...'12345678'].map(k => ['feedback' + k, 100])),
        echo: 100,
        lowReturn: 100,
        highReturn: 100,
      },
    ],
    [
      'frostmill',
      {
        ...defaultsFor(device('frostmill')),
        ...Object.fromEntries([...'ABCDEFGH'].map(k => ['recycle' + k, 100])),
        echo: 100,
        bassTail: 100,
        airTail: 100,
      },
    ],
    [
      'driftbank',
      {
        ...defaultsFor(device('driftbank')),
        mix: 100,
        lowReturn: 100,
        highReturn: 100,
        resonance: 100,
        swell: 50,
      },
    ],
    [
      'cirrusbay',
      {
        ...defaultsFor(device('cirrusbay')),
        echo: 100,
        lowReturn: 100,
        highReturn: 100,
        resonance: 100,
        swell: 50,
      },
    ],
  ]) {
    const { first, frame } = playOn(device(id), { ...patch, repeats: 1 }, { rate: high })
    for (const pass of [first, frame])
      for (const x of [pass.left, pass.right]) assert.ok(x.every(Number.isFinite) && peak(x) <= 1, id)
  }
})

for (const d of grains)
  test('a new ' + d.title + ' plays on across the loop', () => {
    const patch = defaultsFor(d)
    assert.ok(d.cycle(patch) > 1)
    assert.ok(d.carries(patch) > 0)
    const { first, frame } = playOn(d, patch, { rate: high })
    for (const side of ['left', 'right']) {
      const x = frame[side]
      assert.ok(x.every(Number.isFinite) && peak(x) < 0.7, d.id)
      assert.ok(level(x) > -45, d.id + ' is heard')
      // Bound both joins by nearby music, excluding the boundary itself.
      const own = Math.max(step(x.subarray(0, 960)), step(x.subarray(-960)))
      for (const prev of [first[side], x])
        assert.ok(Math.abs(x[0] - prev.at(-1)) <= 1.1 * own + 1e-6, d.id + ' ' + side)
      // The walk, the memory and the echoes have gone on since the first pass.
      assert.notDeepEqual(x.subarray(0, 4800), first[side].subarray(0, 4800))
    }
  })

test('a latched note lasts through a pass whose first round is a frame shorter', () => {
  // A bar at 126 BPM has 22857.14 frames, 22857 the first time and then 22858.
  const d = device('cirrusbay')
  const patch = patchFor(d, {
    gate: 1,
    sustain: 100,
    echo: 0,
    [soundRun.key]: 1,
  })
  const { first, frame } = playOn(d, patch, {
    tempo: 126,
    notes: [{ at: 0, length: 1, note: 60, velocity: 100 }],
  })
  assert.equal(frame.left.length, first.left.length + 1)
  // Every quarter of both passes is heard, long after the key is up.
  for (const { left } of [first, frame])
    for (let k = 0; k < 4; k++)
      assert.ok(level(left.subarray(k * 5700, (k + 1) * 5700)) > -60, 'quarter ' + k)
})

test('Frost Mill measures Freeze against the four recorded bars through multiple passes', () => {
  // Fifteen seconds of delay at 30 BPM gives two extra passes at 120 BPM.
  // A quarter of the first pass is 2 s, even though the render has 12 bars.
  const d = device('frostmill')
  const p = patchFor(d, {
    ...mill,
    read: 1,
    repeats: 3,
    positionA: 100,
    memory: 30,
    freeze: 1,
    capture: 25,
  })
  const tone = i => 0.4 * Math.sin((2 * Math.PI * 220 * i) / low)
  const { frame } = playOn(d, p, {
    input: i => (i >= 1.75 * low && i < 2 * low ? tone(i) : 0),
  })
  for (const side of ['left', 'right']) assert.ok(peak(frame[side]) > 0.1)
})

test('grains, glides and a freeze leave a clean tone clean', () => {
  // 223.5 Hz fits a pass of 2 s in whole turns, but not the pieces a freeze cuts
  // out of it. A clean tone of the same level bends by its amplitude × (2π f / rate)².
  const tone = i => 0.4 * Math.sin((2 * Math.PI * 223.5 * i) / high)
  const own = x => peak(x) * ((2 * Math.PI * 223.5) / high) ** 2
  const one = { [soundRun.key]: 1 }
  for (const [id, plain, freeze] of [
    [
      'stillroom',
      {
        ...room,
        ...one,
        read: 1,
        position1: 20,
        window1: 80,
        spread1: 20,
        travel: 1,
      },
      { freeze: 1, latch: 6 },
    ],
    [
      'frostmill',
      {
        ...mill,
        ...one,
        read: 1,
        memory: 32,
        positionA: 20,
        windowA: 80,
        smearA: 20,
        travel: 1,
      },
      { freeze: 1, capture: 40 },
    ],
  ]) {
    const d = device(id)
    for (const frozen of [false, true]) {
      const { first, frame } = playOn(d, patchFor(d, { ...plain, ...(frozen && freeze) }), {
        rate: high,
        input: tone,
      })
      for (const side of ['left', 'right']) {
        const a = first[side],
          b = frame[side]
        for (const x of [a, b]) {
          assert.ok(peak(x) > 0.1, id + ' ' + side)
          const limit = frozen ? 0.01 : 1.5 * own(x)
          assert.ok(bend(x) < limit, [id, frozen, side, bend(x), limit].join(' '))
          const join = [...x.subarray(-2), ...b.subarray(0, 2)]
          assert.ok(bend(join) < limit, id + ' join ' + side)
        }
      }
    }
  }
})

const stereo = ['left', 'right']
const readers = [
  ['stillroom', { ...room, read: 1, repeats: 1, window1: 2, position1: 6.25 }],
  ['frostmill', { ...mill, read: 1, repeats: 1, windowA: 2, positionA: 50, memory: 4 }],
]
const sine = rate => i => 0.4 * Math.sin((2 * Math.PI * 220 * i) / rate)

test('opposed returns stay under the raw stereo peak through the actual host join', () => {
  const d = device('stillroom')
  const p = patchFor(d, {
    ...room,
    read: 1,
    repeats: 1,
    mode: 0,
    count: 2,
    dwell1: 16,
    dwell2: 16,
    position1: 6.25,
    position2: 3.125,
    transpose2: 0,
    jitter2: 0,
    level1: 125,
    level2: 125,
    window1: 2,
    window2: 2,
    smear1: 4,
    smear2: 4,
    snap2: 0,
    spread2: 0,
    feedback2: 0,
  })
  const input = i => {
    const t = (i % (2 * high)) / high,
      dt = t - 1.825
    return 0.94 * Math.sin(2 * Math.PI * 220 * t) * (1 - 2 * Math.exp((-dt * dt) / 0.00001))
  }
  const raw = play(d, p, { input, rate: high, bars: 2, open: true })
  const { frame, first } = playOn(d, p, { input, rate: high })
  for (const side of stereo) {
    const ceiling = peak(raw[side])
    assert.ok(ceiling > 0.5 && ceiling < 0.7)
    for (const x of [first[side], frame[side]]) assert.ok(peak(x) <= ceiling + 1e-6)
  }
})

for (const [id, plain] of readers) {
  const d = device(id),
    isRoom = id === 'stillroom'
  const patch = extra => patchFor(d, { ...plain, ...extra })
  test(d.title + ' fast grains stay in short history without holding one sample', () => {
    const p = patch(
      isRoom
        ? {
            position1: 100,
            history: 0.1,
            window1: 100,
            smear1: 4,
            transpose1: 24,
            shift1: 12,
          }
        : {
            positionA: 100,
            memory: 1,
            windowA: 100,
            transpose: 24,
            shiftA: 12,
          },
    )
    for (const rate of [44100, high, 96000]) {
      const { frame } = playOn(d, p, { rate, input: sine(rate) })
      for (const side of stereo) {
        const x = frame[side],
          mean = x.reduce((sum, v) => sum + v, 0) / x.length
        assert.ok(Math.abs(mean) < 0.005, id + ' mean ' + mean)
        assert.ok(peak(x) > 0.05 && peak(x) < 0.7, id + ' peak ' + peak(x))
      }
    }
  })

  test(d.title + ' fades in a nonzero first sample at the delayed edge', () => {
    const input = i => 0.5 * Math.cos((2 * Math.PI * 220 * i) / high)
    const { first, frame } = playOn(d, patch({}), { rate: high, input })
    for (const side of stereo) {
      const x = first[side],
        at = high / 4
      assert.equal(peak(x.subarray(0, at)), 0)
      assert.ok(peak(x.subarray(at, at + 480)) > 0.2)
      const limit = (1.25 * peak(x) * 2 * Math.PI * 220) / high
      assert.ok(step(x.subarray(at - 1, at + 480)) < limit, id + ' first read')
      for (const a of [x, frame[side]]) assert.ok(Math.abs(a.at(-1) - frame[side][0]) < limit)
    }
  })

  test(d.title + ' rounds a short delay to the current input sample', () => {
    const p = patch(isRoom ? { position1: 1, snap1: 2 } : { positionA: 1, memory: 32, snap: 1 })
    const at = high / 10
    const x = play(d, p, { input: i => (i === at ? 0.5 : 0), rate: high })
    for (const side of stereo) {
      assert.equal(
        x[side].findIndex(v => Math.abs(v) > 0.01),
        at,
      )
      assert.equal(peak(x[side].subarray(at + 1)), 0)
    }
  })

  test(d.title + ' keeps the captured sound when a direct tap freezes', () => {
    const p = patch(
      isRoom
        ? { position1: 1, snap1: 2, freeze: 1, latch: 1 }
        : { positionA: 1, memory: 32, snap: 1, freeze: 1, capture: 10 },
    )
    const cut = isRoom ? low / 8 : low / 5
    const { first, frame } = playOn(d, p, {
      input: i => (i < cut ? 0.4 * Math.cos((2 * Math.PI * 220 * i) / low) : 0),
      laterInput: () => 0,
    })
    for (const side of stereo) {
      assert.ok(peak(frame[side]) > 0.08)
      assert.ok(step(first[side]) < 0.06)
    }
  })

  test(d.title + ' preserves a late impulse through the wet memory and both echo bands', () => {
    // One pass is 2 seconds. The click arrives on pass 3 (Room) or 5 (Mill),
    // then both bands delay it another two sixteenths. No early copy.
    const p = patch(
      isRoom
        ? {
            position1: 100,
            echo: 100,
            lowSteps: 2,
            highSteps: 2,
            lowReturn: 0,
            highReturn: 0,
          }
        : {
            positionA: 100,
            memory: 64,
            echo: 100,
            bassTime: 2,
            airTime: 2,
            bassTail: 0,
            airTail: 0,
          },
    )
    const at = low / 8
    const { first, frame } = playOn(d, p, {
      input: i => (i === at ? 0.5 : 0),
    })
    for (const side of stereo) {
      assert.equal(peak(first[side].subarray(0, -low / 10)), 0)
      assert.equal(
        frame[side].findIndex(x => Math.abs(x) > 0.05),
        at + low / 4,
      )
    }
  })

  test(d.title + ' freezes once and only uses recorded history, even on later passes', () => {
    const p = patch(
      isRoom ? { position1: 25, freeze: 1, latch: 1 } : { positionA: 25, memory: 32, freeze: 1, capture: 10 },
    )
    const cut = isRoom ? low / 8 : low / 5
    const input = sine(low)
    const { first, frame } = playOn(d, p, { input })
    for (const side of stereo) {
      assert.ok(peak(first[side].subarray(cut, low)) > 0.1, id + ' opening')
      assert.ok(peak(frame[side]) > 0.1, id + ' repeat')
    }
    // Feed a different signal after capture, including later passes.
    const run = after =>
      playOn(d, p, {
        input: i => (i < cut ? input(i) : after),
        laterInput: () => after,
      })
    const a = run(0),
      b = run(0.7)
    for (const pass of ['first', 'frame']) assert.equal(hash(a[pass]), hash(b[pass]), id + ' reopened')
  })
}

for (const d of grains) {
  const id = d.id
  test(d.title + ' settles only active delays and allows feedback to return', () => {
    const mill = id === 'frostmill',
      mix = id === 'driftbank' ? 'mix' : 'echo'
    const delay = {
      driftbank: 'low',
      cirrusbay: 'lowTime',
      stillroom: 'lowSteps',
      frostmill: 'bassTime',
    }[id]
    const low = mill ? 'bassTail' : 'lowReturn',
      high = mill ? 'airTail' : 'highReturn'
    const base = {
      ...defaultsFor(d),
      [low]: 0,
      [high]: 0,
      [mix]: 100,
      [delay]: 16,
    }
    const wait = extra => d.settles({ ...base, ...extra }, { tempo: 30 })
    assert.ok(wait({}) > wait({ [delay]: 1 }))
    assert.ok(wait({ [low]: 75 }) >= wait({}) + 4, id)
    assert.equal(wait({ [mix]: 0 }), wait({ [mix]: 0, [low]: 100, [delay]: 1 }))
    if (d.kind === 'effect') {
      const held = mill ? { hold: 1, positionA: 10 } : { mode: 2, scene: 1, position1: 10 }
      const inactive = mill ? 'positionH' : 'position8',
        active = mill ? 'positionA' : 'position1'
      assert.equal(wait(held), wait({ ...held, [inactive]: 100 }))
      assert.ok(wait({ ...held, [active]: 100 }) > wait(held))
      assert.equal(wait({ ...held, [active]: 0, echo: 0 }), 0, 'direct tap')
    }
  })

  test(d.title + ' tapers after the last return only at a finite end', () => {
    const p = defaultsFor(d),
      opts = { bars: d.cycle(p), input: sine(low), notes: chord }
    const finite = play(d, p, opts),
      open = play(d, p, { ...opts, open: true })
    for (const side of stereo) {
      const x = finite[side],
        y = open[side]
      assert.equal(Math.abs(x.at(-1)), 0)
      assert.ok(peak(y.subarray(-48)) > 1e-5, id)
      assert.deepEqual(x.subarray(0, -low / 100), y.subarray(0, -low / 100))
      assert.ok(step(x.subarray(-48)) < 2 * step(y.subarray(-480)) + 0.001)
    }
  })
  if (d.kind === 'instrument')
    test(d.title + ' fills 16-step echoes on a four-step loop', () => {
      const p = {
        ...defaultsFor(d),
        repeats: 1,
        ...(d.id === 'driftbank'
          ? { mix: 100, low: 16, high: 16 }
          : { echo: 100, lowTime: 16, highTime: 16 }),
      }
      const { frame, first } = playOn(d, p, { steps: 4 })
      for (const side of stereo) {
        assert.equal(peak(first[side].subarray(0, low / 4)), 0)
        assert.ok(peak(frame[side]) > 0.02)
      }
    })
}

test('Frost Mill selects the grain reader from the sounding region alone', () => {
  const d = device('frostmill')
  for (const mode of [{ hold: 1 }, { hold: 9, morph: 1.5 }, { count: 2, travel: 1 }]) {
    const at = smearH => hash(play(d, patchFor(d, { ...mode, smearH })))
    assert.equal(at(0), at(20))
  }
})

test('Still Room ignores a different reader in an idle scene', () => {
  const d = device('stillroom')
  // Every scene reads a share with even grains, off the grid.
  const even = { read: 0, travel: 0, repeats: 0 }
  for (const k of '12345678') Object.assign(even, { ['snap' + k]: 0, ['spread' + k]: 0 })
  for (const mode of [{ mode: 2 }, { mode: 1, holdAt: 0 }, { mode: 3, morph: 1.5 }]) {
    const at = spread8 => hash(play(d, patchFor(d, { ...even, ...mode, spread8 })))
    assert.equal(at(0), at(20))
  }
})

test('Cirrus Bay uses both destination amounts in each of the eight regions only in Travel', () => {
  const d = device('cirrusbay')
  for (const [i, letter] of [...'ABCDEFGH'].entries()) {
    const notes = [
      {
        at: 2,
        length: 8,
        note: 48 + [0, 2, 4, 5, 7, 9, 11, 12][i],
        velocity: 108,
      },
    ]
    const p = {
      ...defaultsFor(d),
      route: 3,
      focus: i ? 1 : 2,
      split: 48,
      keyboard: 1,
      echo: 0,
      ['pitch' + letter]: 12,
    }
    for (const dial of ['drift', 'bend']) {
      const at = (travel, amount) => hash(play(d, { ...p, travel, [dial + letter]: amount }, { notes }))
      assert.notEqual(at(1, 0), at(1, 85), dial + letter)
      assert.equal(at(0, 0), at(0, 85), dial + letter)
    }
  }
})

test('Still Room glides Shift with the scene and Transpose with the pitch amount', () => {
  const d = device('stillroom')
  const at = (shift2, transpose2, drift2, bend2) =>
    hash(
      play(
        d,
        patchFor(d, {
          ...room,
          mode: 0,
          count: 2,
          travel: 1,
          read: 1,
          position1: 7,
          position2: 7,
          jitter2: 0,
          shift2,
          transpose2,
          drift2,
          bend2,
        }),
      ),
    )
  assert.equal(at(12, 0, 80, 0), at(12, 0, 80, 80))
  assert.notEqual(at(12, 0, 80, 0), at(0, 12, 80, 0))
  assert.notEqual(at(0, 12, 80, 0), at(0, 12, 80, 80))
})

test('Cirrus Bay Drone keeps a steady level independent of ADSR', () => {
  const d = device('cirrusbay')
  const drone = { ...defaultsFor(d), echo: 0, gate: 2 }
  const at = env => hash(play(d, { ...drone, ...env }))
  assert.ok(peak(play(d, drone).left) > 0.02)
  assert.equal(at({}), at({ attack: 600, decay: 5, sustain: 0, release: 700 }))
})

// Exercise the face templates and gestures in the same score as the renderer.
const tag = (strings, ...values) => ({ strings, values })
function text(t) {
  if (Array.isArray(t)) return t.map(text).join('')
  if (t?.strings) return t.strings.map((s, i) => s + text(t.values[i])).join('')
  // A symbol is Lit's `nothing`.
  return typeof t === 'function' || typeof t === 'symbol' ? '' : (t ?? '')
}
function face(d, p, tick, options = {}) {
  const changes = []
  const panel = d.face({
    channel: 1,
    tempo: 120,
    tick,
    now: () => tick,
    notes: [],
    controls: [],
    html: tag,
    svg: tag,
    bars: 2,
    length: 32,
    patch: p,
    change: edit => changes.push(edit),
    ...options,
  })
  const html = text(panel)
  const keys = drawnKeys(panel)
  // The scenes of a device, and the attribute that lights the one that plays.
  const [scene, lamp] = {
    driftbank: [/^Edit scene /, 'data-live'],
    cirrusbay: [/^Region /, 'aria-current'],
    stillroom: [/^Scene /, 'data-playing'],
    frostmill: [/^Hold region /, 'aria-current'],
  }[d.id]
  const lights = keys.filter(k => scene.test(k.name)).map(k => [true, ''].includes(k.mark[lamp]))
  assert.equal(lights.filter(Boolean).length, 1, d.id)
  return { current: lights.indexOf(true) + 1, changes, keys, html }
}
const key = { at: 4, length: 5, note: 50, velocity: 100 }
for (const d of grains) {
  const id = d.id
  test(d.title + ' lights the opening and the current bar of a longer score', () => {
    const dwell = {
      driftbank: 'span',
      cirrusbay: 'stay',
      stillroom: 'dwell',
      frostmill: 'dwell',
    }[id]
    const suffix = id === 'driftbank' || id === 'stillroom' ? '123' : 'ABC'
    const p = {
      ...defaultsFor(d),
      repeats: 1,
      count: 3,
      ...Object.fromEntries([...suffix].map(k => [dwell + k, 4])),
    }
    // No implicit extra run on a playing clock, including a finite pass.
    assert.equal(face(d, p, 0).current, 1)
    assert.equal(face(d, p, 10).current, 3)
    assert.equal(face(d, p, 17).current, 2)
    assert.equal(face(d, p, 4.001).current, 1, 'target has not arrived yet')
    // Same three-scene route in a four-bar song. A one-bar track is
    // tiled from the settled pass in both playback and export. A four-bar
    // input, e.g. a receiver, instead advances across all four bars.
    const patch = {
      ...p,
      ...{
        driftbank: {
          mix: 100,
          low: 8,
          high: 8,
          lowReturn: 30,
          highReturn: 30,
        },
        cirrusbay: {
          echo: 100,
          lowTime: 8,
          highTime: 8,
          lowReturn: 30,
          highReturn: 30,
        },
        stillroom: {
          echo: 0,
          history: 3,
          position1: 100,
          feedback1: 0,
          feedback2: 0,
          feedback3: 0,
        },
        frostmill: {
          echo: 0,
          memory: 8,
          positionA: 100,
          recycleA: 30,
          recycleB: 0,
          recycleC: 0,
        },
      }[id],
    }
    // Longer than one pass of two seconds, and over well before the end of the second.
    assert.equal(d.settles(patch, { tempo: 120 }), 3)
    const read = tick => face(d, patch, tick, { length: 64, bars: 4 }).current
    playOn(d, patch, { scheduled: true })
    assert.equal(read(0), 1)
    for (const at of [17, 33, 49]) assert.equal(read(at), 3, 'repeat starts 32 steps into the render')
    const change = () => {}
    const next = tick => face(d, patch, tick, { length: 64, bars: 4, change }).current
    assert.deepEqual([0, 63, 1, -1, 1].map(next), [1, 3, 3, 1, 1], 'wrap, stop and restart')
    // While a long delay fills, the second round is one of its own.
    playOn(d, patch, { scheduled: true, again: 1 })
    assert.deepEqual([0, 17, 33, 49].map(read), [1, 2, 3, 3])
    const alone = () => {}
    const round = tick => face(d, patch, tick, { length: 16, bars: 1, change: alone }).current
    assert.deepEqual([1, 15, 1, 15, 1, 15, 1].map(round), [1, 1, 2, 2, 3, 3, 3])
    play(d, patch, { scheduled: true, bars: 4 })
    assert.deepEqual([0, 17, 33, 49].map(read), [1, 2, 3, 1])
  })
  if (d.kind === 'instrument')
    test(d.title + ' glides through a keyed change on the destination amounts', () => {
      const drift = id === 'driftbank'
      const slow = drift
        ? {
            keySelect: 1,
            track: 0,
            glide2: 85,
            bend2: 85,
            span1: 16,
            transpose2: 12,
          }
        : { route: 3, keyboard: 1, driftB: 85, bendB: 85, pitchB: 12 }
      const p = { ...defaultsFor(d), ...slow }
      const quick = { ...p, ...(drift ? { glide2: 0 } : { driftB: 0 }) }
      const notes = [key]
      assert.equal(face(d, p, 4.2, { notes }).current, 1)
      assert.equal(face(d, quick, 4.2, { notes }).current, 2)
      const audio = patch => hash(play(d, patch, { notes }))
      assert.notEqual(audio(p), audio(quick))
      assert.notEqual(audio(p), audio({ ...p, ...(drift ? { bend2: 0 } : { bendB: 0 }) }))
      if (!drift) {
        const auto = { ...p, route: 0, stayA: 4, count: 2 }
        assert.notEqual(audio(auto), audio({ ...auto, driftB: 0 }))
        assert.notEqual(audio(auto), audio({ ...auto, bendB: 0 }))
      }
    })
  else
    test(d.title + ' a scene key takes precedence over Morph in sound and picture', () => {
      const room = id === 'stillroom'
      const p = {
        ...defaultsFor(d),
        ...(room
          ? { mode: 3, keyScene: 1, level2: 0, level3: 0, mix: 100, echo: 0 }
          : { hold: 9, keys: 1, gainB: 0, gainC: 0, echo: 0 }),
        morph: 1.7,
      }
      const notes = [{ ...key, note: 52 }]
      assert.equal(face(d, p, 1, { notes }).current, 2)
      assert.equal(face(d, p, 6, { notes }).current, 3)
      const tail = notes => peak(play(d, p, { notes, input: sine(low) }).left.subarray(low * 1.5))
      assert.ok(tail([]) > 0.02)
      assert.ok(tail(notes) < 1e-5)
    })
}

test('Still Room captures Hold and Freeze on the transport grid through step 384', () => {
  const d = device('stillroom')
  for (const k of ['latch', 'holdAt']) assert.equal(d.dials.find(x => x.key === k).max, 384)
  for (const t of [28, 31.875, 245.75, 383.984375, 384]) {
    let now = 1
    const { keys, changes, html } = face(d, defaultsFor(d), 1, {
      length: 384,
      bars: 16,
      now: () => now,
    })
    now = t
    for (const name of ['Freeze', 'Hold']) keys.find(k => k.name === name).press()
    assert.deepEqual(changes, [
      { freeze: 1, latch: t },
      { mode: 1, holdAt: t },
    ])
    assert.doesNotMatch(html, /sr-hint/)
  }
})

test('inactive controls leave both the parameters and the custom editor', () => {
  for (const [id, overrides, hidden, visible] of [
    [
      'driftbank',
      { envelope: 0 },
      ['octave', 'attack', 'decay', 'sustain', 'release', 'fade1'],
      ['bend1', 'keySelect'],
    ],
    [
      'cirrusbay',
      { route: 2 },
      ['attack', 'decay', 'sustain', 'release', 'split', 'stayA', 'travel', 'glide', 'driftA', 'bendA'],
      ['gate', 'gainA'],
    ],
    ['cirrusbay', { route: 3 }, ['stayA', 'glide'], ['split', 'driftA', 'bendA']],
    [
      'stillroom',
      { mode: 3 },
      ['travel', 'drift1', 'bend1', 'holdAt', 'latch', 'size1', 'smear1'],
      ['morph', 'window1'],
    ],
    ['frostmill', {}, ['density', 'capture', 'grainA', 'keyBase', 'morph'], ['windowA', 'driftA']],
    ['frostmill', { hold: 1, smearA: 0, freeze: 1 }, ['travel', 'bendA', 'dwellA'], ['density', 'capture']],
    ['frostmill', { hold: 9, morph: 1.5, smearA: 0, smearB: 20 }, ['travel', 'density', 'dwellA'], ['morph']],
    ['frostmill', { hold: 9, morph: 1.5, keys: 1 }, ['travel', 'bendA'], ['morph', 'glide']],
  ]) {
    const d = device(id),
      p = { ...defaultsFor(d), ...overrides }
    const { html } = face(d, p, 0)
    for (const k of [...hidden, ...visible]) {
      const f = d.dials.find(x => x.key === k)
      assert.ok(f, id + ' ' + k)
      assert.equal(f.shown?.(p) ?? true, visible.includes(k), id + ' ' + k)
      if (hidden.includes(k) && f.advanced)
        assert.ok(!html.includes('aria-label=' + d.title + ' ' + f.label + ' '), id + ' ' + f.label)
    }
  }
})

test('Glacier Mill offers Grain length beside Grains and Size offset, starting at 2×', () => {
  const edits = []
  const panel = instrumentSurface({
    spec: glacier, dials: glacier.dials, patch: defaultsFor(glacier), on: true,
    change: edit => edits.push(edit),
  })
  const fields = new Map()
  function visit(t) {
    if (Array.isArray(t)) return t.forEach(visit)
    if (!t?.strings) return
    if (t.strings[0].includes('type="range"')) {
      // The keyboard and drag settings can precede the accessible label.
      const binding = name => t.values[t.strings.findIndex(text => text.endsWith(name + '='))]
      fields.set(binding('aria-label'), { text: binding('aria-valuetext'), change: binding('@input') })
    }
    t.values.forEach(visit)
  }
  visit(panel)
  assert.ok(fields.has('Grains') && fields.has('Size offset'))
  assert.ok(fields.has('Grain length'), 'Grain length is on the panel')
  const length = fields.get('Grain length')
  assert.equal(length.text, '2×')
  length.change({ currentTarget: { valueAsNumber: 1.25 } })
  assert.deepEqual(edits, [{ size: 1.25 }])
})

test('Frost Mill can use a fixed delay and a longer steady offset across tempos', () => {
  const d = device('frostmill')
  const p = { ...mill, read: 1, freeTime: 1, historyMs: 4000, snap: 0 }
  for (const tempo of [90, 120]) {
    const seconds = (comesBack(d, p, 4, tempo) * 15) / tempo
    assert.ok(Math.abs(seconds - 2) < 0.002, tempo + ' BPM, delay ' + seconds + ' seconds')
    const steady = patchFor(d, {
      ...p,
      historyMs: 2300,
      positionA: 0,
      steady: 100,
    })
    assert.ok(Math.abs(d.due(steady, { tempo, length: 16 }) - 5.7) < 1e-7)
  }
})
