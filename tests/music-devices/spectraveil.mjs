import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { recording, readTake } from '../../packages/waterfall-core/music/waterfallmusic/devices/tape.ts'
import assert from 'node:assert/strict'
import { device } from '../../packages/waterfall-core/music/waterfallmusic/devices/spectraveil.ts'

const defaults = Object.freeze(Object.fromEntries(device.dials.map(d => [d.key, d.value])))
assert.equal(device.id, 'spectraveil')
assert.equal(device.kind, 'instrument')
assert.equal(device.dials.length, Object.keys(defaults).length)
assert.equal(device.process, undefined)
assert(device.continuous(defaults))
assert(!device.continuous({ ...defaults, play: 0 }))
assert(!Object.keys(defaults).some(k => ['tempo', 'swing', 'root'].includes(k)))

const hit = (note = 69, at = 0, length = 8, velocity = 90) => Object.freeze({ note, at, length, velocity })
const frame = { channel: 1, tempo: 120, rate: 12000, root: 440, length: 8, scheduled: true, sources: [], controls: [] }
function render(patch, notes = [hit()], overrides = {}) {
  const score = { ...frame, notes: Object.freeze(notes), ...overrides }
  const samples = Math.round(score.rate * score.length * 15 / score.tempo)
  const left = new Float32Array(samples), right = new Float32Array(samples)
  device.render(Object.freeze({ ...defaults, ...patch }), Object.freeze({ ...score, left, right }))
  for (const a of [left, right]) assert(a.every(v => Math.abs(v) <= 1))
  return { left, right, rate: score.rate }
}
function energy(a, lo = 0, hi = a.length) {
  let sum = 0
  for (let n = lo; n < hi; n++) sum += a[n] ** 2
  return Math.sqrt(sum / (hi - lo))
}
function difference(a, b) {
  let sum = 0
  for (let i = 0; i < a.length; i++) sum += (a[i] - b[i]) ** 2
  return Math.sqrt(sum / a.length)
}
function pitch(data, start = 0.2, end = 0.9) {
  const { left, rate } = data
  const cross = []
  for (let i = Math.round(start * rate); i < end * rate; i++)
    if (left[i] < 0 && left[i + 1] >= 0) cross.push(i + left[i] / (left[i] - left[i + 1]))
  assert(cross.length >= 3)
  return rate * (cross.length - 1) / (cross.at(-1) - cross[0])
}
function magnitude({ left, rate }, hz) {
  let re = 0, im = 0
  for (let i = rate / 2; i < left.length; i++) {
    const angle = 2 * Math.PI * hz * i / rate
    re += left[i] * Math.cos(angle)
    im += left[i] * Math.sin(angle)
  }
  return Math.hypot(re, im) / (left.length - rate / 2)
}

const signatures = new Set()
for (const preset of device.presets) {
  for (const [key, v] of Object.entries({ ...defaults, ...preset.patch })) {
    const d = device.dials.find(k => k.key === key)
    assert(d && v >= d.min && v <= d.max, key)
    if (d.step === 1) assert(Number.isInteger(v))
    if (d.choices) assert(d.choices[v])
  }
  const { left, right } = render(preset.patch, [])
  assert(energy(left) > 0.001)
  assert(difference(left, right) > 0.0001)
  signatures.add(energy(left).toFixed(5))
}
assert.equal(signatures.size, device.presets.length)
const draft = { ...defaults, seed: 483, step: 1, decay: 5.7 }
const start = render(draft, [])
assert.deepEqual(render(JSON.parse(JSON.stringify(draft)), []), start)
assert(difference(start.left, render({ ...draft, seed: 484 }, []).left) > 0.01)
assert.deepEqual(render({ play: 1 }), render({ play: 2 }))
assert.equal(energy(render({ play: 0 }, []).left), 0)
// The strip decides which notes arrive. The device plays whatever it is given.
assert(!device.dials.some(d => d.key === 'input' || /channel/i.test(d.label) && d.key !== 'play'))
for (const channel of [1, 2, 16]) assert(energy(render({}, [hit()], { channel }).left) > 0.01)
assert.equal(energy(render({ mute: 1 }).left), 0)
assert.equal(energy(render({ low: 70 }).left), 0)
assert.equal(energy(render({ high: 68 }).left), 0)

