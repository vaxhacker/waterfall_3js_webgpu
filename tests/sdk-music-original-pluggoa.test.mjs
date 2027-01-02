import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'
import { MusicDocuments, MusicProject, MusicTransport, fresh, sdkAlias } from './midi/workstation.mjs'

const ids = ['fourotters', 'foreverfalls', 'floodbell', 'eddyfield', 'wildrice']
const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('examples/mixer'),
    contents: ids
      .map(id => 'export * as ' + id + " from '@waterfallmusic/sdk/constellation/" + id + "'")
      .concat(
        "export { readRack, routed } from '@waterfallmusic/sdk/constellation/bank'",
        "export { deviceProgram, readDevicePatch } from '@waterfallmusic/sdk/constellation/parameters'",
      )
      .join('\n'),
  },
  alias: sdkAlias,
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  footer: { js: '//# sourceURL=music-original-pluggoa.js' },
})
const {
  fourotters,
  foreverfalls,
  floodbell,
  eddyfield,
  wildrice,
  readRack,
  routed,
  deviceProgram,
  readDevicePatch,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const rate = 48000
const frames = 2 * rate
const tone = (size = frames, hz = 440, sr = rate) =>
  Float32Array.from({ length: size }, (_, i) => 0.5 * Math.sin((2 * Math.PI * hz * i) / sr))

// Tells whether samples or modulation are exactly the recorded ones.
function hash(...buffers) {
  const digest = createHash('sha256')
  for (const buffer of buffers) digest.update(buffer)
  return digest.digest('hex')
}

function checkSignal(buffer) {
  let step = 0,
    peak = 0,
    previous = 0
  for (const value of buffer) {
    step = Math.max(step, Math.abs(value - previous))
    peak = Math.max(peak, Math.abs(value))
    previous = value
  }
  assert.ok(peak > 0 && peak <= 1, 'finite signal in range, peak ' + peak)
  return step
}

// An SDK patch, a complete song, and a snapshot for export all pass through the
// same reader. Save and reopen the other choices as well as the starting ones.
function recall(t, spec, choices, start, edits = {}) {
  const { id } = spec
  const slot = fresh(id)
  for (const [key, value] of Object.entries(start)) {
    assert.equal(slot.patch[key], value)
    spec.presets.forEach(({ patch }, i) => {
      assert.ok(Object.hasOwn(patch, key), key)
      assert.equal(deviceProgram(spec, i)[key], patch[key])
    })
  }
  const expected = { ...slot.patch, ...edits, ...choices }
  const rack = { [id]: { ...slot, patch: expected } }
  assert.deepEqual(readDevicePatch(spec, expected), expected)
  assert.deepEqual(readRack(rack)[id].patch, expected)
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  t.after(() => {
    transport.close()
    project.close()
  })
  const docs = new MusicDocuments(project, transport)
  const file = JSON.stringify({ ...JSON.parse(docs.save()), constellation: rack })
  docs.inspect(file)
  docs.load(file)
  assert.deepEqual(project.constellation[id].patch, expected)
  const saved = docs.save()
  project.setConstellation({ [id]: slot })
  const started = docs.save()
  docs.load(saved)
  assert.deepEqual(project.constellation[id].patch, expected)
  docs.load(started)
  assert.deepEqual(project.constellation[id].patch, slot.patch)
  project.constellation = rack
  assert.deepEqual(project.constellation[id].patch, expected)
  return project.constellation[id].patch
}

function otters(patch, input, sr = rate) {
  const engine = fourotters.otterEngine(sr)
  engine.set(fourotters.flight(patch))
  const left = new Float32Array(input.length),
    right = left.slice()
  engine.process(input, left, right)
  return [left, right]
}

test('Otter Space reads each grain in one pass and closes every fade at its end', t => {
  const bent = recall(t, fourotters.device, { bend: 0 }, { bend: 1 })
  const sr = 44100
  const input = tone(85536, 440, sr)
  const solo = {
    ...bent,
    grain: 3056,
    fade: 0.27,
    dropout: 0,
    repeat: 0,
    trim: 0,
    spread: 0,
    depth0: 0,
    from0: 0,
    level0: 0.25,
    level1: 0,
    level2: 0,
    level3: 0,
  }
  for (const speed0 of [0.5, 1, 2, 3.3]) {
    const clean = ((2 * Math.PI * 440 * speed0) / sr) * 0.5 * 0.25 * Math.SQRT1_2
    for (const bend of [0, 1]) {
      const [left] = otters({ ...solo, bend, speed0 }, input, sr)
      const ratio = checkSignal(left) / clean
      assert.ok(ratio > 0.98 && ratio < 1.02, 'step ratio ' + ratio)
      // Each grain begins in silence, 1528 output samples after the one before.
      if (speed0 === 2) {
        for (let i = solo.grain; i < left.length; i += 1528) assert.ok(left[i] === 0)
      }
    }
  }
  // A muted sender still bends the head. Only audio FM follows input level.
  const patch = { ...solo, from0: 2, depth0: 0.5, speed1: 1, bend: 1 }
  const soft = input.map(x => x / 8)
  const [phase] = otters(patch, input, sr)
  assert.deepEqual(
    otters(patch, soft, sr)[0],
    phase.map(x => x / 8),
  )
  assert.notDeepEqual(otters({ ...patch, bend: 0 }, input, sr)[0], phase)
  const tail = new Float32Array(frames)
  tail.set(input)
  for (const side of otters({ ...solo, bend: 1 }, tail)) assert.ok(side.at(-1) === 0)
})

// Measure a specific partial with a Hann window to reject its neighbours.
function partial(buffer, hz, start = 0, length = buffer.length - start) {
  let cosine = 0,
    sine = 0
  for (let i = 0; i < length; i++) {
    const angle = (2 * Math.PI * hz * i) / rate
    const sample = buffer[start + i] * (1 - Math.cos((2 * Math.PI * i) / length))
    cosine += sample * Math.cos(angle)
    sine += sample * Math.sin(angle)
  }
  return (2 * Math.hypot(cosine, sine)) / length
}

test('Falls Forever holds ten Gaussian-weighted tones and sweeps in semitones per second', t => {
  const { device, liftKernel } = foreverfalls
  const fine = { toneInterval: 12, toneDropoff: 32 }
  const pair = recall(t, device, { voices: 0, ...fine }, { voices: 1, ...fine }, { gain: 0.8 })
  for (const key of Object.keys(fine)) assert.equal(device.dials.find(d => d.key === key).step, 0.1)
  const sender = fresh('eddyfield')
  sender.on = true
  sender.level = 100
  sender.destinations = ['interval', 'dropoff', ...Object.keys(fine)].map(key => 'foreverfalls/' + key)
  for (let i = 0; i < 4; i++) sender.patch['low' + i] = sender.patch['high' + i] = 7.46 / 127
  const receiver = { ...fresh(device.id), patch: pair, on: true }
  const routedPatch = routed({ eddyfield: sender, foreverfalls: receiver }, 0).foreverfalls
  assert.deepEqual(foreverfalls.liftShape(routedPatch), { interval: 7, dropoff: 7 })
  assert.deepEqual(foreverfalls.liftShape({ ...routedPatch, voices: 1 }), { interval: 7.5, dropoff: 7.5 })
  const out = new Float32Array(frames)
  const play = patch => {
    const lift = liftKernel(rate)
    lift.update({ root: 110, ...patch, ...foreverfalls.liftShape(patch) })
    lift.process(out)
    return lift
  }
  play(pair)
  assert.equal(hash(out), 'bdccbeaf3fed70d0c3d41d40216939071dd0752338ebdc045a7c1791ea70edf4')
  const patch = { ...fresh(device.id).patch, pitch: 72, rate: 0, toneInterval: 7.2 }
  for (const dropoff of [0, 9.1]) {
    play({ ...patch, toneDropoff: dropoff, gain: 0.1 })
    const gain = 0.1 * 0.4 * 10 ** (-1.5 / 20)
    let audible = 0
    for (let k = 0; k < 10; k++) {
      const note = 72 + (k - 4.5) * 7.2
      const level = partial(out, 440 * 2 ** ((note - 69) / 12), rate) / gain
      assert.ok(Math.abs(level - Math.exp(-dropoff * ((k - 4.5) / 5) ** 2)) < 0.001, String(note))
      if (level > 0.01) audible++
    }
    assert.equal(audible, dropoff ? 8 : 10)
  }
  // Cross several wraps in both directions, including the flat window.
  for (const speed of [-6, 6]) {
    const motion = { ...patch, root: 110, pitch: 45, toneInterval: 4, rate: speed, toneDropoff: 0, gain: 0.1 }
    const lift = play(motion)
    const sweep = (lift.position() - 0.25) * 40
    assert.ok(Math.abs(sweep - speed * 2 - (speed < 0 ? 40 : 0)) < 1e-7)
    const clean = ((2 * Math.PI * (110 * 2 ** (20 / 12))) / rate) * 0.4
    assert.ok(checkSignal(out) <= clean)
    lift.update({ ...motion, ...foreverfalls.liftShape(motion), gain: 0 })
    lift.process(out)
    assert.ok(out.at(-1) === 0)
  }
})

// Record the native Web Audio ramps and oscillator lifetimes. No browser
// required, and the probe exercises the actual scheduling and retune code.
function strike(patch, pattern = true) {
  const ramps = [],
    oscillators = []
  const param = () => {
    const events = []
    return {
      events,
      setValueAtTime: (v, t) => events.push(['set', v, t]),
      linearRampToValueAtTime: (v, t) => events.push(['linear', v, t]),
      exponentialRampToValueAtTime: (v, t) => events.push(['exp', v, t]),
      setTargetAtTime: (v, t) => events.push(['target', v, t]),
      cancelScheduledValues(t) {
        while (events.length && events.at(-1)[2] >= t) events.pop()
      },
    }
  }
  const node = (kind = 'gain') => ({
    kind,
    links: [],
    connect(to, source = 0, channel = 0) {
      this.links.push({ to, source, channel })
      return to
    },
    disconnect() {
      this.links.length = 0
    },
  })
  const ctx = {
    sampleRate: rate,
    currentTime: 0,
    createChannelMerger: () => node('merger'),
    createWaveShaper: () => node('shape'),
    createGain() {
      const gain = param()
      ramps.push(gain.events)
      return { ...node(), gain }
    },
    createOscillator() {
      const osc = {
        ...node(),
        frequency: param(),
        start(t) {
          this.startAt = t
        },
        stop(t) {
          this.stopAt = t
        },
      }
      oscillators.push(osc)
      return osc
    },
  }
  const destination = node('out')
  const unit = floodbell.device.create(ctx, destination)
  unit.update(patch, 110, 120)
  if (pattern) unit.pulse(patch, { step: 0, time: 0, seconds: 0.125, root: 110 })
  return { ctx, oscillators, ramps: ramps.filter(events => events.length), unit, destination }
}

test('Ding Dong Dam retunes a ringing bell after withdrawing the next strike', () => {
  const p = { ...fresh('floodbell').patch, harmonic: 5, transpose: 12, spread: 0, decay: 4000 }
  const { ctx, unit, oscillators } = strike(p, false)
  const play = (i, time) => unit.trigger(p, { time, root: 110, step: 0, seconds: 0.125 }, 45 + i, 127)
  for (let i = 0; i < 8; i++) play(i, 0.025 + i * 0.005)
  ctx.currentTime = 0.08
  play(8, 0.15)
  unit.recall(0.081)
  ctx.currentTime = 0.1
  unit.update({ ...p, spread: 50 }, 110, 120)
  // At half spread the left carrier climbs from 220 to 220 × (1 + 5/4) Hz.
  assert.ok(oscillators[0].stopAt > 4)
  assert.deepEqual(oscillators[0].frequency.events.at(-1), ['target', 495, 0.1])
  assert.deepEqual(oscillators[32].frequency.events, [])
  unit.close()
})

test('Ding Dong Dam keeps Spread live until a queued strike takes over', () => {
  const p = { ...fresh('floodbell').patch, harmonic: 5, transpose: 12, spread: 0, decay: 4000 }
  const { ctx, unit, oscillators } = strike(p, false)
  for (let i = 0; i <= 8; i++)
    unit.trigger(p, { time: i < 8 ? 0 : 0.15, step: 0, seconds: 0.125, root: 110 }, 45 + i, 127)
  ctx.currentTime = 0.08
  unit.update({ ...p, spread: 50 }, 110, 120)
  unit.recall(0.09)
  assert.deepEqual(oscillators[0].frequency.events.at(-1), ['target', 495, 0.08])
  unit.close()
})

test('Ding Dong Dam rings two FM pairs a side in five bells, and one full-decay pair in the others', t => {
  const { device, bellVoices } = floodbell
  const double = recall(t, device, {}, { harmonic: 5 }, { spread: 18, harmonic: 2 })
  assert.equal(
    hash(JSON.stringify(bellVoices(double, 110, rate))),
    'd7976f6854b3bf71c74e2ac31f2f8c0778c7ab04cbfb85fe3a11b09080960dbf',
  )
  const pairs = strike(double)
  assert.equal(pairs.oscillators.length, 8)
  assert.deepEqual(pairs.ramps[0], [
    ['set', 0, 0],
    ['linear', 0.106, 0.005],
    ['exp', 0.106 * 0.001, 3.155 - 0.004],
    ['linear', 0, 3.155],
  ])
  assert.deepEqual(pairs.ramps[1], [
    ['set', 1, 0.005],
    ['exp', 0.23, 0.685],
  ])
  const freshBell = { ...fresh(device.id).patch, spread: 100, transpose: 0, decay: 3000 }
  const ratios = [3.14, 2.22222, 6.666667, 1.44, 1.732]
  for (const [i, ratio] of ratios.entries()) {
    const p = { ...freshBell, harmonic: 5 + i }
    const voices = bellVoices(p, 110, rate)
    assert.equal(voices.length, 2)
    assert.deepEqual(
      voices.map(v => v.carrier),
      [660, 110],
    )
    for (const v of voices) {
      assert.equal(v.modulator, 110 * ratio)
      assert.equal(v.deviation, v.modulator)
      assert.equal(v.weight, 1)
    }
    assert.deepEqual(bellVoices({ ...p, wheel: 0 }, 110, rate), voices)
  }
  const wide = bellVoices({ ...freshBell, spread: 6400 / 127 }, 110, rate)
  assert.ok(Math.abs(12 * Math.log2(wide[0].carrier / wide[1].carrier) - 14.2) < 0.05)
  const modern = strike(freshBell)
  assert.equal(modern.oscillators.length, 4)
  for (const osc of modern.oscillators) assert.deepEqual([osc.startAt, osc.stopAt], [0, 3.005])
  assert.equal(modern.ramps.length, 3)
  for (const [i, events] of modern.ramps.entries()) {
    assert.deepEqual(events, [
      ['set', 0, 0],
      ['linear', i ? 1 : 0.106, 0.005],
      ['linear', 0, 3.005],
    ])
  }
  // Trace both branches to the actual destination, including the FM
  // AudioParam and the input number on the stereo merger.
  const link = n => {
    assert.equal(n.links.length, 1)
    assert.equal(n.links[0].source, 0)
    return n.links[0].to
  }
  const paths = [0, 1].map(ch => {
    const [carrier, modulator] = modern.oscillators.slice(ch * 2)
    const depth = link(modulator),
      brightness = link(depth)
    assert.equal(link(brightness), carrier.frequency)
    assert.equal(depth.gain.value, modulator.frequency.value)
    assert.equal(brightness.gain.events, modern.ramps[1 + ch])
    const mix = link(carrier),
      merger = link(mix)
    assert.equal(mix.gain.value, 1)
    assert.equal(merger.kind, 'merger')
    assert.equal(mix.links[0].channel, ch)
    const amp = link(merger),
      gate = link(amp),
      bus = link(gate)
    assert.equal(amp.gain.events, modern.ramps[0])
    assert.equal(link(bus), modern.destination)
    return { merger, fc: carrier.frequency.value, fm: modulator.frequency.value }
  })
  assert.equal(paths[0].merger, paths[1].merger)
  // Integrate the two scheduled pairs with their measured ramps. Bound the
  // step by that of a sine at maximum instantaneous frequency plus the attack.
  for (let ch = 0; ch < 2; ch++) {
    const { fc, fm } = paths[ch]
    const [, [, gain, peak], [, , end]] = modern.ramps[0]
    let phase = 0
    const out = Float32Array.from({ length: Math.round(rate * end) + 1 }, (_, i) => {
      const time = i / rate
      const e = Math.min(time / peak, (end - time) / (end - peak))
      const sample = Math.sin(phase) * e * gain
      phase += (2 * Math.PI * (fc + fm * e * Math.sin(2 * Math.PI * time * fm))) / rate
      return sample
    })
    assert.ok(checkSignal(out) <= ((2 * Math.PI * (fc + fm) + 1 / peak) * gain) / rate)
    assert.ok(out.at(-1) === 0)
  }
  pairs.unit.update(freshBell, 110, 120)
  modern.unit.update(double, 110, 120)
  pairs.unit.close()
  modern.unit.close()
})

test('Eddy Spaghetti separates nearby starts under identical forcing, and seeks without a step', t => {
  const { device, chaosStep, currentAt, modulate } = eddyfield
  const stirred = recall(t, device, { engine: 0, force: 31 }, { engine: 1, force: 31 })
  const values = Float32Array.from({ length: 4096 }, (_, i) => modulate(stirred, i / 16, i % 4))
  assert.equal(hash(values), 'e5f4d1a49c63545c46310d877d38d8957d240bc544065a64d91d0810f7d3539c')

  const p = fresh(device.id).patch
  const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]))
  // Perturb only the initial field below the resolution of the seed slider.
  const nearby = { ...p, seed: p.seed + 1e-8 }
  const gap = i => distance(currentAt(p, i), currentAt(nearby, i))
  assert.ok(gap(0) < 1e-6 && gap(0) > 0)
  assert.ok(Array.from({ length: 60 }, (_, i) => gap(600 + i * 10)).some(x => x > 1))
  // Renormalize after each step to estimate exponential growth per time
  // unit, independently of long-term saturation or the seek checkpoints.
  function growth(force) {
    const epsilon = 1e-7
    let a = [1, 0.5, 2, 0.3, 0.7]
    for (let i = 0; i < 5000; i++) a = chaosStep(a, force)
    let b = [...a],
      sum = 0
    b[0] += epsilon
    for (let i = 0; i < 40000; i++) {
      a = chaosStep(a, force)
      b = chaosStep(b, force)
      const d = distance(a, b)
      sum += Math.log(d / epsilon)
      b = a.map((v, j) => v + ((b[j] - v) * epsilon) / d)
    }
    return sum / (40000 * 0.02)
  }
  assert.ok(Math.abs(growth(p.force) - 0.545) < 0.12)
  assert.ok(growth(20) < 0)
  for (const force of [28.7, 31, 33.4]) {
    const q = { ...p, force }
    for (const time of [1530, 1536, 18, 24, 1e9, 0]) {
      assert.ok(distance(currentAt(q, time - 1e-6), currentAt(q, time + 1e-6)) < 0.0001)
      assert.deepEqual(currentAt(q, time), currentAt({ ...q }, time))
      for (const index of eddyfield.outlets) {
        const v = modulate(q, time, index)
        assert.ok(v >= 0 && v <= 1)
      }
    }
  }
})

