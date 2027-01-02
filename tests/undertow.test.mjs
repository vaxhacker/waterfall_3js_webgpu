import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: "export * from './src/sim/undertow-design'\nexport * from './src/sim/undertow-processor'",
  },
  write: false, minify: true, target: 'es2022', bundle: true, platform: 'node', format: 'esm',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const base = m.undertow.defaults
const clean = { ...base, ...m.undertowPresets['Clear water'] }
const tone = (hz = 375, n = 8192, amp = .2) => Float32Array.from({ length: n }, (_, i) => amp * Math.sin(2 * Math.PI * hz * i / 48000))
const peak = a => a.reduce((p, x) => Math.max(p, Math.abs(x)), 0)
const rms = a => Math.sqrt(a.reduce((p, x) => p + x * x, 0) / a.length)
const difference = (a, b) => a.map((x, i) => x - b[i])
function runAudio(unit, left, right, stride = 128) {
  const l = new Float32Array(left.length), r = new Float32Array(l.length)
  for (let i = 0; i < l.length; i += stride) {
    unit.process(0, left.subarray(i, i + stride), right?.subarray(i, i + stride), l.subarray(i, i + stride), r.subarray(i, i + stride))
  }
  return [l, r]
}
const render = (s, ...input) => runAudio(m.makeUndertow(48000, s), ...input)

test('UNDERTOW bypass and zero mix are transparent, including mono expansion and uneven blocks', () => {
  const a = tone(193, 1537), b = tone(420, 1537)
  for (const s of [{ ...base, audioTowBypass: 1 }, { ...base, audioTowMix: 0 }]) {
    assert.deepEqual(render(s, a, b, 73), [a, b])
    assert.deepEqual(render(s, a), [a, a])
  }
  assert.deepEqual(render(base, a, b, 79), render(base, a, b))
})

test('UNDERTOW flat reconstruction and partial blends hold level, including collapsed splits', () => {
  for (const hz of [93.75, 375, 1500, 9000]) {
    const a = tone(hz)
    for (const patch of [{}, { audioTowMix: 45 }, { audioTowLow: 20000 }, { audioTowMid: 50 }, { audioTowHigh: 500 }]) {
      const [l] = render({ ...clean, ...patch }, a)
      assert.ok(Math.abs(rms(l.slice(-2048)) / rms(a) - 1) < .007, String(hz))
    }
  }
  const [a] = render({ ...clean, audioTow2Mute: 1, audioTow2Solo: 1 }, tone())
  const [b] = render({ ...clean, audioTow2Mute: 1, audioTow2Solo: 1 }, tone(6000))
  assert.ok(rms(a) > .115 && rms(b) < .002)
  assert.deepEqual(render({ ...clean, audioTowLow: 20000, audioTow4Solo: 1 }, tone()),
    render({ ...clean, audioTowLow: 20000 }, tone()))
})

test('UNDERTOW bands run from bass to treble and positive Level boosts the selected band', () => {
  for (const [i, hz] of [46.875, 375, 1500, 9000].entries()) {
    const input = tone(hz, 8192, .03)
    const solo = { ...clean, [`audioTow${i + 1}Solo`]: 1 }
    const level = dB => rms(render({ ...solo, [`audioTow${i + 1}Level`]: dB }, input)[0].subarray(4096))
    const flat = level(0)
    assert.ok(flat > .85 * rms(input), `Band ${i + 1} passes ${hz} Hz`)
    for (const dB of [-6, 6]) assert.ok(Math.abs(20 * Math.log10(level(dB) / flat) - dB) < .01)
  }
})

