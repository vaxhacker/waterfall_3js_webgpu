import assert from 'node:assert/strict'
import { test } from 'node:test'
import { db, defaults, modules, rate, rms, step, tone } from './music-dsp.mjs'

const { mill, reed, tide, otters, chop, fft, mist, cavern, opal, spray, rice, mangrove } = await modules({
  mill: 'constellation/millwheel', reed: 'constellation/bentreed', mangrove: 'constellation/mangrove',
  tide: 'constellation/undertide', otters: 'constellation/fourotters', chop: 'constellation/chopmarina',
  fft: '@waterfallsim/sdk/audio/fourier', mist: 'constellation/highmist', cavern: 'constellation/cavern',
  opal: 'constellation/opalfall', spray: 'constellation/sprayglass', rice: 'constellation/wildrice',
})

// Read the channel policy and gains from the Web Audio graph assembled by the device.
function graph() {
  const param = () => ({ value: 1, setValueAtTime(v) { this.value = v } })
  function node() {
    return {
      gain: param(), Q: param(), frequency: param(), channelCount: 2, to: [],
      connect(next) { this.next = next; this.to.push(next); return next },
    }
  }
  // A shaper has no gain of its own.
  const shaper = () => ({ ...node(), gain: undefined })
  return { createGain: node, createScriptProcessor: node, createBiquadFilter: node, createWaveShaper: shaper, currentTime: 0, sampleRate: rate }
}

for (const model of [mill, reed]) {
  const d = model.device
  test(d.id + ' preserves two channels and the straight shaper has unity gain', t => {
    function inspect(values) {
      const output = {}
      const effect = d.create(graph(), output)
      const p = { ...defaults(d), ...model.nullCurve?.(), ...values }
      effect.update(p, 440, 120)
      // The input feeds a mono and a stereo way. One of them is open.
      const [way] = effect.input.to.filter(node => node.gain.value)
      // The last gain on the way out is the output level.
      let gain
      for (let n = way; n !== output; n = n.next) gain = n.gain?.value ?? gain
      return { channels: way.channelCount, gain }
    }
    const mono = inspect({ stereo: 0 })
    const stereo = inspect({})
    t.diagnostic(`${d.id} channels ${mono.channels} ${stereo.channels}, gain dB ${db(mono.gain)} ${db(stereo.gain)}`)
    assert.equal(mono.channels, 1)
    assert.equal(stereo.channels, 2)
    if (model === reed) {
      assert.equal(mono.gain, 1)
      assert.equal(stereo.gain, 1)
      assert.equal(inspect({ output: 0.48 }).gain, 0.48)
    }
  })
}

test('Undertide Reed holds its level at the 64-cycle tape join', t => {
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
  // The tape sounds at 220 Hz. Measure 2 ms at the join and one cycle to either side.
  const cycle = rate / 220
  const [before, join, after] = [63, 64, 65].map(n => {
    const at = Math.round(n * cycle)
    return rms(ctx.out, at - 48, at + 48)
  })
  t.diagnostic(`Undertide RMS ${before} ${join} ${after}`)
  for (const level of [before, after]) assert.ok(Math.abs(join / level - 1) < 0.1)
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
  // All three readers. The tone alone moves 0.02 a sample at this speed.
  const steps = [0, 1, 2].map(bend => jump({ bend }))
  t.diagnostic(`Four Otters max step ${steps}`)
  for (const max of steps) assert.ok(max < 0.05)
})

