import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `export * from './src/sim/field-mic-design'
      export * from './src/audio/field/pickup'
      export * from './src/audio/field/room-processor'`,
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
})
const api = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const { capsules, fieldMics, micKey, micKeys, stands, fitMic, placement, moveMic, nudgeMic, wrapAim, arrange,
  fieldFrame, rooms, fieldRoomProcessor, fieldRoomSource } = api
const clean = { ...fieldMics.defaults, audioFieldRigEnable: 1, audioFieldRigWet: 0 }

test('Each of eight stands accepts all thirteen profiles and keeps placement when swapped', () => {
  assert.equal(capsules.filter(m => m.group === 'Vintage').length, 4)
  assert.equal(capsules.filter(m => m.group === 'Modern').length, 4)
  assert.equal(capsules.filter(m => m.pattern === 'sphere').length, 1)
  assert.equal(capsules.length - 1, 13)
  assert.equal(capsules[13].pattern, 'dish')
  assert.equal(new Set(micKeys).size, 8 * 12 + 5)
  assert.deepEqual(micKeys.filter(key => key.startsWith('audioFieldRig')), [
    'audioFieldRigEnable', 'audioFieldRigListen', 'audioFieldRigMix', 'audioFieldRigSpace', 'audioFieldRigWet',
  ])
  const s = { ...clean }
  for (const n of stands) {
    Object.assign(s, fitMic(s, n, 5))
    const p = placement(s, n)
    for (let model = 1; model < capsules.length; model++) {
      Object.assign(s, fitMic(s, n, model))
      assert.deepEqual(placement(s, n), p)
      assert.equal(fieldFrame(s).mics[n - 1].model.name, capsules[model].name)
    }
  }
  const points = stands.map(n => placement(s, n))
  for (const [i, a] of points.entries()) for (const b of points.slice(i + 1)) {
    assert.ok(Math.hypot(a.x - b.x, a.depth - b.depth) > .18)
  }
})

test('Placement snaps between rails with slack, clamps edges and wraps the aim', () => {
  for (const n of stands) for (const x of [-2, 0, .3, .5, .72, 1, 5]) {
    for (let r = 0; r < 3; r++) for (const depth of [-2, .2, .52, .85, 4]) {
      const patch = moveMic(n, x, depth, r)
      const p = placement({ ...clean, ...patch }, n)
      assert.ok(p.depth >= 0 && p.depth <= 1)
      assert.equal(p.rail, depth < .3 ? 0 : depth > .66 ? 2 : 1)
      assert.equal(p.x, Math.min(1, Math.max(0, x)))
      assert.ok(Math.abs(patch[micKey(n, 'Depth')]) <= 100)
    }
  }
  assert.equal(wrapAim(181), -179)
  assert.equal(wrapAim(-181), 179)
  assert.equal(wrapAim(720), 0)
  assert.equal(moveMic(1, .5, .375, 1).audioFieldMic1Rail, 1)
  assert.equal(moveMic(1, .5, .375, 0).audioFieldMic1Rail, 0)
  for (const x of [0, 15, 33, 50, 65, 80, 100]) {
    const s = { ...clean, audioFieldMic1Across: x, audioFieldMic1Rail: 0 }
    for (const dy of [1, -1]) {
      const seen = new Set()
      for (let i = 0; i < 120; i++) {
        seen.add(placement(s, 1).rail)
        Object.assign(s, nudgeMic(s, 1, 0, dy))
      }
      assert.equal(seen.size, 3, `keys cross both gaps at ${x}%`)
    }
  }
})

test('Solo previews muted stands, deletion clears solo, the last removal returns to tape', () => {
  const s = { ...arrange(2), audioFieldMic1Mute: 1 }
  assert.equal(fieldFrame(s).mics[0], null)
  s.audioFieldRigListen = 1
  assert.equal(fieldFrame(s).mics.filter(Boolean).length, 1)
  assert.ok(fieldFrame(s).mics[0])
  Object.assign(s, fitMic(s, 1, 0))
  assert.equal(s.audioFieldRigListen, 0)
  assert.ok(fieldFrame(s).mics[1])
  Object.assign(s, fitMic(s, 2, 0))
  assert.equal(s.audioFieldRigEnable, 0)
  assert.deepEqual(api.layouts.map((_, i) => fieldFrame(arrange(i)).mics.filter(Boolean).length), [1, 1, 2, 1, 2, 8, 4])
})

