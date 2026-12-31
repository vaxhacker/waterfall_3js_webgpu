// Pattern makers and MIDI devices that follow the devices they are based on.
// Each keeps its old result for a saved song, and does the new thing when added.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { policy } from '../build/sdk-check.mjs'

const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
const { outputFiles } = await build({
  stdin: {
    contents: `export * from '@waterfallmusic/sdk/devices/bank'
      export { renderOn } from '@waterfallmusic/sdk/devices/audio'
      export { devices as rackDevices, fresh, readRack, storedRack } from '@waterfallmusic/sdk/constellation/bank'
      export { grain } from '@waterfallmusic/sdk/constellation/glaciermill'`,
    resolveDir: resolve('examples/mixer'),
  },
  alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
  bundle: true, write: false, platform: 'node', format: 'esm', loader: { '.css': 'text' },
})
const { deviceBank, defaultsFor, startFor, patchFor, processDevice, renderOn, rackDevices, fresh, readRack, storedRack, grain } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

/** What a dial could hold before it grew, by device. Older songs stay inside. */
const was = {
  cellarium: { step: 5, length: 64, offset: 63, heldAge: 126, wrapX: 100, wrapY: 100 },
  orbitloom: { objects: 12, cycle: 6, grid: 11, curve: 2, scale: 13, span: 36 },
  rockecho: { repeats: 12, expression: 1 },
}
/** A repeatable number from 0 to 1 for one dial of one patch. */
function draw(key, seed) {
  const bytes = createHash('sha256').update(key + '/' + seed).digest()
  return bytes.readUInt32LE(0) / 2 ** 32
}
/** A patch as an older song stores it. It has no key for a setting that was
 * added later. One without that mark is drawn too, and breaks the digests. */
function older(d, seed) {
  const patch = {}
  for (const { key, min, max, step, added } of d.dials) {
    if (added) continue
    const top = was[d.id]?.[key] ?? max
    if (seed) patch[key] = Number((min + Math.floor(draw(key, seed) * ((top - min) / step + 1)) * step).toFixed(6))
  }
  return patchFor(d, patch)
}
const digest = value => createHash('sha256').update(value).digest('hex').slice(0, 16)
/** The last bits of a sine differ between engines. Twelve digits do not. */
const rounded = value => JSON.stringify(value, (_, v) => (typeof v === 'number' ? Number(v.toPrecision(12)) : v))
/** Six struck notes, two of them together, with a held bend and a swell. */
const phrase = [
  { at: 0, length: 3.5, note: 60, velocity: 100, curves: { pressure: Array.from({ length: 65 }, (_, i) => i) } },
  { at: 2.25, length: 1, note: 64, velocity: 71, pressure: 40, timbre: 90, bend: 1.5 },
  { at: 6, length: 4, note: 60, velocity: 33, lane: 3 },
  { at: 6, length: 2, note: 67, velocity: 120, curves: { bend: Array.from({ length: 128 }, (_, i) => Math.sin(i / 9)) } },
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
  controls: Array.from({ length: bars }, (_, bar) => controls.map(c => ({ ...c, at: c.at + bar * length }))).flat(),
})
/** The digest of 24 older songs, played for one bar and for two. */
function before(id, controls, fixed = {}) {
  const d = deviceBank.get(id)
  const all = Array.from({ length: 24 }, (_, seed) => {
    const patch = { ...older(d, seed), ...fixed }
    return [1, 2].map(bars => {
      const { notes, controls: cc } = processDevice(d, patch, score(bars, phrase, controls))
      return [notes, cc]
    })
  })
  return digest(rounded(all))
}