function rice(patch, input, engine = wildrice.riceKernel(rate)) {
  const left = new Float32Array(input.length),
    right = left.slice()
  engine.process(wildrice.ricePlan(patch), input, left, right)
  return [left, right]
}

function correlation(left, right) {
  let xy = 0,
    xx = 0,
    yy = 0
  for (let i = 0; i < left.length; i++) {
    xy += left[i] * right[i]
    xx += left[i] ** 2
    yy += right[i] ** 2
  }
  return xy / Math.sqrt(xx * yy)
}

test('Wild Rice Cooker switches from 18 grains/s to eight alternating sliding delays', t => {
  const { device, ricePlan, riceKernel } = wildrice
  const start = { engine: 1, spacing: 447, delayWindow: 172, delayPitch: 4, jitter: 118 / 128, waveRate: 72 }
  const manual = recall(t, device, { ...start, engine: 0 }, start, {
    size: 174,
    fade: 68,
    low: 20,
    high: 112,
    amount: 220,
    stereo: 394,
    wet: 0.9,
    offset: 1,
  })
  const x = tone()
  assert.equal(hash(...rice(manual, x)), '07a66edd4e7b59444042b0fd5e591d6b797f6e0426e73c3bedc22720c260dd11')
  assert.equal(ricePlan(manual).grainsPerSecond, 18)
  const patch = fresh(device.id).patch
  const plan = ricePlan(patch)
  assert.equal(plan.sizeMs, 370)
  assert.equal(plan.windowMs, 345)
  assert.equal(plan.grainsPerSecond.toFixed(2), '2.24')
  assert.equal(plan.pitch, 4)
  assert.equal(plan.cycles, (72 / 111) ** 3 + 0.01)
  assert.equal(plan.waveDepth, -((42 / 147) ** 3 + 0.01))
  const pitch = device.dials.find(d => d.key === 'delayPitch')
  assert.deepEqual([pitch.min, pitch.max, pitch.step], [-4, 4, 1 / 64])
  assert.equal(pitch.min + 320 * pitch.step, 1)
  const plain = {
    ...patch,
    spacing: 120,
    size: 80,
    fade: 20,
    delayWindow: 500,
    mess: 0,
    jitter: 0,
    delayPitch: 0.6875,
    stereo: 0,
    wet: 1,
  }
  assert.ok(Math.abs(correlation(...rice(plain, x))) < 0.001)
  assert.ok(Math.abs(correlation(...rice({ ...plain, stereo: 512 }, x)) + 0.88) < 0.06)
  // Eighth tap starts 875 ms back. Both ramps stay within the recorded
  // two seconds throughout the plateau, even at the two pitch limits.
  for (const delayPitch of [-4, 1, 4]) {
    const sides = rice({ ...plain, spacing: 160, delayPitch }, x)
    for (const side of sides) {
      const clean = ((2 * Math.PI * 440 * Math.abs(delayPitch)) / rate) * 0.5
      assert.ok(checkSignal(side) < clean * 1.06)
    }
    if (delayPitch === 1) {
      for (let i = 0; i < 8; i++) {
        const start = ((160 * i + 21) * rate) / 1000
        assert.ok(partial(sides[i % 2], 440, start, 1800) > 0.4)
        assert.ok(partial(sides[1 - (i % 2)], 440, start, 1800) < 0.001)
      }
    }
    const middle = ((160 * 7 + 21) * rate) / 1000
    assert.ok(partial(sides[1], 440 * Math.abs(delayPitch), middle, 1800) > 0.4)
  }
  const k = riceKernel(rate)
  const input = tone(frames, 311)
  rice(plain, input, k)
  const silence = new Float32Array(frames)
  const frozen = { ...plain, freeze: 1 }
  for (const side of rice(frozen, silence, k)) checkSignal(side)
  rice(plain, silence, k)
  for (const side of rice(plain, silence, k)) assert.ok(Math.abs(side.at(-1)) < 1e-8)
})

