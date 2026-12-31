import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { studio } from './moving-graph.mjs'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { createEqualizer } from './src/sim/eq-graph'
    export { autoThreshold, eqCurve, eqDelay, eqPlan, outputEQDefaults, spectralShape } from './src/sim/equalizer'
    export { followEQ } from './src/sim/insert'
    export { plainScope } from './src/sim/eq-graph'
    export { dynamicProcessor } from './src/audio/dynamic-eq'
    export { spectralProcessor } from './src/audio/spectral-eq'
    export { designMoving } from './src/sim/moving-path'
  ` },
  bundle: true, write: false, format: 'esm', target: 'es2022', loader: { '.css': 'text' },
})
const { autoThreshold, createEqualizer, designMoving, dynamicProcessor, eqCurve, eqDelay, eqPlan, followEQ, outputEQDefaults, plainScope,
  spectralProcessor, spectralShape } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const rate = 48000
// Filters of the Web Audio specification, written out from its text.
const biquad = (type, hz, gain, q) => {
  const w = 2 * Math.PI * hz / rate, c = Math.cos(w), s = Math.sin(w), A = 10 ** (gain / 40)
  const resonance = type === 'highpass' || type === 'lowpass' ? 10 ** (q / 20) : q
  const alpha = s / (2 * resonance), shelf = 2 * Math.sqrt(A) * s / Math.SQRT2
  const [b0, b1, b2, a0, a1, a2] = {
    lowpass: [(1 - c) / 2, 1 - c, (1 - c) / 2, 1 + alpha, -2 * c, 1 - alpha],
    highpass: [(1 + c) / 2, -1 - c, (1 + c) / 2, 1 + alpha, -2 * c, 1 - alpha],
    peaking: [1 + alpha * A, -2 * c, 1 - alpha * A, 1 + alpha / A, -2 * c, 1 - alpha / A],
    lowshelf: [A * (A + 1 - (A - 1) * c + shelf), 2 * A * (A - 1 - (A + 1) * c), A * (A + 1 - (A - 1) * c - shelf),
      A + 1 + (A - 1) * c + shelf, -2 * (A - 1 + (A + 1) * c), A + 1 + (A - 1) * c - shelf],
    highshelf: [A * (A + 1 + (A - 1) * c + shelf), -2 * A * (A - 1 + (A + 1) * c), A * (A + 1 + (A - 1) * c - shelf),
      A + 1 - (A - 1) * c + shelf, 2 * (A - 1 - (A + 1) * c), A + 1 - (A - 1) * c - shelf],
  }[type]
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0]
}

const db = x => 20 * Math.log10(x)
const sine = (seconds, amplitude, ...tones) => Float32Array.from({ length: Math.round(seconds * rate) }, (_, i) =>
  tones.reduce((sum, hz) => sum + (typeof amplitude === 'function' ? amplitude(i / rate) : amplitude) * Math.sin(2 * Math.PI * hz * i / rate), 0))
function level(x, hz, from, seconds = .1) {
  const start = Math.round(from * rate), n = Math.round(seconds * rate)
  let re = 0, im = 0
  for (let i = 0; i < n; i++) {
    re += x[start + i] * Math.cos(2 * Math.PI * hz * i / rate)
    im += x[start + i] * Math.sin(2 * Math.PI * hz * i / rate)
  }
  return db(2 * Math.hypot(re, im) / n)
}
const base = {
  ...outputEQDefaults, audioEqAGain: 3, audioEqAHz: 120, audioEqCHz: 1000, audioEqCQ: 1, audioEqCGain: 6,
  audioEqFGain: -4, audioEqFHz: 6000,
}
// Resting: a threshold nothing in these sounds can reach.
const moving = { audioEqCRange: -12, audioEqCThreshold: 0 }
/** Band C, by its place in the lists that a processor gets and gives. */
const C = 2
async function opened(settings) {
  const desk = studio(rate, biquad), eq = createEqualizer(desk.ctx, 'audio')
  eq.update(settings)
  await eq.ready
  return { ...desk, eq, hear: input => desk.play(eq.input, eq.output, input) }
}

test('a resting moving band plays the curve on screen, with every engine, mode and mix', async () => {
  const tones = [200, 1000, 5000], x = sine(.4, .01, ...tones), silent = new Float32Array(x.length)
  for (const [engine, mode, mix, extra] of [
    [0, 0, 100, {}], [0, 1, 40, {}], [1, 0, 40, {}], [1, 2, 100, {}], [5, 1, 40, {}], [5, 0, 100, { audioEqOversample: 1 }],
    [9, 0, 40, {}], [9, 1, 100, {}], [2, 0, 40, {}], [6, 2, 60, {}],
    [5, 0, 40, { audioEqCSpectral: 1 }], [9, 1, 40, { audioEqCSpectral: 1 }], [0, 2, 40, { audioEqCSpectral: 1 }],
  ]) {
    const settings = { ...base, ...moving, audioEqEngine: engine, audioEqMode: mode, audioEqMix: mix,
      audioEqSideCHz: 1000, audioEqSideCGain: -5, audioEqSideCRange: 8, audioEqSideCThreshold: 0, ...extra }
    const { eq, hear } = await opened(settings)
    // Left alone, or the same in both ears for Mid.
    const out = hear(mode === 1 ? [x, x] : [x, silent])
    const label = [engine, mode, mix, JSON.stringify(extra)].join(' ')
    const expected = eqCurve('audio', settings, tones, rate, 0)
    tones.forEach((hz, i) => {
      const got = level(out[0], hz, .25) - db(.01)
      assert.ok(Math.abs(got - expected[i]) < .06, `${label}: ${hz} Hz plays ${got}, shows ${expected[i]}`)
    })
    if (mode === 1) assert.ok(out[0].every((v, i) => Math.abs(v - out[1][i]) < 1e-6), label + ': Mid leaks into Side')
    if (mode === 2) assert.ok(out[1].every(v => Math.abs(v) < 1e-6), label + ': Left leaks into Right')
    assert.equal(Math.round(eq.seconds * rate), eqDelay(eqPlan('audio', settings), rate), label)
    eq.disconnect()
  }
})

test('Mid and Side move apart from each other', async () => {
  const x = sine(.6, .2, 1000)
  const { eq, hear } = await opened({ ...base, audioEqMode: 1, audioEqEngine: 5, audioEqCGain: 0,
    audioEqSideCHz: 1000, audioEqSideCQ: 1, audioEqSideCRange: -12, audioEqSideCThreshold: -50, audioEqAGain: 0, audioEqFGain: 0 })
  const mono = hear([x, x])
  assert.ok(Math.abs(level(mono[0], 1000, .4) - db(.2)) < .05)
  const wide = hear([x, x.map(v => -v)])
  assert.ok(level(wide[0], 1000, .4) - db(.2) < -8, 'Side moved ' + (level(wide[0], 1000, .4) - db(.2)))
  eq.disconnect()
})

test('until the processor loads a band rests, then it moves without a second copy of the sound', async () => {
  const settings = { ...base, audioEqEngine: 5, audioEqCRange: -12, audioEqCThreshold: -50 }
  const desk = studio(rate, biquad), eq = createEqualizer(desk.ctx, 'audio')
  eq.update(settings)
  assert.equal(desk.created.length, 0)
  const x = sine(.4, .2, 1000)
  const before = desk.play(eq.input, eq.output, [x, x])
  assert.ok(Math.abs(level(before[0], 1000, .25) - db(.2) - eqCurve('audio', settings, [1000], rate, 0)[0]) < .05)
  await eq.ready
  assert.equal(desk.created.filter(node => node.name === dynamicProcessor).length, 1)
  const after = desk.play(eq.input, eq.output, [x, x])
  const moved = level(after[0], 1000, .25) - level(before[0], 1000, .25)
  assert.ok(moved < -8 && moved > -12.1, 'moved ' + moved)
  eq.disconnect()
})

test('turning a still dial keeps the envelope, and every processor closes in the end', async () => {
  const settings = { ...base, audioEqEngine: 5, audioEqCRange: -12, audioEqCThreshold: -50 }
  const { eq, created, hear } = await opened(settings)
  const movers = () => created.filter(node => node.name === dynamicProcessor)
  const x = sine(.4, .2, 1000)
  hear([x, x])
  eq.update({ ...settings, audioEqHGain: 5 })
  hear([x, x])
  eq.update({ ...settings, audioEqHGain: 5, audioEqCGain: 2, audioEqCHz: 1100 })
  const out = hear([x, x])
  assert.equal(movers().length, 1)
  assert.ok(out[0].every(Number.isFinite))
  // A second moving band joins the first. Another mode splits the lanes, and
  // needs a new processor. The old one leaves after its fade.
  eq.update({ ...settings, audioEqEGain: 1, audioEqERange: 6 })
  hear([x, x])
  assert.equal(movers().length, 1)
  eq.update({ ...settings, audioEqMode: 1 })
  hear([x, x])
  assert.deepEqual(movers().map(node => node.sent.includes('close')), [true, false])
  // Nothing moves any more.
  eq.update({ ...settings, audioEqCRange: 0 })
  hear([x, x])
  assert.ok(movers().every(node => node.sent.includes('close')))
  eq.update(settings)
  eq.disconnect()
  assert.equal(movers().length, 3)
  assert.ok(created.every(node => node.sent.includes('close')))
})

test('no other edit restarts a band', async () => {
  // Quiet for a while, then loud. Auto has learned the quiet level, so the
  // band is far out. It used to drop to rest and learn the loud one instead.
  const alone = { ...base, audioEqAGain: 0, audioEqCGain: 0, audioEqFGain: 0, audioEqEngine: 1, audioEqCRange: -18, audioEqCThreshold: autoThreshold }
  const quiet = sine(1, .02, 1000), loud = sine(.3, .3, 1000)
  async function play(from, edit) {
    const { eq, created, hear } = await opened({ ...alone, ...from })
    hear([quiet, quiet])
    const [before] = hear([loud, loud])
    if (edit) eq.update({ ...alone, ...from, ...edit })
    // A processor that has to load is there at once in this graph.
    await eq.ready
    const [after] = hear([loud, loud])
    const [moved] = created.findLast(node => node.name === dynamicProcessor && !node.sent.includes('close')).processor.kernel.read()[C]
    eq.disconnect()
    // The loudest ten milliseconds after the edit, and the end.
    const start = Math.round(eq.seconds * rate) + 256
    return { before: level(before, 1000, .25, .05), peak: db(Math.max(...after.slice(start, start + 4800).map(Math.abs))), end: level(after, 1000, .25, .05), moved }
  }
  for (const [from, ...edits] of [
    [{}, { audioEqDRange: -.1 }, { audioEqOversample: 1 }, { audioEqEngine: 5 }, { audioEqEngine: 9 }, { audioEqMode: 2 }, { audioEqMode: 1 },
      { audioEqCType: 21 }, { audioEqDRange: -6, audioEqDSpectral: 1 }, { audioEqLowCut: 30 }],
    [{ audioEqEngine: 0 }, { audioEqDRange: -3 }, { audioEqDType: 21, audioEqDGain: .1 }],
    [{ audioEqDRange: -3 }, { audioEqDRange: 0 }, { audioEqDType: 21 }, { audioEqDSpectral: 1 }],
  ]) {
    const still = await play(from)
    assert.ok(still.moved < -7, 'moves ' + still.moved)
    for (const edit of edits) {
      const { before, peak, end, moved } = await play(from, edit), label = JSON.stringify([from, edit]) + ' '
      assert.ok(Math.abs(moved - still.moved) < 1.2, label + 'moved ' + moved + ', without the edit ' + still.moved)
      assert.ok(Math.abs(end - still.end) < 1.5, label + 'ends at ' + end + ', without the edit at ' + still.end)
      assert.ok(peak < before + 1.5, label + 'went from ' + before + ' to ' + peak)
    }
  }
})

test('a smaller Range lets a band finish its way back', async () => {
  // Nothing else in this EQ touches the tone.
  const settings = { ...base, audioEqEngine: 5, audioEqAGain: 0, audioEqFGain: 0, audioEqCGain: 0, audioEqCRange: -30, audioEqCThreshold: -60, audioEqCRelease: 100 }
  // However long ago the last turn was.
  for (const held of [.4, 1.6]) {
    const { eq, created, hear } = await opened(settings), [mover] = created.filter(node => node.name === dynamicProcessor)
    const x = sine(held, .3, 1000)
    hear([x, x])
    eq.update({ ...settings, audioEqCRange: -3 })
    // Thirty milliseconds later it is still far out. The sound has to agree with the reading.
    const soft = sine(.04, .3, 1000), [y] = hear([soft, soft])
    const [moved] = mover.processor.kernel.read()[C], played = db(Math.max(...y.slice(-200).map(Math.abs)) / .3)
    assert.ok(moved < -10, 'reads ' + moved)
    assert.ok(Math.abs(played - moved) < 1, moved + ' against ' + played)
    eq.disconnect()
  }
})

test('a slow Attack holds a band out after its Release', async () => {
  // The fast release has ended long before the slow attack lets go.
  const settings = { ...base, audioEqEngine: 5, audioEqAGain: 0, audioEqFGain: 0, audioEqCGain: 0, audioEqCHz: 20, audioEqCRange: -30,
    audioEqCThreshold: -60, audioEqCAttack: 100, audioEqCRelease: 0 }
  const { eq, created, hear } = await opened(settings), [mover] = created
  const x = sine(2, .3, 20), short = sine(.35, .3, 20), silent = new Float32Array(short.length)
  hear([x, x])
  eq.update({ ...settings, audioEqCRange: .1 })
  for (let i = 0; i < 9; i++) {
    hear([short, silent])
    eq.update({ ...settings, audioEqCRange: .1, audioEqCThreshold: -60 - i })
    const [moved] = mover.processor.kernel.read()[C]
    const { low } = mover.sent.findLast(data => data.lanes?.[0][C].table)?.lanes[0][C].table ?? { low: -30 }
    assert.ok(low <= moved + .01, moved + ' dB is left, the table ends at ' + low)
  }
  eq.disconnect()
})

test('a dial that turns fast is not designed at every step, but its last place counts and a bounce gets them all', async t => {
  // A width of its own, so that no other test has designed these before.
  const settings = { ...base, audioEqEngine: 5, audioEqCRange: -12, audioEqCThreshold: -50, audioEqCQ: 1.234 }
  // Every design takes five milliseconds here.
  let clock = performance.now()
  t.mock.method(performance, 'now', () => clock += 5)
  for (const [live, now, later] of [[true, [1010], [1010, 1030]], [false, [1010, 1020, 1030], [1010, 1020, 1030]]]) {
    settings.audioEqCQ += .1
    const { ctx, created } = studio(rate, biquad)
    if (live) delete ctx.startRendering
    const eq = createEqualizer(ctx, 'audio')
    eq.update(settings)
    await eq.ready
    const [mover] = created.filter(node => node.name === dynamicProcessor)
    // A band that waits for its table stays where it was.
    const sent = () => mover.sent.flatMap(data => data.lanes ? [data.lanes[0][C].hz] : []).filter((hz, i, list) => hz !== list[i - 1])
    for (const hz of [1010, 1020, 1030]) eq.update({ ...settings, audioEqCHz: hz })
    assert.deepEqual(sent(), now)
    await new Promise(done => setTimeout(done, 60))
    assert.deepEqual(sent(), later)
    eq.disconnect()
    assert.ok(mover.sent.includes('close'))
  }
})

test('many steep bands are designed one after the other, and each only once', async t => {
  const names = [...'ABCDEFGH'], bands = patch => Object.fromEntries(names.flatMap((name, i) => Object.entries({ On: 1, Type: 23, Hz: 100 * 2 ** i, Q: 1.17, Range: -12, ...patch })
    .map(([field, v]) => ['audioEq' + name + field, v])))
  const { ctx, created } = studio(rate, biquad)
  delete ctx.startRendering
  const eq = createEqualizer(ctx, 'audio')
  eq.update({ ...base, ...bands(), audioEqEngine: 1 })
  await eq.ready
  const [mover] = created
  // Now every design takes twenty milliseconds.
  let clock = performance.now()
  t.mock.method(performance, 'now', () => clock += 20)
  const before = mover.sent.length
  eq.update({ ...base, ...bands(), audioEqEngine: 5 })
  const tables = () => mover.sent.slice(before).map(data => data.lanes[0].filter(band => band?.table).length)
  assert.deepEqual(tables(), [1])
  for (let i = 0; i < 100 && tables().length < 8; i++) await new Promise(done => setTimeout(done, 5))
  assert.deepEqual(tables(), Array(8).fill(1))
  assert.equal(created.filter(node => node.name === dynamicProcessor).length, 1)
  eq.disconnect()
  t.mock.restoreAll()
  // What Play asks for ahead of its start is what the EQ then uses.
  const wanted = { ...base, ...bands({ Q: 1.31 }), audioEqEngine: 5 }
  const time = make => { const from = performance.now(); make(); return performance.now() - from }
  const first = time(() => designMoving(eqPlan('audio', wanted), rate)), again = time(() => designMoving(eqPlan('audio', wanted), rate))
  const second = createEqualizer(ctx, 'audio'), opening = time(() => second.update(wanted))
  assert.ok(again < first / 10 && opening < first / 2, [first, again, opening].join(' '))
  second.disconnect()
})

test('readings arrive only while a view is open', async () => {
  const { eq, hear } = await opened({ ...base, audioEqEngine: 5, audioEqCRange: -12, audioEqCThreshold: -50 })
  const x = sine(.3, .2, 1000)
  hear([x, x])
  assert.equal(eq.scope.moves.size, 0)
  const view = eq.scope.open(true)
  hear([x, x])
  const [moved, heard, threshold] = eq.scope.moves.get('C')
  assert.ok(moved < -8, 'moved ' + moved)
  assert.ok(Math.abs(heard - db(.2)) < .3, 'heard ' + heard)
  assert.equal(threshold, -50)
  view.close()
  assert.equal(eq.scope.moves.size, 0)
  eq.disconnect()
})

test('a spectral band takes down a tone that sticks out and holds its place in time', async () => {
  // One tone 25 dB out of a bed of noise. The bed beside it has to stay.
  let seed = 7
  const noise = Float32Array.from({ length: Math.round(1.6 * rate) }, () => {
    seed = Math.imul(seed, 48271) % 2147483647
    return .06 * seed / 2 ** 31
  })
  const both = noise.map((v, i) => v + .1 * Math.sin(2 * Math.PI * 1000 * i / rate))
  const settings = { ...base, audioEqAGain: 0, audioEqCGain: 0, audioEqFGain: 0, audioEqEngine: 5, audioEqCQ: .5,
    audioEqCRange: -12, audioEqCSpectral: 1, audioEqCThreshold: autoThreshold }
  const { eq, created, hear } = await opened(settings)
  assert.ok(created.some(node => node.name === spectralProcessor))
  const [y] = hear([both, both])
  const change = hz => level(y, hz, 1, .5) - level(both, hz, 1, .5)
  assert.ok(change(1000) < -5, 'peak ' + change(1000))
  // Tones this close share the noise, so weigh many of them.
  const beside = [600, 640, 680, 720, 760, 1300, 1360, 1420, 1480, 1540].map(change)
  const mean = beside.reduce((sum, v) => sum + v, 0) / beside.length
  assert.ok(Math.abs(mean) < 1.5, 'beside ' + mean)
  // Soloing another band away from it must not shift the sound in time.
  const wait = eq.seconds
  eq.scope.monitor({ lane: 0, filters: [5] })
  assert.equal(eq.seconds, wait)
  eq.disconnect()
})

test('soloing filters keeps the delay of a spectral band, also behind a moving one', async () => {
  const settings = { ...base, ...moving, audioEqEngine: 5, audioEqEGain: 1, audioEqERange: -6, audioEqESpectral: 1, audioEqEThreshold: 0 }
  const { eq, hear } = await opened(settings)
  const click = new Float32Array(rate / 4)
  click[256] = .5
  const place = () => hear([click, click])[0].reduce((at, v, i, all) => Math.abs(v) > Math.abs(all[at]) ? i : at, 0)
  const together = place()
  assert.equal(together - 256, Math.round(eq.seconds * rate))
  // Band C moves as a whole. The spectral band E is not in this solo.
  eq.scope.monitor({ lane: 0, filters: [2] })
  await eq.ready
  hear([click, click])
  assert.equal(place(), together)
  assert.equal(together - 256, Math.round(eq.seconds * rate))
  eq.disconnect()
})

test('a spectral band stops at the same 30 dB as any other, before Scale', () => {
  const band = patch => spectralShape(eqPlan('audio', { ...base, audioEqEngine: 5, audioEqCSpectral: 1, ...patch }).lanes[0].spectral[0])
  assert.equal(band({ audioEqCGain: 24, audioEqCRange: 30 }).range, 6)
  assert.equal(band({ audioEqCGain: 24, audioEqCRange: 30, audioEqScale: 50 }).range, 3)
  assert.equal(band({ audioEqCGain: -24, audioEqCRange: -30 }).range, -6)
  assert.equal(band({ audioEqCGain: 6, audioEqCRange: -12, audioEqScale: 50 }).range, -6)
  assert.equal(band({ audioEqCRange: -9, audioEqCGain: 0, audioEqCQ: 2, audioEqAdaptive: 1 }).q, 2 * 2 ** .5)
})

test('spectral bands show their movement as well', async () => {
  const { eq, hear } = await opened({ ...base, audioEqEngine: 5, audioEqCRange: -12, audioEqCThreshold: -50, audioEqCSpectral: 1 })
  const view = eq.scope.open(true), x = sine(.6, .2, 1000)
  hear([x, x])
  const [moved] = eq.scope.moves.get('C')
  assert.ok(moved < -6 && moved >= -12, 'moved ' + moved)
  view.close()
  assert.equal(eq.scope.moves.size, 0)
  eq.disconnect()
})

test('the mixer view shows movement and follows an EQ that comes and goes', async () => {
  // The panel never sees an equalizer itself, only this view of the rack.
  const { ctx, eq, hear, play } = await opened({ ...base, audioEqEngine: 5, audioEqCRange: -12, audioEqCThreshold: -50 })
  const input = ctx.createGain(), output = ctx.createGain()
  input.connect(output)
  const plain = plainScope(input, output)
  let now
  const scope = followEQ(ctx, () => now, () => {})
  assert.equal(scope.moves.size, 0, 'nothing is playing yet')
  const view = scope.open(false), bins = new Float32Array(512), x = sine(.3, .2, 1000)
  assert.equal(view.read(bins), false)
  now = eq.scope
  scope.refresh()
  hear([x, x])
  assert.equal(view.read(bins), true)
  assert.ok(scope.moves.get('C')[0] < -8)
  // Without an EQ in its rack a channel can still be compared with.
  now = plain
  scope.refresh()
  play(input, output, [x, x])
  assert.equal(view.read(bins), true)
  assert.equal(scope.moves.size, 0)
  view.close()
  plain.close()
  eq.disconnect()
})