/** Digests of the code before any of this, commit 9988cde201. */
const golden = {
  cellarium: 'bdd53d8609dc91fc',
  orbitloom: 'd62370799943e662',
  orbitrain: '24927249710bce33',
  rockecho: '0e988a3d5c1a52be',
  ribbonbend: '7915bc5ee2ce31e1',
  foamcurve: 'e75cedc17d4bebaf',
  windsock: '1067d4d2221b1041',
  tideglass: '4799447511fe39e4',
}
const rate = 12000
/** One pass of a device that makes sound, rendered the way the host does it. */
function sound(d, patch, hz = rate, tempo = 120) {
  const bars = d.cycle?.(patch) ?? 1
  const data = processDevice(d, patch, { ...score(bars, [], []), tempo })
  const blank = () => ({ left: new Float32Array(hz * 2 * bars), right: new Float32Array(hz * 2 * bars) })
  const frame = { ...data, scheduled: true, loop: true, rate: hz, root: 440, sources: [], ...blank() }
  const first = blank()
  const seam = d.carries?.(patch) ?? 0
  if (seam) renderOn(d, patch, frame, first, seam)
  else d.render(patch, frame)
  return { first: seam ? first : frame, left: frame.left, right: frame.right, bars, notes: data.notes }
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
  for (const hit of processDevice(cellarium, { ...defaultsFor(cellarium), ...patch }, score(bars, [], [])).notes)
    lanes[hit.lane].push(Math.round(hit.at))
  return lanes
}
const count = lanes => lanes.flat().length
/** Five cells that grow for over a thousand generations, on the largest board. */
const five = cells(31, [...Array(15).fill(''), ' '.repeat(15) + 'x', ' '.repeat(14) + 'xxx', ' '.repeat(14) + 'x'])
const born = { strike: 1, edge: 1, sens: 100, offset: 1 }