// Worklets are serialized functions. Evaluate them in isolation and change
// modes on a block boundary while audio is in flight.
test('live worklet blocks match offline samples and smooth a change of reader', () => {
  const input = tone(16384)
  const falls = { ...fresh('foreverfalls').patch, root: 110, interval: 4, dropoff: 12 }
  const otter = fresh('fourotters').patch
  const cooker = { ...fresh('wildrice').patch, spacing: 60, delayPitch: 0.8, mess: 0, fade: 10 }
  const lift = foreverfalls.liftKernel(rate)
  const otters = fourotters.otterEngine(rate)
  const rice = wildrice.riceKernel(rate)
  for (const [source, plan, previous, channels, render] of [
    [
      fourotters.otterSource(),
      fourotters.flight(otter),
      fourotters.flight({ ...otter, grain: 1500, bend: 0, speed0: 1.25 }),
      2,
      (p, out) => {
        otters.set(p)
        otters.process(input, ...out)
      },
    ],
    [
      foreverfalls.liftSource(),
      falls,
      { ...falls, voices: 0, pitch: 52, interval: 7, rate: -4 },
      1,
      (p, out) => {
        lift.update(p)
        lift.process(out[0])
      },
    ],
    [
      wildrice.riceSource(),
      wildrice.ricePlan(cooker),
      wildrice.ricePlan({ ...cooker, engine: 0, size: 110, pitch: -1 }),
      2,
      (p, out) => rice.process(p, input, ...out),
    ],
  ]) {
    let Processor
    runInNewContext(source, {
      sampleRate: rate,
      currentTime: 0,
      AudioWorkletProcessor: class {
        port = {}
      },
      registerProcessor: (_, type) => {
        Processor = type
      },
    })
    const live = new Processor({ processorOptions: plan })
    let last
    for (const p of [plan, previous, plan]) {
      live.port.onmessage({ data: p })
      const actual = Array.from({ length: channels }, () => new Float32Array(input.length))
      const expected = actual.map(side => side.slice())
      render(p, expected)
      for (let i = 0; i < input.length; i += 128) {
        live.process([[input.subarray(i, i + 128)]], [actual.map(side => side.subarray(i, i + 128))])
      }
      assert.deepEqual(actual, expected)
      if (last)
        actual.forEach((side, ch) => {
          assert.equal(side[0], last[ch].at(-1))
          assert.ok(
            side.subarray(0, 192).some(x => x !== side[0]),
            'transition must move',
          )
        })
      assert.ok(actual.some(side => side.subarray(-512).some(x => Math.abs(x - side.at(-1)) > 0.001)))
      last = actual
    }
    live.port.onmessage({ data: null })
    assert.equal(live.process([], []), false)
  }
})