test('UNDERTOW level drags fade continuously and closing a clean band preserves the sum', () => {
  const hold = new Float32Array(16384).fill(.2)
  const segment = hold.subarray(0, 768)
  for (const extraOversampling of [false, true]) {
    const start = { ...clean, extraOversampling, audioTowLow: 21 }
    const unit = m.makeUndertow(48000, start)
    runAudio(unit, hold)
    for (const audioTowLow of [20, 21]) {
      unit.update({ ...start, audioTowLow })
      const [audio] = runAudio(unit, segment, undefined, 73)
      assert.ok(peak(difference(audio, segment)) < .001, 'Do not fade the transferred bass twice')
    }
    const full = { ...start, audioTowLow: 20000 }
    const fade = m.makeUndertow(48000, full)
    const [before] = runAudio(fade, hold.subarray(0, 4096))
    fade.update({ ...full, audioTow1Level: -60 })
    const [after] = runAudio(fade, segment)
    // A 6 ms ramp covers 288 host frames. Allow some ringing in the
    // resampler, but reject steps every four or eight frames.
    const steps = after.map((v, i) => v - (i ? after[i - 1] : before.at(-1)))
    assert.ok(peak(steps) < .0015, 'Largest level step ' + peak(steps))
    assert.ok(peak(after.slice(-128)) < 1e-6)
  }
})

test('UNDERTOW crossover moves stay smooth through retargeting and uneven audio blocks', () => {
  const input = tone(375, 128) // exactly one period
  for (const extraOversampling of [false, true]) {
    const start = { ...clean, extraOversampling }
    function move(stride) {
      const unit = m.makeUndertow(48000, start)
      const [before] = runAudio(unit, tone(), undefined, stride)
      const samples = [...before.slice(-3)]
      for (const audioTowMid of [3600, 820, 3600, 820, 3600, 820]) {
        unit.update({ ...start, audioTowMid })
        samples.push(...runAudio(unit, input, undefined, stride)[0])
      }
      return samples
    }
    const samples = move(128)
    assert.deepEqual(move(73), samples)
    // A third difference rejects the slow sine but exposes the former
    // 6/12 kHz modulation from stepping controls every 16 internal frames.
    const diff = a => a.slice(1).map((v, i) => v - a[i])
    const ripple = peak(diff(diff(diff(samples))))
    assert.ok(ripple < .00012, 'Crossover ripple ' + ripple)
  }
})

test('UNDERTOW side balance, full-input gate sensing, stereo link and dynamics are audible', () => {
  const a = tone(375), quiet = tone(375, a.length, .006)
  const s = { ...clean, audioTowLow: 20000, audioTow1Side: 1, audioTow1Pan: 100 }
  assert.equal(peak(render(s, a, a)[0]), 0)
  assert.ok(peak(render(s, a, a.map(x => -x))[0]) > .15)
  const gate = { ...clean, audioTow2Solo: 1, audioTow2Depth: 100, audioTow2Release: 5, audioTow2Threshold: -32 }
  const withHigh = difference(quiet, tone(9000))
  const linked = render(gate, quiet, withHigh)
  const unlinked = render({ ...gate, audioTowLink: 0 }, quiet, withHigh)
  assert.ok(rms(unlinked[1].slice(-2048)) > .003)
  assert.ok(rms(unlinked[0].slice(-2048)) < 1e-7)
  assert.ok(rms(linked[0].slice(-2048)) > .003)
  assert.ok(rms(render({ ...clean, audioTow2Shape: -95 }, quiet)[0]) > 1.8 * rms(quiet))
})

test('UNDERTOW feedback crosses ears, rings at its tuned period and cannot retrigger the gate', () => {
  const hit = new Float32Array(16000), zero = new Float32Array(hit.length)
  hit[0] = .22
  const s = { ...clean, audioTowLow: 20000, audioTow1Feedback: 96, audioTow1Pitch: 100, audioTow1Spread: -100 }
  const [, echo] = render(s, hit, zero)
  assert.equal(peak(echo.slice(0, 470)), 0)
  assert.ok(peak(echo.slice(480, 530)) > .05)
  const gate = { ...s, audioTow1Depth: 100, audioTow1Threshold: -26, audioTow1Release: 2 }
  const unit = m.makeUndertow(48000, gate)
  runAudio(unit, hit, zero)
  assert.ok(unit.meter[4] < .001)
})

test('UNDERTOW silence, all factory sounds, hot drive and fast updates stay finite', () => {
  assert.equal(Object.keys(m.undertowPresets).length, 18)
  const a = tone(650, 2048, .55)
  for (const rate of [32000, 44100, 48000, 96000]) {
    const unit = m.makeUndertow(rate, clean)
    for (const patch of Object.values(m.undertowPresets)) {
      const s = { ...base, ...patch, audioTow2Gain: 60, audioTow2Feedback: 95, audioTow2Bias: -45 }
      assert.equal(peak(runAudio(m.makeUndertow(rate, s), new Float32Array(384))[0]), 0)
      unit.update(s)
      for (const output of runAudio(unit, a)) assert.ok(peak(output) <= .981)
      assert.ok(unit.meter.every(Number.isFinite))
    }
  }
})