test('Warsaw garden models a 90° forward pair and a 120° rear pair', () => {
  const layout = arrange(api.layouts.indexOf('Warsaw garden'))
  const mics = fieldFrame(layout).mics.filter(Boolean)
  assert.deepEqual(mics.map(m => m.aim), [-45, 45, -120, 120])
  assert.ok(mics.every(m => m.aim * m.pan > 0 && m.model.pattern === 'heart'))
  assert.equal(layout.audioFieldRigEnable, 1)
})

test('the recording spaces follow the scene or a named room', () => {
  const area = { decay: 2.24, cutoff: 4100, scatter: .61, predelay: .042 }
  assert.deepEqual(rooms, ['Scene', 'Open river', 'Gorge', 'Under stone', 'Scene IR'])
  const scene = fieldFrame(clean, area).space
  assert.equal(scene.decay, area.decay)
  assert.equal(scene.cutoff, area.cutoff)
  assert.equal(scene.diffuse, area.scatter)
  close(scene.pre, area.predelay + .007)
  assert.equal(fieldFrame(clean).space.decay, 1.35)
  for (const [i, decay] of [.43, 3.55, 1.93].entries()) {
    const s = { ...clean, audioFieldRigSpace: i + 1 }
    assert.deepEqual(fieldFrame(s, area).space, fieldFrame(s).space)
    assert.equal(fieldFrame(s).space.decay, decay)
  }
})