test('Millwheel Meltdown puts its steps inside a swung sixteenth once', () => {
  // 25% swing at 120 BPM. The host already gives every pulse its own length.
  const lengths = [0.15625, 0.09375]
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
  assert.equal(Math.max(...times), lengths[0] + lengths[1] / 2)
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

test('a switch or a program does not crack in the middle of a chord', async t => {
  const engines = {
    highmist() {
      const room = mist.mistKernel(rate)
      return { set: p => room.update(mist.roomPlan(p, rate)), play: room.process }
    },
    cavern() {
      const field = cavern.cavernKernel(rate)
      return { set: p => field.receive({ plan: cavern.circuit(p, rate), clear: false, tap: false }), play: field.process }
    },
    opalfall() {
      const falls = opal.opalKernel(rate, fft.fourier, opal.opalBoard())
      return { set: p => falls.configure(p, 110, 120), play: falls.process }
    },
    sprayglass() {
      const glass = spray.sprayKernel(rate, spray.sprayTools())
      return { set: p => glass.configure(p, 120), play: glass.render }
    },
    wildrice() {
      const pot = rice.riceKernel(rate)
      let plan
      return { set: p => { plan = rice.ricePlan(p) }, play: (l, r, left, right) => pot.process(plan, l, left, right) }
    },
  }
  const program = (model, name) => ({ ...defaults(model.device), ...model.device.presets.find(p => p.name === name).patch })
  const cases = [
    [mist, 'high pass off', { hp: 0 }], [mist, 'low pass off', { lp: 0 }],
    [cavern, 'microphone', { capsule: 2 }], [cavern, 'surface', { surface: 1 }],
    [opal, 'width', { width: -100 }], [opal, 'scatter', { pan: 2 }], [opal, 'taps', { notes: 0 }],
    [spray, 'echo time', { echo: 400 }], [spray, 'Stiletto', program(spray, 'Stiletto')],
    [rice, 'offset', { offset: 1 }], [rice, 'mod amount', { amount: 120 }],
  ]
  // Two seconds to fill the echoes, then a change and back again, ten in all, at
  // different places of the waves. Blocks are 128 frames, 2.7 ms.
  const block = 128, changes = Array.from({ length: 10 }, (_, k) => 750 + 79 * k)
  const src = new Float32Array(block * 1640)
  for (let i = 0; i < src.length; i++)
    for (const hz of [220, 277.2, 329.6]) src[i] += .14 * Math.sin(2 * Math.PI * hz * i / rate)
  for (const [model, name, edit] of cases) {
    const { set, play } = engines[model.device.id]()
    const first = defaults(model.device), out = [new Float32Array(src.length), new Float32Array(src.length)]
    set(first)
    for (let i = 0; i < src.length / block; i++) {
      if (changes.includes(i)) set(changes.indexOf(i) % 2 ? first : { ...first, ...edit })
      const [from, to] = [i * block, (i + 1) * block]
      const dry = src.subarray(from, to)
      play(dry, dry, ...out.map(side => side.subarray(from, to)), from / rate)
    }
    // The largest jump from one sample to the next, in the 25 ms after a change and elsewhere.
    let crack = 0, usual = 0
    for (const side of out) for (let i = 700 * block; i < side.length; i++) {
      const jump = Math.abs(side[i] - side[i - 1])
      const since = Math.min(...changes.map(at => i - at * block).filter(n => n >= 0))
      if (since < 1200) crack = Math.max(crack, jump)
      else usual = Math.max(usual, jump)
    }
    const text = model.device.id + ' ' + name + ': ' + crack.toFixed(3) + ' against ' + usual.toFixed(3)
    t.diagnostic(text)
    assert.ok(crack < 1.5 * usual, text)
    // What an echo took in at the change comes out of it later. A deep Mod amount
    // races through its recording, which is loud at any time.
    if (name !== 'mod amount') assert.ok(usual < .15, text)
  }
})

test('Window in Wild Rice fades only when a grain that sounds has to jump', () => {
  // Scan at 1× and no pitch spread hold every grain at 9 ms in the recording, half of what
  // is there when the first one starts.
  const still = { ...defaults(rice.device), engine: 0, scan: 256, scatter: 0, mess: 0, size: 80, fade: 20 }
  const block = 128, blocks = 375, turn = 300 // the last turn, in blocks
  const src = tone(220, block * blocks, .4)
  function play(windowAt) {
    const pot = rice.riceKernel(rate)
    const out = new Float32Array(src.length), other = new Float32Array(src.length)
    for (let i = 0; i < blocks; i++) {
      const [from, to] = [i * block, (i + 1) * block]
      pot.process(rice.ricePlan({ ...still, window: windowAt(i) }), src.subarray(from, to), out.subarray(from, to), other.subarray(from, to))
    }
    return out
  }
  const steady = play(() => 384)
  // 768 ms down to 400 ms and back, a little on each tick, as an LFO does.
  const moved = play(i => Math.round(292 + 92 * Math.cos(i / 20)))
  assert.ok(rms(steady) > .01, 'the grains sound')
  assert.deepEqual(moved, steady)
  // 8 ms is shorter than where the grains are. They have to jump, and the fade hides it.
  const cut = play(i => i < turn ? 384 : 4)
  const at = turn * block
  // The largest jump from one sample to the next in the 25 ms before and after
  const largest = from => {
    let most = 0
    for (let i = from; i < from + 1200; i++) most = Math.max(most, Math.abs(cut[i] - cut[i - 1]))
    return most
  }
  assert.ok(largest(at) < 1.5 * largest(at - 1200))
})

test('Mangrove keeps the pitch gate selective across history wraps at each output rate', () => {
  for (const hz of [32000, 44100, 48000, 88200, 96000]) {
    const x = new Float32Array(128), a = x.slice(), b = x.slice()
    for (const key of [9, 0]) {
      const k = mangrove.estuary(hz)
      const p = { ...defaults(mangrove.device), limit: 16, memory: 100 }
      for (let i = 0; i < 4; i++) {
        p['notes' + i] = 1 << key
        p['seeds' + i] = 4
        p['left' + i] = 100
        p['right' + i] = p['bass' + i] = p['lag' + i] = 0
      }
      k.receive(mangrove.canopy(p, 0, 0, 1))
      let peak = 0
      for (let n = 0; n < hz; n += x.length) {
        for (let i = 0; i < x.length; i++) x[i] = .2 * Math.sin(2 * Math.PI * 440 * (n + i) / hz)
        k.process(x, x, a, b, n / hz)
        if (n > hz / 2) for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(a[i]), Math.abs(b[i]))
      }
      if (key === 9) assert.ok(peak > .01, hz + ' should pass A')
      else assert.equal(peak, 0, hz + ' should reject A')
    }
  }
})