test('UNDERTOW drive programs keep sample headroom and differ after level matching', () => {
  const voices = ['Amber seam', 'Copper bend', 'Wire lead']
  assert.deepEqual(Object.keys(m.undertowPresets).slice(15, 18), voices)
  const signal = (low, mid, high) => {
    const a = tone(low, 4096, .32), b = tone(mid, a.length, .25), c = tone(high, a.length, .18)
    const mix = a.map((x, i) => x + b[i] + c[i])
    mix[256] = 1
    return mix
  }
  const left = signal(93.75, 750, 3000), right = signal(187.5, 1500, 6000)
  const outputs = voices.map(name => {
    const patch = m.undertowPresets[name]
    assert.ok(!('audioTowGlide' in patch) && !('audioTowBypass' in patch), name)
    const y = render({ ...base, ...patch, extraOversampling: true }, left, right)
    return y.map(channel => {
      const level = rms(channel)
      assert.ok(level > .04 && peak(channel) < .89, name)
      return channel.map(x => x / level)
    })
  })
  for (const [i, a] of outputs.entries()) {
    for (const b of outputs.slice(i + 1)) {
      for (const ear of [0, 1]) assert.ok(rms(difference(a[ear], b[ear])) > .15)
    }
  }
})

test('UNDERTOW emits a standalone minified worklet and tracks the master gain', () => {
  let Processor
  runInNewContext(m.undertowSource('under'), {
    sampleRate: 48000, currentTime: 0,
    AudioWorkletProcessor: class { port = { postMessage() {} } },
    registerProcessor(name, ctor) { assert.equal(name, 'under'); Processor = ctor },
  })
  const program = { ...base, ...m.undertowPresets.Strike }
  const node = new Processor({ processorOptions: { ...program, loudness: .5 } })
  const a = tone(375, 1024), out = [new Float32Array(1024), new Float32Array(1024)]
  assert.ok(node.process([[a.map(x => x * .5)]], [out]))
  const ref = render(program, a)[0]
  assert.ok(peak(difference(out[0], ref.map(x => x * .5))) < 1e-6)
  assert.ok(peak(difference(ref, render(clean, a)[0])) > .01)
  for (const extraOversampling of [true, false]) {
    const frame = { ...base, extraOversampling }
    const unit = new Processor({ processorOptions: frame })
    assert.ok(unit.process([[a]], [out]))
    assert.deepEqual(out, render(frame, a))
  }
  node.port.onmessage({ data: 'close' })
  assert.equal(node.process([], [out]), false)
})

test('UNDERTOW odd and even families respond to polarity and band dry skips the shaper', () => {
  const sound = { ...clean, audioTowLow: 20000, audioTow1Gain: 21, audioTow1Type: 7, audioTow1Bias: 38 }
  const a = tone(375, 4096), b = a.map(x => -x)
  const [l, r] = render({ ...sound, audioTow1Family: 1 }, a, b)
  assert.ok(rms(l) > .05)
  assert.ok(peak(difference(l, r.map(x => -x))) < 1e-6)
  const [u, v] = render({ ...sound, audioTow1Type: 1, audioTow1Bias: 0, audioTow1Family: 2 }, a, b)
  assert.ok(rms(u) > .01)
  assert.deepEqual(u, v)
  assert.deepEqual(render({ ...sound, audioTow1Mix: 0 }, a, b), render({ ...clean, audioTowLow: 20000 }, a, b))
})

