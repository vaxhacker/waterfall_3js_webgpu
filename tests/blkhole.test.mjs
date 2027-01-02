import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      'blkhole-design', 'blkhole', 'blkhole-processor', 'insert-design', 'effect-chains', 'rack-edit', 'settings', 'config',
      'modulation', 'crossfader', 'camera', 'dynamics', 'share',
    ].map(name => `export * from './src/sim/${name}'`).join('\n') + "\nexport { checkAudioRender } from './src/sim/audio-render'; export { onAudioKernelFailure } from './src/audio/kernel'; export { amplitudeDb, powerDb } from './src/audio/decibels'",
  },
  bundle: true, minify: true, format: 'esm', platform: 'node', target: 'es2022', write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const defaults = m.blkhole.defaults

test('BLKH0LE skips a canceled tank but still lets a live tank fade', async t => {
  const saved = globalThis.AudioWorkletNode
  t.after(() => {
    if (saved === undefined) delete globalThis.AudioWorkletNode
    else globalThis.AudioWorkletNode = saved
  })
  let starts = 0, markers = 0, loads = 0
  class Wire {
    gain = { setTargetAtTime() {} }
    connect(to) { return to }
    disconnect() {}
  }
  globalThis.AudioWorkletNode = class extends Wire {
    constructor() { super(); starts++ }
    port = { postMessage() {}, close() {} }
  }
  const context = {
    currentTime: 1, createGain() { return new Wire() },
    createConstantSource() {
      markers++
      return Object.assign(new Wire(), { offset: {}, start() {}, stop() {} })
    },
    audioWorklet: { async addModule() { loads++ } },
  }
  const hole = m.blkholeInsert({ context })
  const wet = { ...defaults, audioHoleBypass: 0, audioHoleMix: 50 }
  hole.update(wet, true)
  const pending = hole.ready
  hole.update({ ...wet, audioHoleMix: 0 }, true)
  await pending
  assert.deepEqual([starts, markers, hole.read().state], [0, 0, 'idle'])
  hole.update(wet, true)
  await hole.ready
  assert.deepEqual([starts, loads, hole.read().state], [1, 1, 'active'])
  hole.silence()
  assert.equal(markers, 1)
  hole.close()
})

test('BLKH0LE keeps a failed insert closed until bypass and reports the fault to export', async t => {
  const errors = []
  t.after(m.onAudioKernelFailure(error => errors.push(error.message)))
  const previous = globalThis.AudioWorkletNode
  t.after(() => {
    if (previous === undefined) delete globalThis.AudioWorkletNode
    else globalThis.AudioWorkletNode = previous
  })
  class Wire {
    gain = {}
    outputs = []
    connect(to) { this.outputs.push(to); return to }
    disconnect() { this.outputs = [] }
  }
  let processor
  globalThis.AudioWorkletNode = class extends Wire {
    constructor() { super(); processor = this }
    port = { postMessage() {}, close() {} }
  }
  const wet = { ...defaults, audioHoleBypass: 0, audioHoleMix: 50 }
  for (const fault of ['load', 'processor', 'message']) {
    const context = {
      currentTime: 0, createGain: () => new Wire(), startRendering() {},
      audioWorklet: { async addModule() { if (fault === 'load') throw Error('denied') } },
    }
    const hole = m.blkholeInsert({ context }, 'Wf33')
    const dry = hole.input.outputs[0]
    hole.update(wet, true)
    assert.equal(dry.gain.value, 0, 'no unprocessed signal while the tank starts')
    await hole.ready
    if (fault !== 'load') {
      assert.equal(dry.gain.value, .5)
      if (fault === 'processor') processor.onprocessorerror(Error('stopped'))
      else processor.port.onmessageerror(Error('unreadable'))
    }
    assert.equal(hole.read().state, 'unavailable')
    assert.equal(dry.gain.value, 0)
    assert.throws(() => m.checkAudioRender(context), /BLKH0LE/)
    assert.match(errors.at(-1), /BLKH0LE.*Wf33/)
    hole.update(wet, true)
    assert.equal(dry.gain.value, 0)
    hole.update({ ...wet, audioHoleBypass: 1 }, true)
    assert.equal(dry.gain.value, 1)
    hole.close()
  }
  // Switched on during play, the direct sound goes on until the tank is there.
  const live = m.blkholeInsert({ context: {
    currentTime: 0, createGain: () => new Wire(), audioWorklet: { async addModule() {} },
  } }, 'Wf33')
  const dry = live.input.outputs[0]
  live.update({ ...wet, audioHoleBypass: 1 }, true)
  live.update(wet, true)
  assert.equal(dry.gain.value, 1)
  await live.ready
  assert.equal(dry.gain.value, .5)
  live.close()
  assert.equal(errors.length, 3)
})

