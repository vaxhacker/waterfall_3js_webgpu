import assert from 'node:assert/strict'
import { test } from 'node:test'
import './echo-reel.test.mjs'
import { build } from 'esbuild'
import { runInNewContext } from 'node:vm'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: "export * from './src/ui/space-display'\n" +
      ['space-design', 'space-insert', 'spacedub', 'space-echo', 'comb-filter', 'insert-design', 'effect-chains', 'rack-edit', 'settings',
        'config', 'share', 'modulation', 'camera', 'dynamics', 'crossfader'].map(name => `export * from './src/sim/${name}'`).join('\n'),
  },
  bundle: true, minify: true, format: 'esm', platform: 'node', target: 'es2022', write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const initial = { ...m.spaceDefaults, audioTempo: 120, audioDubMix: 100, audioEchoClock: 0,
  audioEchoTime: 100, audioEchoAge: 0, audioEchoFeedback: 0, audioEchoDuck: 0 }

test('SPACEDUB is opt-in on every strip and survives old files, links, reordering and A/B', async () => {
  const legacy = m.preset(0), keys = new Set()
  for (const id of [...m.channelIds, 'Master']) {
    assert.ok(m.availableEffects(id).includes('SPACEDUB'))
    assert.ok(!m.effectOrder(legacy, id).includes('SPACEDUB'))
    for (const device of m.spaceNames) for (const key of m.spaceFields[device]) {
      const port = m.deviceKeys(id)[key]
      assert.ok(!keys.has(port) && m.assignable(port))
      keys.add(port)
      assert.deepEqual(m.insertOwners.get(port), { id, key, device })
      delete legacy[port]
    }
  }
  const s = m.validateSettings(legacy)
  for (const key of keys) assert.equal(s[key], m.defaults[key])
  const patch = m.spacePresets.Comb.Drainpipe
  Object.assign(s, m.localPatch('TapeB', patch), { effectChains: { TapeB: ['Comb'] } })
  Object.assign(s, m.editRack(s, 'TapeB', { add: 'SPACEDUB' }))
  assert.equal(m.editRack(s, 'TapeB', { add: 'SPACEDUB' }), undefined)
  Object.assign(s, m.editRack(s, 'TapeB', { move: 'SPACEDUB', to: 0 }))
  Object.assign(s, m.localPatch('TapeB', m.spacePresets.SPACEDUB['Reel · Crossing']))
  Object.assign(s, m.editMapping(s, { key: 'audioFxTapeBEchoTubePre', bit: 16, amount: .34, lane: 3 }))
  const camera = new m.CameraRig(), sim = new m.Simulation()
  const saved = m.sceneJSON(s, camera, sim, 0)
  const url = await m.shareURL(saved, 'https://example.org/')
  const slots = new m.Crossfader({ index: 0, settings: s })
  for (const copy of [m.restoreScene(await m.readShare(new URL(url).hash), camera, sim).settings,
    m.Crossfader.restore(slots.serialize()).slot('A').settings]) {
    assert.deepEqual(m.effectOrder(copy, 'TapeB'), ['SPACEDUB', 'Comb'])
    assert.equal(copy.audioFxTapeBCombRing, -97)
    assert.equal(copy.audioFxMasterCombRing, 92)
    assert.equal(copy.audioFxTapeBEchoStock, 1)
    assert.equal(copy.audioFxTapeBEchoTubePre, 13)
    assert.equal(copy.audioFxTapeBEchoRecordValve, 1)
    assert.equal(copy.audioFxTapeBEchoPlayValve, 2)
    assert.equal(copy.audioFxTapeBEchoCoils, 1)
    assert.equal(copy.audioFxMasterEchoStock, 0)
    assert.equal(copy.chainLanes.audioFxTapeBEchoTubePre, 3)
  }
  assert.throws(() => m.validateSettings({ ...s, audioFxMasterCombRing: 100 }))
})