test('Otter Space resolves stationary and whole-grain reads, including dropout at every wrap', () => {
  const solo = {
    ...fresh('fourotters').patch,
    grain: 4,
    speed0: 4,
    from0: 0,
    spread: 0,
    trim: 0,
    repeat: 0,
    dropout: 0,
    level0: 0.25,
    level1: 0,
    level2: 0,
    level3: 0,
  }
  for (const sr of [44100, 48000, 96000]) {
    const input = tone(8192, 440, sr)
    for (const bend of [1, 2]) {
      const moving = { ...solo, grain: 2048, speed0: 1, bend }
      const engine = fourotters.otterEngine(sr)
      engine.set(fourotters.flight(moving))
      const before = new Float32Array(3048)
      engine.process(input, before, before.slice())
      engine.set(fourotters.flight({ ...moving, speed0: 0 }))
      const after = new Float32Array(2048)
      engine.process(input, after, after.slice())
      assert.ok(Math.abs(before.at(-1) - after[0]) < 0.007)
      assert.ok(after.subarray(Math.ceil(0.005 * sr)).every(x => x === 0))
      for (const speed0 of [4, 8]) {
        const [side] = otters({ ...solo, bend, speed0 }, input, sr)
        assert.ok(checkSignal(side) < 0.007)
        const stopped = fourotters.otterEngine(sr)
        const steady = new Float32Array(512).fill(1)
        stopped.set(fourotters.flight({ ...solo, bend, speed0 }))
        stopped.process(steady, before.subarray(0, 512), new Float32Array(512))
        stopped.set(fourotters.flight({ ...solo, bend, speed0: 0 }))
        stopped.process(steady, after, after.slice())
        assert.ok(before[511] > 0.05)
        assert.ok(Math.abs(before[511] - after[0]) < 0.001)
        assert.ok(after.subarray(Math.ceil(0.005 * sr)).every(x => x === 0))
      }
    }
    // Exactly two turns in each four-sample grain. At 50% dropout,
    // zero, one or both turns may contribute to a single output sample.
    const [signal] = otters({ ...solo, speed0: 8, dropout: 0.5 }, input.fill(1), sr)
    const turns = new Set(signal.slice(4).map(x => Math.round(16 * Math.SQRT2 * x)))
    assert.deepEqual([...turns].sort(), [0, 1, 2])
  }
})