test('BLKH0LE stays optional with independent routable controls on all strips, returns and Master', async () => {
  const prior = m.preset(0)
  const seen = new Set()
  for (const id of [...m.channelIds, 'Master']) {
    assert.ok(m.availableEffects(id).includes('BLKH0LE'))
    assert.ok(!m.effectOrder(prior, id).includes('BLKH0LE'))
    assert.ok(!m.rackOrder(prior, id).includes('BLKH0LE'))
    for (const field of m.holeFields) {
      const key = m.deviceKeys(id)[field]
      assert.ok(!seen.has(key))
      seen.add(key)
      assert.equal(prior[key], defaults[field])
      assert.ok(m.assignable(key) && m.insertAdvice[key] && m.controls[key])
      assert.deepEqual(m.insertOwners.get(key), { id, device: 'BLKH0LE', key: field })
      delete prior[key]
    }
  }
  const legacy = m.validateSettings(prior)
  for (const field of m.holeFields) {
    assert.equal(legacy[m.deviceKeys('Master')[field]], defaults[field])
  }
  const live = ['audioHoleMix', 'audioHoleHold', 'audioHoleInfinite', 'audioHoleBypass']
  for (const preset of Object.values(m.holePresets)) {
    assert.deepEqual(Object.keys(preset).sort(), m.holeFields.filter(key => !live.includes(key)).sort())
    for (const [field, value] of Object.entries(preset)) {
      const [, min, max] = m.blkhole.controls[field]
      assert.ok(value >= min && value <= max)
    }
  }
  const s = { ...legacy, effectChains: { Master: ['Reverb'], TapeA: ['BLKH0LE'], Choir: ['Tape', 'BLKH0LE'] },
    ...m.localPatch('Choir', m.holePresets['Last transmission']),
    ...m.localPatch('TapeA', { audioHoleMix: 76.5, audioHoleHold: 1, audioHoleInfinite: 1, audioHoleGravity: -67 }) }
  Object.assign(s, m.editRack(s, 'Master', { add: 'BLKH0LE' }))
  assert.deepEqual(m.effectOrder(s, 'Master'), ['Reverb', 'BLKH0LE'])
  assert.equal(m.editRack(s, 'Master', { add: 'BLKH0LE' }), undefined)
  Object.assign(s, m.editRack(s, 'Master', { move: 'BLKH0LE', to: 0 }))
  assert.deepEqual(m.effectOrder(s, 'Master'), ['BLKH0LE', 'Reverb'])
  Object.assign(s, m.editRack(s, 'Choir', { remove: 'BLKH0LE' }))
  Object.assign(s, m.editRack(s, 'Choir', { add: 'BLKH0LE' }))
  assert.equal(s.audioFxChoirHolePre, 12000)
  assert.notEqual(s.audioFxMasterHolePre, 12000)
  assert.throws(() => m.validateSettings({ ...s, effectChains: { Birds: ['BLKH0LE', 'BLKH0LE'] } }))
  assert.throws(() => m.validateSettings({ ...s, audioFxMasterHolePre: 16001 }))
  for (const [key, bit] of [['audioFxTapeAHoleMix', 16], ['audioFxMasterHoleSpin', 8],
    ['audioFxTapeAHoleGravity', 16], ['audioFxChoirHoleDepth', 1], ['audioFxMasterHoleRate', 4]]) {
    Object.assign(s, m.editMapping(s, { key, bit, amount: -.31, lane: 3 }))
  }
  const camera = new m.CameraRig(), sim = new m.Simulation()
  const saved = m.sceneJSON(s, camera, sim, 0)
  const url = await m.shareURL(saved, 'https://example.org/')
  const linked = m.restoreScene(await m.readShare(new URL(url).hash), camera, sim).settings
  const slots = new m.Crossfader({ index: 0, settings: s })
  const ab = m.Crossfader.restore(slots.serialize()).slot('A').settings
  for (const copy of [linked, ab, m.restoreScene(saved, camera, sim).settings]) {
    assert.deepEqual(copy.effectChains, s.effectChains)
    assert.deepEqual(copy.routes, s.routes)
    assert.deepEqual(copy.chainLanes, s.chainLanes)
    for (const key of seen) assert.equal(copy[key], s[key], key)
  }
})