function render(patch, seconds, rate = 32000) {
  const frame = { ...initial, ...patch }
  const unit = patch.comb ? m.combKernel(rate, { ...frame, audioCombMix: 100, audioCombDamp: 0, audioCombSpread: 0 }, m.combChords)
    : m.echoKernel(rate, frame, m.echoTime, m.transport)
  const l = new Float32Array(Math.ceil(rate * seconds)), r = new Float32Array(l.length)
  const impulse = new Float32Array(128)
  impulse[0] = .25
  for (let i = 0; i < l.length; i += 128) {
    unit.process(i / rate, i ? undefined : impulse, undefined, l.subarray(i, i + 128), r.subarray(i, i + 128))
  }
  return l
}

test('All eleven echo modes read the expected heads and the spring has an independent path', () => {
  const masks = [1, 2, 4, 6, 1, 2, 4, 3, 6, 5, 7, 0]
  for (const [audioEchoMode, mask] of masks.entries()) {
    const a = render({ audioEchoMode, audioEchoSpring: 0 }, .4)
    const heads = [1, 2, 3].filter(n => mask & (1 << (n - 1)))
    // Each head now has a low-pass tail. Count arrivals, including any
    // stray head, and require the first nonzero sample at the exact time.
    const attacks = Array.from(a.keys()).filter(i => a[i] > 0 && a[i] > (a[i - 1] ?? 0))
    assert.deepEqual(attacks, heads.map(n => 3200 * n))
    const b = render({ audioEchoMode, audioEchoSpring: 80 }, .4)
    assert.equal(b.some((x, i) => x !== a[i]), audioEchoMode >= 4)
  }
  const slow = render({ audioEchoClock: 5, audioTempo: 40, audioEchoMode: 2 }, 4.6, 44100)
  assert.equal(slow.findIndex(x => x !== 0), 44100 * 4.5)
  const sync = render({ audioEchoClock: 4, audioEchoMode: 0 }, .4, 48000)
  assert.equal(sync.findIndex(x => x !== 0), 18000)
})

test('both axes of the spring-only pad reach the return with the tape parked', () => {
  // The same input must duck either tank. Moving the old horizontal
  // control, record Drive, should still leave the isolated spring alone.
  for (const audioEchoCoils of [0, 1]) {
    const setup = { audioEchoMode: 11, audioEchoSpring: 80, audioEchoDrive: 0, audioEchoCoils }
    const wet = render(setup, .4)
    const ducked = render({ ...setup, audioEchoDuck: 100 }, .4)
    assert.ok(wet.some(x => Math.abs(x) > 1e-5))
    assert.ok(wet.some((x, i) => Math.abs(x) - Math.abs(ducked[i]) > 1e-6))
    assert.deepEqual(render({ ...setup, audioEchoDrive: 100 }, .4), wet)
    assert.ok(render({ ...setup, audioEchoSpring: 0 }, .4).every(x => !x))
  }
})

test('A fractional tape head plays the entire first hit after startup or reset', () => {
  // At 44.1 kHz the head is 1102.5 samples away. Both halves count.
  const frame = { ...initial, audioEchoMode: 0, audioEchoTime: 25 }
  const unit = m.echoKernel(44100, frame, m.echoTime, m.transport)
  function hit(start) {
    const x = new Float32Array(1600 + start), l = new Float32Array(x.length)
    x[start] = .25
    unit.process(0, x, x, l, new Float32Array(x.length))
    return l.slice(start)
  }
  const first = hit(0)
  unit.reset()
  const reference = hit(128)
  assert.equal(reference.findIndex(x => x !== 0), 1102)
  assert.deepEqual(first, reference)
  unit.reset()
  assert.deepEqual(hit(0), reference)
})

test('High cut and tape bandwidth shape the first play even at zero feedback', () => {
  for (const rate of [44100, 48000, 96000]) {
    const output = (audioEchoModel, audioEchoTreble, hz) => {
      const frame = { ...initial, audioEchoMode: 0, audioEchoTreble, audioEchoModel }
      const unit = m.echoKernel(rate, frame, m.echoTime, m.transport)
      // Both ears equal, so the mono deck differs only in tone and drive.
      const x = Float32Array.from({ length: rate / 4 }, (_, i) => .01 * Math.sin(2 * Math.PI * hz * i / rate))
      const l = new Float32Array(x.length), r = new Float32Array(x.length)
      unit.process(0, x, x, l, r)
      return Math.sqrt(l.subarray(rate * .15).reduce((sum, y) => sum + y * y, 0) / (rate * .1))
    }
    const bass = output(1, 16000, 100)
    assert.ok(bass > .006 && output(1, 400, 100) > .95 * bass)
    const bright = output(1, 16000, 8000)
    assert.ok(bright > .005 && output(1, 400, 8000) < .1 * bright)
    const vintage = output(0, 16000, 8000)
    assert.ok(vintage < .9 * bright && output(2, 16000, 8000) < .75 * vintage)
  }
})