test('Cellarium in a saved song keeps its rhythm and its sound', () => {
  assert.equal(before('cellarium', undefined, { run: 1, mute: 0 }), golden.cellarium)
  const hash = createHash('sha256')
  for (let seed = 0; seed < 4; seed++) {
    const patch = { ...older(cellarium, seed), run: 1, mute: 0, level: 80 }
    assert.equal(cellarium.cycle(patch), 1)
    assert.equal(cellarium.carries(patch), 0)
    const { left, right } = sound(cellarium, patch)
    for (const side of [left, right]) hash.update(Array.from(side, x => Math.round(x * 1e5)).join())
  }
  assert.equal(hash.digest('hex').slice(0, 16), 'b3b10a88a8845420')
})
test('Cellarium strikes where cells are born, as the original does', () => {
  // Five cells on a joined board of 31, 16 steps, sensitivity 0 on
  // the original's scale: 20 hits at our wraps and 22 at the original's.
  assert.equal(count(rhythm({ ...born, ...five })), 20)
  assert.equal(count(rhythm({ ...born, ...five, wrapX: 397, wrapY: 422 })), 22)
  // -3 on that scale asks for three more births and leaves 2.
  assert.equal(count(rhythm({ ...born, ...five, wrapX: 397, wrapY: 422, sens: 70 })), 2)
  // A square of four never changes, so nothing is born. Chance still plays it.
  const still = cells(9, ['', '', ' xx', ' xx'])
  assert.equal(count(rhythm({ ...born, ...still })), 0)
  assert.ok(count(rhythm(still)) > 0)
})
test('Cellarium plays the drawing and not the dice', () => {
  // Overlap of the hits of two unlike drawings, 1 when they are the same.
  const likeness = extra => {
    const [a, b] = [five, defaultsFor(cellarium)].map(p => new Set(
      rhythm({ ...cells(31, []), ...Object.fromEntries(Object.entries(p).filter(([k]) => /^(seed|live)/.test(k))), ...extra })
        .flatMap((steps, lane) => steps.map(step => lane + ':' + step)),
    ))
    const both = [...a].filter(x => b.has(x)).length
    return both / (a.size + b.size - both)
  }
  assert.ok(likeness({ ...born, wrapX: 397, wrapY: 422 }) < 0.35, String(likeness({ ...born, wrapX: 397, wrapY: 422 })))
})
test('Cellarium grows on past the bar and joins its edges', () => {
  // A glider needs 4 generations for one cell. On a joined board of 8 it is
  // home after 32, on an open one it is stuck in the corner long before.
  const glider = cells(8, [' x', '  x', 'xxx'])
  const all = { ...born, ...glider, length: 128, copy: 1, repeats: 4, wrapX: 100, wrapY: 0 }
  const joined = rhythm(all, 8)
  const half = joined.map(steps => steps.filter(step => step >= 4 && step < 60))
  assert.ok(count(half) > 20)
  // Columns repeat after 32 steps, so every drum plays the same 32 again.
  for (const steps of joined)
    assert.deepEqual(steps.filter(s => s >= 36 && s < 64).map(s => s - 32), steps.filter(s => s >= 4 && s < 32))
  const open = rhythm({ ...all, edge: 0 }, 8)
  assert.ok(open.every(steps => steps.every(step => step < 32)))
  // Two bars of a cycle of 32 are not one bar twice.
  const added = startFor(cellarium)
  assert.equal(cellarium.cycle(added), 2)
  const [one, two] = [0, 16].map(from =>
    rhythm(added, 2).map(steps => steps.filter(s => s >= from && s < from + 16).map(s => s - from)))
  assert.notDeepEqual(one, two)
})
test('Cellarium programs sound, stay below full scale and loop without a click', () => {
  for (const patch of [startFor(cellarium), ...cellarium.presets.map(p => patchFor(cellarium, p.patch))]) {
    assert.equal(patch.strike, 1)
    const { first, left, right, notes, bars } = sound(cellarium, patch)
    assert.ok(notes.length >= 16 * bars * 0.9, String(notes.length))
    assert.ok(new Set(notes.map(hit => hit.lane)).size >= 6)
    for (const side of [left, right]) {
      assert.ok(side.every(Number.isFinite))
      assert.ok(peak(side) < 1 && peak(side) > 0.05)
    }
    // Where a pass meets the next one the wave is as smooth as inside it.
    const inside = side => side.reduce((most, x, i) => Math.max(most, Math.abs(x - (side[i - 1] ?? x))), 0)
    assert.ok(Math.abs(left[0] - left.at(-1)) <= inside(left))
    assert.ok(Math.abs(left[0] - first.left.at(-1)) <= inside(left))
  }
})
test('Cellarium moves every drum with its own LFO', () => {
  const flat = { ...startFor(cellarium), toneDepth: 0, echoDepth: 0, repeats: 0 }
  const moving = extra => sound(cellarium, { ...flat, toneSpeed: 5, toneDepth: 80, ...extra }).left
  const [together, apart] = [moving({ toneSpread: 0 }), moving({ toneSpread: 45 })]
  assert.ok(together.some((x, i) => Math.abs(x - apart[i]) > 0.01))
  // The pitch dial moves all eight, and an octave up is another sound.
  assert.notDeepEqual(sound(cellarium, { ...flat, transpose: 12 }).left, sound(cellarium, flat).left)
})
/** One bar of the linked kit from given hits. Nothing bends or sends but what
 * the patch adds: all drums at 220 Hz, a middle decay and no kick. */