function processor(rate, s, live = false) {
  let Processor
  const levels = []
  class Worklet {
    constructor() { this.port = { postMessage: data => levels.push(data.slice()) } }
  }
  const register = (id, type) => {
    assert.equal(id, fieldRoomProcessor)
    Processor = type
  }
  // Exercise the same registered worklet as the live scene, including its port.
  new Function('sampleRate', 'AudioWorkletProcessor', 'registerProcessor', fieldRoomSource())(rate, Worklet, register)
  const work = new Processor({ processorOptions: { ...fieldFrame(s), live } })
  return {
    work, levels,
    tune: next => work.port.onmessage({ data: next && fieldFrame(next) }),
    play(channel, frames = 2048, amplitude = .25, fill = false) {
      const channels = Array.isArray(channel) ? channel : [channel]
      const result = [new Float32Array(frames), new Float32Array(frames)]
      for (let offset = 0; offset < frames; offset += 128) {
        const block = Array.from({ length: 6 }, () => new Float32Array(128))
        if (!offset) for (const ch of channels) if (ch >= 0) block[ch][0] = amplitude
        if (fill) for (const track of block) for (let i = 0; i < 128; i++) track[i] = amplitude * Math.sin((offset + i) / 7)
        assert.ok(work.process([block.slice(0, 2), block.slice(2)], [result.map(a => a.subarray(offset, offset + 128))]))
      }
      return result
    },
  }
}
const energy = track => track.reduce((sum, x) => sum + x * x, 0)
const total = pair => energy(pair[0]) + energy(pair[1])
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} vs ${b}`)

test('quarter turns put the front and rear of a quad take in opposite ears on each stereo rig', () => {
  for (const id of [8, 9, 12]) for (const aim of [-90, 90]) {
    const rig = processor(48000, { ...clean, audioFieldMic1Model: id, audioFieldMic1Aim: aim })
    for (const ch of [0, 1, 2, 3, 4, 5]) {
      const pair = rig.play(ch)
      // Both stereo inputs and the first two quad inputs face the waterfall.
      // Facing right puts the waterfall on the left. A half turn exchanges ears.
      const ear = (aim > 0) === (ch < 4) ? 0 : 1
      assert.ok(energy(pair[ear]) > 10 * energy(pair[1 - ear]), `${capsules[id].name} at ${aim}°, input ${ch}`)
    }
  }
})

test('a ribbon reverses polarity at the rear and cancels equal front and rear pressure at the centre', () => {
  // Centre the stand between the four source positions with the axis horizontal.
  const s = { ...clean, audioFieldMic1Model: 1, audioFieldMic1Height: 125,
    audioFieldMic1Depth: -100 * (placement(clean, 1).depth - .5) / .145 }
  const impulse = ch => processor(48000, s).play(ch)
  for (const side of [0, 1]) {
    const front = impulse(2 + side)[side]
    const rear = impulse(4 + side)[side]
    assert.ok(front[0] > 0 && rear[0] < 0)
    assert.ok(total(impulse([2 + side, 4 + side])) < 1e-12)
    const sideways = processor(48000, { ...s, audioFieldMic1Aim: side ? -45 : 45 })
    assert.ok(total(sideways.play(2 + side)) < 1e-12)
  }
})

for (const rate of [44100, 48000, 96000]) {
  test(`${rate} Hz · stereo, four discrete directions, figure eight and independent sphere rotation`, () => {
    const run = (id, aim, ch) => processor(rate, { ...clean, audioFieldMic1Model: id, audioFieldMic1Aim: aim }).play(ch)
    for (let id = 1; id < capsules.length; id++) {
      for (let ch = 0; ch < 6; ch++) {
        const [left, right] = run(id, 0, ch)
        const sum = energy(left) + energy(right)
        assert.ok(Number.isFinite(sum) && sum > 1e-10)
        assert.equal(energy(left) > energy(right), ch % 2 === 0)
      }
    }
    for (let ch = 2; ch <= 5; ch++) {
      const target = [-45, 45, -135, 135][ch - 2]
      const front = total(run(6, target, ch))
      const back = total(run(6, wrapAim(target + 180), ch))
      const difference = 10 * Math.log10(front / back)
      assert.ok(difference > 23, `${ch} rejection ${difference} dB`)
      // The dish should isolate one edge more tightly than the shotgun,
      // while still picking up a source when aimed at it.
      const off = wrapAim(target + 45 * Math.sign(target))
      const aimed = total(run(13, target, ch))
      assert.ok(aimed > .3 * front)
      assert.ok(total(run(13, off, ch)) / aimed < .55 * total(run(6, off, ch)) / front)
      assert.ok(aimed > 500 * total(run(13, wrapAim(target + 180), ch)))
      assert.ok(total(run(1, target, ch)) > 4 * total(run(1, wrapAim(target + 90), ch)))
      close(total(run(7, target, ch)), total(run(7, 0, ch)))
      const [left, right] = run(9, 0, ch)
      const [turnL, turnR] = run(9, 180, ch)
      close(energy(left), energy(turnR))
      close(energy(right), energy(turnL))
    }
    const a = { ...clean, audioFieldMic1Model: 9, audioFieldMic2Model: 9, audioFieldMic2Aim: 180 }
    const [l, r] = processor(rate, a).play(3)
    close(energy(l), energy(r))
  })
  test(`${rate} Hz · the shared return arrives after pre-delay and decays with no new input`, () => {
    const only = { ...clean, audioFieldRigSpace: 1, audioFieldRigWet: 100 }
    const p = processor(rate, only)
    const out = p.play(0, rate)
    const onset = out[0].findIndex(v => v !== 0)
    assert.ok(Math.abs(onset / rate - .009) <= 1.01 / rate)
    assert.ok(energy(out[0].subarray(Math.round(rate * .06), Math.round(rate * .25))) > 1e-7)
    assert.ok(energy(out[0].subarray(Math.round(rate * .8))) < 1e-9)
    assert.ok(p.levels[0][0] > 0 && p.levels.at(-1)[0] === 0)
    assert.equal(total(processor(rate, { ...only, audioFieldMic1Send: 0 }).play(0)), 0)
    assert.equal(total(processor(rate, { ...clean, audioFieldMic1Mute: 1 }).play(0)), 0)
    assert.equal(total(processor(rate, { ...clean, audioFieldMic1Level: -60 }).play(0)), 0)
    const high = { ...arrange(5), audioFieldRigSpace: 2, audioFieldRigWet: 99 }
    for (const n of stands) high[micKey(n, 'Level')] = 6
    p.tune(high)
    for (const ear of p.play(0, rate / 2, 1, true)) assert.ok(ear.every(v => Number.isFinite(v) && Math.abs(v) <= 1))
    p.tune(null)
    assert.equal(p.work.process([], []), false)
  })
}

test('Moving stands while switching mic layouts keeps stereo audio and metering alive', () => {
  const { work, tune, levels } = processor(48000, arrange(0))
  const block = () => new Float32Array(128)
  const stereo = [block(), block()], quad = Array.from({ length: 4 }, block), out = [block(), block()]
  for (let pass = 0; pass < 2; pass++) for (const [index, name] of api.layouts.entries()) {
    const s = arrange(index), start = levels.length
    for (let i = 0; i < 192; i++) {
      if (i % 6 === 0) {
        const x = i / 192
        Object.assign(s, moveMic(1, x, 1 - x, placement(s, 1).rail))
        s[micKey(1, 'Aim')] = 360 * x - 180
        tune(s)
      }
      for (const [c, track] of [...stereo, ...quad].entries()) {
        for (let f = 0; f < track.length; f++) track[f] = .09 * Math.sin((128 * i + f) / (4 + c))
      }
      for (const track of out) track.fill(NaN)
      assert.ok(work.process([stereo, pass ? quad : []], [out]))
      const power = total(out)
      assert.ok(Number.isFinite(power) && power > 1e-12, [name, pass, i, power].join(' '))
    }
    const reports = levels.slice(start).map(row => Math.max(...row))
    assert.ok(reports.every(Number.isFinite) && new Set(reports).size > 1, name)
  }
})

test('roundoff when the delay wraps reads the first sample even in the extended room buffer', () => {
  const { room } = processor(48000, clean).work
  room.l[0] = .25
  room.pos = 960
  assert.equal(room.read(room.l, 960.0000000000009), .25)
})

test('Scene IR places the early image at the sounding stands and before the diffuse tail', () => {
  const s = { ...arrange(2), audioFieldRigSpace: api.sceneIR, audioFieldRigWet: 100 }
  const area = { decay: .75, cutoff: 8200, scatter: .7, predelay: .05,
    atMic: x => [{ delay: .006, gain: .8, pan: x < .5 ? -1 : 1 }] }
  for (const solo of [1, 2]) {
    s.audioFieldRigListen = solo
    s.audioFieldMic1Across = 10
    s.audioFieldMic2Across = 90
    const p = processor(48000, s)
    p.work.apply(fieldFrame(s, area), true)
    const pair = p.play([0, 1], 1024)
    assert.ok(energy(pair[solo - 1]) > 0)
    assert.equal(energy(pair[2 - solo]), 0)
    assert.equal(energy(pair[solo - 1].slice(0, 288)), 0)
    assert.equal(fieldFrame({ ...s, [micKey(solo, 'Send')]: 0 }, area).space.paths, undefined)
  }
  assert.equal(fieldFrame({ ...s, audioFieldRigWet: 0 }, area).space.paths, undefined)
})

test('IR center follows the gain and send of the actual mix, including muted solo and empty stands', () => {
  const s = { ...arrange(2), audioFieldRigSpace: api.sceneIR, audioFieldRigWet: 50,
    audioFieldMic1Level: 0, audioFieldMic2Level: 0, audioFieldMic1Send: 25, audioFieldMic2Send: 75,
    audioFieldMic1Across: 0, audioFieldMic2Across: 100, audioFieldMic1Height: 0, audioFieldMic2Height: 400 }
  const a = placement(s, 1), b = placement(s, 2)
  const area = { decay: 1, scatter: .5, cutoff: 5000, predelay: 0, atMic(x, depth, height) {
    return [{ delay: depth, pan: x, gain: height }]
  } }
  const path = patch => fieldFrame({ ...s, ...patch }, area).space.paths?.[0]
  const check = (patch, fraction) => {
    const tap = path(patch)
    close(tap.pan, fraction)
    close(tap.gain, 4 * fraction)
    close(tap.delay, a.depth * (1 - fraction) + b.depth * fraction)
  }
  check({}, .75)
  check({ audioFieldMic2Level: -20 }, 3 / 13)
  check({ audioFieldMic1Mute: 1 }, 1)
  check({ audioFieldMic2Level: -60 }, 0)
  check({ audioFieldMic1Mute: 1, audioFieldRigListen: 1 }, 0)
  check({ audioFieldRigListen: 7 }, .75)
  assert.equal(path({ audioFieldMic1Send: 0, audioFieldMic2Send: 0 }), undefined)
  assert.equal(path({ audioFieldMic1Model: 0, audioFieldMic2Model: 0 }), undefined)
  for (const audioFieldRigSpace of [0, 1, 2, 3]) assert.equal(path({ audioFieldRigSpace }), undefined)
})

for (const rate of [32000, 44100, 48000, 96000]) {
  test(`Scene IR · ${rate} Hz moving delay taps, stereo/quad swaps, bypass and recovery`, () => {
    const p = processor(rate, arrange(0))
    const area = { decay: 4.5, cutoff: 6000, scatter: .85, predelay: .14,
      atMic: x => Array.from({ length: 6 }, (_, i) => ({
        delay: i % 2 ? .48 : .0005 + x * .35, gain: .2, pan: i % 2 ? -1 : 1,
      })) }
    for (let n = 0; n < 105; n++) {
      const s = { ...arrange(n % api.layouts.length), audioFieldRigWet: n % 9 ? 60 : 0,
        audioFieldRigSpace: n % 5 ? api.sceneIR : 2, audioFieldMic1Across: n % 2 ? 100 : 0 }
      p.work.port.onmessage({ data: structuredClone(fieldFrame(s, area)) })
      const out = p.play(n % 2 ? [0, 1] : [2, 3, 4, 5], 512, .5)
      for (const ear of out) assert.ok(ear.every(v => Number.isFinite(v) && Math.abs(v) <= 1))
      assert.ok(total(out) > 0)
    }
    assert.ok(p.levels.length > 5 && p.levels.every(row => row.every(Number.isFinite)))
    p.tune(clean)
    p.play(-1, Math.ceil(rate / 512) * 128)
    assert.equal(p.work.room.reflections, false)
    p.work.port.onmessage({ data: fieldFrame({ ...clean, audioFieldRigWet: 60, audioFieldRigSpace: api.sceneIR }, area) })
    assert.ok(total(p.play([0, 1])) > 0)
    assert.equal(p.work.room.reflections, true)
  })
}

test('stand pickup matches the audio worklet across every capsule, channel and polar pattern', () => {
  for (let model = 1; model < capsules.length; model++) {
    for (const angle of [-135, -45, 0, 45, 135]) {
      const mix = { ...clean, audioFieldMic1Model: model, audioFieldMic1Aim: angle,
        audioFieldMic1Tilt: 11, audioFieldMic1Across: 73, audioFieldMic1Pan: -19 }
      const row = processor(48000, mix).work.m[0].target
      const mic = api.standMic(mix, 1)
      for (const channels of [2, 4]) {
        const values = api.pickupWeights(mic, channels)
        const start = channels === 4 ? 0 : 8
        assert.equal(values.length, channels)
        values.forEach((weight, i) => {
          close(weight, Math.hypot(row[start+i], row[start+channels+i]))
          assert.ok(weight >= 0 && weight < 1.2)
        })
      }
    }
  }
})

test('a silent or bypassed stand still previews direction and an empty stand has no pickup', () => {
  const s = { ...clean, audioFieldRigEnable: 0, audioFieldMic1Mute: 1, audioFieldMic1Level: -60, audioFieldMic1Model: 6 }
  for (const [corner, angle] of [-45, 45, -135, 135].entries()) {
    const mic = api.standMic({ ...s, audioFieldMic1Aim: angle }, 1)
    const values = api.pickupWeights(mic, 4)
    assert.equal(values.indexOf(Math.max(...values)), corner)
    assert.equal(api.pickupWeights(mic, 2).length, 2)
  }
  assert.deepEqual(api.pickupWeights(api.standMic(s, 2), 4), [0,0,0,0])
})

test('live mic metering sleeps without observers and changes no samples when a desk opens or closes', () => {
  const rate = 48000
  const live = processor(rate, arrange(0), true)
  const reference = processor(rate, arrange(0))
  const run = frames => assert.deepEqual(live.play(0, frames, .2, true), reference.play(0, frames, .2, true))
  run(4096)
  assert.equal(live.levels.length, 0)
  const watch = () => live.work.port.onmessage({ data: 'watch' })
  watch()
  run(128)
  assert.equal(live.levels.length, 1)
  assert.ok(Math.max(...live.levels[0]) > 0)
  live.tune(arrange(1))
  reference.tune(arrange(1))
  run(24576)
  const reports = live.levels.length
  assert.ok(reports > 1)
  run(8192)
  assert.equal(live.levels.length, reports)
  watch()
  run(128)
  assert.equal(live.levels.length, reports + 1)
  live.tune(null)
  assert.equal(live.work.process([], []), false)
})

// Sample the energy and frequency response of the shipped processor using a
// single impulse. No audio device, track assets or FFT bin alignment required.
function response([left, right], rate) {
  assert.equal(left.length, right.length)
  let peak = 0, difference = 0, clipped = 0, power = 0
  for (let i = 0; i < left.length; i++) {
    const l = left[i], r = right[i]
    assert.ok(Number.isFinite(l) && Number.isFinite(r), 'non-finite sample at ' + i)
    const level = Math.max(Math.abs(l), Math.abs(r))
    peak = Math.max(peak, level)
    if (level >= 1) clipped++
    power += l*l + r*r
    difference += (l-r)**2
  }
  const band = hz => {
    let sum = 0
    for (const ear of [left, right]) {
      let re = 0, im = 0
      for (let i = 0; i < ear.length; i++) {
        const phase = 2 * Math.PI * hz * i / rate
        re += ear[i] * Math.cos(phase)
        im -= ear[i] * Math.sin(phase)
      }
      sum += re*re + im*im
    }
    return Math.sqrt(sum)
  }
  return { peak, clipped, rms: Math.sqrt(power / (2 * left.length)),
    width: power ? Math.sqrt(difference / power) : 0, low: band(125), mid: band(1000), high: band(8000) }
}

test('stereo impulse response preserves headroom, width, level and tone', () => {
  const rate = 48000
  // 0.5 impulse, 4096 samples, dry. Compare amplitude ratios to allow tiny
  // floating-point variation without normalizing away changes in gain.
  const references = [
    // model, peak, RMS, side energy ratio (root), 125 Hz, 1 kHz, 8 kHz
    [1, .117585, .00151891, .705068, .299572, .234783, .133738],
    [6, .095758, .00122328, .393951, .107093, .127049, .118102],
    [8, .259346, .00289914, 1, .308832, .308707, .275295],
    [12, .274513, .00307211, 1, .362825, .326500, .292740],
  ]
  const fields = ['peak', 'rms', 'width', 'low', 'mid', 'high']
  for (const [id, ...reference] of references) {
    const s = { ...clean, audioFieldMic1Model: id, audioFieldMic1Aim: 0 }
    const left = response(processor(rate, s).play(0, 4096, .5), rate)
    assert.equal(left.clipped, 0)
    for (const [i, key] of fields.entries()) {
      assert.ok(Math.abs(left[key] / reference[i] - 1) < .01,
        `${capsules[id].name} ${key} was ${left[key]}, expected ${reference[i]} within 1%`)
    }
    assert.equal(response(processor(rate, { ...s, audioFieldMic1Mute: 1 }).play(0), rate).peak, 0)
  }
})