test('The pad shows direct head positions and sums coincident feedback paths', () => {
  for (const [mode, mask] of m.echoMasks.entries()) {
    const { heads, taps } = m.repeats(mode, 0)
    const active = [1, 2, 3].filter(i => mask & (1 << (i - 1)))
    assert.deepEqual(heads, active)
    assert.deepEqual([...taps.keys()].filter(i => taps[i]), active)
  }
  // Mode 9 reads heads two and three. Both 2+3 and 3+2 arrive at step five.
  assert.deepEqual([...m.repeats(8, 50).taps.slice(0, 6)], [0, 0, .5, .5, .125, .25])
  assert.ok(m.repeats(11, 100).taps.every(x => x === 0))
  assert.equal(m.noteHz(69), 440)
  const lines = []
  const context = { fillRect: (x, _y, _w, h) => { if (h < 0) lines.push(x) } }
  m.teeth(context, 422, 120, 0, 96, 95)
  assert.deepEqual(lines, [410])
  lines.length = 0
  m.teeth(context, 422, 120, 0, 96, -95)
  assert.deepEqual(lines, [210])
})

test('Isolated comb repeats at the tuned period, with either polarity and no tape', () => {
  for (const audioCombRing of [-90, 90]) {
    const a = render({ comb: true, audioCombRing, audioCombPitch: 69 }, .1, 44000)
    assert.equal(a.findIndex(x => x !== 0), 100)
    assert.equal(Math.sign(a[200]), Math.sign(audioCombRing))
    assert.ok(Math.abs(a[300]) < Math.abs(a[200]))
  }
  const chords = m.combVoices.map((_, audioCombVoice) => render({ comb: true, audioCombVoice, audioCombPitch: 57 }, .1))
  const arrivals = chords.map(line => line.findIndex(x => x !== 0))
  assert.equal(new Set(arrivals).size, 4)
  assert.ok(!render({ audioDubCut: 1 }, .6).some(Boolean))
})

function worklet(source, patch) {
  let Processor
  runInNewContext(source(), {
    AudioWorkletProcessor: class { port = {} }, sampleRate: 48000, currentTime: 0,
    registerProcessor: (_, implementation) => { Processor = implementation },
  })
  return new Processor({ processorOptions: { ...initial, ...patch } })
}

// A dormant engine has no tail to glide from. It must wake on the current
// settings, even if the insert's gate and clock changed while it was asleep.
function switchedImpulse(from, patch) {
  const start = { ...initial, audioDubModel: from, audioEchoMode: 10, audioEchoTime: 475, audioEchoAge: 80 }
  const unit = worklet(m.dubSource, start)
  const x = new Float32Array(128), zero = new Float32Array(128)
  const l = new Float32Array(128), r = new Float32Array(128)
  const block = () => unit.process([[x, zero]], [[l, r]])
  block()
  if (patch.audioDubCut) unit.port.onmessage({ data: { ...start, audioDubCut: 1 } })
  for (let i = 0; i < 24; i++) block()
  unit.port.onmessage({ data: { ...initial, audioEchoMode: 0, ...patch } })
  let first = -1, peak = 0, right = 0
  for (let offset = 0; offset < 24000; offset += x.length) {
    x[0] = offset ? 0 : .5
    block()
    for (let i = 0; i < x.length; i++) {
      const level = Math.max(Math.abs(l[i]), Math.abs(r[i]))
      if (first < 0 && level > .00001) first = offset + i
      peak = Math.max(peak, level)
      right = Math.max(right, Math.abs(r[i]))
    }
  }
  return { first, peak, right }
}

