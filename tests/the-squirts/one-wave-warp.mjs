import assert from 'node:assert/strict'

const rate = 48000
const frames = n => new Float32Array(n)
const base = {
  mode: 0, root: 69, tune: 0, start: 25, end: 75, level: 100, grainMs: 40, warpBeats: 0.5,
  attack: 1, sustain: 100, release: 5,
}
const near = (value, expected, tolerance, label) => {
  assert.ok(Math.abs(value - expected) <= tolerance, label + ': expected ' + expected + ', got ' + value)
}

// A one-second source. The outer quarters are deliberately loud, so reading
// past either trim boundary is distinguishable from normal overlap and fades.
function recording(signal) {
  const left = Float32Array.from({ length: rate }, (_, i) => {
    const u = i / rate
    return u < 0.25 || u >= 0.75 ? 0.99 : signal(2 * u - 0.5)
  })
  return [left, Float32Array.from(left, x => -x)]
}

function pitch(samples, duration) {
  const lo = Math.round(duration * rate * 0.2)
  const hi = Math.round(duration * rate * 0.8)
  let cycles = 0
  for (let i = lo; i < hi; i++) if (samples[i] < 0 && samples[i + 1] >= 0) cycles++
  return cycles * rate / (hi - lo)
}

function centroid(samples) {
  let power = 0, moment = 0
  for (let i = 0; i < samples.length; i++) {
    const energy = samples[i] ** 2
    power += energy
    moment += energy * i
  }
  assert.ok(power > 1, 'Warp dropped a transient')
  return moment / power / rate
}