test('Otter input changes use the same complete 4 ms transition as Bend', () => {
  const p = {
    ...fresh('fourotters').patch,
    grain: 2048,
    speed0: 1,
    from0: 0,
    repeat: 0,
    dropout: 0,
    spread: 0,
    level1: 0,
    level2: 0,
    level3: 0,
  }
  function change(edit) {
    const engine = fourotters.otterEngine(rate)
    const first = tone(3072)
    engine.set(fourotters.flight(p))
    engine.process(first, first, first.slice())
    engine.set(fourotters.flight({ ...p, ...edit }))
    const tail = new Float32Array(512)
    engine.process(tone(512), tail, tail.slice())
    assert.ok(Math.abs(first.at(-1)) > 0.02)
    assert.equal(tail[0], first.at(-1))
    assert.ok(tail[95] && tail[192] === 0)
    return tail
  }
  assert.deepEqual(change({ tone: 1 }), change({ bend: 0 }))
})

test('Wild Rice latches delay slope direction across unity until the next grain', () => {
  const p = {
    ...fresh('wildrice').patch,
    delayPitch: 1,
    jitter: 0,
    stereo: 0,
    spacing: 125,
    fade: 10,
    size: 100,
    low: 0,
    high: 0,
    amount: 0,
    offset: 1,
    mess: 1,
    wet: 1,
  }
  for (const [sr, i] of [
    [44100, 91008],
    [48000, 74112],
    [96000, 150912],
  ]) {
    const input = tone(i + 256, 220, sr)
    const output = pitch => {
      const kernel = wildrice.riceKernel(sr)
      const left = new Float32Array(input.length),
        right = left.slice()
      kernel.process(wildrice.ricePlan(p), input.subarray(0, i), left.subarray(0, i), right.subarray(0, i))
      kernel.process(
        wildrice.ricePlan({ ...p, delayPitch: pitch }),
        input.subarray(i),
        left.subarray(i),
        right.subarray(i),
      )
      return left
    }
    const edit = output(1 + 1 / 64)
    assert.ok(Math.abs(edit[i] - edit[i - 1]) <= (Math.PI * 220) / sr)
    assert.deepEqual(edit.subarray(i, i + 128), output(1).subarray(i, i + 128))
  }
})