test('Input cut stays shut when switching between the chamber and tape', () => {
  const results = [[0, 2], [1, 2], [2, 0], [2, 1]].map(([from, audioDubModel]) =>
    switchedImpulse(from, { audioDubModel, audioDubCut: 1 }))
  assert.ok(results.every(x => x.peak === 0), JSON.stringify(results))
})

test('A newly selected tape uses its own heads and time on the first hit', () => {
  const result = switchedImpulse(0, { audioDubModel: 2, audioEchoTime: 100, audioEchoModel: 1 })
  assert.equal(result.first, 4800, JSON.stringify(result))
  assert.equal(result.right, 0)
  assert.ok(result.peak > .1)
})

test('The three deck profiles drive the same delays in the worklet and on the bench', () => {
  assert.equal(m.transport.decks.length, m.echoModels.length)
  const prints = m.echoModels.map((_, audioEchoModel) => {
    const frame = { ...initial, audioDubModel: 2, audioEchoModel, audioEchoMode: 0, audioEchoTime: 25,
      audioEchoFeedback: 72, audioEchoCross: 0, audioEchoAge: 80 }
    const direct = m.echoKernel(48000, frame, m.echoTime, m.transport)
    const unit = worklet(m.dubSource, frame)
    const x = new Float32Array(128), zero = new Float32Array(128)
    const l = new Float32Array(128), r = new Float32Array(128)
    const left = new Float32Array(128), right = new Float32Array(128)
    let peak = 0
    const energy = []
    let area = 0
    for (let i = 0; i < 72; i++) {
      x[0] = i ? 0 : .75
      direct.process(i * 128 / 48000, x, zero, left, right)
      unit.process([[x, zero]], [[l, r]])
      assert.deepEqual(l, left)
      assert.deepEqual(r, right)
      peak = Math.max(peak, ...r)
      // 25 ms between repeats. Integrate just the first play in both ears.
      if (i < 14) area += l.reduce((sum, n, i) => sum + n + r[i], 0)
      energy.push(l.reduce((sum, n, i) => sum + n * n + r[i] * r[i], 0))
    }
    assert.equal(peak > 0, audioEchoModel === 2, 'only the worn mono deck folds the input')
    // A narrower low pass preserves impulse area but lowers peak energy.
    // Account for the mono fold and record saturation. Allow the small
    // changes from head motion, interpolation and final soft clipping.
    const deck = m.transport.decks[audioEchoModel]
    const drive = deck.drive + .045 * frame.audioEchoDrive
    const input = deck.mono ? .375 : .75
    const expected = .75 / Math.hypot(1, input * drive)
    assert.ok(Math.abs(area / expected - 1) < .06, JSON.stringify({ audioEchoModel, area, expected }))
    return energy
  })
  for (const [i, a] of prints.entries()) for (const b of prints.slice(i + 1)) assert.notDeepEqual(a, b)
})

test('Each emulation has a distinct impulse response and a silent unexcited input', () => {
  const prints = m.dubModels.map((_, audioDubModel) => {
    const unit = worklet(m.dubSource, { audioDubModel })
    const l = new Float32Array(128), r = new Float32Array(128)
    const x = new Float32Array(128)
    for (let i = 0; i < 240; i++) {
      unit.process([[x]], [[l, r]])
      assert.ok(!l.some(Boolean) && !r.some(Boolean))
    }
    const result = []
    for (let i = 0; i < 480; i++) {
      x.fill(i < 25 ? .3 : 0)
      unit.process([[x]], [[l, r]])
      result.push(l.reduce((a, b) => a + b * b, 0))
    }
    assert.ok(result.every(Number.isFinite) && result.some(v => v > .0001))
    return result
  })
  for (const [i, a] of prints.entries()) for (const b of prints.slice(i + 1)) assert.notDeepEqual(a, b)
})

