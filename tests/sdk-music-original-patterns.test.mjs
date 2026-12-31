// Pattern makers and MIDI devices that follow the devices they are based on.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { StepSequence, MusicDocuments, MusicProject, MusicTransport } from './midi/workstation.mjs'
import { drawnKeys } from './music-key.mjs'
import { policy } from '../build/sdk-check.mjs'

const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
const { outputFiles } = await build({
  stdin: {
    contents: `export * from '@waterfallmusic/sdk/devices/bank'
      export { MidiQueue } from '@waterfallmusic/sdk/midi-output'
      export { renderOn } from '@waterfallmusic/sdk/devices/audio'
      export { devices as rackDevices, fresh, readRack } from '@waterfallmusic/sdk/constellation/bank'
      export { grain } from '@waterfallmusic/sdk/constellation/glaciermill'`,
    resolveDir: resolve('examples/mixer'),
  },
  alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  footer: { js: '//# sourceURL=original-patterns.js' },
  loader: { '.css': 'text' },
})
const {
  MidiQueue,
  deviceBank,
  defaultsFor,
  patchFor,
  processDevice,
  renderOn,
  rackDevices,
  fresh,
  readRack,
  grain,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

/** A repeatable number from 0 to 1 for one dial of one patch. */
function draw(key, seed) {
  const bytes = createHash('sha256')
    .update(key + '/' + seed)
    .digest()
  return bytes.readUInt32LE(0) / 2 ** 32
}
const digest = value => createHash('sha256').update(value).digest('hex').slice(0, 16)
/** The last bits of a sine differ between engines. Twelve digits do not. */
const rounded = value =>
  JSON.stringify(value, (_, v) => (typeof v === 'number' ? Number(v.toPrecision(12)) : v))
/** Six struck notes, two of them together, with a held bend and a swell. */
const phrase = [
  {
    at: 0,
    length: 3.5,
    note: 60,
    velocity: 100,
    curves: { pressure: Array.from({ length: 65 }, (_, i) => i) },
  },
  {
    at: 2.25,
    length: 1,
    note: 64,
    velocity: 71,
    pressure: 40,
    timbre: 90,
    bend: 1.5,
  },
  { at: 6, length: 4, note: 60, velocity: 33, lane: 3 },
  {
    at: 6,
    length: 2,
    note: 67,
    velocity: 120,
    curves: { bend: Array.from({ length: 128 }, (_, i) => Math.sin(i / 9)) },
  },
  { at: 11.3, length: 0.4, note: 48, velocity: 90 },
  { at: 14.5, length: 1.5, note: 72, velocity: 64, timbre: 12 },
]
const automation = [
  { at: 0.5, cc: 1, value: 20 },
  { at: 7, cc: 1, value: 100 },
  { at: 9, cc: 64, value: 127 },
  { at: 13, cc: 11, value: 80 },
]
const score = (bars = 1, notes = phrase, controls = automation, length = 16) => ({
  length: length * bars,
  bars,
  tempo: 120,
  channel: 1,
  notes: Array.from({ length: bars }, (_, bar) => notes.map(n => ({ ...n, at: n.at + bar * length }))).flat(),
  controls: Array.from({ length: bars }, (_, bar) =>
    controls.map(c => ({ ...c, at: c.at + bar * length })),
  ).flat(),
})
const rate = 12000
/** One pass of a device that makes sound, rendered the way the host does it. */
function sound(d, patch, hz = rate, tempo = 120) {
  const bars = d.cycle?.(patch) ?? 1
  const data = processDevice(d, patch, { ...score(bars, [], []), tempo })
  const blank = () => ({
    left: new Float32Array(hz * 2 * bars),
    right: new Float32Array(hz * 2 * bars),
  })
  const frame = {
    ...data,
    scheduled: true,
    loop: true,
    rate: hz,
    root: 440,
    sources: [],
    ...blank(),
  }
  const first = blank()
  const seam = d.carries?.(patch) ?? 0
  if (seam) renderOn(d, patch, frame, first, seam)
  else d.render(patch, frame)
  return {
    first: seam ? first : frame,
    left: frame.left,
    right: frame.right,
    bars,
    notes: data.notes,
  }
}
const peak = side => side.reduce((most, x) => Math.max(most, Math.abs(x)), 0)

// Cellarium
const cellarium = deviceBank.get('cellarium')
/** A drawing for both boards. A row is a line of text, x for a living cell. */
function cells(size, rows) {
  const patch = { seedSize: size, liveSize: size }
  for (let y = 0; y < 31; y++) {
    const bits = [...(rows[y] ?? '')].reduce((sum, c, x) => sum + (c === 'x' ? 2 ** x : 0), 0)
    patch['seed' + y] = patch['live' + y] = bits
  }
  return patch
}
/** Steps on which each of the eight drums strikes. */
const rhythm = (patch, bars = 1) => {
  const lanes = Array.from({ length: 8 }, () => [])
  for (const hit of processDevice(cellarium, { ...defaultsFor(cellarium), ...patch }, score(bars, [], []))
    .notes)
    lanes[hit.lane].push(Math.round(hit.at))
  return lanes
}
const count = lanes => lanes.flat().length
/** Five cells that grow for over a thousand generations, on the largest board. */
const five = cells(31, [
  ...Array(15).fill(''),
  ' '.repeat(15) + 'x',
  ' '.repeat(14) + 'xxx',
  ' '.repeat(14) + 'x',
])
const born = {
  strike: 1,
  edge: 1,
  sens: 100,
  offset: 0,
  length: 16,
  repeats: 0,
}

test('Cellarium strikes where cells are born, as the original does', () => {
  // Five cells on a joined board of 31, 16 steps, sensitivity 0 on
  // the original's scale: 20 hits at either pair of wraps after rounding to the nearest lane.
  assert.equal(count(rhythm({ ...born, ...five, wrapX: 48, wrapY: 27 })), 20)
  assert.equal(count(rhythm({ ...born, ...five, wrapX: 397, wrapY: 422 })), 20)
  // -3 on that scale asks for three more births and leaves 2.
  assert.equal(count(rhythm({ ...born, ...five, wrapX: 397, wrapY: 422, sens: 70 })), 2)
  // A square of four never changes, so nothing is born. Chance still plays it.
  const still = cells(9, ['', '', ' xx', ' xx'])
  assert.equal(count(rhythm({ ...born, ...still })), 0)
  assert.ok(count(rhythm({ ...born, ...still, strike: 0 })) > 0)
})
test('Cellarium plays the drawing and not the dice', () => {
  // Overlap of the hits of two unlike drawings, 1 when they are the same.
  const likeness = extra => {
    const [a, b] = [five, defaultsFor(cellarium)].map(
      p =>
        new Set(
          rhythm({
            ...cells(31, []),
            ...Object.fromEntries(Object.entries(p).filter(([k]) => /^(seed|live)/.test(k))),
            ...extra,
          }).flatMap((steps, lane) => steps.map(step => lane + ':' + step)),
        ),
    )
    const both = [...a].filter(x => b.has(x)).length
    return both / (a.size + b.size - both)
  }
  assert.ok(
    likeness({ ...born, wrapX: 397, wrapY: 422 }) < 0.35,
    String(likeness({ ...born, wrapX: 397, wrapY: 422 })),
  )
})
test('Cellarium grows on past the bar and joins its edges', () => {
  // A glider needs 4 generations for one cell. On a joined board of 8 it is
  // home after 32, on an open one it is stuck in the corner long before.
  const glider = cells(8, [' x', '  x', 'xxx'])
  const all = {
    ...born,
    ...glider,
    length: 128,
    copy: 1,
    repeats: 4,
    wrapX: 100,
    wrapY: 0,
  }
  const joined = rhythm(all, 8)
  const half = joined.map(steps => steps.filter(step => step >= 4 && step < 60))
  assert.ok(count(half) > 20)
  // Columns repeat after 32 steps, so every drum plays the same 32 again.
  for (const steps of joined)
    assert.deepEqual(
      steps.filter(s => s >= 36 && s < 64).map(s => s - 32),
      steps.filter(s => s >= 4 && s < 32),
    )
  const open = rhythm({ ...all, edge: 0 }, 8)
  assert.ok(open.every(steps => steps.every(step => step < 32)))
  // Two bars of a cycle of 32 are not one bar twice.
  const added = defaultsFor(cellarium)
  assert.equal(cellarium.cycle(added), 2)
  const [one, two] = [0, 16].map(from =>
    rhythm(added, 2).map(steps => steps.filter(s => s >= from && s < from + 16).map(s => s - from)),
  )
  assert.notDeepEqual(one, two)
})
test('Cellarium programs sound, stay below full scale and loop without a click', () => {
  for (const patch of [defaultsFor(cellarium), ...cellarium.presets.map(p => patchFor(cellarium, p.patch))]) {
    assert.equal(patch.strike, 1)
    const { first, left, right, notes, bars } = sound(cellarium, patch)
    assert.ok(notes.length >= 16 * bars * 0.9, String(notes.length))
    assert.ok(new Set(notes.map(hit => hit.lane)).size >= 6)
    for (const side of [left, right]) {
      assert.ok(side.every(Number.isFinite))
      assert.ok(peak(side) < 1 && peak(side) > 0.05)
    }
    // Bound both joins by the maximum sample step of a 1.2 kHz sine
    // at the same rate and peak level, independently on each channel.
    const blank = () => new Float32Array(rate * 2 * bars)
    const finite = {
      ...score(bars, [], []),
      notes,
      scheduled: true,
      rate,
      root: 440,
      sources: [],
      left: blank(),
      right: blank(),
    }
    cellarium.render(patch, finite)
    for (const [key, side] of Object.entries({ left, right })) {
      const limit = peak(side) * 2 * Math.sin((Math.PI * 1200) / rate)
      assert.ok(Math.abs(side[0] - side.at(-1)) < limit)
      assert.ok(Math.abs(side[0] - first[key].at(-1)) < limit)
      assert.equal(Math.abs(finite[key].at(-1)), 0)
      assert.ok(Math.abs(finite[key].at(-2)) < limit)
    }
  }
})
test('Cellarium moves every drum with its own LFO', () => {
  const flat = {
    ...defaultsFor(cellarium),
    toneDepth: 0,
    echoDepth: 0,
    repeats: 0,
  }
  const moving = extra => sound(cellarium, { ...flat, toneSpeed: 5, toneDepth: 80, ...extra }).left
  const [together, apart] = [moving({ toneSpread: 0 }), moving({ toneSpread: 45 })]
  assert.ok(together.some((x, i) => Math.abs(x - apart[i]) > 0.01))
  // The pitch dial moves all eight, and an octave up is another sound.
  assert.notDeepEqual(sound(cellarium, { ...flat, transpose: 12 }).left, sound(cellarium, flat).left)
})
test('The rates of Cellarium in bars follow the bar, and its note values do not', () => {
  const names = cellarium.dials.find(d => d.key === 'toneSpeed').choices
  const hits = processDevice(cellarium, defaultsFor(cellarium), score(1, [], [])).notes
  // Sixteen steps, as one bar or as several shorter ones.
  const play = (bank, name, bars, drums) => {
    const blank = () => new Float32Array(rate * 2)
    const [left, right] = [blank(), blank()]
    const patch = { ...defaultsFor(cellarium), mix: 50, drums, [bank + 'Speed']: names.indexOf(name), [bank + 'Depth']: 100 }
    const other = bank === 'tone' ? 'echo' : 'tone'
    cellarium.render({ ...patch, [other + 'Depth']: 0 }, {
      ...score(bars, [], [], 16 / bars),
      notes: hits, scheduled: true, open: true, rate, root: 440, sources: [], left, right,
    })
    return left
  }
  for (const drums of [0, 1])
    for (const bank of ['tone', 'echo']) {
      const bar = play(bank, '1 bar', 1, drums)
      assert.ok(peak(bar) > 0.05)
      assert.deepEqual(play(bank, '2 bars', 2, drums), bar, bank)
      assert.deepEqual(play(bank, '4 bars', 4, drums), bar, bank)
      assert.notDeepEqual(play(bank, '1 bar', 2, drums), bar, bank)
      assert.deepEqual(play(bank, '1/4', 2, drums), play(bank, '1/4', 1, drums), bank)
    }
})
/** One bar of the linked kit from given hits. Nothing bends or sends but what
 * the patch adds: all drums at 220 Hz, a middle decay and no kick. */
const kit = (hits, extra, hz = 24000, tempo = 120) => {
  const patch = {
    ...defaultsFor(cellarium),
    drums: 1,
    level: 100,
    mix: 0,
    drive: 0,
    fmScale: 0,
    decayScale: 100,
    feedback: 0,
  }
  for (const { key, value } of cellarium.dials) if (/Mod$|Mute\d$/.test(key)) patch[key] = 0 * value
  for (let i = 0; i < 8; i++)
    Object.assign(patch, {
      ['pitch' + i]: 57,
      ['kick' + i]: 0,
      ['ring' + i]: 0,
      ['decay' + i]: 483,
      ['gain' + i]: 100,
    })
  Object.assign(patch, extra)
  const [left, right] = [new Float32Array(hz * 2), new Float32Array(hz * 2)]
  const notes = hits.map(([at, lane, note = 36 + lane]) => ({
    at,
    lane,
    note,
    length: 0.5,
    velocity: 127,
  }))
  cellarium.render(patch, {
    ...score(1, [], []),
    notes,
    tempo,
    scheduled: true,
    open: true,
    rate: hz,
    root: 440,
    sources: [],
    left,
    right,
  })
  const level = (from, to, side = left) =>
    Math.hypot(...side.subarray(from * hz, to * hz)) / Math.sqrt((to - from) * hz)
  return { left, right, level }
}
test('Cellarium drums keep the laws of pitch, decay and level of the original', () => {
  const plain = kit([[0, 0]])
  const ups = plain.left.filter((x, i, all) => i > 0 && i < 4800 && x >= 0 && all[i - 1] < 0).length
  assert.ok(Math.abs(ups / 0.2 - 220) <= 5, String(ups))
  // At this pitch half the knob and half the bar are 37.5 dB over a millisecond, 75 ms.
  const fall = Math.log(plain.level(0.05, 0.1) / plain.level(0.125, 0.175))
  assert.ok(Math.abs(0.075 / fall - 0.075) < 0.004, String(0.075 / fall))
  // Three octaves up is 36 of 107 semitones, so 5 dB less, and a shorter fall.
  const high = kit([[0, 0]], { pitch0: 93 })
  const step = 20 * Math.log10(high.level(0.002, 0.006) / plain.level(0.002, 0.006))
  assert.ok(step < -3 && step > -8, String(step))
  assert.ok(high.level(0.1, 0.15) < plain.level(0.1, 0.15) / 4)
})
test('Cellarium drums bend each other, and an echo opens on its own hit', () => {
  // Drum 5 never strikes. Its pitch reaches drum 0 through FM or ring only.
  const differ = extra => {
    const [a, b] = [57, 80].map(pitch4 => kit([[0, 0]], { ...extra, pitch4 }).left)
    return Math.max(...a.map((x, i) => Math.abs(x - b[i])))
  }
  assert.equal(differ({}), 0)
  assert.ok(differ({ fmScale: 100, fm0: 80 }) > 0.05)
  assert.ok(differ({ ring0: 80 }) > 0.05)
  // Drum 5 has no level here, and only its echo is on. It lets drum 0 through when it strikes.
  const mutes = Object.fromEntries([0, 1, 2, 3, 5, 6, 7].map(i => ['echoMute' + i, 1]))
  const sends = {
    mix: 100,
    gain4: 0,
    shift4: 0,
    delay4: 0,
    grain4: 20,
    filter4: 40,
    tail4: 60,
    return4: 100,
    ...mutes,
  }
  const echo = kit(
    [
      [0, 0],
      [2, 4],
    ],
    { decay0: 950, decayScale: 200, ...sends },
  )
  assert.equal(echo.level(0, 0.24), 0)
  assert.ok(echo.level(0.26, 0.4) > 0.01, String(echo.level(0.26, 0.4)))
  // Kit sends each drum only to its own echo.
  assert.equal(
    kit(
      [
        [0, 0],
        [2, 4],
      ],
      { ...sends, drums: 0 },
    ).level(0, 2),
    0,
  )
})
test('Cellarium drums at full bend, drive and feedback stay whole and end in silence', () => {
  const most = { drive: 100, fmScale: 200, feedback: 95 }
  for (let i = 0; i < 8; i++)
    Object.assign(most, {
      ['kick' + i]: 100,
      ['fm' + i]: 100,
      ['ring' + i]: 100,
      ['decay' + i]: 15,
    })
  const all = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [i / 4, i])
  for (const mix of [0, 100]) {
    const long = kit(all, { ...most, mix, decayScale: 200, release: 100 })
    for (const side of [long.left, long.right]) {
      assert.ok(side.every(Number.isFinite))
      assert.ok(peak(side) <= 1 && peak(side) > 0.05, String(peak(side)))
    }
    assert.equal(kit(all, { ...most, mix, decayScale: 10, release: -100 }).level(1, 2), 0)
  }
})