test('UNDERTOW Morph glides between programs while single edits stay responsive', () => {
  const source = tone(375, 6400)
  const start = { ...clean, audioTowGlide: 100 }
  function switchTo(patch) {
    const unit = m.makeUndertow(48000, start)
    runAudio(unit, source)
    unit.update({ ...start, ...patch })
    return runAudio(unit, source, undefined, 97)[0]
  }
  const program = switchTo({ audioTow1Level: -60, audioTow2Level: -60, audioTow3Level: -60, audioTow4Level: -60 })
  const trim = switchTo({ audioTowTrim: -60 })
  assert.ok(peak(trim.slice(512)) < 1e-6)
  assert.ok(rms(program.slice(512, 1024)) > .1)
  assert.ok(Math.abs(rms(program.slice(2144, 2656)) - .5 * rms(source)) < .005)
  assert.ok(peak(program.slice(4928)) < 1e-6)
})

test('UNDERTOW keeps morph time when an unrelated dial or the Master moves', () => {
  const start = { ...clean, audioTowGlide: 140, loudness: 1 }
  const target = { ...start, audioTow1Level: -60, audioTow2Level: -60, audioTow3Level: -60, audioTow4Level: -60 }
  const audio = tone(375, 1024)
  function transition(edit) {
    const unit = m.makeUndertow(48000, start)
    runAudio(unit, audio)
    unit.update(target)
    runAudio(unit, audio)
    // Low-pass is wide open. The resonance edit is inaudible, as is
    // changing the drive of a clean band. Neither should end a fade.
    if (edit) unit.update({ ...target, ...edit })
    return runAudio(unit, tone(375, 4096), undefined, 81)
  }
  const expected = transition()
  for (const patch of [{ loudness: .3 }, { audioTowRes: 67 }, { audioTow2Gain: 32 }]) {
    const error = peak(difference(transition(patch)[0], expected[0]))
    assert.ok(error < 1e-6, JSON.stringify({ patch, error }))
  }
})

test('UNDERTOW recovers from invalid samples ahead of oversampling and feedback', () => {
  const s = { ...base, audioTow2Feedback: 87, audioTow2Pitch: 240 }
  const original = tone(375, 4096)
  const corrupt = original.slice()
  for (const [i, bad] of [[0, NaN], [127, -Infinity], [128, Infinity], [383, NaN]]) {
    original[i] = 0
    corrupt[i] = bad
  }
  const [l, r] = render(s, corrupt, original)
  assert.ok(l.every(Number.isFinite) && r.every(Number.isFinite))
  assert.deepEqual(l, r)
  assert.ok(rms(l.slice(-512)) > .01)
})

test('UNDERTOW changes from Clean to drive without suddenly engaging the DC filter', () => {
  const start = { ...clean, audioTowLow: 20000 }
  const input = new Float32Array(6144).fill(.2)
  const unit = m.makeUndertow(48000, start)
  const [before] = runAudio(unit, input)
  unit.update({ ...start, audioTow1Type: 1 })
  const [after] = runAudio(unit, input)
  const block = [before.at(-1), ...after.slice(0, 512)]
  const jump = Math.max(...block.slice(1).map((v, i) => Math.abs(v - block[i])))
  assert.ok(jump < .01, 'Largest step ' + jump)
})

test('UNDERTOW keeps the high shaper harmonics out of the passband with extra oversampling', () => {
  // Whole cycles over 100 ms. The small detuning separates different
  // harmonics which would otherwise fold into the same bin.
  function level(y, hz) {
    let re = 0, im = 0
    const n = 4800
    for (let i = 0; i < n; i++) {
      const angle = 2 * Math.PI * hz * i / 48000, x = y[y.length - n + i]
      re += x * Math.cos(angle)
      im += x * Math.sin(angle)
    }
    return 2 * Math.hypot(re, im) / n
  }
  for (const [hz, fold] of [[13010, 4930], [5010, 20850]]) {
    const x = tone(hz, 9600, .9)
    for (const [name, patch] of Object.entries(m.undertowPresets)) {
      const s = { ...base, ...patch }
      const [before] = render(s, x)
      const [after] = render({ ...s, extraOversampling: true }, x, x, 73)
      assert.ok(level(after, fold) < .9 * .003, `${name} folded to ${fold}`)
      assert.ok(Math.abs(level(before, hz) - level(after, hz)) < .025, `${name} level`)
    }
  }
  const x = tone(1000, 9600, .126)
  const [plain] = render(base, x)
  assert.deepEqual(render({ ...base, extraOversampling: false }, x)[0], plain)
  const [extra] = render({ ...base, extraOversampling: true }, x)
  assert.ok(level(extra, 3000) > .002)
  assert.ok(Math.abs(level(extra, 3000) / level(plain, 3000) - 1) < .01)
})