const dry = {
  levelA: 0, levelB: 0, stringA: 0, stringB: 0, echo: 0, room: 0,
  filterFm: 0, contour: 0, cutoff: 4700, resonance: 0, spread: 0, bloom: 0,
}
assert.equal(energy(render(dry).left), 0)
for (const source of ['stringA', 'stringB', 'levelA', 'levelB']) {
  const { left } = render({ ...dry, [source]: 100 })
  assert(energy(left, 60, 1200) > 0.01)
  const last = energy(left, 9700)
  if (source.startsWith('string')) assert(last < 0.01)
  else assert(last > 0.03)
}
const pure = {
  ...dry, levelA: 81, bankA: 0, waveA: 0, scanA: 0, brightA: 0, fmA: 0, fineA: 0, attack: 2,
}
for (const rate of [44100, 48000]) {
  for (const n of [45, 69, 81]) {
    const data = render(pure, [hit(n)], { rate, length: 4, root: 432 })
    assert(Math.abs(pitch(data, 0.05, 0.49) - 432 * 2 ** ((n - 69) / 12)) < 0.12)
  }
  const pluck = render({ ...dry, stringA: 100, strike: 0 }, [hit()], { rate, length: 4 })
  assert(Math.abs(pitch(pluck, 0.05, 0.43) - 440) < 0.8)
  const bright = render({ ...pure, brightA: 100, scanA: 100, bankA: 4, waveA: 40, waveRate: 1 },
    [hit(52, 0, 4), hit(57, 4, 4)], { rate })
  let gap = 0
  for (let i = 1; i < rate; i++) gap = Math.max(gap, Math.abs(bright.left[i] - bright.left[i - 1]))
  assert(gap < 0.23, 'retrigger gap ' + gap)
}
const upper = hit(69, 0, 8), lower = hit(57, 0, 8)
assert.deepEqual(render(pure, [upper, lower]), render(pure, [lower, upper]))
assert.deepEqual(render(pure, [upper, lower]), render(pure, [upper]))
assert.deepEqual(render({ ...pure, priority: 1 }, [upper, lower]), render(pure, [lower]))
assert.deepEqual(render({ ...pure, priority: 2 }, [upper, lower]), render(pure, [lower]))
const overlap = [lower, hit(69, 2, 3)]
const active = render({ ...pure, glide: 0 }, overlap)
assert(Math.abs(pitch(active, 0.3, 0.57) - 440) < 0.1)
assert(Math.abs(pitch(active, 0.72, 0.95) - 220) < 0.1)
const slideHz = pitch(render({ ...pure, glide: 700 }, overlap), 0.3, 0.46)
assert(slideHz > 220 && slideHz < 430)
assert(difference(render({ legato: 0 }, overlap).left, render({ legato: 1 }, overlap).left) > 0.01)
const soft = render(pure, [hit(69, 0, 8, 32)]), loud = render(pure, [hit(69, 0, 8, 117)])
assert(energy(loud.left) > 3 * energy(soft.left))
const bent = Object.freeze({ ...lower, curves: { bend: [-2, 2, 2], pressure: [0, 127], timbre: [0, 127] } })
const bentHz = pitch(render(pure, [bent]), 0.62, 0.98)
assert(Math.abs(bentHz - 220 * 2 ** (2 / 12)) < 0.15)
assert.equal(bent.note, 57)
const tuneB = { ...pure, levelA: 0, levelB: 91, bankB: 0, waveB: 0, brightB: 0, scanB: 0, fmB: 0, coarseB: -12, fineB: 50 }
assert(Math.abs(pitch(render(tuneB)) - 220 * 2 ** (0.5 / 12)) < 0.1)

const rich = { ...pure, bankA: 2, waveA: 62, brightA: 100 }
const topRatio = data => magnitude(data, 6 * 440) / magnitude(data, 440)
assert(topRatio(render(rich)) > topRatio(render({ ...rich, brightA: 0 })) * 5)
const ratios = new Set()
for (const bankA of [1, 2]) for (const waveA of [0, 53, 100]) {
  const data = render({ ...rich, bankA, waveA })
  ratios.add((magnitude(data, 2 * 440) / magnitude(data, 440)).toFixed(4))
}
assert(ratios.size >= 5)
const fm = { ...pure, coarseB: 7, fineB: 0, fmA: 85 }
const sideband = 440 * (1 + 2 ** (7 / 12))
assert(magnitude(render(fm), sideband) > 10 * magnitude(render(pure), sideband))
for (const patch of [{ resonance: 80 }, { mode: 1 }, { filterFm: 79 }, { cutoff: 360 }])
  assert(difference(render(rich).left, render({ ...rich, ...patch }).left) > 0.005)