const rate = 48000
function renderer(initial) {
  const dsp = m.holeKernel(rate, { ...defaults, ...initial })
  const l = new Float32Array(128), r = new Float32Array(128), input = new Float32Array(128)
  let elapsed = 0
  function render(seconds, signal = 0, hz = 0) {
    const step = hz ? 2 * Math.PI * hz / rate : .23
    let power = 0, stereo = 0, peak = 0, first = -1, high = 0, previous = 0
    const count = Math.round(seconds * rate / 128)
    for (let i = 0; i < count; i++) {
      if (signal) {
        for (let j = 0; j < 128; j++) input[j] = signal * Math.sin((elapsed + j) * step)
      }
      dsp.process(signal ? input : undefined, undefined, l, r)
      elapsed += 128
      for (let j = 0; j < 128; j++) {
        const a = l[j], b = r[j]
        power += a * a + b * b
        high += (a - previous) ** 2
        previous = a
        stereo += (a - b) ** 2
        peak = Math.max(peak, Math.abs(a), Math.abs(b))
        if (first < 0 && peak) first = i * 128 + j
      }
    }
    assert.ok(Number.isFinite(power) && peak < 1)
    return { rms: Math.sqrt(power / (2 * 128 * count)), stereo, high, peak, first }
  }
  return { dsp, render }
}

test('BLKH0LE predelay reaches sixteen seconds and its bright stereo tail decays on the declared time scale', () => {
  const test = renderer({ audioHolePre: 16000, audioHoleDecay: 240, audioHoleLight: 100,
    audioHoleDuck: 0, audioHoleSpin: 0, audioHoleSing: 0 })
  assert.equal(test.render(.16, .3).peak, 0)
  assert.equal(test.render(15.84).peak, 0)
  const arrival = test.render(1)
  assert.equal(arrival.first, 1)
  const early = test.render(2)
  test.render(58)
  const late = test.render(2)
  const db = 20 * Math.log10(late.rms / early.rms)
  console.log('BLKH0LE 240 s setting, dB after 60 s', db)
  assert.ok(db < -12 && db > -18, db)
  assert.ok(late.stereo > 0 && late.high > 0)
})

test('BLKH0LE holds, releases and ducks without pumping energy into a held cloud', () => {
  const state = { ...defaults, audioHolePre: 0, audioHoleDecay: 2, audioHoleLight: 100,
    audioHoleDuck: 0, audioHoleSpin: 0, audioHoleSing: 0 }
  const { dsp, render } = renderer(state)
  const note = render(.5, .3, 330)
  assert.ok(note.peak > .01 && note.stereo > 0)
  const hold = { ...state, audioHoleHold: 1 }
  dsp.update(hold)
  render(.5)
  const before = render(1)
  render(10, .8)
  const after = render(1)
  assert.ok(Math.abs(20 * Math.log10(after.rms / before.rms)) < 1)
  dsp.update({ ...hold, audioHoleDuck: 100, audioHoleRelease: 100 })
  const dipped = render(.8, .5)
  assert.ok(dipped.rms < after.rms * .10)
  render(1.5)
  assert.ok(render(.5).rms > after.rms * .8)
  dsp.update(state)
  render(3)
  assert.ok(render(.5).rms < after.rms * .001)
})