export function checkWarp(kit, device) {
  const defaults = kit.defaultsFor(device)
  for (const [key, value] of Object.entries({
    warp: 0, warpStyle: 0, warpBeats: 4, grainMs: 45, warpAnchor: 50, warpTarget: 50,
  })) assert.equal(defaults[key], value, key)
  for (const key of ['warpBeats', 'grainMs', 'warpAnchor', 'warpTarget'])
    assert.throws(() => kit.patchFor(device, { [key]: 10.01 }), RangeError, key)

  // 400 Hz in the input clock. Use an integer number of periods per grain
  // so a grain transition cannot account for an octave change.
  const tone = recording(u => 0.25 * Math.sin(2 * Math.PI * 200 * u))
  function run(patch, tempo = 120, audio = tone, output = rate, block = 128) {
    const reader = new kit.Reader(output, 440, rate)
    const s = kit.settingsFor(kit.patchFor(device, { ...base, ...patch }), tempo)
    reader.receive({ type: 'load', audio, s, bank: { table: frames(0), usable: false } })
    reader.receive({ type: 'down', key: 'held', midi: 69, velocity: 127 })
    const l = frames(Math.ceil(output * 0.55)), r = frames(l.length)
    for (let i = 0; i < l.length; i += block) {
      reader.render(l.subarray(i, i + block), r.subarray(i, i + block))
    }
    assert.ok(l.every((v, i) => Math.abs(v) <= 0.5 && v === -r[i]), 'Trim leak or stereo mismatch')
    assert.ok(l.some(x => Math.abs(x) > 0.02), 'Silent warp')
    if (patch.mode === 1) {
      assert.equal(reader.voices.length, 1, 'Loop ended with key down')
      assert.ok(l.subarray(-2000).some(x => Math.abs(x) > 0.02), 'Silent loop')
      reader.receive({ type: 'up', key: 'held' })
      reader.render(frames(1024), frames(1024))
    }
    assert.equal(reader.voices.length + reader.tail.length, 0, 'Unreleased warped voice')
    return l
  }

  const timings = []
  for (const [warp, tempo, octave, seconds, hz] of [
    [0, 120, 1, 0.25, 800],
    [1, 120, 1, 0.5, 800],
    [1, 90, -1, 0.5, 200],
    [2, 120, 0, 0.25, 400],
    [2, 60, 1, 0.5, 800],
    [2, 120, 1, 0.25, 800],
    [3, 120, 0, 0.25, 800],
    [3, 120, 1, 0.125, 1600],
    [3, 60, 0, 0.5, 400],
  ]) {
    const output = run({ warp, octave }, tempo)
    const end = (output.findLastIndex(x => Math.abs(x) > 1e-6) + 1) / rate
    const frequency = pitch(output, seconds)
    const label = 'Warp ' + warp + ' at ' + tempo + ' BPM, octave ' + octave
    near(end, seconds, 0.003, label + ' duration')
    near(frequency, hz, hz * 0.08, label + ' pitch')
    timings.push({ warp, tempo, octave, end, frequency })
  }

  // Verify that a transport render forwards its tempo to exactly the same
  // clock as the live reader. The copy uses a non-default, half-speed tempo.
  const patch = kit.patchFor(device, { ...base, warp: 2, octave: 1 })
  const id = kit.idFor(patch)
  const previous = kit.bank.audio.get(id)
  const reference = run(patch, 60)
  const left = frames(reference.length), right = frames(reference.length)
  try {
    kit.bank.audio.set(id, tone)
    device.render(patch, {
      left, right, rate, tempo: 60, root: 440, length: 4, channel: 1, scheduled: true,
      notes: [{ at: 0, length: 4, note: 69, velocity: 127 }], sources: [], controls: [],
    })
    assert.deepEqual(left, reference, 'Transport and live Warp disagree')
  } finally {
    if (previous) kit.bank.audio.set(id, previous)
    else kit.bank.audio.delete(id)
  }

  // Start a half-second fit, then double the tempo after exactly one quarter
  // of the material. The remaining three quarters must finish in 187.5 ms.
  const live = new kit.Reader(rate, 440)
  live.receive({
    type: 'load', s: kit.settingsFor(patch, 60), audio: tone,
    bank: { table: frames(0), usable: false },
  })
  live.receive({ type: 'down', key: 'tempo', midi: 69, velocity: 127 })
  live.render(frames(6000), frames(6000))
  live.receive({ type: 'set', s: kit.settingsFor(patch, 120) })
  const after = frames(15000)
  live.render(after, frames(after.length))
  const remaining = (after.findLastIndex(x => Math.abs(x) > 1e-6) + 1) / rate
  near(remaining, 0.1875, 0.003, 'Held note tempo change')
  assert.equal(live.voices.length, 0)

  // Check both slopes as well as the transient exactly at the marker.
  const markers = []
  for (const warp of [1, 2]) {
    const duration = warp === 1 ? 0.5 : 0.25
    for (const [source, target] of [[0.2, 0.35], [0.4, 0.7], [0.7, 0.85]]) {
      const burst = recording(u => Math.abs(u - source) < 0.025 ? 0.25 : 0)
      const output = run({ warp, warpAnchor: 40, warpTarget: 70, grainMs: 8 }, 120, burst)
      const heard = centroid(output)
      near(heard, target * duration, 0.014, 'Warp ' + warp + ' marker ' + source)
      markers.push({ warp, source, target, heard })
    }
  }

  // Non-periodic material exposes changes in grain spacing. The same passage
  // must be repeatable across render block sizes, including on a loop seam.
  const chirp = recording(u => 0.24 * Math.sin(2 * Math.PI * (89 * u + 113 * u * u)))
  const loop = { mode: 1, warp: 2, reverse: 1, loopStart: 20, loopEnd: 80, pingPong: 1 }
  const styles = [0, 1, 2].map(warpStyle => run({ ...loop, warpStyle }, 120, chirp))
  for (const [a, b] of [[0, 1], [1, 2], [2, 0]])
    assert.notDeepEqual(styles[a], styles[b], 'Identical Warp styles ' + a + ' and ' + b)
  assert.deepEqual(run(loop, 120, chirp, rate, 317), styles[0], 'Block-dependent Warp')
  assert.notDeepEqual(run({ ...loop, grainMs: 120 }, 120, chirp), styles[0], 'Grain size had no effect')
  for (const output of [44100, 96000]) {
    const sample = run({ warp: 2, warpBeats: 0.375, reverse: 1 }, 90, chirp, output)
    const seconds = (sample.findLastIndex(x => Math.abs(x) > 1e-6) + 1) / output
    near(seconds, 0.25, 0.003, 'Warp clock at ' + output)
    run({ ...loop, warp: 1, pingPong: 0 }, 90, chirp, output)
    run({ ...loop, warp: 3, warpBeats: 0.0625 }, 144, chirp, output)
  }
  return { timings, remaining, markers, styles: styles.length, clocks: [44100, rate, 96000] }
}