// Rock Echo, Ribbon Bend, Light Log and Foam Curve
const one = (id, patch, notes, { bars = 1, controls = [] } = {}) =>
  processDevice(
    deviceBank.get(id),
    { ...defaultsFor(deviceBank.get(id)), ...patch },
    {
      length: 16 * bars,
      bars,
      tempo: 120,
      channel: 1,
      notes,
      controls,
    },
  )
/** 64 turns of a wobble over one note, 8 points a turn, as Bay Light writes it. */
const wobble = Array.from({ length: 512 }, (_, i) => Math.sin((i / 8) * 2 * Math.PI))
/** Turns a second of a bend, for a note of so many sixteenths at 120 BPM. */
const turns = hit => {
  const { bend } = hit.curves
  const ups = bend.filter((v, i) => i && v >= 0 && bend[i - 1] < 0).length
  return ups / (hit.length * 0.125)
}

test('Rock Echo carries echoes over the loop and lets them fade out', () => {
  const key = [{ at: 12, length: 1, note: 60, velocity: 100 }]
  const patch = { steps: 4, pitch: 0, repeats: 3, strength: 100, feedback: 25 }
  // The first 500 ms echo of a key at 1500 ms falls at the end of a two-second bar.
  assert.equal(one('rockecho', { ...patch, wrap: 0 }, key).notes.length, 1)
  assert.deepEqual(
    one('rockecho', { ...patch, wrap: 1 }, key).notes.map(h => [h.at, h.velocity]),
    [
      [0, 100],
      [4, 50],
      [8, 25],
      [12, 100],
    ],
  )
  // Cut leaves out the echoes past the end and changes none of the others.
  assert.deepEqual(
    one('rockecho', { ...patch, wrap: 0 }, [{ ...key[0], at: 0 }]).notes.map(h => [h.at, h.velocity]),
    [
      [0, 100],
      [4, 100],
      [8, 50],
      [12, 25],
    ],
  )
  // An echo that lands on its own note after a whole loop does not double it.
  assert.equal(one('rockecho', { ...patch, wrap: 1, repeats: 4 }, key).notes.length, 4)
  // The original fades 100 100 70 49 34 24 16 11 7 4 2 1 with its dial at 50.
  const long = deviceBank.get('rockecho').presets.find(p => p.name === 'Long valley').patch
  assert.equal(long.feedback, 50)
  const chain = one('rockecho', long, [{ at: 0, length: 1, note: 60, velocity: 100 }], { bars: 4 })
  assert.deepEqual(
    chain.notes.map(h => h.velocity),
    [100, 100, 70, 49, 34, 24, 16, 11, 7, 4, 2, 1],
  )
})
test('A fast wobble keeps its speed in Ribbon Bend and in the echoes', () => {
  const note = [{ at: 0, length: 16, note: 60, velocity: 100, curves: { bend: wobble } }]
  // The count can miss one turn at the end of the note.
  const near = (value, aim) => assert.ok(Math.abs(value - aim) < aim * 0.07, value + ' is not ' + aim)
  near(turns(note[0]), 32)
  near(turns(one('ribbonbend', {}, note).notes[0]), 32)
  const short = [{ ...note[0], length: 8 }]
  near(turns(short[0]), 64)
  const echo = extra =>
    one('rockecho', { dry: 0, steps: 1, repeats: 1, pitch: 0, bend: 100, ...extra }, short).notes[0]
  // Carry reads the whole curve. At 74 % length it wobbles 1.35 times as fast as
  // the note, and In time keeps the speed.
  near(turns(echo({ expression: 1, width: 100 })), 64)
  near(turns(echo({ expression: 1, width: 74 })), 64 / 0.74)
  for (const width of [50, 74, 100]) near(turns(echo({ expression: 2, width })), 64)
})
test('Foam Curve takes over the controller it drives', () => {
  const lane = [2, 6, 10].map(at => ({ at, cc: 74, value: 5 }))
  const other = [{ at: 3, cc: 1, value: 9 }]
  const key = [{ at: 1, length: 4, note: 60, velocity: 100 }]
  const early = [{ at: 0.5, cc: 74, value: 33 }]
  const values = extra => one('foamcurve', extra, key, { controls: [...early, ...lane, ...other] }).controls
  assert.equal(values({ takeover: 0 }).filter(c => c.cc === 74 && c.value === 5).length, 3)
  const own = values({})
  assert.equal(own.filter(c => c.cc === 74 && c.value === 5).length, 0)
  // Events before the first strike and other controllers pass.
  assert.deepEqual(own.filter(c => c.cc === 74)[0], early[0])
  assert.deepEqual(
    own.filter(c => c.cc === 1),
    other,
  )
  assert.ok(own.length > 10)
})
test('Light Log freezes and clears anywhere in a long cycle', () => {
  const log = deviceBank.get('lightlog')
  for (const key of ['hold', 'since']) assert.equal(patchFor(log, { [key]: 383.5 })[key], 383.5)
  // Press the two buttons of the panel at step 40 of four bars.
  const marks = {}
  const html = (strings, ...values) => ({ strings, values })
  const view = log.face({
    ...score(4, [], []),
    html,
    svg: html,
    patch: defaultsFor(log),
    tick: 40,
    now: () => 40,
    change: v => Object.assign(marks, v),
  })
  for (const name of ['Freeze', 'Clear log']) drawnKeys(view).find(k => k.name === name).press()
  assert.deepEqual(marks, { hold: 40, since: 40, page: 1 })
})