const kit = (hits, extra, hz = 24000) => {
  const patch = { ...defaultsFor(cellarium), drums: 1, level: 100, mix: 0, drive: 0, fmScale: 0, decayScale: 100, feedback: 0 }
  for (const { key, value } of cellarium.dials) if (/Mod$|Mute\d$/.test(key)) patch[key] = 0 * value
  for (let i = 0; i < 8; i++)
    Object.assign(patch, { ['pitch' + i]: 57, ['kick' + i]: 0, ['ring' + i]: 0, ['decay' + i]: 483, ['gain' + i]: 100 })
  Object.assign(patch, extra)
  const [left, right] = [new Float32Array(hz * 2), new Float32Array(hz * 2)]
  const notes = hits.map(([at, lane, note = 36 + lane]) => ({ at, lane, note, length: 0.5, velocity: 127 }))
  cellarium.render(patch, { ...score(1, [], []), notes, scheduled: true, open: true, rate: hz, root: 440, sources: [], left, right })
  const level = (from, to, side = left) => Math.hypot(...side.subarray(from * hz, to * hz)) / Math.sqrt((to - from) * hz)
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
  const sends = { mix: 100, gain4: 0, shift4: 0, delay4: 0, grain4: 20, filter4: 40, tail4: 60, return4: 100, ...mutes }
  const echo = kit([[0, 0], [2, 4]], { decay0: 950, decayScale: 200, ...sends })
  assert.equal(echo.level(0, 0.24), 0)
  assert.ok(echo.level(0.26, 0.4) > 0.01, String(echo.level(0.26, 0.4)))
  // The kit of a saved song sends each drum only to its own echo.
  assert.equal(kit([[0, 0], [2, 4]], { ...sends, drums: 0 }).level(0, 2), 0)
})
test('Cellarium drums at full bend, drive and feedback stay whole and end in silence', () => {
  const most = { drive: 100, fmScale: 200, feedback: 95 }
  for (let i = 0; i < 8; i++) Object.assign(most, { ['kick' + i]: 100, ['fm' + i]: 100, ['ring' + i]: 100, ['decay' + i]: 15 })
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
  processDevice(deviceBank.get(id), { ...defaultsFor(deviceBank.get(id)), ...patch }, {
    length: 16 * bars, bars, tempo: 120, channel: 1, notes, controls,
  })
/** 64 turns of a wobble over one note, 8 points a turn, as Bay Light writes it. */
const wobble = Array.from({ length: 512 }, (_, i) => Math.sin((i / 8) * 2 * Math.PI))
/** Turns a second of a bend, for a note of so many sixteenths at 120 BPM. */
const turns = hit => {
  const { bend } = hit.curves
  const ups = bend.filter((v, i) => i && v >= 0 && bend[i - 1] < 0).length
  return ups / (hit.length * 0.125)
}

test('Rock Echo, Ribbon Bend and Foam Curve in a saved song do what they did', () => {
  assert.equal(before('rockecho'), golden.rockecho)
  assert.equal(before('ribbonbend'), golden.ribbonbend)
  assert.equal(before('foamcurve', []), golden.foamcurve)
})
test('Rock Echo carries echoes over the loop and lets them fade out', () => {
  const key = [{ at: 12, length: 1, note: 60, velocity: 100 }]
  const patch = { steps: 4, pitch: 0, repeats: 3, strength: 100, feedback: 50 }
  // A key at 1500 ms in a bar of 2 s, echoes 500 ms apart: none fit before the end.
  assert.equal(one('rockecho', patch, key).notes.length, 1)
  assert.deepEqual(one('rockecho', { ...patch, wrap: 1 }, key).notes.map(h => [h.at, h.velocity]),
    [[0, 100], [4, 50], [8, 25], [12, 100]])
  // An echo that lands on its own note after a whole loop does not double it.
  assert.equal(one('rockecho', { ...patch, wrap: 1, repeats: 4 }, key).notes.length, 4)
  // The original fades 100 100 70 49 34 24 16 11 7 4 2 1 with its dial at 50.
  const long = deviceBank.get('rockecho').presets.find(p => p.name === 'Long valley').patch
  const chain = one('rockecho', long, [{ at: 0, length: 1, note: 60, velocity: 100 }], { bars: 4 })
  assert.deepEqual(chain.notes.map(h => h.velocity), [100, 100, 71, 50, 36, 25, 18, 13, 9, 6, 5, 3, 2, 2, 1, 1, 1])
})
test('A fast wobble keeps its speed in Ribbon Bend and in the echoes', () => {
  const note = [{ at: 0, length: 16, note: 60, velocity: 100, curves: { bend: wobble } }]
  // The count can miss one turn at the end of the note.
  const near = (value, aim) => assert.ok(Math.abs(value - aim) < aim * 0.07, value + ' is not ' + aim)
  near(turns(note[0]), 32)
  // The first 128 of 512 points over the whole note were four times too slow.
  near(turns(one('ribbonbend', {}, note).notes[0]), 8)
  near(turns(one('ribbonbend', { gesture: 1 }, note).notes[0]), 32)
  const short = [{ ...note[0], length: 8 }]
  near(turns(short[0]), 64)
  const echo = extra => one('rockecho', { dry: 0, steps: 1, repeats: 1, pitch: 0, bend: 100, ...extra }, short).notes[0]
  near(turns(echo({ width: 100 })), 16)
  // At 74% length the echo wobbled 1.35 times as fast as its note.
  for (const width of [50, 74, 100]) near(turns(echo({ expression: 2, width })), 64)
})
test('Foam Curve takes over the controller it drives', () => {
  const lane = [2, 6, 10].map(at => ({ at, cc: 74, value: 5 }))
  const other = [{ at: 3, cc: 1, value: 9 }]
  const key = [{ at: 1, length: 4, note: 60, velocity: 100 }]
  const early = [{ at: 0.5, cc: 74, value: 33 }]
  const values = extra => one('foamcurve', extra, key, { controls: [...early, ...lane, ...other] }).controls
  assert.equal(values({}).filter(c => c.cc === 74 && c.value === 5).length, 3)
  const own = values({ takeover: 1 })
  assert.equal(own.filter(c => c.cc === 74 && c.value === 5).length, 0)
  // Events before the first strike and other controllers pass.
  assert.deepEqual(own.filter(c => c.cc === 74)[0], early[0])
  assert.deepEqual(own.filter(c => c.cc === 1), other)
  assert.ok(own.length > 10)
})
test('Light Log freezes and clears anywhere in a long cycle', () => {
  const log = deviceBank.get('lightlog')
  for (const key of ['hold', 'since']) assert.equal(patchFor(log, { [key]: 383.5 })[key], 383.5)
  // Press the two buttons of the panel at step 40 of four bars.
  const marks = {}
  const buttons = []
  const html = (strings, ...values) => {
    values.forEach((v, i) => {
      if (values[i + 1] === 'Freeze' || strings[i + 1].startsWith('>Clear log')) buttons.push(v)
    })
    return ''
  }
  log.face({ ...score(4, [], []), html, svg: html, patch: defaultsFor(log), tick: 40, now: () => 40, change: v => Object.assign(marks, v) })
  for (const press of buttons) press()
  assert.deepEqual(marks, { hold: 40, since: 40, page: 1 })
})

// Orbit Loom and Orbit Rain
const played = (id, patch, extra) =>
  one(id, patch, [], extra).notes.map(h => [h.at, h.note, h.velocity]).sort((a, b) => a[0] - b[0] || a[1] - b[1])
/** The text and attribute values of a panel, without a browser. */
function panel(d, patch, tick, bars = d.cycle?.(patch) ?? 1) {
  const text = []
  const html = (strings, ...values) => ({ strings, values })
  const walk = part => {
    if (part?.strings) part.strings.forEach((s, i) => { text.push(s); walk(part.values[i]) })
    else if (Array.isArray(part)) part.forEach(walk)
    else if (part !== null && part !== undefined && typeof part !== 'function') text.push(String(part))
  }
  walk(d.face({ ...score(bars, [], []), html, svg: html, patch, tick, now: () => tick, change() {} }))
  return text.join('')
}

test('Orbit Loom and Orbit Rain in a saved song play what they played', () => {
  assert.equal(before('orbitloom'), golden.orbitloom)
  assert.equal(before('orbitrain'), golden.orbitrain)
  for (const id of ['orbitloom', 'orbitrain']) assert.equal(deviceBank.get(id).cycle(defaultsFor(deviceBank.get(id))), 1)
})
test('Orbit Loom plays the notes of the original over four bars', () => {
  // Five objects in E blues, two turns a bar, full Depth on 1/16, Spiral 50%.
  // Worked out with a script of the original's own rule.
  const original = [
    [0,57,80],[0,67,60],[5,55,61],[5,67,60],[7,57,80],[9,55,61],[10,45,100],[10,67,60],[13,55,61],[13,57,80],[15,67,60],[16,59,99],
    [17,55,61],[19,45,100],[20,57,80],[20,67,60],[21,55,61],[25,55,61],[25,67,60],[26,57,80],[28,45,100],[29,55,61],[30,67,60],
    [32,57,80],[32,59,99],[33,55,61],[35,67,60],[37,45,100],[37,55,61],[39,57,80],[40,67,60],[41,55,61],[45,55,61],[45,57,80],[45,67,60],
    [47,45,100],[47,59,99],[49,55,61],[50,67,60],[52,57,80],[53,55,61],[54,67,60],[56,45,100],[57,55,61],[58,57,80],[59,67,60],[61,55,61],[63,59,99],
  ]
  const patch = {
    ladder: 1, fit: 1, fan: 0, objects: 5, cycle: 2, depth: 100, curve: 3, length: 95, allSpiral: 50, allTilt: 20, allStep: 26, allRise: -22,
    pitch: 56, span: 12, velocity: 80, range: 30, tonic: 4, scale: 15, fade: 0, repeats: 2,
  }
  assert.deepEqual(played('orbitloom', patch, { bars: 4 }), original)
  // Before, every bar was the first one again.
  const [first, second] = [0, 1].map(bar => original.filter(([at]) => at >= bar * 16 && at < bar * 16 + 16).map(([at, note]) => [at % 16, note]))
  assert.notDeepEqual(first, second)
})
test('Orbit Loom keeps the note that falls on the end of a run', () => {
  // One path a degree past the top, full Depth: it crosses just before a beat.
  const path = { objects: 1, fan: 0, phase0: 1, cycle: 0, depth: 100, spiral: 0, scale: 0, chord: 0, repeats: 1 }
  const times = extra => played('orbitloom', { ...path, ...extra }, { bars: 2 }).map(([at]) => at)
  assert.deepEqual(times({}), [0, 4, 8, 12, 16, 20, 24, 28])
  // A saved song repeats each bar and has lost it so far.
  assert.deepEqual(times({ repeats: 0 }), [4, 8, 12, 20, 24, 28])
  // A turn that ends exactly with the run is heard once, at its start.
  assert.deepEqual(times({ phase0: 0 }), [0, 4, 8, 12, 16, 20, 24, 28])
  assert.deepEqual(times({ phase0: 0, ladder: 1, allSpiral: 0 }), [0, 4, 8, 12, 16, 20, 24, 28])
})
test('Orbit Loom fits up, reaches the long steps and holds 128 objects', () => {
  const alone = { objects: 1, fan: 0, spiral: 0, span: 0, scale: 1, tonic: 0, chord: 0, cycle: 0 }
  const key = extra => played('orbitloom', { ...alone, ...extra })[0][1]
  // F sharp in C major goes down to F by the nearest rule and up to G by the other.
  assert.deepEqual([key({ pitch: 66 }), key({ pitch: 66, fit: 1 }), key({ pitch: 67, fit: 1 })], [65, 67, 67])
  const names = deviceBank.get('orbitloom').dials.find(d => d.key === 'scale').choices
  assert.equal(names[13], 'Custom')
  const scale = name => {
    const patch = { objects: 128, fan: 0, ladder: 1, fit: 1, allStep: 60, span: 40, pitch: 64, tonic: 0, cycle: 0, chord: 0, scale: names.indexOf(name) }
    return [...new Set(played('orbitloom', patch).map(([, note]) => note % 12))].sort((a, b) => a - b)
  }
  assert.deepEqual(scale('Blues'), [0, 3, 5, 6, 7, 10])
  assert.deepEqual(scale('Enigmatic'), [0, 1, 4, 6, 8, 10, 11])
  assert.deepEqual(scale('Four semitones'), [0, 4, 8])
  // 2/1T is a third of four bars.
  const long = played('orbitloom', { ...alone, cycle: 6, phase0: -20, depth: 100, grid: 16, repeats: 2 }, { bars: 4 })
  assert.deepEqual(long.map(([at]) => Number(at.toFixed(3))), [21.333, 42.667])
  const crowd = one('orbitloom', { ladder: 1, fan: 0, objects: 128, cycle: 0, speed: 200, allSpiral: 100, repeats: 4 }, [], { bars: 16 }).notes
  assert.equal(crowd.length, 8192)
  // The last bar has its own room and is not the one that goes silent.
  assert.equal(crowd.filter(h => h.at >= 240).length, 512)
})
test('Orbit programs run over their bars and draw the bar that plays', () => {
  for (const id of ['orbitloom', 'orbitrain']) {
    const d = deviceBank.get(id)
    for (const patch of [startFor(d), ...d.presets.map(p => patchFor(d, p.patch))]) {
      const bars = d.cycle(patch)
      assert.ok(bars >= 4)
      const notes = one(id, patch, [], { bars }).notes
      for (const h of notes) assert.ok(h.at >= 0 && h.length > 0 && h.at + h.length <= 16 * bars + 1e-6 && Number.isInteger(h.note) && h.note >= 0 && h.note <= 127 && Number.isInteger(h.velocity) && h.velocity >= 1 && h.velocity <= 127)
      const perBar = Array.from({ length: bars }, (_, bar) => notes.filter(h => Math.floor(h.at / 16) === bar).length)
      assert.ok(perBar.every(n => n > 0), perBar.join())
      for (const tick of [-1, 3.5, 16 * bars - 1]) assert.doesNotMatch(panel(d, patch, tick), /NaN|undefined|Infinity/)
    }
  }
  const dials = panel(deviceBank.get('orbitloom'), { ...startFor(deviceBank.get('orbitloom')), ladder: 1 }, 0)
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
  const { controls } = d.process({ ...defaultsFor(d), ...patch }, { length: 192, bars: 12, tempo: 120, channel: 1, notes: all, controls: [] })
  return at => held(controls, patch.cc, 160 + at)
}

test('Windsock and Tide Glass in a saved song send what they sent', () => {
  assert.equal(before('windsock'), golden.windsock)
  assert.equal(before('tideglass'), golden.tideglass)
})
test('Windsock follows pressure, bend and slide while a key is down', () => {
  const straight = { inCurve: 0, outCurve: 0, linked: 0 }
  // Pressure swells from 0 to 127 over the bar. The note itself stores a 40.
  const swell = [{ at: 0, length: 16, note: 60, velocity: 100, pressure: 40, curves: { pressure: Array.from({ length: 128 }, (_, i) => i) } }]
  const send = (extra, notes = swell) => one('windsock', { ...straight, input1: 3, ...extra }, notes).controls
  assert.deepEqual(send({}).map(c => c.value), [40])
  const moves = send({ moves: 1 })
  assert.deepEqual([0, 4, 8, 12, 15.9].map(at => held(moves, 21, at)), [0, 32, 64, 96, 127])
  // The newest key has the say until it is let go.
  const both = [...swell, { at: 4, length: 4, note: 64, velocity: 100, pressure: 5 }]
  const shared = send({ moves: 1 }, both)
  assert.deepEqual([3.9, 5, 7.9, 8.2].map(at => held(shared, 21, at)), [31, 5, 5, 65])
  // 24 semitones over a span of 12 leave the range at its end.
  const bend = [{ at: 0, length: 16, note: 60, velocity: 100, curves: { bend: [-24, -6, 0, 6, 24] } }]
  assert.deepEqual(send({ moves: 1, input1: 2 }, bend).map(c => c.value), [0, 32, 64, 95, 127])
})
test('Windsock goes on across the loop', () => {
  const notes = [{ at: 2, length: 1, note: 60, velocity: 20 }, { at: 14, length: 1, note: 60, velocity: 120 }]
  const patch = { inCurve: 0, outCurve: 0, linked: 0, rise: 4, fall: 4 }
  // Before, every pass started again from the bottom of the range.
  assert.equal(held(one('windsock', patch, notes).controls, 21, 2), 0)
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
  const patch = { velocity: 0, attack: 0, decay: 0, sustain: 100, release: 8, base: 0, amount: 100 }
  // Let go at step 15 of 16 with 8 steps of release. It fell to 0 at the loop.
  const cut = one('tideglass', patch, key).controls
  assert.deepEqual([held(cut, 20, 15.94), cut.at(-1).value], [112, 0])
  for (const extra of [{}, { repeat: 2, interval: 4 }, { repeat: 1, interval: 2 }, { repeat: 1, interval: 2, gate: 0 }]) {
    const { controls } = one('tideglass', { ...patch, ...extra, wrap: 1 }, key)
    const long = settled('tideglass', { ...patch, ...extra, cc: 20 }, key)
    for (let at = 0; at < 15.9; at += 0.25) assert.equal(held(controls, 20, at), long(at), JSON.stringify(extra) + ' ' + at)
  }
  // A start that waits for the next grid line can wait for the loop.
  const late = { ...patch, align: 1, interval: 16 }
  assert.equal(one('tideglass', late, key).controls.length, 0)
  assert.equal(held(one('tideglass', { ...late, wrap: 1 }, key).controls, 20, 0), 127)
})
test('Every new setting can be left out of a saved song', () => {
  const since = {
    cellarium: 9, orbitloom: 10, orbitrain: 1, rockecho: 1, ribbonbend: 1, foamcurve: 1, windsock: 2, tideglass: 1,
  }
  for (const [id, count] of Object.entries(since)) {
    const d = deviceBank.get(id)
    const added = d.dials.filter(field => field.added)
    assert.equal(added.length, count, id)
    // A program names every one of them that differs from an older song.
    for (const { patch } of [{ patch: d.start }, ...d.presets])
      assert.ok(added.some(field => patch[field.key] !== undefined && patch[field.key] !== field.value), id)
  }
})

// Glacier Mill 77
test('Glacier Mill makes longer grains and leaves a saved song alone', () => {
  const mill = rackDevices.glaciermill
  /** A song from before the dial, opened the way every song is. */
  const open = seed => {
    const slot = fresh('glaciermill')
    delete slot.patch.size
    for (const { key, min, max } of mill.dials)
      if (key !== 'size') slot.patch[key] = min + Math.floor(draw(key, seed) * (max - min + 1))
    return readRack(JSON.parse(JSON.stringify({ glaciermill: slot }))).glaciermill.patch
  }
  // Saved again it is the same file. A new device keeps its length.
  const kept = patch => storedRack({ glaciermill: { ...fresh('glaciermill'), patch } }).glaciermill.patch
  assert.ok(!('size' in kept(open(0))))
  assert.equal(kept(fresh('glaciermill').patch).size, 2)
  const grains = Array.from({ length: 64 }, (_, seed) => grain(open(seed), seed * 1.7, seed))
  assert.equal(open(0).size, 1)
  assert.equal(digest(rounded(grains)), '94c9c93db31a838b')
  // The first program had grains of 2 / 18 s. The original starts at 250 ms.
  const steady = { ...fresh('glaciermill').patch, jitter: 0, lfo: 0, stereo: 0 }
  const length = patch => Math.round(1000 * grain(patch, 0, 1).left)
  assert.deepEqual([length({ ...steady, size: 1 }), length(steady), length({ ...steady, rate: 4, size: 4 })], [111, 222, 2000])
  // Two grains overlap at every length, so the level stays.
  for (const size of [1, 2, 4]) {
    const g = grain({ ...steady, size }, 0, 1)
    assert.ok(Math.abs(g.left / g.hop - 2) < 1e-9)
  }
  for (const { name, patch } of mill.presets) assert.ok(patch.size >= 1, name)
})
