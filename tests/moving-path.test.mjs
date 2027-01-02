import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { studio } from './moving-graph.mjs'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { createEqualizer } from './src/sim/eq-graph'
    export { autoThreshold, filterChoices, eqCurve, eqDelay, eqPlan, outputEQDefaults, spectralShape } from './src/sim/equalizer'
    export { followEQ } from './src/sim/insert'
    export { plainScope } from './src/sim/eq-graph'
    export { onAudioKernelFailure } from './src/audio/kernel'
    export { dynamicProcessor } from './src/audio/dynamic-eq'
    export { masteringProcessor } from './src/audio/mastering-worklet'
    export { prepareMinimum } from './src/sim/mastering-path'
    export { spectralProcessor } from './src/audio/spectral-eq'
    export { checkMovingRender, finishMovingRender, designMoving, readyToMove } from './src/sim/moving-path'
    export { atRenderStop, openRenderStops } from './src/sim/audio-nodes'
  ` },
  bundle: true, write: false, format: 'esm', target: 'es2022', loader: { '.css': 'text' },
})
const { atRenderStop, autoThreshold, filterChoices, createEqualizer, checkMovingRender, finishMovingRender, readyToMove, designMoving, dynamicProcessor, eqCurve, eqDelay, eqPlan, followEQ, openRenderStops, outputEQDefaults, plainScope,
  masteringProcessor, onAudioKernelFailure, prepareMinimum, spectralProcessor, spectralShape } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const rate = 48000, nothing = () => {}
// Filters of the Web Audio specification, written out from its text.
const coefficients = rate => (type, hz, gain, q) => {
  const w = 2 * Math.PI * hz / rate, c = Math.cos(w), s = Math.sin(w), A = 10 ** (gain / 40)
  const resonance = type === 'highpass' || type === 'lowpass' ? 10 ** (q / 20) : q
  const alpha = s / (2 * resonance), shelf = 2 * Math.sqrt(A) * s / Math.SQRT2
  const [b0, b1, b2, a0, a1, a2] = {
    notch: [1, -2 * c, 1, 1 + alpha, -2 * c, 1 - alpha],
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
const biquad = coefficients(rate)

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
const notch = filterChoices.findIndex(([name]) => name === 'Notch')
/** Band C, by its place in the lists that a processor gets and gives. */
const C = 2

test('Firm follows the manual threshold and the time dials without changing Auto or Spectral', () => {
  const lane = patch => eqPlan('audio', {
    ...base, ...moving, audioEqCFirm: 1, audioEqCAttack: 50, audioEqCRelease: 50, ...patch,
  }).lanes[0]
  const firm = lane({}).moving[0]
  assert.equal(firm.firm, true)
  assert.equal(firm.attack, .00294)
  assert.equal(firm.release, .243)
  assert.equal(lane({ audioEqCHz: 50, audioEqCAttack: 0 }).moving[0].attack, .49 / 50)
  assert.equal(lane({ audioEqCRelease: 45 }).moving[0].release, .2215)
  assert.equal(lane({ audioEqCRelease: 100 }).moving[0].release, .618)
  for (const band of [lane({ audioEqCFirm: 0 }).moving[0], lane({ audioEqCThreshold: autoThreshold }).moving[0],
    lane({ audioEqCSpectral: 1 }).spectral[0]]) {
    assert.equal(band.firm, false)
    assert.equal(band.attack, .0015)
    assert.equal(band.release, .04)
  }
})

test('a stop that another one took back at the same time is not made', () => {
  const ctx = { currentTime: 0, sampleRate: rate }, stops = openRenderStops(ctx), made = []
  let drop = nothing
  atRenderStop(ctx, 300 / rate, () => { made.push('first'); drop() })
  drop = atRenderStop(ctx, 384 / rate, () => made.push('second'))
  atRenderStop(ctx, 385 / rate, () => made.push('third'))
  assert.equal(stops.before(1024), 384)
  assert.equal(stops.before(256), 256)
  ctx.currentTime = 384 / rate
  stops.run()
  assert.deepEqual([made, stops.before(1024)], [['first'], 512])
  assert.equal(atRenderStop({ currentTime: 0, sampleRate: rate }, 1, nothing), undefined, 'nobody stops this one')
})

async function opened(settings, host) {
  const desk = studio(rate, biquad), stops = host?.(desk.ctx), eq = createEqualizer(desk.ctx, 'audio')
  eq.update(settings)
  await eq.ready
  return { ...desk, eq, stops, hear: input => desk.play(eq.input, eq.output, input) }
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

test('the wet share waits for its processor, then moves without a second copy of the sound', async () => {
  const settings = { ...base, audioEqEngine: 5, audioEqCRange: -12, audioEqCThreshold: -50 }
  const desk = studio(rate, biquad), eq = createEqualizer(desk.ctx, 'audio')
  eq.update(settings)
  assert.equal(desk.created.length, 0)
  const x = sine(.4, .2, 1000)
  const before = desk.play(eq.input, eq.output, [x, x])
  assert.ok(before.every(channel => channel.every(v => v === 0)))
  await eq.ready
  assert.equal(desk.created.filter(node => node.name === dynamicProcessor).length, 1)
  const after = desk.play(eq.input, eq.output, [x, x])
  const moved = level(after[0], 1000, .25) - db(.2) - eqCurve('audio', settings, [1000], rate, 0)[0]
  assert.ok(moved < -8 && moved > -12.1, 'moved ' + moved)
  eq.disconnect()
})

// On a strip or on Main this is all the music. Only an EQ that starts with the band waits in silence.
for (const spectral of [0, 1]) for (const refused of [false, true])
  test(`a ${spectral ? 'spectral ' : ''}band that opens while the music plays ${refused ? 'goes silent once its processor is refused' : 'keeps the curve until it can move'}`, async () => {
    const settings = { ...base, audioEqEngine: 5, audioEqCSpectral: spectral }
    const { ctx, play, created } = studio(rate, biquad)
    delete ctx.startRendering
    const load = Promise.withResolvers(), { addModule } = ctx.audioWorklet
    ctx.audioWorklet.addModule = async (...args) => {
      await load.promise
      return addModule.apply(ctx.audioWorklet, args)
    }
    const eq = createEqualizer(ctx, 'audio')
    eq.update(settings)
    const x = sine(.4, .2, 1000), hear = () => play(eq.input, eq.output, [x, x])[0]
    const still = level(hear(), 1000, .25)
    assert.ok(still > db(.2), 'plays ' + still)
    const open = { ...settings, audioEqCRange: -12, audioEqCThreshold: -50 }
    eq.update(open)
    // The first stretch holds the change to another delay. The second has settled.
    hear()
    const loading = hear()
    assert.ok(Math.abs(level(loading, 1000, .05) - still) < .1, 'dropped to ' + level(loading, 1000, .05))
    // Another edit while it loads is heard at once, and the band still rests.
    eq.update({ ...open, audioEqHGain: 1 })
    hear()
    assert.ok(Math.abs(level(hear(), 1000, .25) - still) < .3)
    if (refused) load.reject(Error('blocked worklet'))
    else load.resolve()
    await eq.ready
    hear()
    const after = hear()
    if (refused) assert.ok(after.every(v => v === 0), 'a refused band left its static curve')
    else assert.ok(level(after, 1000, .25) < still - 8, 'the band does not move')
    assert.equal(created.some(node => node.name === dynamicProcessor), !refused)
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
  assert.equal(movers().length, 1)
  eq.update({ ...settings, audioEqHGain: 5, audioEqCGain: 2, audioEqCHz: 1100 })
  const out = hear([x, x])
  assert.ok(out[0].every(Number.isFinite))
  // Another gain of the moving band itself belongs to the new still path alone.
  // The old one leaves with its own processor after the fade.
  assert.deepEqual(movers().map(node => node.sent.includes('close')), [true, false])
  eq.update({ ...settings, audioEqHGain: 5, audioEqCGain: 2, audioEqCHz: 1100, audioEqDRange: 6 })
  hear([x, x])
  assert.equal(movers().length, 2, 'a Range alone changes no still filter')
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

test('a smaller Range soon holds the band within it', async () => {
  // Nothing else in this EQ touches the tone.
  const settings = { ...base, audioEqEngine: 5, audioEqAGain: 0, audioEqFGain: 0, audioEqCGain: 0, audioEqCRange: -30, audioEqCThreshold: -60, audioEqCRelease: 100 }
  const { eq, created, hear } = await opened(settings), [mover] = created.filter(node => node.name === dynamicProcessor)
  const x = sine(.6, .3, 1000), soft = sine(.2, .3, 1000)
  const [far] = hear([x, x])
  assert.ok(level(far, 1000, .45) - db(.3) < -18)
  eq.update({ ...settings, audioEqCRange: -3 })
  const [y] = hear([soft, soft]), [moved] = mover.processor.kernel.read()[C]
  // The 27 dB too many glide out in about a tenth of a second, without a click,
  // and the sound agrees with the reading.
  const played = level(y, 1000, .16, .03) - db(.3)
  assert.ok(moved >= -3.01 && moved < -2.8, 'reads ' + moved)
  assert.ok(Math.abs(played - moved) < .2, moved + ' against ' + played)
  eq.disconnect()
})

test('each still path hears its own movement until the next one takes over', async () => {
  // A new path plays nothing until its delay is filled. The old one, still
  // heard, once got the new movement right away: 12 dB up for 170 ms in Max.
  // Whole blocks, or the sound would have a gap between the two halves.
  const x = sine(.32, .1, 1000), loudest = (y, from, to) => db(Math.max(...y.slice(from * rate, to * rate).map(Math.abs)) / .1)
  const flat = { ...base, audioEqAGain: 0, audioEqFGain: 0, audioEqCThreshold: -60 }
  for (const [name, engine, from, to] of [
    ['Spectral on', 1, { audioEqCGain: 0, audioEqCRange: -18 }, { audioEqCSpectral: 1 }],
    // The band that turned spectral, and one beside it that stays whole.
    ['Spectral on beside it', 5, { audioEqCGain: 0, audioEqCRange: -18 }, { audioEqDRange: -6, audioEqDSpectral: 1 }],
    ['A/B', 1, { audioEqCGain: 6, audioEqCRange: -6 }, { audioEqEngine: 2, audioEqCGain: -6, audioEqCRange: 6 }],
    ['Scale', 1, { audioEqCGain: 12, audioEqCRange: -12 }, { audioEqScale: -100 }],
    ['Scale', 2, { audioEqCGain: 12, audioEqCRange: -12 }, { audioEqScale: -100 }],
    ['Hz', 5, { audioEqCGain: 12, audioEqCRange: -12 }, { audioEqCHz: 2000 }],
    // Classic glides its filters in place. Those behind a spectral band hear
    // the sound 43 ms later than the moving ones: this was once 31 dB too loud.
    ['Spectral beside Classic', 0, { audioEqCGain: -18, audioEqCRange: 18, audioEqDRange: -3, audioEqDSpectral: 1 }, { audioEqScale: -100 }],
    ['Scale', 0, { audioEqCGain: -18, audioEqCRange: 18 }, { audioEqScale: -100 }],
  ]) for (const live of [false, true]) {
    // While it plays, a new path gets a moment more than its delay. A bounce hears its filters start.
    if (!live && name.startsWith('Spectral')) continue
    const desk = studio(rate, biquad), first = { ...flat, audioEqEngine: engine, ...from }, second = { ...first, ...to }
    if (live) {
      delete desk.ctx.startRendering
      desk.ctx.currentTime = 1
    }
    // Nothing waits for a design here.
    designMoving(eqPlan('audio', first), rate)
    designMoving(eqPlan('audio', second), rate)
    const eq = createEqualizer(desk.ctx, 'audio')
    eq.update(first)
    await eq.ready
    const [y] = desk.play(eq.input, eq.output, [x, x])
    eq.update(second)
    await eq.ready
    const [z] = desk.play(eq.input, eq.output, [x, x]), before = loudest(y, .2, .3), after = loudest(z, .2, .3), peak = loudest(z, 0, .3)
    // Two paths with a different delay meet in another phase, and both halves of a fade count here.
    assert.ok(peak < Math.max(before, after) + 3, [name, engine, live ? 'live' : 'bounce', 'from', before, 'to', after, 'over', peak].join(' '))
    eq.disconnect()
    assert.ok(desk.created.every(node => node.sent.includes('close')))
  }
})

test('a dial that turns fast is not designed at every step, but its last place counts and a bounce gets them all', async t => {
  // A width of its own, so that no other test has designed these before.
  const settings = { ...base, audioEqEngine: 5, audioEqCRange: -12, audioEqCThreshold: -50, audioEqCQ: 1.234, audioEqCGain: 0 }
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
    ctx.currentTime = 1
    // The first tables were designed in turns too. Their rest is over by now.
    clock += 1000
    const [mover] = created.filter(node => node.name === dynamicProcessor)
    const sent = () => mover.sent.flatMap(data => data.lanes ? [data.lanes[0][C].hz] : [])
    for (const hz of [1010, 1020, 1030]) eq.update({ ...settings, audioEqCHz: hz })
    assert.deepEqual(sent(), now)
    await new Promise(done => setTimeout(done, 60))
    assert.deepEqual(sent(), later)
    eq.disconnect()
    assert.ok(mover.sent.includes('close'))
  }
})

test('an edit that is still being designed never comes back once something newer plays', async t => {
  // Turned up by 24 dB, and before that was designed: bypassed, or undone with
  // another delay. The boost was once played 64 ms later, 27 dB over the bypass.
  const names = [...'ABCDEF'], steep = patch => ({ ...base, audioEqEngine: 6, audioEqBypass: 0, ...Object.fromEntries(names.flatMap((name, i) =>
    Object.entries({ On: 1, Type: 23, Hz: 150 * 2 ** i, Q: 1.43, Gain: 0, Range: -12, Threshold: -50 }).map(([field, v]) => ['audioEq' + name + field, v]))), ...patch })
  const wait = globalThis.setTimeout
  let clock = performance.now()
  // Every look at the clock takes twenty milliseconds, so one band fills a turn.
  t.mock.method(performance, 'now', () => clock += 20)
  for (const [i, last] of [{ audioEqBypass: 1 }, { audioEqEngine: 5 }].entries()) {
    const { ctx, created } = studio(rate, biquad)
    delete ctx.startRendering
    const eq = createEqualizer(ctx, 'audio')
    eq.update(steep())
    await eq.ready
    ctx.currentTime = 1
    const from = created.length, seconds = eq.seconds
    const loud = steep({ audioEqDGain: 24, audioEqDRange: 3, ...Object.fromEntries(names.map(name => ['audioEq' + name + 'Q', 1.51 + i / 10])) })
    eq.update(loud)
    // An insert chain asks this before it skips an update.
    assert.equal(eq.processing, true)
    assert.equal(eq.seconds, seconds)
    eq.update(steep(last))
    const after = eq.seconds, delays = new Set()
    assert.notEqual(after, seconds)
    for (let n = 0; n < 60; n++) {
      await new Promise(done => wait(done, 5))
      delays.add(eq.seconds)
    }
    assert.deepEqual([...delays], [after])
    const gains = created.flatMap(node => node.sent).flatMap(data => data.lanes ?? []).flatMap(lane => lane[3] ? [lane[3].range] : [])
    assert.ok(created.length >= from && !gains.includes(3), 'the boost was played')
    eq.disconnect()
  }
})

test('many steep bands are designed bit by bit before they replace what plays', async t => {
  const names = [...'ABCDEFGH'], bands = patch => Object.fromEntries(names.flatMap((name, i) => Object.entries({ On: 1, Type: 23, Hz: 100 * 2 ** i, Q: 1.17, Range: -12, ...patch })
    .map(([field, v]) => ['audioEq' + name + field, v])))
  const { ctx, created } = studio(rate, biquad)
  delete ctx.startRendering
  const eq = createEqualizer(ctx, 'audio'), movers = () => created.filter(node => node.name === dynamicProcessor)
  // On a busy computer these take a few turns as well.
  designMoving(eqPlan('audio', { ...base, ...bands(), audioEqEngine: 1 }), rate)
  eq.update({ ...base, ...bands(), audioEqEngine: 1 })
  await eq.ready
  ctx.currentTime = 1
  // Now every look at the clock takes twenty milliseconds, so one band fills a turn.
  let clock = performance.now(), turns = 0
  t.mock.method(performance, 'now', () => clock += 20)
  const wait = globalThis.setTimeout
  t.mock.method(globalThis, 'setTimeout', (call, time) => { if (!time) turns++; return wait(call, time) })
  eq.update({ ...base, ...bands(), audioEqEngine: 5 })
  assert.equal(movers().length, 1)
  for (let i = 0; i < 200 && movers().length < 2; i++) await new Promise(done => wait(done, 5))
  assert.equal(movers().length, 2)
  assert.ok(turns >= 7, turns + ' turns')
  // A bypass does not wait for the designs of an edit before it.
  eq.update({ ...base, ...bands({ Q: 1.19 }), audioEqEngine: 5 })
  eq.update({ ...base, ...bands({ Q: 1.19 }), audioEqEngine: 5, audioEqBypass: 1 })
  await new Promise(done => wait(done, 60))
  assert.equal(movers().length, 2)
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

test('turning another dial reuses the design of a steep moving bell', async t => {
  // Fitting the same sections again for every turn took most of a frame with sixteen bells.
  const settings = { ...outputEQDefaults, ...moving, audioEqEngine: 5, audioEqCType: 23, audioEqCHz: 1370, audioEqCQ: 1.13, audioEqCGain: 3 }
  const { eq, ctx, hear } = await opened({ ...settings, audioEqCGain: 0 })
  designMoving(eqPlan('audio', settings), rate)
  ctx.currentTime = 1
  // Count the points sampled on the curve so the speed of the machine makes no difference.
  const sin = t.mock.method(Math, 'sin')
  const turn = audioEqFGain => {
    sin.mock.resetCalls()
    eq.update({ ...settings, audioEqFGain })
    return sin.mock.callCount()
  }
  const first = turn(0), quiet = new Float32Array(.096 * rate)
  hear([quiet, quiet])
  const again = turn(1)
  assert.ok(again > 0 && again < first * .75, [first, again].join(' then '))
  eq.disconnect()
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

test('a deep narrow cut in the bass has built up before it takes over', async () => {
  // It moves back to 0 dB, so an empty resting filter leaves the note 24 dB too
  // loud. Another gain at 8 kHz once let 17 dB of that through.
  // Whole blocks and whole cycles, or playing it twice would make a jump of its own.
  const x = sine(2.08, .1, 50), loudest = y => db(Math.max(...y.map(Math.abs)) / .1)
  for (const [gain, range, edit] of [
    [-24, 24, { audioEqFGain: 1 }],
    // The other band moves as well, so its processor is a new one too.
    [0, -24, { audioEqDGain: 1, audioEqDRange: -3, audioEqDThreshold: 0 }],
  ]) {
    const settings = { ...base, audioEqEngine: 1, audioEqAGain: 0, audioEqFGain: 0, audioEqCHz: 50, audioEqCQ: 20, audioEqCGain: gain, audioEqCRange: range, audioEqCThreshold: -90 }
    const desk = studio(rate, biquad)
    delete desk.ctx.startRendering
    desk.ctx.currentTime = 1
    for (const each of [settings, { ...settings, ...edit }]) designMoving(eqPlan('audio', each), rate)
    const eq = createEqualizer(desk.ctx, 'audio')
    eq.update(settings)
    await eq.ready
    const [y] = desk.play(eq.input, eq.output, [x, x])
    eq.update({ ...settings, ...edit })
    const [z] = desk.play(eq.input, eq.output, [x, x]), before = loudest(y.slice(-rate / 2)), after = loudest(z.slice(-rate / 2))
    assert.ok(loudest(z) < Math.max(before, after) + .5, [gain, 'from', before, 'to', after, 'over', loudest(z)].join(' '))
    eq.disconnect()
  }
})

test('turning a Range leaves the filters of the other bands alone', async () => {
  // A new path starts with an empty notch. That let the note through until it
  // had built up, 14 dB below the sound itself.
  for (const engine of [0, 1, 5]) {
    const settings = {
      ...outputEQDefaults, audioEqEngine: engine, audioEqCHz: 50, audioEqCQ: 16, audioEqCType: notch,
      audioEqDRange: -3, audioEqDThreshold: 0, audioEqDGain: 1, audioEqERange: -3, audioEqEThreshold: 0,
    }
    const { eq, hear } = await opened(settings), x = sine(1.28, .25, 50)
    hear([x, x])
    // To another Range, to none and back.
    for (const audioEqDRange of [-2.9, 0, -3]) {
      eq.update({ ...settings, audioEqDRange })
      const [out] = hear([x.subarray(0, 19200), x.subarray(0, 19200)])
      assert.ok(Math.max(...out.map(Math.abs)) < .0003, [engine, audioEqDRange, Math.max(...out.map(Math.abs))].join(' '))
    }
    eq.disconnect()
  }
})

test('next to a moving band Classic glides only what stands still', async () => {
  // The glide of Web Audio starts later and goes on longer than a movement. A
  // band that opened, or took the place of another, was up to 23 dB too loud.
  // With a new path for everything a resonant low cut rang at each edit.
  const c = { audioEqEngine: 0, audioEqCHz: 1000, audioEqCQ: 4, audioEqCGain: 24, audioEqDHz: 1100, audioEqDThreshold: -90, audioEqDAttack: 0 }
  const settings = { ...outputEQDefaults, ...c, audioEqDRange: .1, audioEqFGain: 1 }
  const { ctx, eq, hear } = await opened(settings), x = sine(.128, .1, 1000), make = ctx.createBiquadFilter
  let made = 0
  ctx.createBiquadFilter = () => { made++; return make() }
  hear([x, x])
  let now = settings
  const turned = (patch, frames) => {
    made = 0
    now = { ...now, ...patch }
    eq.update(now)
    const part = x.subarray(0, frames)
    hear([part, part])
    return made > 0
  }
  for (const [label, patch, path, frames] of [
    ['a still band and the movement', { audioEqCGain: 1, audioEqDRange: 24 }, true],
    ['the movement alone', { audioEqDRange: 12 }, false],
    ['a still band alone', { audioEqFGain: 1.5 }, false],
    ['another band', { audioEqEGain: 3 }, true],
    ['a large step of a still band', { audioEqFGain: 12 }, false, 768],
    ['the movement right after it', { audioEqDRange: 24 }, true],
    ['a small step', { audioEqFGain: 11 }, false, 1536],
    ['the movement right after that', { audioEqDRange: 12 }, false],
    ['the filter of the moving band', { audioEqDGain: 1 }, true],
    // E goes and B comes: as many filters as before, but each band moves up one place.
    ['a still band in its place', { audioEqEGain: 0, audioEqBGain: 1 }, true],
  ]) assert.equal(turned(patch, frames), path, label)
  eq.disconnect()
})

test('a filter of Classic that is still on its way never meets a movement that begins', async t => {
  // C, and a movement of D that follows it after so many frames. True is a new path.
  const cases = [
    ['a narrow bell that moves less than a quarter octave', { audioEqCHz: 5100, audioEqCQ: 12, audioEqCGain: -18 }, [[{ audioEqCHz: 6000 }, 768]], true],
    ['a wide one', { audioEqCHz: 5100, audioEqCGain: -18 }, [[{ audioEqCHz: 6000 }, 768]], false],
    // Firefox is asked for each glide a tenth of a second ahead.
    ['a step that has not begun yet', { audioEqCGain: 12 }, [[{ audioEqCGain: -12 }, 5376]], true, true],
    ['a step that has arrived', { audioEqCGain: 12 }, [[{ audioEqCGain: -12 }, 9600]], false, true],
    ['small steps that add up', { audioEqCGain: 10 }, [7.5, 5, 2.5, 1].map(audioEqCGain => [{ audioEqCGain }, 768]), true, true],
    ['one small step', { audioEqCGain: 10 }, [[{ audioEqCGain: 7.5 }, 768]], false, true],
    // Each step began, but none is where it was asked to go.
    ['a step there and back', { audioEqCGain: -12 }, [[{ audioEqCGain: 12 }, 2304], [{ audioEqCGain: -12 }, 768]], true, true],
    ['a notch that moves a little', { audioEqCType: notch, audioEqCHz: 2400, audioEqCQ: 2 }, [[{ audioEqCHz: 2700 }, 768]], true],
    ['a notch that has arrived', { audioEqCType: notch, audioEqCHz: 2400, audioEqCQ: 2 }, [[{ audioEqCHz: 2700 }, 5376]], false],
    // Near the top of the rate a filter gets narrower.
    ['a bell in the treble', { audioEqCHz: 16000, audioEqCQ: 2, audioEqCGain: -24 }, [[{ audioEqCHz: 18000 }, 768]], true],
    ['the same bell further down', { audioEqCHz: 1600, audioEqCQ: 2, audioEqCGain: -24 }, [[{ audioEqCHz: 1650 }, 768]], false],
    // Half as much of either would be close enough.
    ['two cuts that move together', { audioEqHighCut: 8000, audioEqCType: 6, audioEqCHz: 8000 },
      [[{ audioEqHighCut: 6400, audioEqCHz: 6400 }, 768]], true],
    // The browser stops at 7.84 kHz and turns towards that, not towards 10 kHz.
    ['a bell that stops at the top of a low rate', { audioEqCHz: 5000, audioEqCQ: 2, audioEqCGain: -18, audioEqDHz: 7840 }, [[{ audioEqCHz: 10000 }, 256]], true, false, 16000],
    // Where they begin and where they stop they do the same. Halfway neither cuts at 1 kHz.
    ['two bells that change places', { audioEqCQ: 3, audioEqCGain: -12, audioEqEHz: 3000, audioEqEQ: 3, audioEqEGain: -12 },
      [[{ audioEqCHz: 3000, audioEqEHz: 1000 }, 768]], true, true],
    ['two bells that change places in two steps', { audioEqCQ: 3, audioEqCGain: -10, audioEqEHz: 3000, audioEqEQ: 3, audioEqEGain: -10 },
      [[{ audioEqCHz: 3000, audioEqEHz: 1000, audioEqCGain: -14, audioEqEGain: -14 }, 2304], [{ audioEqCGain: -12, audioEqEGain: -12 }, 768]], true, true],
  ]
  const own = Object.getOwnPropertyDescriptor(globalThis, 'AudioParam')
  t.after(() => { if (own) Object.defineProperty(globalThis, 'AudioParam', own); else delete globalThis.AudioParam })
  for (const [label, from, steps, path, ahead, hz = rate] of cases) {
    if (ahead) globalThis.AudioParam = class {}
    else delete globalThis.AudioParam
    const start = { ...outputEQDefaults, audioEqCHz: 1000, audioEqDHz: 1000, audioEqDRange: 24, audioEqDThreshold: 0, ...from }
    const desk = studio(hz, coefficients(hz)), make = desk.ctx.createBiquadFilter, x = sine(.256, .1, 1000)
    if (ahead) delete desk.ctx.startRendering
    let made = 0, now = start
    desk.ctx.createBiquadFilter = () => { made++; return make() }
    const eq = createEqualizer(desk.ctx, 'audio')
    eq.update(start)
    await eq.ready
    const hear = frames => desk.play(eq.input, eq.output, [x.subarray(0, frames), x.subarray(0, frames)])
    hear(x.length)
    made = 0
    for (const [patch, frames] of steps) {
      now = { ...now, ...patch }
      eq.update(now)
      hear(frames)
    }
    assert.equal(made, 0, label + ' glides')
    eq.update({ ...now, audioEqDThreshold: -90 })
    assert.equal(made > 0, path, label)
    eq.disconnect()
  }
})

test('a filter of Classic glides, whatever the other lane does with the same one', async () => {
  // F of the right ear moves and is the same filter at rest. The left one got a
  // new path for it, and a resonant low cut rang 47 dB too loud.
  const settings = { ...outputEQDefaults, audioEqMode: 2, audioEqFGain: 1, audioEqSideFGain: 1, audioEqSideFRange: -3, audioEqSideFThreshold: 0 }
  const { ctx, eq, hear } = await opened(settings), x = sine(.128, .1, 1000), make = ctx.createBiquadFilter
  let made = 0
  ctx.createBiquadFilter = () => { made++; return make() }
  hear([x, x])
  eq.update({ ...settings, audioEqFGain: 1.1 })
  assert.equal(made, 0)
  // On the right it does belong to the movement.
  eq.update({ ...settings, audioEqFGain: 1.1, audioEqSideFGain: 1.1 })
  assert.ok(made > 0)
  eq.disconnect()
})

test('the last band that stops lets go at once, also while a new path builds up', async () => {
  // A cut of 12 dB went on for a quarter of a second after its Range was 0, longer than the step of a pattern.
  const settings = {
    ...outputEQDefaults, audioEqEngine: 1, audioEqBType: notch, audioEqBHz: 70, audioEqBQ: 8,
    audioEqCHz: 1000, audioEqCRange: -12, audioEqCThreshold: -90, audioEqCAttack: 0, audioEqCRelease: 0, audioEqFGain: 1,
  }
  const desk = studio(rate, biquad)
  delete desk.ctx.startRendering
  desk.ctx.currentTime = 1
  designMoving(eqPlan('audio', settings), rate)
  const eq = createEqualizer(desk.ctx, 'audio')
  eq.update(settings)
  await eq.ready
  const x = sine(.096, .1, 1000), hear = () => level(desk.play(eq.input, eq.output, [x, x])[0], 1000, .06, .03)
  for (let i = 0; i < 5; i++) hear()
  eq.update({ ...settings, audioEqFGain: 1.5 })
  assert.ok(hear() < -31)
  eq.update({ ...settings, audioEqFGain: 1.5, audioEqCRange: 0 })
  assert.ok(hear() > -21, 'the cut stayed')
  // And it is back for the next step.
  eq.update({ ...settings, audioEqFGain: 1.5 })
  assert.ok(hear() < -31, 'the cut never came back')
  eq.disconnect()
})

test('a movement never meets the filters that a path on its way out still has', async () => {
  // C made room for D, but B kept the new path waiting. Until then the old one
  // played C and D together, 21 dB too loud.
  const x = sine(.32, .2, 1000), piece = x.subarray(0, 768), peak = sound => Math.max(...sound.map(Math.abs))
  for (const engine of [0, 1, 5]) {
    const settings = {
      ...outputEQDefaults, audioEqEngine: engine, audioEqBHz: 50, audioEqBQ: 8, audioEqBGain: 24, audioEqBRange: -3, audioEqBThreshold: 0,
      audioEqCHz: 1000, audioEqCQ: 1, audioEqCGain: 12, audioEqDHz: 1000, audioEqDRange: .1, audioEqDThreshold: -90, audioEqDAttack: 0,
    }
    // Classic glides on its own. A shelf that comes gives it a new path as well.
    const turned = { ...settings, audioEqCGain: -12, audioEqFGain: engine ? 0 : 1 }, opens = { ...turned, audioEqDRange: 24 }
    const desk = studio(rate, biquad)
    delete desk.ctx.startRendering
    desk.ctx.currentTime = 1
    for (const next of [settings, turned, opens]) designMoving(eqPlan('audio', next), rate)
    const eq = createEqualizer(desk.ctx, 'audio'), hear = sound => desk.play(eq.input, eq.output, [sound, sound])[0]
    eq.update(settings)
    await eq.ready
    hear(x)
    const before = peak(hear(x).slice(-2400)), out = []
    eq.update(turned)
    for (let i = 0; i < 8; i++) out.push(peak(hear(piece)))
    eq.update(opens)
    for (let i = 0; i < 32; i++) out.push(peak(hear(piece)))
    const over = db(Math.max(...out) / Math.max(before, out.at(-1)))
    assert.ok(over < 1, engine + ': ' + over + ' dB')
    eq.disconnect()
  }
})

test('a filter that turns takes no one else\'s bands along', async () => {
  // The new path shared the bands of the old one, and D opened while the old
  // filter was still there.
  const cases = [
    // Its sections keep their width elsewhere, so 24 dB per octave were taken for a small step.
    ['a steep bell that moves', 48000, 1000, { audioEqEngine: 1, audioEqCType: 21, audioEqCHz: 930, audioEqCQ: 12, audioEqCGain: -18 }, { audioEqCHz: 1000 }],
    // They stand beside its middle, where nobody looked.
    ['a steep bell that gets deeper', 48000, 15000, { audioEqEngine: 1, audioEqAdaptive: 1, audioEqCType: 21, audioEqCHz: 15000, audioEqCQ: 12, audioEqCGain: -8 }, { audioEqCGain: -18 }],
    // Near half the rate the analog places of its sections lie beside the real ones. It passed for 2 dB and was 12.
    ['the steepest bell close to the top', 48000, 16964, { audioEqEngine: 1, audioEqAdaptive: 1, audioEqCType: 23, audioEqCHz: 16516, audioEqCQ: 3, audioEqCGain: -24 }, { audioEqCHz: 16600 }],
    // 16 kHz is above this rate, and the matched curve still plays the part of it below.
    ['a matched bell from above the top', 16000, 7500, { audioEqEngine: 5, audioEqCHz: 16000, audioEqCQ: 2, audioEqCGain: -18 }, { audioEqCHz: 8000 }],
  ]
  for (const [label, rate, hz, from, turn] of cases) {
    const x = Float32Array.from({ length: .32 * rate }, (_, n) => .2 * Math.sin(2 * Math.PI * hz * n / rate)), piece = x.subarray(0, .016 * rate)
    const peak = sound => Math.max(...sound.map(Math.abs))
    const settings = {
      ...outputEQDefaults, audioEqBHz: 50, audioEqBQ: 8, audioEqBGain: 24, audioEqBRange: -3, audioEqBThreshold: 0,
      audioEqDHz: hz, audioEqDRange: 20, audioEqDThreshold: 0, audioEqDAttack: 0, ...from,
    }
    const turned = { ...settings, ...turn }, desk = studio(rate, coefficients(rate))
    delete desk.ctx.startRendering
    desk.ctx.currentTime = 1
    designMoving(eqPlan('audio', settings), rate)
    const eq = createEqualizer(desk.ctx, 'audio'), hear = sound => desk.play(eq.input, eq.output, [sound, sound])[0]
    eq.update(settings)
    await eq.ready
    hear(x)
    const before = peak(hear(x).slice(-.05 * rate)), out = []
    eq.update(turned)
    for (let i = 0; i < 8; i++) out.push(peak(hear(piece)))
    eq.update({ ...turned, audioEqDThreshold: -90 })
    for (let i = 0; i < 32; i++) out.push(peak(hear(piece)))
    const over = db(Math.max(...out) / Math.max(before, out.at(-1)))
    assert.ok(over < 1, label + ': ' + over + ' dB')
    eq.disconnect()
  }
})

test('an edit that was taken back during a change of path never plays', async t => {
  // A boost was still being designed. It came 34 ms after Undo and stayed for
  // almost half a second, because the Undo turned another band as well.
  const common = {
    ...outputEQDefaults, audioEqEngine: 5, audioEqBHz: 50, audioEqBQ: 8, audioEqBGain: 24, audioEqBRange: -3, audioEqBThreshold: 0,
    audioEqCType: 23, audioEqCQ: 1.13, audioEqCRange: -18, audioEqCThreshold: -50,
    audioEqEType: 23, audioEqEQ: 1.13, audioEqERange: -18, audioEqEThreshold: -50, audioEqFGain: 1,
  }
  // Every look at the clock takes twenty milliseconds, so one band fills a turn.
  let clock = performance.now()
  t.mock.method(performance, 'now', () => clock += 20)
  // Undo alone, and an edit that takes the boost back but needs a new design as well.
  // Designs are kept, so each one is about another place.
  for (const [hz, back] of [[1100, {}], [1130, { audioEqFGain: 1.5, audioEqEHz: 5230 }]]) {
    const settings = { ...common, audioEqCHz: hz, audioEqEHz: hz + 4000 }
    const desk = studio(rate, biquad)
    delete desk.ctx.startRendering
    desk.ctx.currentTime = 1
    designMoving(eqPlan('audio', settings), rate)
    const eq = createEqualizer(desk.ctx, 'audio')
    eq.update(settings)
    await eq.ready
    const quiet = new Float32Array(.4 * rate)
    desk.play(eq.input, eq.output, [quiet, quiet])
    const turned = { ...settings, audioEqFGain: 1.5 }, boost = { ...turned, audioEqCRange: 12, audioEqERange: 12 }
    eq.update(turned)
    eq.update(boost)
    assert.equal(designMoving(eqPlan('audio', boost), rate, 0), false)
    // The first part of the design is through by now.
    await new Promise(resolve => setTimeout(resolve, 0))
    eq.update({ ...settings, ...back })
    await new Promise(resolve => setTimeout(resolve, 300))
    const ranges = desk.created.filter(node => node.name === dynamicProcessor).flatMap(node => node.sent).filter(data => data.lanes).map(data => data.lanes[0][C].range)
    assert.ok(!ranges.includes(12), ranges.join())
    eq.disconnect()
  }
})

test('nothing that turns with a band, or has yet to build up, leaves it too loud', async t => {
  const own = Object.getOwnPropertyDescriptor(globalThis, 'AudioParam')
  t.after(() => { if (own) Object.defineProperty(globalThis, 'AudioParam', own); else delete globalThis.AudioParam })
  // B is deep and narrow, so a new path takes a quarter of a second. D is loud and answers at once.
  const slow = { audioEqBHz: 50, audioEqBQ: 8, audioEqBGain: 24, audioEqBRange: -3, audioEqBThreshold: 0 }
  const shut = { audioEqDHz: 1000, audioEqDRange: .1, audioEqDThreshold: -90, audioEqDAttack: 0 }
  const opens = { audioEqDRange: 24, audioEqTrim: -24 }, room = { audioEqCHz: 50, audioEqCQ: 20, audioEqCGain: -24, audioEqDHz: 50, audioEqDQ: 20, audioEqDRange: 24 }
  // Settings, then edits that each hold for so many steps of 16 ms. All of them add up.
  const drag = Array.from({ length: 20 }, (_, i) => [{ audioEqFGain: 1 + i / 20 }, i < 19 ? 1 : 40])
  const later = { ...slow, ...shut, audioEqBType: notch, audioEqBHz: 70, audioEqFGain: 1 }, lowCut = filterChoices.findIndex(([name]) => name === 'Low cut · 48 dB/oct')
  // A new path takes about a tenth of a second to build these up.
  const bass = { audioEqAType: lowCut, audioEqAHz: 80, audioEqAQ: 3, audioEqBHz: 90, audioEqBQ: 2, audioEqBGain: 9 }
  const ringing = { ...bass, audioEqDHz: 1000, audioEqDRange: -6, audioEqDThreshold: 0 }
  const bell = { audioEqEngine: 1, ...bass, audioEqCHz: 1000, audioEqCRange: -6, audioEqCThreshold: 0 }
  const rises = { ...bell, audioEqCRange: 3, audioEqCAttack: 0, audioEqFGain: 1 }
  const turn = { audioEqCThreshold: -72, audioEqTrim: -2.9 }
  const cases = [
    // The new path knew the Trim, but was still to come in at the old level.
    ['Trim while a new path is on its way, then a band', { audioEqEngine: 1, ...later }, [[{ audioEqFGain: 5 }, 4], [{ audioEqTrim: -18 }, 4], [{ audioEqDRange: 24 }, 40]]],
    ['Mix in the same place', { audioEqEngine: 5, ...later }, [[{ audioEqFGain: 5 }, 4], [{ audioEqMix: 5 }, 4], [{ audioEqDRange: 24 }, 40]]],
    ['a low cut while another dial is dragged', { audioEqEngine: 1, ...shut, audioEqCType: lowCut, audioEqCHz: 80, audioEqDHz: 50, audioEqDQ: 3, audioEqDGain: .5, audioEqDRange: 18, audioEqFGain: 1 }, drag, { hz: 50 }],
    ['Trim that waits for a new path', { audioEqEngine: 1, ...slow, ...shut, audioEqFGain: 1 }, [[{ audioEqFGain: 1.5 }, 2], [opens, 40]]],
    ['the same with matched curves', { audioEqEngine: 5, ...slow, ...shut, audioEqFGain: 1 }, [[{ audioEqFGain: 1.5 }, 2], [opens, 40]]],
    ['Trim in Firefox, a tenth of a second late', { audioEqEngine: 1, ...shut }, [[opens, 40]], { ahead: true }],
    ['Trim that comes up behind a delay', { audioEqEngine: 2, ...shut, ...opens }, [[{ audioEqDRange: .1, audioEqTrim: 0 }, 30]]],
    ['a filter that leaves while a spectral band holds the sound back', { audioEqEngine: 0, ...shut, audioEqDRange: 24, audioEqCHz: 1000, audioEqCGain: -18, audioEqHOn: 1, audioEqHType: 0, audioEqHHz: 6000, audioEqHSpectral: 1, audioEqHRange: -3, audioEqHThreshold: 0 },
      // Glides land at once here. D closes in 32 ms, but is only heard to 43 ms later.
      [[{ audioEqDRange: .1 }, 2], [{ audioEqCGain: -.1 }, 30]]],
    ['a boost that is taken back before it is heard', bell, [[{ audioEqCGain: 9 }, 1], [{ audioEqCGain: 0 }, 40]]],
    ['the same in a bounce', { ...bell, audioEqEngine: 5 }, [[{ audioEqCGain: 9 }, 1], [{ audioEqCGain: 0 }, 40]], { bounce: true }],
    // Stopping the last moving band used to let its cancelled boost play.
    ['a boost taken back as the last moving band stops', bell, [[{ audioEqCGain: 9 }, 1], [{ audioEqCGain: 0, audioEqCRange: 0 }, 24]]],
    // With both lanes flat there is no old path to take the boost back.
    ['a boost taken back to flat Mid and Side', { audioEqEngine: 1, audioEqMode: 1, ...moving, audioEqCHz: 60, audioEqCQ: 3 },
      [[{ audioEqCOn: 0 }, 6], [{ audioEqCOn: 1, audioEqCGain: 9 }, 1], [{ audioEqCOn: 0 }, 16]], { hz: 60 }],
    // A tenth of a decibel left on the dial kept the whole boost.
    ['a boost taken almost all the way back', bell, [[{ audioEqCGain: 9 }, 1], [{ audioEqCGain: .1 }, 24]]],
    // The path on its way out shared the band and played it at the old Trim.
    ['a band shared across a change of Trim', rises, [[{ audioEqFGain: 1.2 }, 1], [turn, 24]]],
    // The band could open before the Trim that was meant to make room for it.
    ['a band and its Trim turned together', rises, [[turn, 24]], { ahead: true }],
    // Counting the resting cut twice hid how much the band could lift the bass.
    ['a cut that opens beside a low cut', { audioEqEngine: 1, audioEqAType: lowCut, audioEqAHz: 70, audioEqAQ: 1.4, audioEqBHz: 81, audioEqBQ: 2, audioEqBGain: 6,
      audioEqDHz: 62, audioEqDQ: 3, audioEqDGain: -9, audioEqDRange: 12, audioEqDThreshold: -72, audioEqDAttack: 0, audioEqFGain: 1 }, [[{ audioEqFGain: 1.5 }, 24]], { hz: 62 }],
    // The last sample of the trial still rang louder than the steady tone.
    ['two bells still ringing beside a low cut', { audioEqEngine: 1, ...ringing, audioEqAHz: 70, audioEqAQ: 1, audioEqBHz: 70, audioEqBQ: 4,
      audioEqCHz: 86, audioEqCQ: 2, audioEqCGain: 6, audioEqFGain: 1 }, [[{ audioEqFGain: 1.5 }, 24]], { hz: 62 }],
    // The path on its way out never got the first Trim, and the band opened there.
    ['Trim that turns twice while a new path is on its way', { audioEqEngine: 1, ...bass, audioEqCHz: 1000, audioEqCRange: 6, audioEqCThreshold: 0, audioEqCAttack: 0, audioEqFGain: 1 },
      [[{ audioEqFGain: 1.2, audioEqTrim: -2.9 }, 2], [{ audioEqCThreshold: -80, audioEqTrim: -5.7 }, 40]]],
    // Empty filters of a resonant cut overshoot, and the bell beside it lifts that.
    ['a resonant low cut beside a boost', { audioEqEngine: 1, ...ringing, audioEqFGain: 1 }, [[{ audioEqFGain: 1.5 }, 70]], { hz: 70 }],
    ['the same when the last moving band stops', { audioEqEngine: 1, ...ringing }, [[{ audioEqDRange: 0 }, 70]], { hz: 70 }],
    ['the same in a bounce with Natural phase', { audioEqEngine: 9, ...ringing, audioEqFGain: 1 }, [[{ audioEqFGain: 1.5 }, 70]], { hz: 70, bounce: true }],
    // Scale turns the cut around, so it opens as a boost below the low cut.
    ['a low cut and a band with Scale below zero', { audioEqEngine: 5, audioEqAType: lowCut, audioEqAHz: 60, audioEqAQ: 1, audioEqScale: -100, audioEqDHz: 50, audioEqDQ: 1, audioEqDRange: -12, audioEqDThreshold: -72, audioEqFGain: 1 }, [[{ audioEqFGain: 1.5 }, 60]], { hz: 50 }],
    ['a still cut in the bass while another dial is dragged', { audioEqEngine: 1, ...shut, ...room, audioEqFGain: 1 }, drag, { hz: 50 }],
    ['the same in a bounce', { audioEqEngine: 1, ...shut, ...room, audioEqFGain: 1 }, drag, { hz: 50, bounce: true }],
  ]
  for (const [label, from, edits, { ahead, bounce, hz = 1000 } = {}] of cases) {
    if (ahead) globalThis.AudioParam = class {}
    else delete globalThis.AudioParam
    const peak = sound => Math.max(...sound.map(Math.abs)), x = sine(3, .2, hz)
    let at = 0
    let now = { ...outputEQDefaults, ...from }
    const desk = studio(rate, biquad)
    if (!bounce) delete desk.ctx.startRendering
    desk.ctx.currentTime = 1
    designMoving(eqPlan('audio', now), rate)
    for (const [patch] of edits) designMoving(eqPlan('audio', { ...now, ...patch }), rate)
    const eq = createEqualizer(desk.ctx, 'audio'), hear = frames => {
      const sound = x.subarray(at, at + frames)
      at += frames
      return desk.play(eq.input, eq.output, [sound, sound])[0]
    }
    eq.update(now)
    await eq.ready
    const before = peak(hear(480 * 128).slice(-.1 * rate)), out = []
    for (const [patch, steps] of edits) {
      now = { ...now, ...patch }
      eq.update(now)
      for (let i = 0; i < steps; i++) out.push(peak(hear(6 * 128)))
    }
    const over = db(Math.max(...out) / Math.max(before, out.at(-1)))
    assert.ok(over < 1.5, label + ': ' + over + ' dB')
    eq.disconnect()
  }
})

test('a dial beside a low cut is heard at once', async () => {
  // Each step waited until the cut had shut out the last of a bass that is hardly there. The sound came half a second late.
  const lowCuts = filterChoices.flatMap(([name], i) => name.startsWith('Low cut') ? [i] : [])
  assert.ok(lowCuts.length >= 8)
  for (const audioEqAType of lowCuts) {
    const s = { ...outputEQDefaults, audioEqEngine: 5, audioEqAType, audioEqAHz: 30, audioEqAQ: .7, audioEqCHz: 1000, audioEqCQ: 1, audioEqCRange: -12, audioEqCThreshold: 0 }
    const desk = studio(rate, biquad), eq = createEqualizer(desk.ctx, 'audio'), x = sine(1.2, .01, 1000), out = []
    delete desk.ctx.startRendering
    desk.ctx.currentTime = 1
    eq.update(s)
    await eq.ready
    // 12 dB in one second, a step every 16 ms.
    for (let i = 0; i < 75; i++) {
      if (i > 12) {
        eq.update({ ...s, audioEqCGain: 12 * (i - 12) / 62.5 })
        await new Promise(setImmediate)
      }
      const sound = x.subarray(i * 768, i * 768 + 768)
      out.push(...desk.play(eq.input, eq.output, [sound, sound])[0])
    }
    const heard = level(Float32Array.from(out), 1000, .992, .2) - db(.01), due = 12 * (1.092 - .192)
    assert.ok(due - heard < 1.2, filterChoices[audioEqAType][0] + ' is ' + (due - heard) + ' dB behind')
    eq.disconnect()
  }
})

test('a short step at zero Range lets the last moving band go', async () => {
  // The cut held through the whole step while the still path built up.
  const settings = {
    ...outputEQDefaults, audioEqEngine: 1, audioEqBHz: 50, audioEqBQ: 20, audioEqBGain: -24,
    audioEqCHz: 1000, audioEqCQ: 1, audioEqCRange: -12, audioEqCThreshold: -72, audioEqCAttack: 0, audioEqCRelease: 0,
  }
  const { eq, hear } = await opened(settings)
  const x = sine(.032, .1, 1000), listen = () => level(hear([x, x])[0], 1000, .016, .016)
  for (let i = 0; i < 10; i++) listen()
  const held = listen()
  eq.update({ ...settings, audioEqCRange: 0 })
  assert.ok(listen() - held > 7, 'the cut stayed')
  eq.update(settings)
  for (let i = 0; i < 10; i++) listen()
  assert.ok(Math.abs(listen() - held) < .1, 'the cut never came back')
  eq.disconnect()
})

test('the last moving band lets go at once, also with a gain of its own', async () => {
  // While another dial turned, its Range at 0 waited for a new path. A short step was over by then.
  for (const audioEqCGain of [0, 1]) {
    const settings = {
      ...outputEQDefaults, audioEqEngine: 1, audioEqCGain,
      // Such a cut takes a quarter of a second to build up.
      audioEqBHz: 50, audioEqBQ: 20, audioEqBGain: -24,
      audioEqCHz: 1000, audioEqCQ: 1, audioEqCRange: -12, audioEqCThreshold: -72, audioEqCAttack: 0, audioEqCRelease: 0, audioEqFGain: 1,
    }
    const desk = studio(rate, biquad)
    delete desk.ctx.startRendering
    desk.ctx.currentTime = 1
    designMoving(eqPlan('audio', settings), rate)
    const eq = createEqualizer(desk.ctx, 'audio')
    eq.update(settings)
    await eq.ready
    const x = sine(.016, .1, 1000), hear = () => desk.play(eq.input, eq.output, [x, x])[0]
    for (let i = 0; i < 40; i++) hear()
    const held = level(hear(), 1000, 0, .016)
    let most = -Infinity
    for (let i = 0; i < 8; i++) {
      eq.update({ ...settings, audioEqFGain: 1.2 + i / 10, audioEqCRange: i > 0 && i < 5 ? 0 : -12 })
      most = Math.max(most, level(hear(), 1000, 0, .016))
    }
    assert.ok(most - held > 9, 'with a gain of ' + audioEqCGain + ' dB it let go by ' + (most - held) + ' dB')
    eq.disconnect()
  }
})

test('steps of a pattern are heard while a route turns another band', async () => {
  // Every edit of a still band asks for a new path, and the movement waited with
  // it. Of 62 frames with a cut only 14 played it.
  for (const engine of [0, 1]) {
    const settings = {
      ...outputEQDefaults, audioEqEngine: engine, audioEqBHz: 50, audioEqBQ: 8, audioEqBGain: 24, audioEqBRange: -3, audioEqBThreshold: 0,
      audioEqCHz: 1000, audioEqCRange: -.1, audioEqCThreshold: -90, audioEqCAttack: 0, audioEqCRelease: 0, audioEqFGain: .9,
    }
    const desk = studio(rate, biquad)
    delete desk.ctx.startRendering
    desk.ctx.currentTime = 1
    for (const audioEqCRange of [-.1, -12]) designMoving(eqPlan('audio', { ...settings, audioEqCRange }), rate)
    const eq = createEqualizer(desk.ctx, 'audio'), piece = sine(.016, .1, 1000), hear = () => desk.play(eq.input, eq.output, [piece, piece])[0]
    eq.update(settings)
    await eq.ready
    for (let i = 0; i < 40; i++) hear()
    for (let step = 0; step < 6; step++) {
      const cut = step % 2 === 0
      let last
      for (let i = 0; i < 8; i++) {
        eq.update({ ...settings, audioEqFGain: 1 + (8 * step + i) / 50, audioEqCRange: cut ? -12 : -.1 })
        last = level(hear(), 1000, .008, .008)
      }
      assert.ok(cut ? last < -29 : last > -22, engine + ': ' + last + ' dB in step ' + step)
    }
    eq.disconnect()
  }
})

test('an edit during a change of path waits for its design like any other', async () => {
  // Three steps of a steep band froze the page for 76 ms. When none was designed
  // meanwhile, a step of a pattern was over before anyone heard it.
  const settings = {
    ...outputEQDefaults, audioEqEngine: 5, audioEqBHz: 50, audioEqBQ: 8, audioEqBGain: 24, audioEqBRange: -3, audioEqBThreshold: 0,
    audioEqCType: 23, audioEqCHz: 1000, audioEqCQ: 1.17, audioEqCRange: -18, audioEqCThreshold: -50, audioEqFGain: 1,
  }
  const desk = studio(rate, biquad)
  delete desk.ctx.startRendering
  desk.ctx.currentTime = 1
  designMoving(eqPlan('audio', settings), rate)
  const eq = createEqualizer(desk.ctx, 'audio')
  eq.update(settings)
  await eq.ready
  // The first path has to be there, and the clock stands still from here on.
  const quiet = new Float32Array(.4 * rate)
  desk.play(eq.input, eq.output, [quiet, quiet])
  const stopped = desk.ctx.currentTime, turned = { ...settings, audioEqFGain: 1.5 }
  eq.update(turned)
  const steps = [-19, -22, -25].map(audioEqCRange => ({ ...turned, audioEqCRange })), last = eqPlan('audio', steps.at(-1))
  for (const step of steps) eq.update(step)
  assert.equal(designMoving(last, rate, 0), false)
  const mover = desk.created.findLast(node => node.name === dynamicProcessor), range = () => mover.sent.findLast(data => data.lanes)?.lanes[0][C].range
  assert.notEqual(range(), -25)
  for (let i = 0; i < 200 && range() !== -25; i++) await new Promise(resolve => setTimeout(resolve, 10))
  assert.equal(range(), -25)
  assert.equal(desk.ctx.currentTime, stopped)
  eq.disconnect()
})

test('a short movement is heard while a new path still builds up', async () => {
  // A deep band in the bass takes a quarter of a second. A step of a pattern was over by then.
  const settings = {
    ...outputEQDefaults, audioEqEngine: 1, audioEqBHz: 50, audioEqBQ: 8, audioEqBGain: 24, audioEqBRange: -3, audioEqBThreshold: 0,
    audioEqCHz: 1000, audioEqCRange: -.1, audioEqCThreshold: -90, audioEqCAttack: 0, audioEqFGain: 1,
  }
  const desk = studio(rate, biquad)
  delete desk.ctx.startRendering
  desk.ctx.currentTime = 1
  for (const audioEqCRange of [-.1, -12]) designMoving(eqPlan('audio', { ...settings, audioEqCRange }), rate)
  const eq = createEqualizer(desk.ctx, 'audio')
  eq.update(settings)
  await eq.ready
  const x = sine(.096, .1, 1000), hear = () => desk.play(eq.input, eq.output, [x, x])[0]
  for (let i = 0; i < 5; i++) hear()
  eq.update({ ...settings, audioEqFGain: 1.5 })
  hear()
  eq.update({ ...settings, audioEqFGain: 1.5, audioEqCRange: -12 })
  assert.ok(level(hear(), 1000, .06, .03) < -29, 'the cut never came')
  eq.disconnect()
})

test('from Mid and Side to Left and Right no ear gets the sound of another lane', async () => {
  // A side lane rang on in the right ear, though nothing had ever played there.
  const band = lane => ({ [lane + 'CHz']: 50, [lane + 'CQ']: 16, [lane + 'CThreshold']: -90, [lane + 'CRange']: 18 })
  const settings = { ...outputEQDefaults, audioEqEngine: 1, audioEqMode: 1, ...band('audioEq'), ...band('audioEqSide') }
  const { eq, hear } = await opened(settings), x = sine(.96, .1, 50), silent = new Float32Array(x.length)
  hear([x, silent])
  eq.update({ ...settings, audioEqMode: 2 })
  const [left, right] = hear([x, silent])
  // While the paths change over, the old one still plays as it did, and there
  // the two lanes cancel out.
  assert.ok(right.every(v => Math.abs(v) < 1e-6), String(Math.max(...right.map(Math.abs))))
  assert.ok(level(left, 50, .8) > db(.1) + 12)
  eq.disconnect()
})

test('a bounce makes no processor between two of its stops', async () => {
  // A dial turns at each stop of the export, every 1,024 samples, beside a moving band.
  // A new path that only starts at the next stop would leave a hole. The tone is in a
  // bass boost, whose filter may have to build up again, or far from all bands.
  const stop = 1024 / rate, tone = sine(stop, .1, 50)
  for (const engine of [1, 5, 9]) for (const [name, boost, most, moves] of [
    ['a dial', 9, 2, () => ({})], ['a dial and Range', 0, .1, i => ({ audioEqDRange: i % 4 < 2 ? 0 : -12 })],
  ]) {
    const settings = { ...base, audioEqEngine: engine, audioEqAGain: 0, audioEqCGain: 1, audioEqCHz: 4000, audioEqCQ: 3, audioEqFGain: 0,
      audioEqBHz: 50, audioEqBQ: 4, audioEqBGain: boost, audioEqDHz: 9000, audioEqDQ: 2, audioEqDRange: -6, audioEqDThreshold: -46 }
    const { eq, hear } = await opened(settings), heard = []
    // The tone has to go on without a seam, so it is cut into the length of a stop.
    for (let i = 0; i < 90; i++) {
      const x = tone.map((_, n) => .1 * Math.sin(2 * Math.PI * 50 * (i * tone.length + n) / rate))
      const turn = Math.max(0, Math.min(20, i - 40))
      eq.update({ ...settings, audioEqCGain: 1 + 9 * turn / 20, ...moves(turn) })
      heard.push(...hear([x, x])[0])
    }
    eq.disconnect()
    const cycle = rate / 50, loud = from => { let sum = 0; for (let n = 0; n < cycle; n++) sum += heard[from + n] ** 2; return 10 * Math.log10(sum / cycle + 1e-18) }
    const before = loud(35 * tone.length); let low = 0
    for (let n = 38 * tone.length; n + cycle < heard.length; n += 96) low = Math.min(low, loud(n) - before)
    assert.ok(low > -most, ['engine', engine, name, 'dips by', low].join(' '))
  }
})

test('a host that stops a bounce for its devices loses no step of a fast pattern', async () => {
  // A dial turns every 75 ms, a sixteenth at 200 BPM, in a loop of nine steps. Only the
  // ninth is loud. A new path takes longer than a step. If each edit also waited for the
  // next stop of the export, the ninth would be over before its turn.
  const step = 3600, hz = 4000, values = [4, 5, 6, 7, 8, 9, 10, 11, 24]
  const settings = { ...base, audioEqEngine: 1, audioEqAGain: 0, audioEqFGain: 0, audioEqCHz: hz, audioEqCQ: 3, audioEqCGain: 4,
    audioEqBHz: 50, audioEqBQ: 4, audioEqBGain: 9, audioEqDHz: 9000, audioEqDRange: -6, audioEqDThreshold: 0 }
  const { eq, stops, hear } = await opened(settings, openRenderStops), heard = []
  const tone = (from, count) => Float32Array.from({ length: count }, (_, i) => .01 * Math.sin(2 * Math.PI * hz * (from + i) / rate))
  for (let at = 0, song = 0; at < 44 * 1024;) {
    if (at === song) {
      eq.update({ ...settings, audioEqCGain: values[Math.floor(at / step) % values.length] })
      song += 1024
    }
    stops.run()
    const next = stops.before(song), x = tone(at, next - at)
    heard.push(...hear([x, x])[0])
    at = next
  }
  let peak = 0
  for (let from = 8 * step; from + 240 < heard.length; from += 48) {
    let sum = 0
    for (let i = 0; i < 240; i++) sum += heard[from + i] ** 2
    peak = Math.max(peak, 10 * Math.log10(sum / 240 * 2) + 40)
  }
  assert.ok(Math.abs(peak - 24) < 1, 'the step to +24 dB came out at ' + peak)
  eq.disconnect()
})

test('a page that answers late leaves no hole in a bounce', async () => {
  // Chrome tells the page that a fade is over while the render runs on. What the page
  // then changes at once comes too late. The matched linear and the natural engine have
  // a delay of their own, so their edits wait for a fade without a moving band as well.
  const values = [1, 4, 7, 10]
  for (const engine of [5, 6, 9]) for (const Range of [0, -12]) {
    const settings = { ...base, audioEqEngine: engine, audioEqAGain: 0, audioEqFGain: 0, audioEqCHz: 4000, audioEqCQ: 3, audioEqCGain: 1,
      audioEqDHz: 9000, audioEqDQ: 2, audioEqDRange: Range, audioEqDThreshold: -46 }
    const { eq, ctx, stops, hear } = await opened(settings, openRenderStops), heard = []
    ctx.late = 5
    for (let at = 0, song = 0; at < 26 * 1024;) {
      if (at === song) { eq.update({ ...settings, audioEqCGain: song < 10240 ? 1 : values[song / 1024 % 4] }); song += 1024 }
      stops.run()
      const next = stops.before(song), x = Float32Array.from({ length: next - at }, (_, i) => .1 * Math.sin(2 * Math.PI * 100 * (at + i) / rate))
      heard.push(...hear([x, x])[0])
      at = next
    }
    eq.disconnect()
    // No edit touches 100 Hz. A fade that comes late breaks the wave.
    let low = 0, bend = 0
    const loud = from => { let sum = 0; for (let i = 0; i < 480; i++) sum += heard[from + i] ** 2; return 10 * Math.log10(sum / 480 * 2) + 20 }
    for (let n = 8192; n + 480 < heard.length; n += 96) low = Math.min(low, loud(n) - loud(8192))
    for (let n = 8192; n < heard.length - 1; n++) bend = Math.max(bend, Math.abs(heard[n - 1] - 2 * heard[n] + heard[n + 1]))
    // The tone peaks at .1. A change at once bends it by up to .006, a hole by about .1.
    assert.ok(low > -.1 && bend < .02, ['engine', engine, 'Range', Range, 'dips by', low, 'and bends by', bend].join(' '))
  }
})

const triggerFailure = node => {
  node.closed = true
  node.onprocessorerror?.()
}

test('spectral EQ needs a compiled Fourier module before processing', async () => {
  const { eq, created } = await opened({ ...base, ...moving, audioEqCSpectral: 1 })
  const { constructor: Processor } = created.find(node => node.name === spectralProcessor).processor
  assert.throws(() => new Processor({ processorOptions: { bands: [] } }), /Fourier.*WebAssembly/)
  eq.disconnect()
})

test('a refused worklet load leaves no static substitute and reports the cause', async t => {
  const faults = []
  t.after(onAudioKernelFailure(error => faults.push(error)))
  const { ctx, play, created } = studio(rate, biquad)
  delete ctx.startRendering
  const blocked = Error('blocked worklet')
  ctx.audioWorklet.addModule = async () => { throw blocked }
  const eq = createEqualizer(ctx, 'audio')
  eq.update({ ...base, ...moving, audioEqEngine: 0, audioEqCSpectral: 1 })
  const delay = eq.seconds
  await eq.ready
  assert.ok(delay > 0)
  assert.equal(eq.seconds, delay)
  assert.equal(created.length, 0)
  assert.equal(faults.length, 1)
  assert.equal(faults[0].cause, blocked)
  const x = new Float32Array(8192).fill(.125)
  assert.ok(play(eq.input, eq.output, [x, x]).every(channel => channel.every(v => v === 0)))
  eq.disconnect()
})

test('a refused spectral module clone retires the whole bank without opening the initial unity path', async t => {
  const { ctx, play, created } = studio(rate, biquad)
  const settings = { ...base, ...moving, audioEqEngine: 0, audioEqCSpectral: 1 }
  await readyToMove(ctx, () => [eqPlan('audio', settings)])
  const Node = globalThis.AudioWorkletNode
  t.after(() => { globalThis.AudioWorkletNode = Node })
  globalThis.AudioWorkletNode = class extends Node {
    constructor(context, name, options) {
      if (name === spectralProcessor) throw Error('clone refused')
      super(context, name, options)
    }
  }
  const eq = createEqualizer(ctx, 'audio')
  assert.throws(() => eq.update(settings), /worklet setup failed/)
  assert.throws(() => checkMovingRender(ctx), /EQ stopped/)
  assert.equal(created.length, 1)
  assert.ok(created[0].sent.includes('close'))
  const x = new Float32Array(128).fill(.125)
  assert.ok(play(eq.input, eq.output, [x, x]).every(channel => channel.every(v => v === 0)))
  eq.disconnect()
})

test('the failed wet EQ vanishes from both ears and leaves the exact dry share at its own delay', async t => {
  const faults = []
  t.after(onAudioKernelFailure(error => faults.push(error)))
  for (const mode of [0, 1, 2]) for (const mix of [40, 100]) for (const trim of [-24, 0, 12]) {
    for (const [spectral, worker] of [[0, dynamicProcessor], [1, dynamicProcessor], [1, spectralProcessor]]) {
      const settings = { ...base, ...moving, audioEqEngine: 0, audioEqMode: mode,
        audioEqMix: mix, audioEqTrim: trim, audioEqCSpectral: spectral, audioEqSideCRange: -6 }
      const { eq, created, hear } = await opened(settings, ctx => { delete ctx.startRendering })
      const delay = Math.round(eq.seconds * rate)
      assert.equal(!!delay, !!spectral)
      const victim = created.findLast(n => n.name === worker)
      const quiet = new Float32Array(8192)
      hear([quiet, quiet])
      triggerFailure(victim)
      assert.equal(faults.length, 1)
      assert.match(faults.pop().message, /EQ .*WebAssembly processor stopped/)
      hear([quiet, quiet])
      const x = new Float32Array(8192), y = x.slice()
      x[0] = .125
      y[7] = -.0625
      const [l, r] = hear([x, y])
      const label = [mode, mix, trim, spectral, worker, delay].join(' ')
      const gain = eqPlan('audio', settings).dry
      assert.ok(Math.abs(l[delay] - x[0] * gain) < 1e-6, label + ' left ' + l[delay])
      assert.ok(Math.abs(r[delay + 7] - y[7] * gain) < 1e-6, label + ' right ' + r[delay + 7])
      assert.equal(l.filter(v => Math.abs(v) > 1e-6).length, gain ? 1 : 0)
      assert.equal(r.filter(v => Math.abs(v) > 1e-6).length, gain ? 1 : 0)
      eq.disconnect()
      assert.ok(created.every(node => !node.onprocessorerror))
    }
  }
})

test('a crashed EQ cannot mark another render or allow a partial export after loading', async () => {
  const settings = { ...base, ...moving, audioEqCSpectral: 1 }
  for (const worker of [spectralProcessor, dynamicProcessor]) {
    const { ctx, eq, created } = await opened(settings)
    checkMovingRender(ctx)
    triggerFailure(created.find(n => n.name === worker))
    eq.disconnect()
    assert.throws(() => checkMovingRender(ctx), /EQ stopped/)
    await assert.rejects(readyToMove(ctx, () => []), /EQ stopped/)
    checkMovingRender({})
  }
})

test('a new edit can replace the failed path and a retired node cannot damage its successor', async () => {
  const settings = { ...base, ...moving, audioEqCSpectral: 1 }
  const { ctx, eq, created, hear } = await opened(settings, ctx => { delete ctx.startRendering })
  const quiet = new Float32Array(16384)
  hear([quiet, quiet])
  const first = created.find(n => n.name === spectralProcessor)
  const stale = first.onprocessorerror
  triggerFailure(first)
  eq.update({ ...settings, audioEqCGain: 5 })
  hear([quiet, quiet])
  const next = created.findLast(n => n.name === spectralProcessor)
  assert.notEqual(next, first)
  assert.ok(first.sent.includes('close'))
  stale()
  const x = sine(.35, .01, 1000)
  const [y] = hear([x, x])
  assert.ok(level(y, 1000, .15, .15) - db(.01) > 3)
  checkMovingRender(ctx)
  eq.disconnect()
  assert.equal(next.onprocessorerror, null)
})

test('EQ kernel exceptions silence both channels of the failing block even when the page stalls', async () => {
  for (const hz of [32000, 44100, 48000, 88200, 96000]) for (const spectral of [0, 1]) {
    const { ctx, created, play } = studio(hz, coefficients(hz))
    delete ctx.startRendering
    const eq = createEqualizer(ctx, 'audio')
    const settings = { ...outputEQDefaults, ...moving, audioEqCGain: 0, audioEqCHz: 1000,
      audioEqMode: spectral ? 0 : 1, audioEqCSpectral: spectral, audioEqEngine: 0, audioEqMix: 100 }
    eq.update(settings)
    await eq.ready
    const node = created.find(n => n.name === (spectral ? spectralProcessor : dynamicProcessor))
    const worker = node.processor, dsp = spectral ? worker.eq : worker.kernel
    const n = 8192
    const x = Float32Array.from({ length: n }, (_, i) => .02 * Math.sin(.069 * i))
    const y = x.map((_, i) => .016 * Math.cos(.051 * i))
    const hear = () => play(eq.input, eq.output, [x, y])
    hear()
    const messages = [], deliver = node.port.onmessage
    node.port.onmessage = e => messages.push(e)
    dsp.process = (_input, output) => {
      output[0].fill(NaN)
      throw Error('injected mid-block fault')
    }
    const heard = hear()
    assert.ok(heard.every(channel => channel.every(v => v === 0)), [hz, spectral].join(' '))
    assert.equal(node.closed, true)
    assert.deepEqual(messages.map(e => e.data), ['failed'])
    deliver(messages[0])
    eq.disconnect()
  }
})

test('offline EQ waits through retirement and delayed final-block reports on every port', async () => {
  for (const worker of [dynamicProcessor, spectralProcessor]) for (const fault of [false, true]) for (const retire of [false, true]) {
    const settings = { ...base, ...moving, audioEqCSpectral: 1 }
    const { ctx, eq, created, hear } = await opened(settings, ctx => { ctx.length = retire ? 512 : 127 })
    const node = created.find(n => n.name === worker)
    const messages = [], deliver = node.port.onmessage
    node.port.onmessage = e => messages.push(e)
    if (fault) (node.processor.eq ?? node.processor.kernel).process = () => { throw Error('last block') }
    const x = new Float32Array(128).fill(.05)
    hear([x, x])
    if (retire) eq.disconnect()
    assert.deepEqual(messages.map(e => e.data), [fault ? 'failed' : 'finished'])
    let finished = false
    const result = finishMovingRender(ctx).finally(() => { finished = true })
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(finished, false)
    assert.ok(node.port.onmessage)
    deliver(messages[0])
    if (fault) await assert.rejects(result, /EQ stopped/)
    else await result
    if (!retire) eq.disconnect()
    assert.equal(node.port.onmessage, null)
    await finishMovingRender({})
  }
})

test('offline EQ fails closed for a missing completion and aborts without waiting for the timeout', async () => {
  for (const abort of [true, false]) {
    const { ctx, eq, created } = await opened({ ...base, ...moving }, ctx => { ctx.length = 256 })
    const controller = new AbortController()
    const result = finishMovingRender(ctx, controller.signal)
    if (abort) controller.abort()
    await assert.rejects(result, abort ? /abort/i : /EQ stopped/)
    assert.ok(created.every(node => !node.onprocessorerror))
    eq.disconnect()
  }
})

test('offline EQ reports even when the Master is outside a stem, without adding audio', async () => {
  const { ctx, eq, play } = await opened({ ...base, ...moving, audioEqCSpectral: 1 }, ctx => { ctx.length = 8192 })
  ctx.destination.render = node => [node.arrive()]
  const x = sine(.25, .1, 1000).slice(0, ctx.length)
  const result = play(eq.input, ctx.destination, [x, x])
  assert.ok(result.every(channel => channel.every(v => v === 0)))
  await finishMovingRender(ctx)
  eq.disconnect()
  assert.equal(ctx.destination.edges.length, 0)
})

const minimum = { ...outputEQDefaults, audioEqEngine: 1, audioEqFGain: 1, audioEqMix: 100 }
const activeMaster = created => created.findLast(n => n.name === masteringProcessor && !n.sent.includes('close'))

test('a stopped mastering lane behind a moving EQ recovers its curve and clock without disturbing the other lane', async () => {
  for (const [engine, mode, oversample, spectral] of [[1, 0, 0, 0], [1, 1, 1, 0], [5, 2, 1, 1], [9, 0, 0, 0]]) {
    const settings = { ...minimum, ...moving, audioEqEngine: engine, audioEqMode: mode, audioEqOversample: oversample,
      audioEqCSpectral: spectral, audioEqSideFGain: -3, audioEqTrim: -5, audioEqWidth: 65 }
    const { ctx, eq, created, hear } = await opened(settings, ctx => { delete ctx.startRendering })
    const quiet = new Float32Array(16384)
    hear([quiet, quiet])
    eq.update({ ...settings, audioEqFGain: 1.2 })
    await eq.ready
    hear([quiet, quiet])
    const node = activeMaster(created), stale = node.onprocessorerror
    const x = quiet.slice(), y = quiet.slice()
    x[1] = .02
    y[9] = -.015
    const before = hear([x, y])
    triggerFailure(node)
    const after = hear([x, y])
    for (const [i, channel] of before.entries()) {
      const label = [engine, mode, oversample, spectral, i].join(' ')
      assert.ok(channel.some(v => Math.abs(v) > .001), label)
      assert.ok(after[i].every((v, k) => Math.abs(v - channel[k]) < 1e-6), label)
    }
    assert.ok(node.sent.includes('close'))
    eq.update({ ...settings, audioEqFGain: 5 })
    await eq.ready
    hear([quiet, quiet])
    const next = activeMaster(created)
    assert.ok(next && next !== node)
    stale()
    assert.ok(!next.sent.includes('close'))
    checkMovingRender(ctx)
    eq.disconnect()
    assert.ok(created.every(n => !n.onprocessorerror))
  }
})

test('processor death after a successful mastering edit prevents delivery of that render alone', async () => {
  const settings = { ...minimum, ...moving }
  const { ctx, eq, created, hear } = await opened(settings, ctx => { ctx.length = 48000 })
  const x = sine(.32, .01, 1000)
  hear([x, x])
  eq.update({ ...settings, audioEqFGain: 1.2 })
  await eq.ready
  assert.ok(hear([x, x])[0].some(v => Math.abs(v) > .005))
  checkMovingRender(ctx)
  triggerFailure(activeMaster(created))
  assert.throws(() => checkMovingRender(ctx), /EQ stopped/)
  eq.disconnect()
  await assert.rejects(finishMovingRender(ctx), /EQ stopped/)
  await finishMovingRender({})
})

test('the oversampled mastering bypass stays aligned during a stall even if native filters are unavailable', async () => {
  const { ctx, created, play } = studio(rate, biquad)
  delete ctx.startRendering
  await prepareMinimum(ctx)
  const eq = createEqualizer(ctx, 'audio')
  eq.update({ ...minimum, audioEqOversample: 1, audioEqTrim: -6 })
  const node = activeMaster(created), deliver = node.port.onmessage, messages = []
  node.port.onmessage = e => messages.push(e)
  node.processor.channels[1] = () => { throw Error('stopped') }
  ctx.createIIRFilter = () => { throw Error('unavailable') }
  const x = new Float32Array(128), y = x.slice()
  x[4] = .125
  y[11] = -.0625
  const delay = Math.round(eq.seconds * rate), trim = 10 ** (-6 / 20)
  assert.equal(delay, 64)
  function check() {
    const out = play(eq.input, eq.output, [x, y])
    for (const [i, input] of [x, y].entries()) {
      assert.ok(out[i].every((v, k) => Math.abs(v - trim * (input[k - delay] ?? 0)) < 1e-7))
    }
  }
  check()
  check()
  assert.deepEqual(messages.map(m => m.data), ['failed'])
  deliver(messages[0])
  check()
  eq.disconnect()
})

// Load before the first edit to cover a mastering processor without a moving band.
async function masteringDesk(length) {
  const desk = studio(rate, biquad)
  desk.ctx.length = length
  await prepareMinimum(desk.ctx)
  const eq = createEqualizer(desk.ctx, 'audio')
  eq.update({ ...minimum, audioEqOversample: 1 })
  return { ...desk, eq, node: activeMaster(desk.created) }
}

test('the offline barrier includes the last mastering block, also when a path retires before delivery', async () => {
  for (const fault of [false, true]) for (const retire of [false, true]) {
    const { ctx, eq, node, play } = await masteringDesk(retire ? 512 : 255)
    const messages = [], deliver = node.port.onmessage
    node.port.onmessage = event => messages.push(event)
    const x = new Float32Array(128), y = x.slice()
    play(eq.input, eq.output, [x, y])
    assert.deepEqual(messages, [])
    if (fault) node.processor.channels[1] = (_x, even, odd) => {
      even.fill(NaN)
      odd.fill(NaN)
      throw Error('second channel, last block')
    }
    x[0] = .125
    y[3] = -.0625
    const heard = play(eq.input, eq.output, [x, y])
    if (fault) {
      // Both outputs of the failed block must be rewritten, including
      // the first ear, which had already run through the filters.
      const delay = Math.round(eq.seconds * rate)
      for (const [i, input] of [x, y].entries()) {
        assert.ok(heard[i].every((v, k) => v === (input[k - delay] ?? 0)))
      }
    }
    if (retire) eq.disconnect()
    assert.deepEqual(messages.map(m => m.data), [fault ? 'failed' : 'finished'])
    let finished = false
    const result = finishMovingRender(ctx).finally(() => { finished = true })
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(finished, false)
    deliver(messages[0])
    if (fault) await assert.rejects(result, /EQ stopped/)
    else await result
    if (!retire) eq.disconnect()
    assert.equal(node.port.onmessage, null)
    assert.equal(node.onprocessorerror, null)
  }
})

test('an unselected mastering lane reports without leaking a copy into a stem', async () => {
  const { ctx, eq, play } = await masteringDesk(256)
  ctx.destination.render = node => [node.arrive()]
  const x = new Float32Array(256).fill(.05)
  const result = play(eq.input, ctx.destination, [x, x])
  assert.ok(result.every(channel => channel.every(v => v === 0)))
  await finishMovingRender(ctx)
  eq.disconnect()
  assert.equal(ctx.destination.edges.length, 0)
})

test('each offline port settles once and every exporter waits for the remaining ports', async () => {
  const settings = { ...base, ...moving, audioEqCSpectral: 1 }
  const { ctx, eq, created } = await opened(settings, ctx => { ctx.length = 256 })
  const first = created.find(node => node.name === dynamicProcessor)
  const deliver = first.port.onmessage, staleError = first.onprocessorerror
  let complete = 0
  const both = Promise.all([finishMovingRender(ctx), finishMovingRender(ctx)].map(done => done.then(() => complete++)))
  deliver({ data: 'finished' })
  deliver({ data: 'finished' })
  deliver({ data: 'failed' })
  staleError()
  await new Promise(resolve => setImmediate(resolve))
  checkMovingRender(ctx)
  assert.equal(complete, 0)
  assert.ok(created.some(node => node.name === spectralProcessor && node.port.onmessage))
  eq.disconnect() // The remaining ports report their retirement.
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(complete, 2)
  await both
  assert.equal(ctx.destination.edges.length, 0)
})