test('BLKH0LE returns the lowest Root on time at concert A = 400 Hz', () => {
  // The insert transposes the written MIDI note before it reaches the worklet.
  const audioHoleRoot = 24 + 12 * Math.log2(400 / 440)
  const hz = 400 * 2 ** ((24 - 69) / 12)
  const settings = { ...defaults, audioHoleRoot, audioHoleMix: 100, audioHolePre: 0, audioHoleDuck: 0, audioHoleSing: 100 }
  for (const sampleRate of [32000, 44100, 48000, 96000]) {
    let Processor
    runInNewContext(m.holeSource(), {
      sampleRate, AudioWorkletProcessor: class { port = {} },
      registerProcessor(name, type) { assert.equal(name, m.holeProcessor); Processor = type },
    })
    const worklet = new Processor({ processorOptions: { settings } })
    const plain = m.holeKernel(sampleRate, { ...settings, audioHoleSing: 0 })
    // Excite only the root on the left. A mono input would also feed the earlier fifth.
    const input = new Float32Array(128), silent = input.slice()
    const l = input.slice(), r = input.slice(), reference = input.slice(), other = input.slice()
    input[0] = .4
    let scale, first = -1
    for (let frame = 0; frame < sampleRate / 10; frame += 128) {
      worklet.process([[input, silent]], [[l, r]])
      plain.process(input, silent, reference, other)
      input[0] = 0
      assert.ok(l.every(Number.isFinite) && r.every(Number.isFinite), `${sampleRate} Hz at frame ${frame}`)
      // Until the tuned delay returns, the two impulse responses differ only in gain.
      scale ??= l[0] / reference[0]
      const i = l.findIndex((value, i) => Math.abs(value - reference[i] * scale) > 1e-6)
      if (first < 0 && i >= 0) first = frame + i
    }
    assert.equal(first, Math.floor(sampleRate / hz), `${sampleRate} Hz`)
  }
})

test('BLKH0LE has a true mono fold and survives rapid live retuning with incoming sound', () => {
  const { dsp, render } = renderer({ audioHoleWidth: 0, audioHolePre: 0 })
  assert.equal(render(.25, .5).stereo, 0)
  for (let i = 0; i < 180; i++) {
    dsp.update({ ...defaults, audioHoleRoot: i % 2 ? 24 : 84, audioHoleSpin: 100, audioHoleLight: 100,
      audioHoleSing: 100, audioHoleWidth: 160, audioHolePre: i % 2 ? 16000 : 0,
      audioHoleSize: (i * 31) % 101, audioHoleGravity: i % 2 ? -100 : 100, audioHoleCut: i % 2 ? 20 : 650,
      audioHoleDepth: i % 3 ? 100 : 0, audioHoleRate: i % 3 ? 2 : .02 })
    const block = render(.01, 2)
    assert.ok(block.peak < .96)
  }
})

// Exercise the same 128-frame processing used by the worklet. Use an
// impulse for the envelope, since a constant tone can hide a dry leak.
function impulse(patch = {}, sampleRate = rate, seconds = 2) {
  const dsp = m.holeKernel(sampleRate, { ...defaults, audioHolePre: 0, audioHoleMix: 100, audioHoleDuck: 0, ...patch })
  const input = new Float32Array(128)
  input[0] = .4
  const size = Math.ceil(sampleRate * seconds / 128) * 128
  const l = new Float32Array(size), r = new Float32Array(size)
  for (let i = 0; i < size; i += 128) {
    dsp.process(i ? undefined : input, undefined, l.subarray(i, i + 128), r.subarray(i, i + 128))
  }
  return { l, r, sampleRate }
}

function windowStats({ l, r, sampleRate }, start, end) {
  const a = Math.round(start * sampleRate), b = Math.round(end * sampleRate)
  let left = 0, right = 0, product = 0, high = 0, hits = 0
  for (let i = a; i < b; ++i) {
    left += l[i] ** 2
    right += r[i] ** 2
    product += l[i] * r[i]
    high += (l[i] - (l[i - 1] ?? 0)) ** 2 + (r[i] - (r[i - 1] ?? 0)) ** 2
  }
  const power = (left + right) / (2 * (b - a)), rms = Math.sqrt(power)
  for (let i = a; i < b; ++i) hits += +(Math.abs(l[i]) > rms) + +(Math.abs(r[i]) > rms)
  // Fraction exceeding one standard deviation relative to Gaussian noise.
  const density = hits / (2 * (b - a) * .31731)
  return { rms, db: 10 * Math.log10(power), density, correlation: product / Math.sqrt(left * right), high: high / (left + right) }
}

function peakTime(pcm) {
  const bins = Array.from({ length: 100 }, (_, n) => windowStats(pcm, n / 50, (n + 1) / 50).rms)
  return (bins.indexOf(Math.max(...bins)) + .5) / 50
}

// The reference uses a vector norm over both channels. A mono fold would
// cancel opposite polarities, and a total energy reading would favor the longer window.
function referenceDb({ l, r, sampleRate }, startMs, endMs) {
  const start = sampleRate * startMs / 1000, end = sampleRate * endMs / 1000
  const norm = Math.hypot(...l.subarray(start, end), ...r.subarray(start, end))
  return m.amplitudeDb(norm / Math.sqrt(2 * (end - start)))
}