const moving = { ...rich, scanA: 36, wavePhase: 0.12 }
assert.deepEqual(render({ ...moving, waveHold: 1 }), render({ ...moving, waveRate: 0 }))
assert(difference(render(moving).left, render({ ...moving, waveHold: 1 }).left) > 0.005)


// Start a brief signal at frame zero and listen only to the return.
const ping = [hit(69, 0, 0.05)]
const repeats = { ...pure, attack: 1, tail: 10, echo: 100, drift: 0, feedback: 66 }
const first = data => data.left.findIndex(x => Math.abs(x) > 1e-8)
const source = first(render({ ...repeats, echo: 0 }, ping))
const pong = render(repeats, ping, { rate: 48000 })
assert.equal(first(pong) - first(render({ ...repeats, echo: 0 }, ping, { rate: 48000 })), 10080)
assert(energy(pong.left, 10080, 11040) > 0.01)
assert.equal(energy(pong.right, 10080, 11040), 0)
assert(energy(pong.right, 20160, 21120) > 0.005)
assert.equal(energy(pong.left, 20160, 21120), 0)
assert(energy(pong.left, 30240, 31200) > 0.002)
assert.equal(first(render(repeats, ping, { tempo: 180 })) - source, 2520)
for (const tempo of [120, 180]) {
  const synced = render({ ...repeats, sync: 1, beat: 3 }, ping, { tempo })
  assert.equal(first(synced) - source, Math.round(12000 * 30 / tempo))
}
assert.equal(first(render({ ...repeats, sync: 2 }, [hit(60, 0, 1)])) - source, 1500)
const longGate = render({ ...repeats, sync: 2 }, [hit(60, 0, 12)], { length: 16 })
assert.equal(first(longGate) - source, 18000)
const dual = render({ ...repeats, pong: 0 }, ping)
assert.deepEqual(dual.left, dual.right)
const dim = render({ ...repeats, lowpass: 340 }, ping)
const bright = render(repeats, ping)
const third = data => energy(data.left, 7560, 7800) / energy(data.left, 2520, 2760)
assert(third(dim) < third(bright) * 0.6)
assert(energy(render({ ...repeats, highpass: 2600 }, ping).left) < energy(bright.left) / 3)
const drift = { ...repeats, echoRate: 1, drift: 24, time: 95, feedback: 0, pong: 0 }
const glide = render(drift)
const grain = render({ ...drift, grain: 1 })
assert(difference(grain.left, glide.left) > 0.03)
assert(Math.abs(pitch(grain, 0.46, 0.476) - 440) < Math.abs(pitch(glide, 0.46, 0.476) - 440))
assert.deepEqual(render({ ...drift, echoHold: 1 }), render({ ...drift, echoRate: 0 }))

const wet = { ...pure, tail: 10, room: 100, decay: 1, size: 60, diffuse: 94 }
const bath = render(wet, ping)
assert.equal(energy(bath.left, 0, 240), 0)
assert(difference(bath.left, bath.right) > 0.001)
assert(energy(bath.left, 320, 1200) > energy(bath.left, 9800) * 12)
assert(difference(bath.left, render({ ...wet, animate: 90 }, ping).left) > 0.00001)
assert.deepEqual(render({ ...wet, roomRate: 0 }, ping), render({ ...wet, roomHold: 1 }, ping))
// Three full slow sweeps at a reduced rate keep the long decay test inexpensive.
const long = { rate: 4000, length: 100, tempo: 30 }
const path = render({ ...wet, roomRate: 0.06 }, [hit(57, 0, 100)], long)
const fixed = render({ ...wet, roomHold: 1 }, [hit(57, 0, 100)], long)
for (const second of [7, 25, 40]) {
  const offset = long.rate * second
  assert(difference(path.right.subarray(offset, offset + 4000), fixed.right.subarray(offset, offset + 4000)) > 0.005)
}
const crush = Array.from({ length: 512 }, (_, i) => hit((i * 31) % 128, i / 256, 0.3, 127))
render({ resonance: 100, cutoff: 18500, fmA: 100, fmB: 100, feedback: 93, legato: 0, glide: 0, mode: 1 }, crush)
assert(difference(render({ bloom: 0 }).left, render({ bloom: 100 }).left) > 0.005)