test('Wild Rice limits Delay duration, crossfade and pitch at the writer', () => {
  const patch = {
    ...fresh('wildrice').patch,
    spacing: 5,
    size: 500,
    fade: 500,
    delayWindow: 0,
    delayPitch: 4,
    jitter: 0,
    mess: 0,
  }
  const plan = wildrice.ricePlan(patch)
  assert.deepEqual([plan.sizeMs, plan.fadeMs, plan.pitch], [40, 20, 1])
  assert.equal(wildrice.ricePlan({ ...patch, jitter: 0.5 }).pitch, 1.5)
  assert.equal(wildrice.ricePlan({ ...patch, delayWindow: 1 }).pitch, 4)
  assert.deepEqual(rice(patch, tone(8192)), rice({ ...patch, size: 40, fade: 20, delayPitch: 1 }, tone(8192)))
})

test('Wild Rice freezes the same 18 ms in every size of block', () => {
  const input = tone(rate)
  // 18 ms at 48 kHz. A page renders blocks of 128 and an export blocks of 512.
  const held = 864
  function run(engine, block, src = input) {
    const k = wildrice.riceKernel(rate)
    const plan = wildrice.ricePlan({ ...fresh('wildrice').patch, engine, freeze: 1 })
    const sides = [new Float32Array(rate), new Float32Array(rate)]
    for (let i = 0; i < rate; i += block)
      k.process(plan, src.subarray(i, i + block), ...sides.map(side => side.subarray(i, i + block)))
    return sides
  }
  for (const engine of [0, 1]) {
    const live = run(engine, 128)
    checkSignal(live[0])
    assert.ok(live[0].some(x => Math.abs(x) > 0.01))
    for (const block of [257, 512]) assert.deepEqual(run(engine, block), live, 'blocks of ' + block)
    assert.deepEqual(run(engine, 128, input.slice().fill(0, held)), live, 'nothing later is heard')
    assert.notDeepEqual(run(engine, 128, input.slice().fill(0, held - 64)), live)
  }
})