test('UNDERTOW tone acts only on the wet band, with separate bass, mid, bite and air regions', () => {
  const flat = { ...clean, audioTowLow: 20000 }
  for (const [name, hz] of [['Bass', 44], ['Mid', 800], ['Bite', 3200], ['Air', 15500]]) {
    const key = 'audioTow1' + name
    const x = tone(hz, 8192, .03)
    const level = dB => rms(render({ ...flat, [key]: dB }, x)[0].subarray(4096))
    const unit = level(0)
    assert.ok(level(9) > unit * 2.2, name)
    assert.ok(level(-9) < unit * .55, name)
    assert.deepEqual(render({ ...flat, [key]: 12, audioTow1Mix: 0 }, x), render(flat, x))
    assert.deepEqual(render({ ...clean, [key]: 12, audioTow1Mute: 1 }, x), render({ ...clean, audioTow1Mute: 1 }, x))
  }
})

test('UNDERTOW does not replay stale tone filter history after a flat passage', () => {
  const flat = { ...clean, audioTowLow: 20000 }
  const bright = { ...flat, audioTow1Bass: 10, audioTow1Mid: 6, audioTow1Bite: -8, audioTow1Air: 3 }
  const unit = m.makeUndertow(48000, bright)
  unit.update(flat)
  runAudio(unit, tone(367, 6000))
  const silent = new Float32Array(12000)
  runAudio(unit, silent)
  unit.update(bright)
  assert.ok(peak(runAudio(unit, silent)[0]) < 1e-7)
})

test('UNDERTOW listens across bands before mute and uses transient drive only on the destination', () => {
  const s = { ...clean, audioTowLow: 400, audioTowMid: 20000, audioTowHigh: 20000,
    audioTow1Mute: 1, audioTow2Type: 1, audioTow2Gain: 5 }
  const x = tone(4200, 16384, .04)
  const kick = tone(75, 3072, .4)
  for (let i = 0; i < kick.length; i++) x[i + 4096] += kick[i]
  const dry = render(s, x)[0]
  const pushed = { ...s, audioTow2Strike: 18 }
  const attack = render(pushed, x)[0]
  const cut = render({ ...s, audioTow2Strike: -18 }, x)[0]
  const hit = a => rms(a.subarray(4250, 4800))
  assert.ok(hit(attack) > hit(dry) * 1.7)
  assert.ok(hit(cut) < hit(dry) * .75)
  assert.deepEqual(render({ ...pushed, audioTow2Detector: 3 }, x)[0], dry)
  assert.deepEqual(render({ ...s, audioTow2Detector: 1 }, x)[0], dry)
  assert.deepEqual(render({ ...pushed, audioTow2Type: 0 }, x)[0], render({ ...s, audioTow2Type: 0 }, x)[0])
  assert.deepEqual(render(pushed, x, x, 71)[0], attack)
  const unit = m.makeUndertow(48000, pushed)
  runAudio(unit, x.subarray(0, 5100))
  assert.ok(unit.meter[11] > .4)
  assert.equal(unit.meter[10], 0)
  unit.update({ ...pushed, audioTowBypass: 1 })
  runAudio(unit, x)
  assert.ok(unit.meter.every(x => x === 0))
})

test('UNDERTOW new programs, neutral settings and old frames agree at all supported rates', () => {
  const old = Object.fromEntries(Object.entries(base).filter(([k]) => !m.towToneFields.has(k)))
  const x = tone(514, 4081)
  for (const rate of [44100, 48000, 96000]) {
    const run = s => runAudio(m.makeUndertow(rate, s), x, undefined, 91)
    assert.deepEqual(run(old), run(base))
    for (const name of ['Solid floor', 'Strike', 'Side light']) {
      const preset = { ...base, ...m.undertowPresets[name] }
      const result = run(preset)
      assert.ok(peak(result[0]) > .001)
      assert.ok(peak(result[0]) <= .981)
    }
  }
})