test('BLKH0LE compares stereo mean power across unequal impulse windows in dBFS', () => {
  for (const sampleRate of [44100, 48000, 96000]) {
    const l = new Float32Array(sampleRate / 5).fill(1)
    const r = l.slice()
    const pcm = { l, r, sampleRate }
    for (const [start, end, left, right, db] of [
      [0, 20, 1 / 32, -1 / 32, -30.10299956639812],
      [80, 140, 1 / 4, -1 / 4, -12.041199826559248],
      [140, 180, 0, .5, -9.030899869919436],
    ]) {
      l.fill(left, sampleRate * start / 1000, sampleRate * end / 1000)
      r.fill(right, sampleRate * start / 1000, sampleRate * end / 1000)
      const measured = windowStats(pcm, start / 1000, end / 1000)
      for (const actual of [measured.db, m.powerDb(measured.rms ** 2), referenceDb(pcm, start, end)]) {
        assert.ok(Math.abs(actual - db) < 1e-9, `${sampleRate} Hz, ${start}–${end} ms, got ${actual} dBFS, expected ${db}`)
      }
    }
  }
})

test('BLKH0LE grows into a dense stereo wash without a dry spike at any supported music rate', () => {
  for (const sampleRate of [44100, 48000, 96000]) {
    const pcm = impulse({}, sampleRate)
    assert.ok(Math.max(Math.abs(pcm.l[0]), Math.abs(pcm.r[0])) < .001)
    const early = windowStats(pcm, 0, .02)
    const body = windowStats(pcm, .08, .14)
    const tail = windowStats(pcm, .3, 2)
    const rise = body.db - early.db
    const reference = referenceDb(pcm, 80, 140) - referenceDb(pcm, 0, 20)
    const levels = `${sampleRate} Hz, early ${early.db} dBFS, body ${body.db} dBFS, rise ${rise} dB, reference ${reference} dB`
    assert.ok(Number.isFinite(rise) && Math.abs(rise - reference) < 1e-9, levels)
    assert.ok(rise > 15, levels)
    assert.ok(peakTime(pcm) > .07 && peakTime(pcm) < .2)
    assert.ok(windowStats(pcm, .04, .06).density > .87)
    assert.ok(Math.abs(tail.correlation) < .2)
    assert.ok(tail.rms > .0002)
  }
})

test('BLKH0LE inverse Gravity swells, while Size changes the space without overriding Decay', () => {
  const forward = impulse({ audioHoleGravity: 80 })
  const inverse = impulse({ audioHoleGravity: -80 })
  assert.ok(peakTime(forward) < .23 && peakTime(inverse) > 1)
  assert.ok(windowStats(inverse, .92, 1.15).db - windowStats(inverse, .2, .4).db > 15)
  const rooms = [0, 100].map(audioHoleSize => impulse({
    audioHoleSize, audioHoleLight: 100, audioHoleDecay: 4, audioHoleDepth: 90,
  }, rate, 4))
  for (const room of rooms) {
    const change = windowStats(room, 3, 3.5).db - windowStats(room, 1, 1.5).db
    assert.ok(Math.abs(change + 30) < 1, change)
  }
  assert.ok(Math.abs(windowStats({ ...rooms[0], r: rooms[1].l }, .6, 1.6).correlation) < .15)
})

test('BLKH0LE Mod rate acts inside the tail even with Orbit off and Width folded to mono', () => {
  const response = (audioHoleDepth, audioHoleRate) => impulse({
    audioHoleDepth, audioHoleRate, audioHoleSpin: 0, audioHoleWidth: 0, audioHoleLight: 100,
  })
  assert.deepEqual(response(0, .02).l, response(0, 2).l)
  const slow = response(65, .18), fast = response(65, 1.5)
  assert.deepEqual(slow.l.subarray(0, 960), fast.l.subarray(0, 960))
  assert.ok(Math.abs(windowStats({ ...slow, r: fast.l }, .8, 1.8).correlation) < .15)
})

test('BLKH0LE filters incoming bass separately from high frequency damping', () => {
  const bass = audioHoleCut => renderer({
    audioHoleCut, audioHolePre: 0, audioHoleDuck: 0, audioHoleMix: 100,
  }).render(1, .07, 55).rms
  assert.ok(bass(650) < bass(20) * .12)
  const high = audioHoleLight => windowStats(impulse({ audioHoleLight, audioHoleDecay: 4 }), 1, 2).high
  assert.ok(high(15) < high(100) * .01)
})