// Orbit Loom and Orbit Rain
const played = (id, patch, extra) =>
  one(id, patch, [], extra)
    .notes.map(h => [h.at, h.note, h.velocity])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
/** The text and attribute values of a panel, without a browser. */
function panel(d, patch, tick, bars = d.cycle?.(patch) ?? 1, notes = []) {
  const text = []
  const html = (strings, ...values) => ({ strings, values })
  const walk = part => {
    if (part?.strings)
      part.strings.forEach((s, i) => {
        text.push(s)
        walk(part.values[i])
      })
    else if (Array.isArray(part)) part.forEach(walk)
    else if (part !== null && part !== undefined && typeof part !== 'function') text.push(String(part))
  }
  walk(
    d.face({
      ...score(bars, [], []),
      notes,
      html,
      svg: html,
      patch,
      tick,
      now: () => tick,
      change() {},
    }),
  )
  return text.join('')
}

test('Orbit Loom plays the notes of the original over four bars', () => {
  // Five objects in E blues, two turns a bar, full Depth on 1/16, Spiral 50%.
  // Worked out with a script of the original's own rule.
  const original = [
    [0, 57, 80],
    [0, 67, 64],
    [5, 55, 65],
    [5, 67, 64],
    [7, 57, 80],
    [9, 55, 65],
    [10, 46, 95],
    [10, 67, 64],
    [13, 55, 65],
    [13, 57, 80],
    [15, 67, 64],
    [16, 58, 94],
    [17, 55, 65],
    [19, 46, 95],
    [20, 57, 80],
    [20, 67, 64],
    [21, 55, 65],
    [25, 55, 65],
    [25, 67, 64],
    [26, 57, 80],
    [28, 46, 95],
    [29, 55, 65],
    [30, 67, 64],
    [32, 57, 80],
    [32, 58, 94],
    [33, 55, 65],
    [35, 67, 64],
    [37, 46, 95],
    [37, 55, 65],
    [39, 57, 80],
    [40, 67, 64],
    [41, 55, 65],
    [45, 55, 65],
    [45, 57, 80],
    [45, 67, 64],
    [47, 46, 95],
    [47, 58, 94],
    [49, 55, 65],
    [50, 67, 64],
    [52, 57, 80],
    [53, 55, 65],
    [54, 67, 64],
    [56, 46, 95],
    [57, 55, 65],
    [58, 57, 80],
    [59, 67, 64],
    [61, 55, 65],
    [63, 58, 94],
  ]
  const patch = {
    ladder: 1,
    fit: 1,
    fan: 0,
    objects: 5,
    cycle: 2,
    depth: 100,
    curve: 3,
    length: 95,
    allSpiral: 50,
    allTilt: 20,
    allStep: 26,
    allRise: -22,
    pitch: 56,
    span: 12,
    velocity: 80,
    range: 30,
    tonic: 4,
    scale: 15,
    fade: 0,
    repeats: 2,
  }
  assert.deepEqual(played('orbitloom', patch, { bars: 4 }), original)
  const opening = processDevice(
    deviceBank.get('orbitloom'),
    { ...defaultsFor(deviceBank.get('orbitloom')), ...patch },
    { ...score(4, [], []), first: true },
  )
  assert.deepEqual(
    opening.notes.map(h => [h.at, h.note, h.velocity]).sort((a, b) => a[0] - b[0] || a[1] - b[1]),
    original.filter(([at]) => at > 0),
  )
  // The second bar goes on from the first and does not repeat it.
  const [first, second] = [0, 1].map(bar =>
    original.filter(([at]) => at >= bar * 16 && at < bar * 16 + 16).map(([at, note]) => [at % 16, note]),
  )
  assert.notDeepEqual(first, second)
})
test('Orbit Loom keeps the note that falls on the end of a run', () => {
  // One path a degree past the top, full Depth: it crosses just before a beat.
  const path = {
    objects: 1,
    ladder: 0,
    fan: 0,
    phase0: 1,
    cycle: 0,
    depth: 100,
    spiral: 0,
    scale: 0,
    chord: 0,
    repeats: 1,
  }
  const times = extra => played('orbitloom', { ...path, ...extra }, { bars: 2 }).map(([at]) => at)
  assert.deepEqual(times({}), [0, 4, 8, 12, 16, 20, 24, 28])
  // Every bar is a run of one bar, and keeps it too.
  assert.deepEqual(times({ repeats: 0 }), [0, 4, 8, 12, 16, 20, 24, 28])
  // A turn that ends exactly with the run is heard once, at its start.
  assert.deepEqual(times({ phase0: 0 }), [0, 4, 8, 12, 16, 20, 24, 28])
  assert.deepEqual(times({ phase0: 0, ladder: 1, allSpiral: 0 }), [0, 4, 8, 12, 16, 20, 24, 28])
})
test('Orbit Loom fits up, reaches the long steps and holds 128 objects', () => {
  const alone = {
    objects: 1,
    ladder: 0,
    fit: 0,
    fan: 0,
    spiral: 0,
    span: 0,
    scale: 1,
    tonic: 0,
    chord: 0,
    cycle: 0,
  }
  const key = extra => played('orbitloom', { ...alone, ...extra })[0][1]
  // F sharp in C major goes down to F by the nearest rule and up to G by the other.
  assert.deepEqual([key({ pitch: 66 }), key({ pitch: 66, fit: 1 }), key({ pitch: 67, fit: 1 })], [65, 67, 67])
  const names = deviceBank.get('orbitloom').dials.find(d => d.key === 'scale').choices
  assert.equal(names[13], 'Custom')
  const scale = name => {
    const patch = {
      objects: 128,
      fan: 0,
      ladder: 1,
      fit: 1,
      allStep: 60,
      span: 40,
      pitch: 64,
      tonic: 0,
      cycle: 0,
      chord: 0,
      scale: names.indexOf(name),
    }
    return [...new Set(played('orbitloom', patch).map(([, note]) => note % 12))].sort((a, b) => a - b)
  }
  assert.deepEqual(scale('Blues'), [0, 3, 5, 6, 7, 10])
  assert.deepEqual(scale('Enigmatic'), [0, 1, 4, 6, 8, 10, 11])
  assert.deepEqual(scale('Four semitones'), [0, 4, 8])
  // 2/1T is a third of four bars.
  const long = played(
    'orbitloom',
    { ...alone, cycle: 6, phase0: -20, depth: 100, grid: 16, repeats: 2 },
    { bars: 4 },
  )
  assert.deepEqual(
    long.map(([at]) => Number(at.toFixed(3))),
    [21.333, 42.667],
  )
  const crowd = one(
    'orbitloom',
    {
      ladder: 1,
      fan: 0,
      objects: 128,
      cycle: 0,
      speed: 200,
      allSpiral: 100,
      repeats: 4,
    },
    [],
    { bars: 16 },
  ).notes
  assert.equal(crowd.length, 8192)
  // The last bar has its own room and is not the one that goes silent.
  assert.equal(crowd.filter(h => h.at >= 240).length, 512)
})
test('Orbit programs run over their bars and draw the bar that plays', () => {
  for (const id of ['orbitloom', 'orbitrain']) {
    const d = deviceBank.get(id)
    for (const patch of [defaultsFor(d), ...d.presets.map(p => patchFor(d, p.patch))]) {
      const bars = d.cycle(patch)
      assert.ok(bars >= 4)
      const notes = one(id, patch, [], { bars }).notes
      for (const h of notes)
        assert.ok(
          h.at >= 0 &&
            h.length > 0 &&
            h.at + h.length <= 16 * bars + 1e-6 &&
            Number.isInteger(h.note) &&
            h.note >= 0 &&
            h.note <= 127 &&
            Number.isInteger(h.velocity) &&
            h.velocity >= 1 &&
            h.velocity <= 127,
        )
      const perBar = Array.from(
        { length: bars },
        (_, bar) => notes.filter(h => Math.floor(h.at / 16) === bar).length,
      )
      assert.ok(
        perBar.every(n => n > 0),
        perBar.join(),
      )
      for (const tick of [-1, 3.5, 16 * bars - 1])
        assert.doesNotMatch(panel(d, patch, tick), /NaN|undefined|Infinity/)
    }
  }
  const dials = panel(
    deviceBank.get('orbitloom'),
    { ...defaultsFor(deviceBank.get('orbitloom')), ladder: 1 },
    0,
  )
  assert.match(dials, /Pitch step of all/)
  assert.doesNotMatch(dials, /aria-label=Pitch step type/)
})