test('Falls glides each held voice to the new pitch and level over 50 ms', () => {
  const motion = {
    ...fresh('foreverfalls').patch,
    root: 110,
    pitch: 60,
    rate: 0,
    interval: 1,
    dropoff: 0,
    gain: 0.3,
  }
  for (const sr of [44100, 48000, 96000]) {
    const k = foreverfalls.liftKernel(sr)
    k.update(motion)
    const before = new Float32Array(4096)
    k.process(before)
    const after = new Float32Array(Math.round(0.08 * sr))
    k.update({ ...motion, dropoff: 127 })
    k.process(after)
    assert.ok(Math.abs(before.at(-1) - after[0]) < 0.01)
    assert.ok(after.slice(0, sr * 0.02).some(x => Math.abs(x) > 0.1))
    assert.ok(after.slice(sr * 0.05).every(x => Math.abs(x) < 0.08))
  }
  // With no spread all oscillators agree. Integrate a linear octave glide
  // independently and compare the zero crossings throughout and after it.
  const k = foreverfalls.liftKernel(rate)
  const p = { ...motion, interval: 0, pitch: 45, gain: 0.1 }
  k.update(p)
  k.process(new Float32Array(rate))
  k.update({ ...p, pitch: 57 })
  const out = new Float32Array(4096)
  k.process(out)
  let phase = 0
  for (const [i, value] of out.entries()) {
    const expected = 0.4 * 10 ** (-1.5 / 20) * Math.sin(2 * Math.PI * phase)
    assert.ok(Math.abs(expected - value) < 1e-5)
    phase += (110 * (1 + Math.min(1, (i + 1) / 2400))) / rate
  }
})

test('Falls keeps the ten-voice zero-span pitch inside the sample-rate taper', () => {
  for (const [sr, highest] of [
    [44100, 116],
    [48000, 118],
    [96000, 127],
  ]) {
    const k = foreverfalls.liftKernel(sr)
    const p = { ...fresh('foreverfalls').patch, root: 330, interval: 0, pitch: 127, rate: 0 }
    k.update(p)
    const samples = new Float32Array(sr / 4)
    k.process(samples)
    checkSignal(samples)
    assert.equal(foreverfalls.pitchCeiling(p.root, sr), highest)
    assert.ok(samples.some(x => Math.abs(x) > 0.005))
  }
})

test('Ding Dong Dam remembers the wheel of each ringing bell when Spread moves', () => {
  const p = { ...fresh('floodbell').patch, harmonic: 2, wheel: 0, depth: 100, spread: 0, decay: 4000 }
  const { unit, ctx, oscillators } = strike(p, false)
  for (const wheel of [127, 0])
    unit.trigger(p, { time: 0, root: 110, step: 0, seconds: .125,
      gesture: { cc: { 1: wheel }, controls: [{ at: 1, cc: 1, value: 127 - wheel }] } }, 45, 100)
  const check = (time, spread, wheels) => {
    ctx.currentTime = time
    const patch = { ...p, spread }
    unit.update(patch, 110, 120)
    for (const [i, wheel] of wheels.entries()) {
      const tuned = floodbell.bellControls(patch, { 1: wheel })
      const voice = floodbell.bellVoices(tuned, 110, rate)[1]
      const moves = oscillators[8 * i + 3].frequency.events
      assert.deepEqual(moves.findLast(e => e[2] <= time), ['target', voice.modulator, time])
    }
  }
  check(.5, 1, [127, 0])
  check(1.5, 2, [0, 127])
  unit.close()
})

test('Otter Space preserves a parked stereo grain beyond the end of the input history', () => {
  function resume(park) {
    const length = 44100
    const p = { ...fresh('fourotters').patch, grain: length, repeat: 1, dropout: 0, stereo: 1 }
    const engine = fourotters.otterEngine(96000)
    for (const i of fourotters.pilots) Object.assign(p, { ['depth' + i]: 0, ['speed' + i]: 0 })
    engine.set(fourotters.flight(p))
    const left = new Float32Array(length + park), right = left.slice()
    left.fill(.6, 0, length)
    right.fill(-.2, 0, length)
    engine.process(left, new Float32Array(left.length), new Float32Array(left.length), right)
    for (const i of fourotters.pilots) p['speed' + i] = 1
    engine.set(fourotters.flight(p))
    const a = new Float32Array(length + 512), b = a.slice()
    engine.process(undefined, a, b)
    assert.ok(a.some(x => x !== 0) && b.some(x => x !== 0))
    return [a, b]
  }
  assert.deepEqual(resume(300000), resume(512))
})