test('BLKH0LE Infinite layers input, Freeze overrides it and Size automation cannot drain the stored sound', () => {
  const settings = { ...defaults, audioHoleInfinite: 1, audioHolePre: 0, audioHoleDuck: 0,
    audioHoleSpin: 0, audioHoleDecay: 1, audioHoleMix: 100 }
  const freeze = { ...settings, audioHoleHold: 1 }
  const { dsp, render } = renderer(freeze)
  assert.equal(render(.6, .7).peak, 0)
  dsp.update(settings)
  render(.2)
  for (const note of [0, 7, 12, 12, 15]) {
    render(.08, .22, 220 * 2 ** (note / 12))
    const shot = render(.32)
    assert.ok(shot.peak > .02 && shot.peak < .95)
  }
  render(1)
  const before = render(2)
  for (let i = 0; i < 48; ++i) {
    dsp.update({ ...settings, audioHoleSize: i % 2 ? 5 : 99 })
    render(.08)
  }
  const after = render(2)
  const drift = 20 * Math.log10(after.rms / before.rms)
  assert.ok(Math.abs(drift) < 1.5, `Size changed stored level by ${drift} dB`)
  dsp.update(freeze)
  render(.5)
  const held = render(2, 1.8)
  assert.ok(Math.abs(20 * Math.log10(held.rms / after.rms)) < 1.5)
  dsp.update({ ...settings, audioHoleInfinite: 0 })
  render(2)
  assert.ok(render(.5).rms < before.rms * .001)
})

// Undo brings a frozen tail back while the tank decays and takes in sound. Freeze neither
// loses nor adds anything, so the smallest part that went missing would stay missing.
test('BLKH0LE recalls a frozen tail whole into a short, dark and sounding tank', () => {
  // Without motion, every tank that holds the same tail gives the same samples.
  const open = { ...defaults, audioHolePre: 0, audioHoleDecay: 1.5, audioHoleSize: 15, audioHoleLight: 40,
    audioHoleDepth: 0, audioHoleSpin: 0, audioHoleSing: 0, audioHoleDuck: 0, audioHoleMix: 100 }
  const freeze = { ...open, audioHoleHold: 1 }
  const { dsp, render } = renderer(open)
  render(.5, .3, 330)
  dsp.update(freeze)
  render(.5)
  const tail = dsp.frozen()
  assert.equal(tail?.length, 16)
  dsp.update(open)
  render(2, .3, 470)
  dsp.update(freeze, tail)
  const next = m.holeKernel(rate, freeze, tail)
  // The early reflections of the second tone fade with a time constant of 22 ms.
  const block = () => [0, 1].map(() => new Float32Array(128))
  let most = 0, peak = 0
  for (let i = 0; i < rate; i += 128) {
    const again = block(), fresh = block()
    dsp.process(undefined, undefined, ...again)
    next.process(undefined, undefined, ...fresh)
    if (i < rate / 2) continue
    for (const side of [0, 1]) for (const [j, x] of fresh[side].entries()) {
      most = Math.max(most, Math.abs(again[side][j] - x))
      peak = Math.max(peak, Math.abs(x))
    }
  }
  assert.ok(peak > .01, `peak ${peak}`)
  assert.ok(most < peak * 1e-4, `${most} away from a tail with a peak of ${peak}`)
})

test('Vintage models change the actual impulse response and wait for the held tank', () => {
  const prints = m.holeModels.map((_, audioHoleModel) => {
    const { l } = impulse({ audioHoleModel, audioHoleDepth: 0 }, 44100, .7)
    assert.ok(l.every(x => Number.isFinite(x) && Math.abs(x) < 1))
    return l
  })
  for (const [i, a] of prints.entries()) {
    for (const b of prints.slice(i + 1)) assert.ok(a.some((x, j) => Math.abs(x - b[j]) > .0001))
  }
  const a = renderer({}), b = renderer({})
  for (const r of [a, b]) {
    r.render(.4, .3, 330)
  }
  a.dsp.update({ ...defaults, audioHoleHold: 1 })
  b.dsp.update({ ...defaults, audioHoleHold: 1, audioHoleModel: 3 })
  assert.deepEqual(a.render(.5), b.render(.5))
  a.dsp.update(defaults)
  b.dsp.update({ ...defaults, audioHoleModel: 3 })
  assert.notEqual(a.render(.5).rms, b.render(.5).rms)
})