// Windsock and Tide Glass
/** The value a controller holds at a time. */
const held = (controls, cc, at) => controls.filter(c => c.cc === cc && c.at <= at + 1e-9).at(-1)?.value
/** Bar 11 of 12 equal ones, worked out without any loop. */
const settled = (id, patch, notes) => {
  const d = deviceBank.get(id)
  const all = Array.from({ length: 12 }, (_, bar) => notes.map(h => ({ ...h, at: h.at + 16 * bar }))).flat()
  const { controls } = d.process(
    { ...defaultsFor(d), ...patch },
    { length: 192, bars: 12, tempo: 120, channel: 1, notes: all, controls: [] },
  )
  return at => held(controls, patch.cc, 160 + at)
}

test('Windsock follows pressure, bend and slide while a key is down', () => {
  const straight = { inCurve: 0, outCurve: 0, linked: 0 }
  // Pressure swells from 0 to 127 over the bar. The note itself stores a 40.
  const swell = [
    {
      at: 0,
      length: 16,
      note: 60,
      velocity: 100,
      pressure: 40,
      curves: { pressure: Array.from({ length: 128 }, (_, i) => i) },
    },
  ]
  const send = (extra, notes = swell) => one('windsock', { ...straight, input1: 3, ...extra }, notes).controls
  assert.deepEqual(
    send({ moves: 0 }).map(c => c.value),
    [40],
  )
  const moves = send({ moves: 1 })
  assert.deepEqual(
    [0, 4, 8, 12, 15.9].map(at => held(moves, 21, at)),
    [0, 32, 64, 96, 127],
  )
  // The newest key has the say until it is let go.
  const both = [...swell, { at: 4, length: 4, note: 64, velocity: 100, pressure: 5 }]
  const shared = send({ moves: 1 }, both)
  assert.deepEqual(
    [3.9, 5, 7.9, 8.2].map(at => held(shared, 21, at)),
    [31, 5, 5, 65],
  )
  // 24 semitones over a span of 12 leave the range at its end.
  const bend = [
    {
      at: 0,
      length: 16,
      note: 60,
      velocity: 100,
      curves: { bend: [-24, -6, 0, 6, 24] },
    },
  ]
  assert.deepEqual(
    send({ moves: 1, input1: 2 }, bend).map(c => c.value),
    [0, 32, 64, 95, 127],
  )
})
test('Windsock goes on across the loop', () => {
  const notes = [
    { at: 2, length: 1, note: 60, velocity: 20 },
    { at: 14, length: 1, note: 60, velocity: 120 },
  ]
  const patch = { inCurve: 0, outCurve: 0, linked: 0, rise: 4, fall: 4 }
  // Restart begins every pass at the bottom of the range.
  assert.equal(held(one('windsock', { ...patch, repeats: 0 }, notes).controls, 21, 2), 0)
  for (const mode1 of [0, 1, 2]) {
    const { controls } = one('windsock', { ...patch, mode1, repeats: 1 }, notes)
    const long = settled('windsock', { ...patch, mode1, cc: 21 }, notes)
    for (let at = 0; at < 16; at += 0.5) {
      const value = held(controls, 21, at)
      assert.ok(Math.abs(value - long(at)) <= 1, [mode1, at, value, long(at)].join(' '))
    }
  }
})
test('Tide Glass carries a release and its echoes over the loop', () => {
  const key = [{ at: 12, length: 3, note: 60, velocity: 100 }]
  const patch = {
    velocity: 0,
    attack: 0,
    decay: 0,
    sustain: 100,
    release: 8,
    base: 0,
    amount: 100,
  }
  // Let go at step 15 of 16 with 8 steps of release. Cut falls to 0 at the loop.
  const cut = one('tideglass', { ...patch, wrap: 0 }, key).controls
  assert.deepEqual([held(cut, 20, 15.94), cut.at(-1).value], [112, 0])
  for (const extra of [
    {},
    { repeat: 2, interval: 4 },
    { repeat: 1, interval: 2 },
    { repeat: 1, interval: 2, gate: 0 },
  ]) {
    const { controls } = one('tideglass', { ...patch, ...extra, wrap: 1 }, key)
    const long = settled('tideglass', { ...patch, ...extra, cc: 20 }, key)
    for (let at = 0; at < 15.9; at += 0.25)
      assert.equal(held(controls, 20, at), long(at), JSON.stringify(extra) + ' ' + at)
  }
  // A start that waits for the next grid line can wait for the loop.
  const late = { ...patch, align: 1, interval: 16 }
  assert.equal(one('tideglass', { ...late, wrap: 0 }, key).controls.length, 0)
  assert.equal(held(one('tideglass', { ...late, wrap: 1 }, key).controls, 20, 0), 127)
})
test('The document codec preserves device files byte for byte', () => {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  const docs = new MusicDocuments(project, transport)
  try {
    const ids = 'cellarium orbitloom orbitrain rockecho ribbonbend foamcurve windsock tideglass'.split(' ')
    const last = d => patchFor(d, d.presets.at(-1).patch)
    for (const [i, add] of ids.entries()) project.sequence.editChain(i + 1, { add })
    const fresh = docs.save()
    for (const [i, id] of ids.entries())
      project.sequence.editChain(i + 1, {
        configure: id,
        patch: last(deviceBank.get(id)),
      })
    const edited = docs.save()
    for (const file of [fresh, edited, fresh]) {
      docs.load(file)
      assert.equal(docs.save(), file)
      for (const [i, id] of ids.entries()) {
        const d = deviceBank.get(id)
        assert.deepEqual(
          project.sequence.chain(i + 1).patches[id],
          file === edited ? last(d) : defaultsFor(d),
        )
      }
    }
  } finally {
    transport.close()
    project.close()
  }
})

// Glacier Mill 77
test('Glacier Mill makes grains of up to two seconds that always overlap', () => {
  const mill = rackDevices.glaciermill
  /** A song with grains at their plain length and any other settings, opened the way every song is. */
  const open = seed => {
    const slot = fresh('glaciermill')
    slot.patch.size = 1
    for (const { key, min, max } of mill.dials)
      if (key !== 'size') slot.patch[key] = min + Math.floor(draw(key, seed) * (max - min + 1))
    return readRack(JSON.parse(JSON.stringify({ glaciermill: slot }))).glaciermill.patch
  }
  // A saved song holds the length, also of a device nobody has touched.
  const kept = patch =>
    readRack(JSON.parse(JSON.stringify({ glaciermill: { ...fresh('glaciermill'), patch } }))).glaciermill
      .patch
  assert.equal(kept(open(0)).size, 1)
  assert.equal(kept(fresh('glaciermill').patch).size, 2)
  const grains = Array.from({ length: 64 }, (_, seed) => grain(open(seed), seed * 1.7, seed))
  assert.equal(digest(rounded(grains)), '94c9c93db31a838b')
  // The first program had grains of 2 / 18 s. The original starts at 250 ms.
  const steady = {
    ...fresh('glaciermill').patch,
    jitter: 0,
    lfo: 0,
    stereo: 0,
  }
  const length = patch => Math.round(1000 * grain(patch, 0, 1).left)
  assert.deepEqual(
    [length({ ...steady, size: 1 }), length(steady), length({ ...steady, rate: 4, size: 4 })],
    [111, 222, 2000],
  )
  // Two grains overlap at every length, so the level stays.
  for (const size of [1, 2, 4]) {
    const g = grain({ ...steady, size }, 0, 1)
    assert.ok(Math.abs(g.left / g.hop - 2) < 1e-9)
  }
  for (const { name, patch } of mill.presets) assert.ok(patch.size >= 1, name)
})

const hit = (at, length = 1, velocity = 100, note = 60) => ({
  at,
  length,
  velocity,
  note,
})
const live = (id, changes, notes = [], extra = {}) => {
  const d = deviceBank.get(id)
  const p = patchFor(d, { ...defaultsFor(d), ...changes })
  return processDevice(d, p, {
    ...score(extra.bars ?? 1, [], []),
    notes,
    ...extra,
  })
}
const straight = { inCurve: 0, outCurve: 0, linked: 0, knee: 0 }
const single = {
  objects: 1,
  ladder: 1,
  allSpiral: 0,
  fan: 0,
  span: 0,
  cycle: 2,
  depth: 0,
}
const drop = { drops: 1, orbit: 3, rateSpan: 0, pull: 0 }
const full = {
  velocity: 0,
  attack: 0,
  decay: 0,
  sustain: 100,
  base: 0,
  amount: 100,
  release: 4,
}
for (const [id, p, key, begins, after] of [
  ['rockecho', { steps: 4, pitch: 0, repeats: 1 }, hit(12), 12, 0],
  ['orbitloom', single, null, 8, 0],
  ['orbitrain', drop, null, 4, 0],
  ['tideglass', full, hit(14), 14, 0],
  ['windsock', straight, hit(12), 12, 0],
]) {
  test(id + ' distinguishes the opening score from the repeat in the sequencer', () => {
    const s = new StepSequence()
    s.clock(120, 16)
    if (key)
      s.setStep(1, 1 + key.at, {
        note: key.note,
        velocity: key.velocity,
        gate: 100,
      })
    s.editChain(1, { add: id })
    s.editChain(1, { configure: id, patch: p })
    const cc = id === 'windsock' || id === 'tideglass'
    assert.deepEqual(
      s.laps(() => s.score(1)[cc ? 'controls' : 'notes'][0]?.at),
      [begins, after],
    )
    const start = () => s.messages().filter(e => (cc ? e.automation : e.bytes[0] === 144))[0].seconds
    assert.deepEqual(s.laps(start), [begins / 8, after / 8])
  })
}