test('Separate bundled worklets accept every preset, speed sweeps, hot feedback and input cuts', () => {
  for (const [effect, source] of [['SPACEDUB', m.dubSource], ['Comb', m.combSource]]) {
    const unit = worklet(source, { audioCombMix: 100 })
    const l = new Float32Array(128), r = new Float32Array(128)
    const hot = new Float32Array(128).fill(5)
    for (const preset of Object.values(m.spacePresets[effect])) {
      for (const key of [m.spaceMix[effect], m.spacePower[effect], 'audioDubCut']) assert.ok(!(key in preset))
      for (const [key, value] of Object.entries(preset)) {
        assert.ok(m.spaceFields[effect].includes(key))
        const [, min, max] = m.spaceControls[key]
        assert.ok(value >= min && value <= max, key)
      }
      for (let i = 0; i < 170; i++) {
        if (i % 30 === 0) unit.port.onmessage({ data: { ...initial, ...preset, audioCombMix: 100,
          audioEchoFeedback: 108, audioEchoAge: 100, audioEchoTime: i % 60 ? 25 : 750, audioDubCut: +(i >= 90) } })
        assert.ok(unit.process([[hot, hot]], [[l, r]]))
        for (let j = 0; j < l.length; j++) assert.ok(Math.max(Math.abs(l[j]), Math.abs(r[j])) <= 1)
      }
    }
  }
})

test('Master volume scales the whole tail without changing the tape drive or resonances', () => {
  const compare = (source, patch) => {
    const levels = [1, .125, .5, 1.5]
    const units = levels.map(loudness => worklet(source, { ...patch, loudness }))
    const samples = levels.map(() => [new Float32Array(128), new Float32Array(128)])
    let error = 0, tail = 0
    const x = new Float32Array(128)
    for (let block = 0; block < 132; block++) {
      for (const [m, dsp] of units.entries()) {
        for (let i = 0; i < 128; i++) x[i] = block < 31 ? levels[m] * .85 * Math.cos((block * 128 + i) * .071) : 0
        dsp.process([[x]], [samples[m]])
        for (const [ear, y] of samples[m].entries()) for (const [i, value] of y.entries()) {
          if (m) error = Math.max(error, Math.abs(value / levels[m] - samples[0][ear][i]))
          else if (block > 35) tail = Math.max(tail, Math.abs(value))
        }
      }
    }
    return { error, tail }
  }
  const reports = [
    compare(m.combSource, { audioCombMix: 100, audioCombRing: 99, audioCombVoice: 2 }),
    ...m.dubModels.map((_, audioDubModel) => compare(m.dubSource, {
      audioDubModel, audioEchoMode: 0, audioEchoFeedback: 80, audioEchoDrive: 90, audioEchoTime: 40,
    })),
  ]
  assert.ok(reports.every(r => r.error < .0001 && r.tail > .001), JSON.stringify(reports))
})

test('The Master fader can turn down an echo already on the tape', () => {
  const frame = { ...initial, audioDubModel: 2, audioEchoMode: 0, audioEchoTime: 250 }
  for (const loudness of [.1, 1]) {
    const dsp = worklet(m.dubSource, frame)
    const x = new Float32Array(128)
    const l = new Float32Array(128), r = new Float32Array(128)
    x[0] = .25
    dsp.process([[x]], [[l, r]])
    dsp.port.onmessage({ data: { ...frame, loudness } })
    for (let block = 1; block < 94; block++) dsp.process([[]], [[l, r]])
    // The first head is 12000 samples late, after the level ramp has settled.
    assert.ok(l[96] > .1 * loudness && l[96] < .25 * loudness)
    assert.equal(l[96], r[96])
  }
})

test('Fader moves keep dry stereo intact across processor block sizes', () => {
  const dsp = worklet(m.combSource, { audioCombMix: 0 })
  for (const [loudness, size] of [[.15, 128], [1, 64], [.001, 64], [.5, 256], [1, 128]]) {
    dsp.port.onmessage({ data: { ...initial, audioCombMix: 0, loudness } })
    const a = new Float32Array(size).fill(.37), b = new Float32Array(size).fill(-.27)
    const l = new Float32Array(size), r = new Float32Array(size)
    dsp.process([[a, b]], [[l, r]])
    assert.ok(l.every(x => Math.abs(x - .37) < 1e-6))
    assert.ok(r.every(x => Math.abs(x + .27) < 1e-6))
  }
})