// Read the handlers attached to each Lit template and exercise the three
// hold switches at a precise gesture time, separate from the last paint.
function controls(patch, now) {
  const calls = [], writes = []
  const html = (parts, ...args) => { calls.push({ parts, args }) }
  device.face({
    html, svg: html, patch, tick: 1, now: () => now,
    ...frame, notes: [], change: values => writes.push(values),
  })
  const held = calls.filter(({ args }) => args.some(v => typeof v === 'string' && /^Hold .* modulation$/.test(v)))
  return {
    toggle: index => {
      const button = held[index]
      button.args.find(v => typeof v === 'function')()
      return writes.at(-1)
    },
    seed: () => {
      const trigger = calls.find(({ parts }) => parts.join('').includes('New pattern and excitation seed'))
      trigger.args.find(v => typeof v === 'function')()
      return writes.at(-1)
    },
  }
}
const live = controls(defaults, 4)
assert.notEqual(live.seed().seed, defaults.seed)
for (const [i, key] of ['wave', 'echo', 'room'].entries()) {
  const hold = live.toggle(i)
  assert.equal(hold[key + 'Hold'], 1)
  assert.equal(hold[key + 'Phase'], defaults[key + 'Rate'] / 2)
  const resume = controls({ ...defaults, ...hold }, 8).toggle(i)
  assert.equal(resume[key + 'Hold'], 0)
  assert(Math.abs(resume[key + 'Phase'] - (1 - defaults[key + 'Rate'] / 2)) < 0.0001)
}


test('The fixed rack has sixteen distinct, bounded recordings in stable pad order', () => {
  const signatures = new Set()
  const digest = createHash('sha256')
  for (let n = 1; n <= 16; n++) {
    const take = recording(n)
    assert.equal(take.id, 'pad-' + n)
    assert.equal(take.rate, 32000)
    assert.equal(take, recording(n))
    assert.equal(take.left, take.right)
    assert(take.left.every(value => Math.abs(value) < 1))
    assert(energy(take.left) > 0.005)
    assert.equal(readTake(take, take.left.length), 0)
    assert.equal(readTake(take, 150.5), (take.left[150] + take.left[151]) / 2)
    const bytes = Buffer.alloc(take.left.length * 4)
    for (let i = 0; i < take.left.length; i++) bytes.writeFloatLE(take.left[i], i * 4)
    signatures.add(createHash('sha256').update(bytes).digest('hex'))
    digest.update(bytes)
  }
  assert.equal(signatures.size,16)
  assert.equal(digest.digest('hex'),'7e86f322d4b5c002343e44d62519d8dd4a21329ebb263ecfb6fbd59a25625303')
  for (const n of [0,-1,1.1,17]) assert.throws(()=>recording(n),RangeError)
})

test('Both lanes scan recorded tables from attack to sustain and retain the original six indices', () => {
  for(const lane of ['A','B']) {
    const field = device.dials.find(d=>d.key==='bank'+lane)
    assert.deepEqual(field.choices.slice(0,6),['Silk','Hollow','Vowel','Crystal','Brass','Flute'])
    assert.equal(field.choices.length,12)
    const curves = new Set()
    for (const {patch} of device.presets) assert(({...defaults,...patch})[field.key] >= 6)
    for(let bank=6;bank<12;bank++) {
      const play = wave => render({...dry,['level'+lane]:80, [field.key]:bank, ['wave'+lane]:wave,
        ['bright'+lane]:80, ['scan'+lane]:0, ['fm'+lane]:0, ['coarse'+lane]:0, ['fine'+lane]:0}).left
      const first=play(0), last=play(100)
      assert(energy(first)>0.002 && energy(last)>0.002)
      assert(difference(first,last)>0.0001)
      curves.add(createHash('sha256').update(first).digest('hex'))
    }
    assert.equal(curves.size,6)
  }
})