test('No early control takeover or baseline from the end on the opening pass', () => {
  for (const [id, p, cc] of [
    ['windsock', straight, 21],
    ['tideglass', full, 20],
  ]) {
    const controls = [
      { at: 2, cc, value: 10 },
      { at: 15, cc, value: 82 },
    ]
    const opening = live(id, p, [hit(12)], { controls, first: true })
    assert.deepEqual(
      opening.controls.filter(c => c.at < 12),
      controls.slice(0, 1),
    )
  }
  assert.equal(held(live('tideglass', full, [hit(14)]).controls, 20, 0), 95)
})
test('Tide Glass waits for alignment on the opening and remembers a grid four laps away', () => {
  const grid = { ...full, align: 1, interval: 16 }
  assert.deepEqual(live('tideglass', grid, [hit(1)], { length: 4, first: true }).controls, [])
  assert.equal(held(live('tideglass', grid, [hit(1)], { length: 4 }).controls, 20, 0), 127)
  const s = new StepSequence()
  s.clock(120, 4)
  s.setStep(1, 2, { velocity: 100 })
  s.editChain(1, { add: 'tideglass' })
  s.editChain(1, { configure: 'tideglass', patch: grid })
  const controls = s.laps(() => s.messages().filter(e => e.automation && e.bytes[1] === 20))
  assert.deepEqual(controls.slice(0, 4), [[], [], [], []])
  assert.equal(controls[4][0].seconds, 0)
  assert.equal(controls[4][0].bytes[2], 127)
})

test('Tide Glass waits for the actual Rock Echo tap before aligning it', () => {
  const s = new StepSequence()
  s.clock(120, 4)
  s.setStep(1, 2, { velocity: 100 })
  s.editChain(1, { add: 'rockecho' })
  s.editChain(1, { configure: 'rockecho', patch: { dry: 0, steps: 4, repeats: 1, wrap: 1 } })
  s.editChain(1, { add: 'tideglass' })
  s.editChain(1, { configure: 'tideglass', patch: { ...full, align: 1, interval: 16 } })
  const controls = s.laps(() => s.messages().filter(e => e.automation && e.bytes[1] === 20))
  // One lap for the tap, then four for the grid.
  assert.equal(controls.findIndex(events => events.length), 5)
  assert.equal(controls[5][0].seconds, 0)
  assert.equal(controls[5][0].bytes[2], 127)
})

test('Rock Echo adds one generation per pass of a four-step pattern', () => {
  const s = new StepSequence()
  s.clock(120, 4)
  s.setStep(1, 1, { note: 60, velocity: 100 })
  s.editChain(1, { add: 'rockecho' })
  s.editChain(1, { configure: 'rockecho', patch: { steps: 4, pitch: 1, repeats: 4, feedback: 100 } })
  const keys = () => s.score(1).notes.map(h => h.note)
  const all = [60, 61, 62, 63, 64]
  assert.deepEqual(s.laps(keys), all.map((_, i) => all.slice(0, i + 1)))
  assert.deepEqual(s.laps(keys, 2, 2), [[60, 61, 62]], 'joining on the third pass')
})

const ramp = Array.from({ length: 128 }, (_, i) => i)
const moving = {
  ...hit(14, 4),
  curves: { pressure: ramp, timbre: ramp.toReversed() },
}
for (const id of ['ribbonbend', 'foamcurve', 'windsock']) {
  test(id + ' carries the original four-step gesture over the bar without a second attack', () => {
    const controls = [15, 17].map(at => ({ at, cc: 74, value: 5 }))
    const p = {
      ...{
        ribbonbend: { pressureCurve: 0 },
        windsock: { ...straight, input1: 3 },
      }[id],
    }
    const out = live(id, p, [moving], { bars: 2, controls, first: true })
    assert.deepEqual(
      out.notes.map(n => [n.at, n.length]),
      [[14, 4]],
    )
    assert.deepEqual(out.notes[0].curves.pressure, ramp)
    if (id === 'windsock') {
      assert.equal(held(out.controls, 21, 17), 96)
      assert.equal(held(out.controls, 21, 18), 127)
      const slide = live(id, { ...straight, input1: 8 }, [moving], {
        bars: 2,
        first: true,
      })
      assert.deepEqual(
        [14, 16, 17, 18].map(at => held(slide.controls, 21, at)),
        [127, 63, 31, 0],
      )
    }
    if (id === 'foamcurve') {
      const reference = live(id, p, [{ ...moving, at: 0 }]).controls
      for (const t of [1.75, 1.99999, 2, 3, 3.99, 4])
        assert.equal(held(out.controls, 74, t + 14), held(reference, 74, t), 'step ' + t)
      assert.ok(!out.controls.some(e => e.value === 5))
    }
  })
}
test('Foam Curve keeps its controller in the bars after a strike', () => {
  const track = [
    { at: 1, cc: 74, value: 122 },
    { at: 15, cc: 74, value: 123 },
    { at: 25, cc: 74, value: 124 },
    { at: 26, cc: 3, value: 9 },
    { at: 47, cc: 74, value: 125 },
  ]
  // The only strike is in the second of four bars.
  const run = (extra, more = []) =>
    live('foamcurve', extra, [hit(14, 2)], { bars: 4, length: 48, controls: [...more, ...track] }).controls
  const left = controls => track.filter(c => controls.some(o => o.at === c.at && o.value === c.value)).map(c => c.at)
  assert.deepEqual(left(run({ takeover: 1 })), [1, 26])
  assert.deepEqual(left(run({ takeover: 0 })), track.map(c => c.at))
  // It owns nothing after a strike that it had no room to answer.
  const crowd = Array.from({ length: 1024 }, (_, i) => ({ at: 12 + i / 1024, cc: 5, value: i % 2 }))
  assert.deepEqual(left(run({ takeover: 1 }, crowd)).filter(at => at >= 24), [25, 26, 47])
})
test('Foam Curve leaves the only writer alone when two sends have just one slot', () => {
  const controls = Array.from({ length: 1024 }, (_, i) => ({
    at: (i + 1) / 128,
    cc: i === 1023 ? 74 : 3,
    value: 7,
  }))
  assert.deepEqual(live('foamcurve', { cc2: 55 }, [hit(0, 2)], { controls }).controls, controls)
})
test('Windsock sees every bend point and preserves extremes when full', () => {
  for (const count of [512, 4096]) {
    const bend = Array.from({ length: count }, (_, i) => [0, 8, 12, 8, 0, -8, -12, -8][i % 8])
    const notes = [{ ...hit(0, 4), curves: { bend } }]
    const values = live('windsock', { ...straight, input1: 2 }, notes, {
      first: true,
    }).controls
    assert.equal(values.length, Math.min(1024, count))
    assert.equal(Math.min(...values.map(c => c.value)), 0)
    assert.equal(Math.max(...values.map(c => c.value)), 127)
    assert.ok(values.at(-1).at > 3.95)
    if (count === 512)
      assert.deepEqual(
        values.map(c => c.value),
        bend.map(v => Math.round(63.5 * (1 + v / 12))),
      )
  }
})
test('Windsock carries the actual interrupted ramp across bars', () => {
  const notes = [hit(14, 2, 120), hit(18, 1, 20)]
  for (const repeats of [1, 2]) {
    const patch = { ...straight, rise: 4, fall: 4, repeats }
    const trace = extra => {
      const { controls } = live('windsock', patch, notes, {
        bars: 2,
        ...extra,
      })
      return [14, 15, 16, 17, 18, 19].map(at => held(controls, 21, at))
    }
    assert.deepEqual(trace({}), [20, 45, 70, 95, 120, 95])
    assert.deepEqual(trace({ first: true }), [0, 30, 60, 90, 120, 95])
  }
})
test('Windsock reaches the periodic solution even in one step', () => {
  const p = { ...straight, rise: 8 }
  const loop = extra => live('windsock', p, [hit(0, 1, 127)], { length: 1, ...extra }).controls
  assert.equal(loop({ first: true })[0].value, 0)
  assert.deepEqual(
    loop({}).map(c => c.value),
    [127],
  )
})
test('Windsock reads the newest sounding key, even after an overlap', () => {
  const d = deviceBank.get('windsock')
  const notes = [
    { ...hit(0, 16), curves: { pressure: ramp } },
    { ...hit(4, 4), pressure: 5 },
  ]
  const read = (tick, more = {}) =>
    [
      ...panel(d, { ...defaultsFor(d), ...straight, input1: 3, ...more }, tick, 1, notes).matchAll(
        /(?:INPUT|CURVE|CC OUT)<b>(\d+)<\/b>/g,
      ),
    ].map(m => Number(m[1]))
  assert.deepEqual(read(5), [5, 5, 5])
  assert.deepEqual(read(10), [80, 80, 80])
  assert.deepEqual(read(10, { upper: 64 }), [80, 80, 40])
  notes[0].curves = { pressure: ramp.toReversed() }
  assert.deepEqual(read(10), [47, 47, 47])
})
test('Inactive controls disappear and keep their settings', () => {
  const cases = {
    rockecho: [
      [{}, 'millis'],
      [{ clock: 1 }, 'steps', 'trim'],
      [{ expression: 0 }, 'pressure', 'bend', 'timbre'],
    ],
    ribbonbend: [
      [{}, 'pressDefault'],
      [{ bendOn: 0 }, 'bendScale', 'bendCurve', 'bendMax', 'bendRise'],
      [{ pressureLink: 1 }, 'pressureLast'],
    ],
    windsock: [
      [{}, 'moves', 'outCurve', 'steps', 'seed'],
      [{ knee: 0 }, 'pivot', 'lift', 'linked'],
    ],
    tideglass: [[{}, 'feedback', 'interval', 'floor', 'ceiling', 'depth2']],
    foamcurve: [[{ loop: 1 }, 'sustain', 'frequency', 'floor', 'spacing', 'amount2']],
    cellarium: [
      [{ copy: 0 }, 'length', 'offset'],
      [{ toneSpeed: 2 }, 'toneRate'],
    ],
    orbitloom: [
      [
        { ladder: 1, allSpiral: 0 },
        'source0',
        'track0',
        'low0',
        'tilt',
        'mask',
        'phase11',
        'allTilt',
        'allWrap',
      ],
    ],
    orbitrain: [[{ rateSpan: 0 }, 'rateStep', 'rateStart']],
  }
  for (const [id, rows] of Object.entries(cases)) {
    const d = deviceBank.get(id)
    for (const [edits, ...keys] of rows)
      for (const key of keys)
        assert.equal(
          d.dials.find(f => f.key === key).shown?.({ ...defaultsFor(d), ...edits }),
          false,
          id + ' ' + key,
        )
  }
  const foam = deviceBank.get('foamcurve')
  assert.doesNotMatch(panel(foam, { ...defaultsFor(foam), loop: 1 }, 0), /Loop overrides|Hold at point/)
  const loom = deviceBank.get('orbitloom')
  assert.match(panel(loom, defaultsFor(loom), 0), /aria-label=A · source[^>]+disabled=true/)
})