test('Otter Space preserves the next dropout decisions after hundreds of wraps per frame', () => {
  function play(dropout) {
    const p = { ...fresh('fourotters').patch, grain: 4, repeat: 0, bend: 1, dropout }
    for (const i of fourotters.pilots) Object.assign(p, {
      ['from' + i]: 15, ['speed' + i]: 10, ['depth' + i]: 10,
    })
    const engine = fourotters.otterEngine(96000)
    const input = tone(320), left = new Float32Array(320), right = left.slice()
    engine.set(fourotters.flight(p))
    engine.process(input, left.subarray(0, 64), right.subarray(0, 64))
    engine.set(fourotters.flight({ ...p, repeat: .42, dropout: .5 }))
    engine.process(input.subarray(64), left.subarray(64), right.subarray(64))
    return [left, right]
  }
  // The smallest nonzero draw exceeds epsilon. Both settings should
  // advance the random stream identically before enabling dropout.
  assert.deepEqual(play(0), play(Number.EPSILON))
})

test('Otter Space keeps each random repeat and dropout inside a high-speed traversal', () => {
  // Reference from the original scalar engine, including silent stretches
  // that change how many random draws a turn consumes.
  const p = { ...fresh('fourotters').patch, grain: 4, repeat: .42, bend: 1, dropout: .5 }
  for (const i of fourotters.pilots) Object.assign(p, {
    ['from' + i]: 15, ['speed' + i]: 10, ['depth' + i]: 10,
  })
  const input = Float32Array.from({ length: 1024 }, (_, i) => i % 83 < 11 ? 0 : ((i * 37) % 71 - 35) / 64)
  assert.equal(hash(...otters(p, input, 96000)), 'c1b34c8a368c1eb1cf4fe8d4742d9eeb329f117f2d25b5b63a4955ece8676421')
})

test('Otter Space preserves stereo and the next random turn as uneven readers meet and separate', () => {
  // Park the fourth pilot at the start. It bends all three readers by
  // a constant, so they cross many boundaries at a non-integer speed.
  const p = { ...fresh('fourotters').patch, grain: 4, stereo: 1, repeat: 0, bend: 1, dropout: 0, speed3: 0, spread: 0 }
  for (const i of [0, 1, 2]) Object.assign(p, { ['from' + i]: 8, ['speed' + i]: 9.97, ['depth' + i]: 10 })
  const engine = fourotters.otterEngine(96000)
  const left = Float32Array.from({ length: 1024 }, (_, i) => i % 83 < 11 ? 0 : ((i * 37) % 71 - 35) / 64)
  const right = Float32Array.from(left, (_, i) => ((i * 13) % 93 - 46) / 64)
  const a = new Float32Array(left.length), b = a.slice()
  for (const [offset, edit] of [
    [0, {}],
    [256, { repeat: .45, dropout: .1 }],
    [512, { speed0: 8.75, dropout: 0 }],
    [768, { repeat: .4, dropout: .6 }],
  ]) {
    engine.set(fourotters.flight(Object.assign(p, edit)))
    const segment = data => data.subarray(offset, offset + 256)
    engine.process(segment(left), segment(a), segment(b), segment(right))
  }
  // Captured on the original engine, which reads every tap separately.
  assert.equal(hash(a, b), '83780e58372a2265b4d455bcb7af933f00456eea44dee05c406dd923fd6cd8ae')
})

test('Otter Space keeps its next random turn after silence on either side', () => {
  // Stagger the silent intervals and change grain size while both sides
  // are quiet. A lost random draw changes the first audible turns.
  const p = { ...fresh('fourotters').patch, grain: 4, stereo: 1, repeat: .42, bend: 1, dropout: .5, speed3: 0 }
  for (const i of [0, 1, 2]) Object.assign(p, { ['from' + i]: 8, ['speed' + i]: 9.97, ['depth' + i]: 10 })
  const engine = fourotters.otterEngine(96000)
  const left = Float32Array.from({ length: 4096 }, (_, i) => i >= 512 && i < 3072 ? 0 : (i % 17 - 8) / 16)
  const right = Float32Array.from(left, (_, i) => i >= 1024 && i < 3584 ? 0 : (i % 19 - 9) / 16)
  const a = new Float32Array(left.length), b = a.slice()
  for (const [offset, edit] of [[0, {}], [1024, { speed0: 10 }], [2048, { grain: 5 }], [3072, { grain: 4 }]]) {
    engine.set(fourotters.flight(Object.assign(p, edit)))
    const segment = data => data.subarray(offset, offset + 1024)
    engine.process(segment(left), segment(a), segment(b), segment(right))
  }
  // Reference from the per-tap path, including the samples after silence.
  assert.equal(hash(a, b), '936ef533e3527d7e8279e1eeeab868ac3c1830da01cad2320677996330c9103b')
})
