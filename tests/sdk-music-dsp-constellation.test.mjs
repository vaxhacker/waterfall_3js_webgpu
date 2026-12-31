import assert from 'node:assert/strict'
import { test } from 'node:test'
import { db, defaults, modules, rate, rms, settings128, step, tone } from './music-dsp.mjs'

const { mill, reed, tide, otters, chop } = await modules({
  mill: 'constellation/millwheel', reed: 'constellation/bentreed',
  tide: 'constellation/undertide', otters: 'constellation/fourotters', chop: 'constellation/chopmarina',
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
  return { createGain: node, createBiquadFilter: node, createWaveShaper: node, currentTime: 0, sampleRate: rate }
}

for (const model of [mill, reed]) {
  const d = model.device
  test(d.id + ' preserves two channels and the straight shaper has unity gain', t => {
    function inspect(values) {
      const output = {}
      const effect = d.create(graph(), output)
      const p = { ...defaults(d), ...model.nullCurve?.(), ...values }
      effect.update(p, 440, 120)
      const { input } = effect
      let n = input
      while (n.next !== output) n = n.next
      // The input feeds a mono and a stereo way. One of them is open.
      const [way] = input.to.filter(node => node.gain.value)
      return { channels: way.channelCount, gain: n.gain.value }
    }
    const before = inspect(settings128(d))
    const after = inspect({})
    t.diagnostic(`${d.id} channels ${before.channels} ${after.channels}, gain dB ${db(before.gain)} ${db(after.gain)}`)
    assert.equal(before.channels, 1)
    assert.equal(after.channels, 2)
    if (model === reed) {
      assert.equal(before.gain, 0.48)
      assert.equal(after.gain, 1)
    }
  })
}

test('Undertide Reed holds its level at the 64-cycle tape join', t => {
  function level(patch) {
    const ctx = {
      sampleRate: rate,
      createBuffer: (_, length) => {
        const planes = [new Float32Array(length), new Float32Array(length)]
        return { getChannelData: i => planes[i] }
      },
      createBufferSource: () => ({ connect() {}, start() { ctx.out = this.buffer.getChannelData(0) } }),
    }
    const d = tide.device
    d.create(ctx, {}).pulse({ ...defaults(d), ...patch, lock: 1, low: 0, attacks: 1, echo: 0,
      reel0: 1, cut0: 0, mode0: 0, pitch0: -12 }, { step: 0, time: 0, seconds: 0.4, root: 440 })
    const join = Math.round(64 * rate / 220)
    return rms(ctx.out, join - 48, join + 48)
  }
  const before = level({ soundVersion: 0 })
  const after = level({})
  t.diagnostic(`Undertide RMS ${before} ${after}`)
  assert.ok(after > 2 * before)
})

test('Four Otters smooths the internal wrap even at double speed', t => {
  function jump(patch) {
    const engine = otters.otterEngine(rate)
    engine.set(otters.flight({ ...defaults(otters.device), ...patch, tone: 0, grain: 2048, speed0: 2,
      depth0: 0, trim: 6, spread: -1, level0: 0.25, level1: 0, level2: 0, level3: 0,
      dropout: 0, repeat: 0, fade: 0.1 }))
    const l = new Float32Array(rate)
    engine.process(tone(217, rate, 0.65), l, new Float32Array(rate))
    return step(l)
  }
  const before = jump(settings128(otters.device))
  const after = jump({})
  t.diagnostic(`Four Otters max step ${before} ${after}`)
  assert.ok(before > 0.25 && after < 0.05)
})

test('Millwheel Meltdown puts its steps inside a swung sixteenth once', () => {
  // 25% swing at 120 BPM. The host already gives every pulse its own length.
  const lengths = [0.15625, 0.09375]
  function boundary(soundVersion) {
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
    const p = { ...defaults(d), soundVersion, division: mill.divisions.findIndex(([name]) => name === '1/32'), glide: 0 }
    wheel.update(p, 440, 120)
    wheel.pulse(p, { step: 0, time: 0, seconds: lengths[0], root: 440 })
    wheel.pulse(p, { step: 1, time: lengths[0], seconds: lengths[1], root: 440 })
    return Math.max(...times)
  }
  assert.equal(boundary(1), lengths[0] + lengths[1] / 2)
  // Songs from 1.28 keep the time they were made with.
  assert.equal(boundary(0), lengths[0] + lengths[1] / 4)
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
  // Songs from 1.28 keep the time they were made with.
  assert.deepEqual(cuts({ rate: 0, soundVersion: 0 }), [156, 31, 156, 31])
  assert.deepEqual(cuts({ rate: 1, soundVersion: 0 }), [313, 313])
})