test('An Orbit Loom period in bars follows the bar, also in its menu', () => {
  const d = deviceBank.get('orbitloom')
  const names = d.dials.find(f => f.key === 'cycle').choices
  const times = (name, length, extra) =>
    live('orbitloom', { ...single, repeats: 3, cycle: names.indexOf(name), ...extra }, [], {
      bars: 8,
      length: 8 * length,
    }).notes.map(h => h.at / length)
  for (const length of [4, 16, 24]) {
    // Half a turn before the top, and then once a turn.
    assert.deepEqual(times('4 bars', length, { phase0: -180 }), [2, 6], String(length))
    assert.deepEqual(times('8 bars', length, { phase0: -180 }), [4], String(length))
    assert.equal(times('4 beats', length, { phase0: -180 }).length, length / 2, String(length))
  }
  // A period that not even 16 bars can hold is not on offer.
  const blocked = (length, speed) => {
    const rows = []
    const html = (strings, ...values) => {
      if (strings[0] === '<option value=') rows.push({ label: values.at(-1), blocked: values[1] })
      return { strings, values }
    }
    const input = { ...score(4, [], [], length), patch: { ...defaultsFor(d), speed }, tick: -1, now: () => -1 }
    d.face({ ...input, html, svg: html, change() {} })
    return rows.filter(row => row.blocked && names.includes(row.label)).map(row => row.label)
  }
  assert.deepEqual(blocked(24, 100), [])
  assert.deepEqual(blocked(4, 100), [])
  assert.deepEqual(blocked(1, 100), ['6 beats', '8 beats'])
  assert.deepEqual(blocked(24, 50), ['16 bars'])
})
test('An overfull Orbit Loom stays even from the start of each bar to its end', () => {
  // 128 objects that all cross the top twice in a sixteenth, with four tones each.
  const crowd = {
    objects: 128, ladder: 1, cycle: 0, speed: 200, grid: 0, depth: 0, phase0: 0, fan: 0, allSpiral: 100,
    allTilt: 0, allWrap: -79.4, launch: 0, curve: 0, target0: 4, source0: 2, target1: 0, chord: 3,
  }
  /** How many notes start in each quarter of each bar. */
  const quarters = (notes, bars, length) =>
    Array.from({ length: bars * 4 }, (_, i) =>
      notes.filter(h => Math.floor((h.at * 4) / length + 1e-9) === i).length)
  for (const [repeats, bars, length] of [[4, 16, 24], [0, 1, 16], [0, 2, 24]]) {
    const { notes, controls } = live('orbitloom', { ...crowd, repeats }, [], { bars, length: bars * length })
    assert.equal(notes.length, 512 * bars)
    for (const count of quarters(notes, bars, length)) assert.ok(Math.abs(count - 128) <= 32, String(count))
    // The controllers that follow the crossings go on as long.
    assert.ok(controls.at(-1).at > bars * length - 1, String(controls.at(-1).at))
  }
  // With room for all the first tones, only the others get fewer.
  const some = { ...crowd, objects: 32, speed: 100, allSpiral: 50, allWrap: 0, fan: 11, strum: 40, fade: 0, span: 63 }
  const alone = live('orbitloom', { ...some, chord: 0 }).notes
  const full = live('orbitloom', some).notes
  assert.ok(alone.length > 128 && alone.length < 512, String(alone.length))
  assert.equal(full.length, 512)
  const places = new Set(full.map(h => h.at + '/' + h.lane))
  for (const h of alone) assert.ok(places.has(h.at + '/' + h.lane), String(h.at))
  const share = quarters(full, 1, 16)
  assert.ok(Math.max(...share) - Math.min(...share) <= 32, share.join())
  // Objects that share a key leave nothing to drop.
  const [shared, own] = [128, 1].map(objects =>
    live('orbitloom', { ...crowd, objects, unison: 1, chord: 0, span: 0 }, [], { bars: 2 }).notes.map(h => h.at))
  assert.ok(own.length > 60)
  assert.deepEqual(shared, own)
})
test('Orbit Loom plays a note that waits for a grid line when that line has come', () => {
  // One object goes round in a beat and waits for the next whole note, step 16.
  const patch = {
    ...single, cycle: 0, speed: 100, repeats: 0, grid: 15, depth: 100, phase0: 0,
    launch: 0, curve: 0, target0: 0, target1: 0,
  }
  /** The steps from the start of the song on which the first notes are heard. */
  const opening = (steps, extra = {}, bars = 1) => {
    const s = new StepSequence()
    s.clock(300, steps)
    s.editChain(1, { add: 'orbitloom' })
    s.editChain(1, { configure: 'orbitloom', patch: patchFor(deviceBank.get('orbitloom'), { ...patch, ...extra }) })
    // Another track can have a longer pattern than the run of this one.
    if (bars > 1) {
      s.setStep(2, 1, { note: 60, velocity: 100, bar: bars })
      assert.equal(s.seconds, (steps * bars) / 20)
    }
    const starts = () => s.messages().filter(e => e.bytes[0] === 144).map(e => e.seconds)
    return s
      .laps(starts)
      .flatMap((lap, i) => lap.map(at => Math.round((i * s.seconds + at) * 20 * 1e6) / 1e6))
      .sort((a, b) => a - b)
  }
  for (const steps of [1, 3, 4, 5, 16, 24]) assert.equal(opening(steps)[0], 16, steps + ' steps')
  for (const bars of [2, 3, 4]) assert.equal(opening(4, {}, bars)[0], 16, bars + ' bars')
  // The other tones of a chord come later still, among the first ones of the next bars.
  assert.deepEqual(opening(4, { chord: 3, strum: 75 }).slice(0, 10), [16, 20, 20, 24, 24, 24, 28, 28, 28, 28])
  // A turn that ends with the bar sounds at the start of the next one.
  assert.equal(opening(4, { depth: 0 })[0], 4)
})
test('Orbit Loom keeps held harmony at the start of a shorter run', () => {
  const p = {
    ...single,
    cycle: 0,
    follow: 2,
    pitch: 60,
    fit: 1,
    scale: 0,
    tonic: 0,
  }
  for (const repeats of [1, 2]) {
    const out = live('orbitloom', { ...p, repeats }, [hit(31, 2, 100, 65)], {
      bars: 4,
      first: true,
    })
    assert.equal(out.notes.find(h => h.at === 32).note, 65)
  }
})
test('Internal gate limits are independent of the attack clock', () => {
  for (const [id, patch, at, duration, notes] of [
    ['orbitloom', { ...single, cycle: 0, length: 195, phase0: 90 }, 31, 1.95, []],
    ['orbitrain', { repeats: 1 }, 31.875732421875, 2540 / 4096, []],
    ['rockecho', { steps: 2, dry: 0, repeats: 1, pitch: 0, width: 100 }, 31, 2, [hit(29, 2)]],
  ]) {
    const d = deviceBank.get(id)
    const run = until =>
      d
        .process({ ...defaultsFor(d), ...patch }, { ...score(2, [], []), notes, until })
        .notes.find(h => h.at === at).length
    assert.equal(run(64), duration, id)
    assert.equal(run(32), 32 - at, id)
  }
})
test('Orbit Loom keeps simultaneous objects independent up to the MIDI port', () => {
  const p = {
    ...single,
    objects: 128,
    cycle: 0,
    range: 0,
    pitch: 60,
    scale: 0,
    fit: 1,
  }
  const { notes } = live('orbitloom', p, [], { bars: 4 })
  assert.equal(notes.length, 2048)
  assert.equal(live('orbitloom', { ...p, unison: 1 }, [], { bars: 4 }).notes.length, 16)
  assert.equal(new Set(notes.filter(h => h.at === 4).map(h => h.lane)).size, 128)
  const s = new StepSequence()
  s.clock(120, 16)
  s.editChain(1, { add: 'orbitloom' })
  s.editChain(1, { configure: 'orbitloom', patch: p })
  const wire = []
  const port = {
    clear() {},
    send(bytes) {
      if ([128, 144].includes(bytes[0])) wire.push(bytes)
    },
  }
  const queue = new MidiQueue(port, s, { origin: 0, start: 0, end: 1 }, new Set([1]))
  for (let j = 0; j < 10; j++) queue.schedule(j / 10, j * 100)
  assert.deepEqual(
    wire.map(m => m[0]),
    [...Array(128).fill(144), ...Array(128).fill(128)],
  )
  assert.ok(wire.every(m => m[1] === 60))
})
test('Orbit Loom has a reachable period and an exact centre for every signed slope', () => {
  const d = deviceBank.get('orbitloom')
  const period = d.dials.find(f => f.key === 'cycle')
  assert.equal(period.choices.at(-1), '16 bars')
  const long = live('orbitloom', { ...single, speed: 25, repeats: 4, cycle: period.max }, [], { bars: 16 })
  assert.equal(long.notes.length, 1)
  for (const key of ['allStep', 'allShift', 'allRise', 'allBias', 'allTilt', 'allWrap']) {
    const { min, max, step } = d.dials.find(f => f.key === key)
    assert.equal(min, -max)
    assert.ok(Number.isInteger(max / step))
  }
})
test('Across all slides both endpoints towards either limit without clipping the interval', () => {
  // At step 100 the two ends fold to 1 and 0. A midpoint of 64
  // spans the full range. Moving halfway to a limit halves the width.
  const p = {
    ...single,
    objects: 2,
    cycle: 0,
    allStep: 100,
    allRise: 100,
    span: 63,
    range: 63,
    scale: 0,
  }
  for (const [center, lo, hi] of [
    [1, 1, 1],
    [22, 1, 43],
    [64, 1, 127],
    [106, 85, 127],
    [127, 127, 127],
  ]) {
    const notes = live('orbitloom', {
      ...p,
      pitch: center,
      velocity: center,
    }).notes.filter(h => h.at === 4)
    assert.deepEqual(
      notes.map(h => [h.note, h.velocity]),
      [
        [hi, hi],
        [lo, lo],
      ],
      String(center),
    )
  }
  const path = { ...single, scale: 4, pitch: 68, tonic: 0 }
  assert.equal(live('orbitloom', path).notes[0].note, 68)
})
test('The Orbit Loom start is dense and about as loud as its first program', () => {
  const d = deviceBank.get('orbitloom')
  assert.equal(defaultsFor(d).ladder, 1)
  const sunDial = one('orbitloom', d.presets[0].patch, [], { bars: 4 }).notes
  const level = notes => Math.sqrt(notes.reduce((sum, h) => sum + h.length * h.velocity ** 2, 0))
  for (const extra of [{ first: true }, {}]) {
    const { notes } = live('orbitloom', {}, [], { bars: 4, ...extra })
    assert.ok(notes.length >= 56)
    assert.ok(Math.abs(20 * Math.log10(level(notes) / level(sunDial))) <= 1)
  }
})
test('Orbit Rain puts the wrapped target on the first bar only', () => {
  const d = deviceBank.get('orbitrain')
  const p = {
    ...defaultsFor(d),
    ...drop,
    repeats: 1,
    drops: 2,
    spacing: 7,
    pull: 100,
  }
  const targets = (tick, extra) =>
    [...panel(d, { ...p, ...extra }, tick, 2).matchAll(/<circle cx=([\d.]+)% cy="8"/g)]
      .map(m => Number(m[1]))
      .sort((a, b) => a - b)
  assert.deepEqual(targets(0), [0, 0, 25, 25, 50, 50, 75, 75])
  assert.deepEqual(targets(16), [0, 0, 25, 25, 50, 50, 75, 75])
  const offset = { drops: 1, orbit: 4 }
  assert.deepEqual(targets(0, offset), [37.5, 75])
  assert.deepEqual(targets(16, offset), [12.5, 50, 87.5])
})