test('Emulation changes leave a continuous dry signal under the wet crossfade', () => {
  const unit = worklet(m.dubSource, { audioDubMix: 0 })
  const input = new Float32Array(128).fill(.2)
  const l = new Float32Array(128), r = new Float32Array(128)
  for (const audioDubModel of [0, 2, 1, 2, 0]) {
    unit.port.onmessage({ data: { ...initial, audioDubMix: 0, audioDubModel } })
    for (let i = 0; i < 18; i++) {
      unit.process([[input, input]], [[l, r]])
      assert.deepEqual(l, input)
      assert.deepEqual(r, input)
    }
  }
})

test('the first reflection in Deep Space has the same weight one sample after a reset', () => {
  for (const [rate, size] of [[44100, 61], [48000, 64], [96000, 26]]) {
    // At 44.1 kHz the delay is 4270.00014 samples. Reading zero for
    // *both* neighbours at frame 4270 loses almost the whole attack.
    const dsp = m.cloudKernel(rate, { ...initial, audioDubModel: 0, audioDubDecay: 0, audioDubRegen: 0,
      audioDubSize: size, audioDubSwing: 0, audioDubDrift: 0 })
    const arrival = Math.floor(rate * .0713 * (.26 + .018 * size))
    function strike(start) {
      const x = new Float32Array(arrival + 128)
      const l = new Float32Array(x.length)
      x[start] = .4
      dsp.process(0, x, new Float32Array(x.length), l, new Float32Array(x.length))
      return l.subarray(start, start + arrival + 120)
    }
    const cold = strike(0)
    assert.ok(Math.abs(cold[arrival]) > .01)
    dsp.reset()
    // reset() only resets the valid length. This also covers a ring
    // whose contents came from an earlier visit to the same room.
    assert.deepEqual(strike(1), cold)
  }
})

test('an invalid sample before a feedback loop leaves the next block and the other ear usable', () => {
  for (const audioDubModel of [0, 1, 2]) {
    const frame = { audioDubModel, audioEchoTime: 25, audioEchoFeedback: 77 }
    const a = worklet(m.dubSource, frame), b = worklet(m.dubSource, frame)
    const x = Float32Array.from({ length: 128 }, (_, i) => .1 * Math.sin(.12 * i))
    const bad = x.slice(), repaired = x.slice()
    bad[64] = NaN
    repaired[64] = 0
    const read = (unit, input) => {
      const out = [new Float32Array(128), new Float32Array(128)]
      assert.ok(unit.process([[input, x]], [out]))
      return out
    }
    let peak = 0
    for (let i = 0; i < 150; i++) {
      const got = read(a, i ? x : bad)
      assert.deepEqual(got, read(b, i ? x : repaired))
      peak = Math.max(peak, ...got[1].map(Math.abs))
    }
    assert.ok(Number.isNaN(bad[64]), 'leave the upstream buffer alone')
    assert.ok(peak > .001)
  }
})

test('sliding the highest chord into a two-sample Comb period keeps both banks alive', () => {
  // At 8 kHz the last upper partial is above Nyquist. Keep the fingers
  // on the high stop until the smoothing error is smaller than a unit
  // in the last place of the ring length. Starting there skips the bug.
  const rate = 8000, s = { ...initial, audioCombVoice: 3, audioCombPitch: 24, audioCombMix: 100 }
  const dsp = m.combKernel(rate, s, m.combChords)
  const x = Float32Array.from({ length: 128 }, (_, i) => .1 * Math.sin(2 * Math.PI * i / 16))
  const l = new Float32Array(128), r = new Float32Array(128)
  for (const audioCombPitch of [24, 96, 57, 96]) {
    dsp.update({ ...s, audioCombPitch })
    for (let block = 0; block < 64; block++) {
      dsp.process(0, x, x, l, r)
      assert.ok(l.every(Number.isFinite) && r.every(Number.isFinite))
    }
    assert.ok(l.some(v => Math.abs(v) > .001) && r.some(v => Math.abs(v) > .001))
  }
})
