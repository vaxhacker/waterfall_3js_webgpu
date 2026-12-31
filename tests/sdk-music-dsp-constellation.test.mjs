import assert from 'node:assert/strict'
import { test } from 'node:test'
import { db, defaults, modules, rate, rms, step, tone } from './music-dsp.mjs'

const { mill, reed, tide, otters, chop } = await modules({
  mill: 'constellation/millwheel', reed: 'constellation/bentreed',
  tide: 'constellation/undertide', otters: 'constellation/fourotters', chop: 'constellation/chopmarina',
})

// Read the channel policy and gains from the Web Audio graph assembled by the device.
function graph() {
  const param = () => ({ value: 1, setValueAtTime(v) { this.value = v } })
  function node() {
    return {
      gain: param(), Q: param(), frequency: param(), channelCount: 2,
      connect(next) { this.next = next; return next },
    }
  }
  return { createGain: node, createScriptProcessor: node, createBiquadFilter: node, createWaveShaper: node, currentTime: 0, sampleRate: rate }
}

for (const model of [mill, reed]) {
  const d = model.device
  test(d.id + ' preserves two channels and the straight shaper has unity gain', t => {
    const output = {}
    const effect = d.create(graph(), output)
    const p = { ...defaults(d), ...model.nullCurve?.() }
    effect.update(p, 440, 120)
    const { input } = effect
    let n = input
    while (n.next !== output) n = n.next
    t.diagnostic(d.id + ' channels ' + input.channelCount + ', gain dB ' + db(n.gain.value))
    assert.equal(input.channelCount, 2)
    if (model === reed) assert.equal(n.gain.value, 1)
  })
}

test('Undertide Reed holds its level at the 64-cycle tape join', t => {
  function level() {
    const ctx = {
      sampleRate: rate,
      createBuffer: (_, length) => {
        const planes = [new Float32Array(length), new Float32Array(length)]
        return { getChannelData: i => planes[i] }
      },
      createBufferSource: () => ({ connect() {}, start() { ctx.out = this.buffer.getChannelData(0) } }),
    }
    const d = tide.device
    d.create(ctx, {}).pulse({ ...defaults(d), lock: 1, low: 0, attacks: 1, echo: 0,
      reel0: 1, cut0: 0, mode0: 0, pitch0: -12 }, { step: 0, time: 0, seconds: 0.4, root: 440 })
    const join = Math.round(64 * rate / 220)
    return rms(ctx.out, join - 48, join + 48)
  }
  const measured = level()
  t.diagnostic(`Undertide RMS ${measured}`)
  assert.ok(measured > 0.1)
})

test('Four Otters smooths the internal wrap even at double speed', t => {
  function jump() {
    const engine = otters.otterEngine(rate)
    engine.set(otters.flight({ ...defaults(otters.device), tone: 0, grain: 2048, speed0: 2,
      depth0: 0, trim: 6, spread: -1, level0: 0.25, level1: 0, level2: 0, level3: 0,
      dropout: 0, repeat: 0, fade: 0.1 }))
    const l = new Float32Array(rate)
    engine.process(tone(217, rate, 0.65), l, new Float32Array(rate))
    return step(l)
  }
  const measured = jump()
  t.diagnostic(`Four Otters max step ${measured}`)
  assert.ok(measured < 0.05)
})

test('Millwheel Meltdown puts its steps inside a swung sixteenth once', () => {
  // 25% swing at 120 BPM. The host already gives every pulse its own length.
  const lengths = [0.15625, 0.09375]
  function boundary() {
    const times = []
    const param = () => {
      const p = { value: 1, setValueAtTime: (_, at) => times.push(at) }
      p.exponentialRampToValueAtTime = p.linearRampToValueAtTime = p.cancelScheduledValues = p.setTargetAtTime = () => {}
      return p
    }
    const node = () => ({ gain: param(), Q: param(), frequency: param(), connect: next => next })
    const ctx = { createGain: node, createBiquadFilter: node, createWaveShaper: node, currentTime: 0, sampleRate: rate }
    const d = mill.device
    const wheel = d.create(ctx, {})
    // Steps of a thirty-second, so each sixteenth has one change in its middle.
    const p = { ...defaults(d), division: mill.divisions.findIndex(([name]) => name === '1/32'), glide: 0 }
    wheel.update(p, 440, 120)
    wheel.pulse(p, { step: 0, time: 0, seconds: lengths[0], root: 440 })
    wheel.pulse(p, { step: 1, time: lengths[0], seconds: lengths[1], root: 440 })
    return Math.max(...times)
  }
  assert.equal(boundary(), lengths[0] + lengths[1] / 2)
})

test('Chop Suey Marina fills a swung sixteenth and keeps longer steps straight', () => {
  // 25% swing at 120 BPM, where a sixteenth lasts 0.125 s.
  const lengths = [0.15625, 0.09375]
  /** The length of the cuts on the first steps, in milliseconds. */
  function cuts(values, given = lengths) {
    const made = []
    const ctx = {
      currentTime: 0,
      createBuffer: (_, length, hz) => ({ length, hz, getChannelData: () => new Float32Array(length) }),
      createBufferSource: () => ({ playbackRate: {}, connect() {}, start(at) { made.push([at, this.buffer.length / this.buffer.hz / this.playbackRate.value]) } }),
    }
    const d = chop.device, player = d.create(ctx, {})
    const p = { ...defaults(d), ...values }
    // The first player at full length on every step, once.
    for (const key of Object.keys(p))
      if (/^player\d/.test(key)) p[key] = 1
      else if (/^gate\d/.test(key)) p[key] = d.dials.find(dial => dial.key === key).max
      else if (/^ratchet\d/.test(key)) p[key] = 1
    player.update(p, 110, 120)
    let time = 0
    for (let step = 0; step < 4; step++) {
      player.pulse(p, { step, time, seconds: given[step % 2], root: 110 })
      time += lengths[step % 2]
    }
    return made.map(([, seconds]) => Math.round(seconds * 1000))
  }
  assert.deepEqual(cuts({ rate: 0 }), [156, 94, 156, 94])
  assert.deepEqual(cuts({ rate: 1 }), [250, 250])
  // A host outside the desk may give every step the straight length.
  assert.deepEqual(cuts({ rate: 0 }, [0.125, 0.125]), [125, 94, 125, 94])
})

test('a straight Bent Reed curve nulls through the two-times oversampler', t => {
  const unit = reed.reedKernel(48000)
  unit.set(reed.table(reed.nullCurve()))
  const x = new Float32Array(2048)
  x[80] = .5
  x[127] = -.25
  const y = x.slice(), silence = new Float32Array(x.length)
  for (let i = 0; i < x.length; i += 128) {
    const block = samples => samples.subarray(i, i + 128)
    unit.process(block(x), undefined, block(y), block(silence))
  }
  const frames = y.findIndex(v => Math.abs(v) > .1) - 80
  const error = Math.max(...y.map((v, i) => Math.abs(v - (x[i - frames] ?? 0))))
  t.diagnostic('Bent Reed ' + frames + ' frames, peak residual ' + error)
  assert.equal(frames, reed.device.latency({}))
  assert.ok(error < 1e-7)
  assert.deepEqual(y, silence, 'mono feeds both ears')
})