test('Cellarium strikes generation 16 before the copy and rounds 3.97 to lane 4', () => {
  const glider = cells(8, [' x', '  x', 'xxx'])
  const p = {
    ...born,
    ...glider,
    wrapX: 397,
    wrapY: 0,
    length: 16,
    repeats: 2,
  }
  // A glider translates one cell every four generations. On a board
  // eight wide these are the new column groups over a whole copy cycle.
  const lanes = rhythm(p, 2)
  const strikes = Array.from({ length: 32 }, (_, i) =>
    lanes.flatMap((row, j) => (row.includes(i) ? [j] : [])).join(''),
  )
  const expected = '4/04//4/0//4/0/4//0/4/0//4/0'.split('/')
  assert.deepEqual(strikes, [...expected, ...expected])
  const late = rhythm({ ...p, offset: 1 }, 2)
  for (const [i, row] of lanes.entries())
    assert.deepEqual(
      late[i],
      row.map(n => (n + 1) % 32).sort((a, b) => a - b),
    )
})
test('Cellarium reserves room for the final bars of an overloaded board', () => {
  let seed = 25
  const rows = Object.fromEntries(
    Array.from({ length: 31 }, (_, i) => {
      seed = Math.imul(1664525, seed) + 1013904223
      return ['seed' + i, seed & 2147483647]
    }),
  )
  const { notes } = live(
    'cellarium',
    { ...rows, seedSize: 31, step: 13, copy: 2, length: 8, repeats: 5 },
    [],
    { bars: 16, length: 384 },
  )
  const counts = Array.from({ length: 16 }, (_, i) => notes.filter(h => Math.floor(h.at / 24) === i).length)
  assert.deepEqual(counts, Array(16).fill(512))
})
test('Next goes one generation on, stopped or running, and makes no sound outside the mixer', () => {
  const saved = globalThis.AudioContext
  let opened = 0
  globalThis.AudioContext = class {
    constructor() {
      opened++
    }
  }
  try {
    const next = (p, tick) => {
      const tag = (strings, ...values) => ({ strings, values })
      const view = cellarium.face({
        ...score(2, [], []),
        patch: p,
        tick,
        now: () => tick,
        html: tag,
        svg: tag,
        change: v => Object.assign(p, v),
      })
      drawnKeys(view).find(k => k.name === 'Next').press()
    }
    for (const [run, tick] of [
      [0, -1],
      [1, 1.25],
    ]) {
      const p = {
        ...defaultsFor(cellarium),
        ...cells(7, ['', '', '', '  xxx']),
        copy: 0,
        step: 3,
        wrapX: 100,
        wrapY: 0,
        run,
      }
      next(p, tick)
      assert.equal(p.run, run)
      assert.equal(p.heldAge, 1)
    }
    // After the last generation comes the first one, on the next step of the running clock.
    const p = {
      ...defaultsFor(cellarium),
      ...cells(8, [' x', '  x', 'xxx']),
      copy: 2,
      length: 16,
      wrapX: 397,
      wrapY: 0,
    }
    const clock = rhythm(p, 2)
    next(p, 0)
    assert.deepEqual(
      rhythm(p, 2),
      clock.map(row => row.map(step => (step + 31) % 32).sort((a, b) => a - b)),
    )
    assert.equal(opened, 0)
  } finally {
    if (saved) globalThis.AudioContext = saved
    else delete globalThis.AudioContext
  }
})
test('Linked pitch reaches 18 and 124 and a full LFO covers half the drawing', () => {
  const p = defaultsFor(cellarium)
  assert.equal(p.drums, 1)
  const field = cellarium.dials.find(d => d.key === 'pitch0')
  assert.deepEqual([field.min, field.max], [18, 124])
  const play = extra =>
    kit([[0, 0]], {
      pitch0: 60,
      toneSpeed: 0,
      tonePhase: 90,
      toneDepth: 100,
      ...extra,
    }).left
  assert.deepEqual(play({ pitchMod: 1 }), play({ pitch0: 113 }))
})
test('Linked echo shift follows the filter and its grain and delay follow the clock', () => {
  const p = { ...defaultsFor(cellarium), drums: 1 }
  for (const [key, page, unit] of [
    ['tonePage', 4, '%'],
    ['echoPage', 0, '%'],
    ['echoPage', 1, '/32'],
    ['echoPage', 2, 'steps'],
  ])
    assert.ok(
      panel(cellarium, { ...p, [key]: page }, 0).includes(
        ['Decay', 'Shift', 'Grain', 'Delay'][key === 'tonePage' ? 0 : page + 1] + ' · ' + unit,
      ),
    )
  const mutes = Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map(i => ['echoMute' + i, 1]))
  const patch = {
    ...mutes,
    mix: 100,
    filter0: 50,
    shift0: 0,
    return0: 100,
    tail0: 100,
    release: 100,
    delay0: 4,
    grain0: 120,
  }
  const first = (changes, tempo) =>
    kit([[0, 0]], { ...patch, ...changes }, 24000, tempo).left.findIndex(x => x !== 0)
  // At unity the read head sits halfway through a grain. Four of 32
  // delay positions select one sixteenth. The tape is read before writing.
  assert.equal(first({}, 120), 4501)
  assert.equal(first({}, 60), 9001)
  assert.ok(Math.abs(first({ grain0: 6 }, 120) - 3048) <= 1)
  assert.equal(first({ delay0: 5 }, 120), first({}, 120))
  // The same shift-filter difference gives the same pitch and head
  // travel even with different centre frequencies.
  assert.equal(first({ shift0: 24, filter0: 100 }, 120), first({}, 120))
  // +60 st runs at 32x. After a one-step delay the second head
  // traverses half a grain in just under 47 samples.
  assert.equal(first({ shift0: 24, filter0: 0 }, 120), 3047)
})

test('A short Orbit Rain run finishes one turn before the first unphased strike', () => {
  for (const repeats of [0, 2]) {
    const run = first =>
      live('orbitrain', { ...drop, orbit: 7, repeats }, [], {
        length: 4,
        first,
      })
    assert.deepEqual(run(true).notes, [])
    assert.deepEqual(
      run(undefined).notes.map(n => n.at),
      [0],
    )
  }
})
test('Orbit Loom draws the actual strikes in each bar, including a folded grid line', () => {
  const d = deviceBank.get('orbitloom')
  const p = { ...defaultsFor(d), ...single, cycle: 1, phase0: -90 }
  const x = (tick, extra) =>
    [
      ...panel(d, { ...p, ...extra }, tick, 2).matchAll(/<rect x=([-\d.]+) y=[^ ]+ width="3" height="6.8"/g),
    ].map(m => Number(m[1]))
  assert.deepEqual(x(0), [44, 224, 404])
  assert.deepEqual(x(17), [104, 284, 464])
  assert.deepEqual(x(0, { depth: 100 }), [-1, 59, 239, 419])
  assert.deepEqual(x(17, { depth: 100 }), [119, 299])
})
test('Moving the playhead reuses a panel result until the patch or input changes', () => {
  for (const id of ['rockecho', 'ribbonbend', 'foamcurve', 'windsock', 'tideglass']) {
    const d = deviceBank.get(id)
    const patch = defaultsFor(d)
    let reads = 0
    const redraw = (tick, velocity, p) => {
      const notes = [hit(1.25, 1, velocity)]
      const controls = []
      const array = id === 'tideglass' ? controls : notes
      const method = id === 'rockecho' ? 'filter' : 'slice'
      Object.defineProperty(array, method, {
        value(...args) {
          reads++
          return Array.prototype[method].apply(this, args)
        },
      })
      const html = (strings, ...values) => ({ strings, values })
      d.face({
        ...score(),
        patch: { ...p },
        notes,
        controls,
        tick,
        html,
        svg: html,
        change() {},
      })
    }
    redraw(0, 77, patch)
    const once = reads
    assert.ok(once, id)
    redraw(1, 77, patch)
    assert.equal(reads, once, id)
    redraw(2, 78, patch)
    assert.ok(reads > once, id)
    const twice = reads
    redraw(3, 78, patchFor(d, d.presets.at(-1).patch))
    assert.ok(reads > twice, id)
  }
})
test('A later Windsock slice cannot announce its own future note', () => {
  const controls = [{ at: 18, cc: 21, value: 10 }]
  const out = live('windsock', straight, [hit(28)], {
    bars: 2,
    controls,
    first: true,
  })
  assert.deepEqual(out.controls, [...controls, { at: 28, cc: 21, value: 100 }])
})

test('Conduit and Bay Light replace one axis without speeding up companion curves', () => {
  const h = { ...hit(15, 4), curves: { pressure: [120, 15], bend: [0, 2] } }
  const [fixed] = live('conduit', { pressure: 10 }, [h], { bars: 2 }).notes
  assert.equal(fixed.length, 4)
  assert.equal(fixed.pressure, 10)
  assert.equal(fixed.curves?.pressure, undefined)
  assert.deepEqual(fixed.curves.bend, [0, 2])
  const children = live('baylight', { delivery: 1, target: 0, amount: 0, base: 0 }, [h], { bars: 2 }).notes
  assert.ok(children.length > 1)
  assert.equal(children.at(-1).at + children.at(-1).length, 19)
  assert.equal(children[0].curves.pressure[0], 120)
  assert.equal(children.at(-1).curves.pressure.at(-1), 15)
  for (const [i, n] of children.entries()) {
    assert.equal(n.curves?.bend, undefined)
    assert.equal(n.bend, 0)
    if (i) assert.equal(children[i - 1].curves.pressure.at(-1), n.curves.pressure[0])
  }
})

test('Bay Light slide steps and Foam Curve replacement send one CC74 stream', () => {
  const s = new StepSequence()
  s.clock(120, 16)
  s.setStep(1, 1, { note: 60, velocity: 100, time: 3, gate: 100 })
  s.editChain(1, { add: 'baylight' })
  const patch = {
    target: 1,
    delivery: 1,
    base: 50,
    amount: 40,
    shift: 0,
    attack: 0,
    decay: 0,
    speed: 3,
  }
  s.editChain(1, { configure: 'baylight', patch })
  const wire = () =>
    s
      .messages()
      .filter(m => m.bytes[0] === 176 && m.bytes[1] === 74)
      .map(m => m.bytes[2])
  const channel = () =>
    s
      .score(1)
      .controls.filter(c => c.cc === 74)
      .map(c => c.value)
  const stepped = channel()
  assert.ok(stepped.length > 2)
  assert.equal(stepped.at(-1), 64)
  assert.deepEqual(wire(), stepped)
  s.editChain(1, { add: 'foamcurve' })
  const replace = { takeover: 1, cc1: 74, depth: 0, offset: 100, smooth: 0 }
  s.editChain(1, { configure: 'foamcurve', patch: replace })
  assert.ok(s.score(1).notes[0].curves.timbre.length > 2)
  assert.deepEqual(wire(), [127])
  s.editChain(1, { configure: 'foamcurve', patch: { takeover: 0 } })
  assert.equal(channel().length, stepped.length + 1)
  assert.deepEqual(wire(), channel())
  s.editChain(1, { bypass: 'foamcurve', off: true })
  assert.deepEqual(wire(), stepped)
  s.editChain(1, { configure: 'baylight', patch: { delivery: 0 } })
  assert.ok(wire().length > 2)
  s.editChain(1, { configure: 'foamcurve', patch: replace })
  s.editChain(1, { bypass: 'foamcurve', off: false })
  assert.deepEqual(wire(), [127])
  s.editChain(1, { add: 'ribbonbend' })
  assert.deepEqual(wire(), [127], 'local remapping leaves the explicit stream in control')
})

test('Foam Curve Mix follows a held key through the bar line, including the release', () => {
  const p = { takeover: 0, loop: 1, duration: 4, smooth: 0 }
  const reference = live('foamcurve', p, [hit(0, 4)]).controls
  const mixed = live('foamcurve', p, [hit(14, 4)], { bars: 2 }).controls
  for (const t of [1.9999, 2, 3, 3.99, 4])
    assert.equal(held(mixed, 74, t + 14), held(reference, 74, t))
})

test('Windsock reads strip expression and independently smooths velocity through key-up', () => {
  const s = new StepSequence()
  s.editChain(1, { add: 'windsock' })
  s.editChain(1, { configure: 'windsock', patch: { ...straight, input1: 5 } })
  for (const expression of [12, 95]) {
    s.setChannel(1, { expression })
    const sent = s.messages().filter(m => m.bytes[0] === 176 && m.bytes[1] === 21)
    assert.deepEqual(
      sent.map(m => m.bytes[2]),
      [expression],
    )
    const listen = controls =>
      live('windsock', { ...straight, input1: 5 }, [], { controls, expression }).controls
    assert.deepEqual(listen([]), [{ at: 0, cc: 21, value: expression }])
    assert.equal(held(listen([{ at: 0, cc: 11, value: 74 }]), 21, 0), 74)
  }
  const p = {
    ...straight,
    repeats: 0,
    holdVelocity: 0,
    slew: 1,
    rise1: 125,
    input2: 0,
    target2: 23,
    glide: 2,
  }
  const run = notes => live('windsock', p, notes, { first: true }).controls
  const pair = run([hit(0, 8, 127)])
  assert.equal(held(pair, 22, 0), 127)
  assert.equal(held(pair, 21, 0), 0)
  assert.equal(held(pair, 21, 0.5), Math.round(-127 * Math.expm1(-0.5)))
  const at125 = Math.round(-127 * Math.expm1(-1))
  assert.equal(held(pair, 21, 1), at125)
  const slow = live('windsock', p, [hit(0, 8, 127)], { tempo: 90, first: true }).controls
  assert.equal(held(slow, 21, 0.75), at125)
  assert.equal(held(pair, 21, 6), 127)
  assert.equal(held(pair, 21, 8), 0)
  assert.equal(held(run([hit(0, 1, 127), hit(1, 1, 80)]), 22, 1), 80)
})

test('Tide Glass retriggers a shared envelope or clocks it without keys', () => {
  const p = {
    attack: 1,
    decay: 0,
    sustain: 100,
    release: 1,
    amount: 100,
    velocity: 0,
    mode: 2,
    wrap: 0,
  }
  const read = (trigger, notes = []) => {
    const out = live('tideglass', { ...p, trigger, interval: 4 }, notes)
    assert.deepEqual(out.notes, notes)
    return at => held(out.controls, 20, at)
  }
  for (const notes of [
    [hit(0, 3), hit(2, 4)],
    [hit(0, 6), hit(2, 1)],
  ]) {
    const retrigger = read(1, notes)
    assert.equal(read(0, notes)(2), 127)
    assert.equal(retrigger(2), 0)
    assert.equal(retrigger(3), 127)
    assert.equal(retrigger(3.5), 64)
    assert.equal(retrigger(4), 0)
  }
  assert.equal(read(0)(1), undefined)
  const sync = read(2)
  assert.deepEqual([1, 3, 5].map(sync), [127, 0, 127])
  assert.deepEqual([1, 3, 5].map(read(3)), [127, 127, 127])
})

test('Rock Echo can restart a key after one delay, cap gates and keep neutral slide centered', () => {
  const p = {
    steps: 3,
    pitch: -2,
    strength: 100,
    width: 100,
    feedback: 100,
    repeats: 4,
    wrap: 0,
  }
  const run = (patch, notes) => live('rockecho', { ...p, ...patch }, notes).notes
  const second = (at, patch = { retrigger: 1 }) =>
    run(patch, [hit(0), hit(at)]).some(n => n.at === 6 && n.note === 56)
  assert.equal(second(4, {}), true)
  assert.equal(second(4), false)
  assert.equal(second(2), true)
  const lap = run({ retrigger: 1, wrap: 1 }, [hit(2), hit(14)])
  assert.ok(!lap.some(h => h.note === 56 && h.at === 4))
  const n = { ...hit(0, 8), timbre: 64, curves: { pressure: [0, 120] } }
  const echoes = run({ gateLimit: 1, centerSlide: 1, timbre: 0 }, [n])
  assert.ok(echoes.every(h => h.length <= 3 && h.timbre === 64))
  assert.ok(echoes[0].curves.pressure.at(-1) < 120)
  assert.ok(echoes[0].pressure > 0 && echoes[0].pressure < 60)
})

test('Windsock keeps the last CC11 when a repeat restarts in the next bar', () => {
  for (const repeats of [0, 1, 3]) {
    const controls = [{ at: 4, cc: 11, value: 20 }, { at: 20, cc: 11, value: 9 }]
    const result = live('windsock', { ...straight, input1: 5, target1: 23, repeats }, [],
      { bars: 2, expression: 127, controls }).controls
    assert.deepEqual(result.filter(c => c.cc === 22).map(c => [c.at, c.value]), [[0, 127], [4, 20], [20, 9]])
    assert.deepEqual(result.filter(c => c.cc === 11), controls)
  }
})
