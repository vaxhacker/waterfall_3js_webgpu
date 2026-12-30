import { effectTests } from './one-wave-effect.mjs'
// Keep the signal clock independent of the three output clocks in music.mjs.
import assert from 'node:assert/strict'
import { wavePrograms } from './one-wave-bank.mjs'
import { checkCross } from './one-wave-cross.mjs'
import { checkWarp } from './one-wave-warp.mjs'
import { measure, validate } from './response.mjs'

const rate = 48000
const rms = a => Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length)
const frames = n => new Float32Array(n)
const note = { at: 0, length: 4, note: 57, velocity: 112 }
const base = { root: 57, tune: 0, motion: 0, handoff: 0, attack: 2, decay: 10, sustain: 100, release: 20 }

// One period at the start is nearly a sine. The second harmonic grows across
// the source so a stuck Position control cannot pass by changing volume.
function recording() {
  return Float32Array.from({ length: rate / 4 }, (_, i) => {
    const phase = 2 * Math.PI * 220 * i / rate
    return 0.25 * Math.sin(phase) + 0.2 * (i / (rate / 4)) * Math.sin(2 * phase)
  })
}

function renderTests(kit, device, audio) {
  const sample = audio[0]
  const original = sample.slice()
  function render(patch, notes = [note]) {
    const left = frames(28800)
    const right = frames(left.length)
    const settings = kit.patchFor(device, { ...base, ...patch })
    device.render(settings, {
      channel: 1, tempo: 120, length: 5, rate, left, right, root: 440, scheduled: true,
      notes, controls: [{ at: 0, cc: 1, value: 85 }], sources: [],
    })
    const row = measure({ l: left, r: right }, { l: left, r: right, stop: 24000 }, rate)
    validate(row, 'tone')
    assert.ok(row[0] > 0.002, 'No signal for mode ' + settings.mode)
    assert.equal(row[9], 0, 'Lingering voice after release')
    return left
  }

  const clean = render({ mode: 0 })
  const loop = render({ mode: 1 })
  assert.equal(rms(clean.subarray(sample.length)), 0)
  assert.ok(rms(loop.subarray(sample.length, 24000)) > 0.01)
  assert.notDeepEqual(loop, render({ mode: 1, pingPong: 1 }))
  assert.notDeepEqual(loop, render({ mode: 1, reverse: 1 }))
  for (const mode of [0, 1, 2]) {
    const reference = render({ mode })
    assert.deepEqual(render({ mode, octave: 1 }), render({ mode, transpose: 12 }))
    assert.notDeepEqual(render({ mode, fine: -41 }), reference)
    const bent = render({ mode }, [{ ...note, curves: { bend: [0, 12, -12, 0] } }])
    assert.deepEqual(bent.subarray(0, 6000), reference.subarray(0, 6000))
    assert.notDeepEqual(bent.subarray(6000, 12000), reference.subarray(6000, 12000))
  }

  const wavetable = render({ mode: 2, handoff: 100 })
  for (const warp of [1, 2, 3]) {
    assert.deepEqual(render({
      mode: 2, handoff: 100, warp, warpStyle: 2, warpBeats: 0.125, warpAnchor: 95, warpTarget: 5,
    }), wavetable, 'Warp changed Wavetable playback')
  }

  const magnitudes = []
  for (let i = 0; i < 32; i++) {
    const held = render({ mode: 2, position: Math.round(100 * i / 31) })
    // This 100 ms window follows the recording and contains 22 whole cycles.
    const amplitude = hz => {
      let a = 0, b = 0
      for (let j = 14400; j < 19200; j++) {
        const phase = 2 * Math.PI * hz * j / rate
        a += held[j] * Math.sin(phase)
        b += held[j] * Math.cos(phase)
      }
      return Math.hypot(a, b)
    }
    const fundamental = amplitude(220)
    assert.ok(fundamental > 1, 'No fundamental after the recorded onset')
    magnitudes.push(amplitude(440) / fundamental)
  }
  assert.ok(magnitudes.at(-1) - magnitudes[0] > 0.65, 'A full sweep did not change the timbre')
  for (let i = 1; i < magnitudes.length; i++)
    assert.ok(magnitudes[i] > magnitudes[i - 1], 'Skipped or reversed frame ' + i)

  // Prove that all six destinations actually alter a held note. Replay with
  // unchanged settings first so incidental randomness cannot pass this test.
  const routes = wavePrograms.find(p => p.patch.route6Depth).patch
  const strike = [{ ...note, pressure: 96 }]
  const all = render(routes, strike)
  assert.deepEqual(render(routes, strike), all)
  for (let i = 1; i <= 6; i++)
    assert.notDeepEqual(render({ ...routes, ['route' + i + 'Depth']: 0 }, strike), all, 'Inactive route ' + i)
  for (const [setting, patch, disabled] of [
    ['attack', { attack: 150 }, base.attack],
    ['filterEnv', { filter: 1, cutoff: 250, filterEnv: 1 }, 0],
    ['pitchEnv', { pitchEnv: 1 }, 0],
    ['fmEnv', { fm: 1, fmEnv: 1 }, 0],
  ]) {
    assert.notDeepEqual(render({ ...patch, [setting]: disabled }), render(patch), 'Inactive ' + setting)
  }
  assert.deepEqual(sample, original, 'Rendering modified the source')
  return { frames: magnitudes.length, harmonicRatio: [magnitudes[0], magnitudes.at(-1)], routes: 6 }
}

function liveTests(kit, audio) {
  const reader = new kit.Reader(rate, 440)
  const read = (n = 4800) => {
    const l = frames(n), r = frames(n)
    reader.render(l, r)
    assert.ok(l.every(Number.isFinite) && r.every(Number.isFinite))
    return rms(l)
  }
  const settings = overrides => kit.settingsFor({
    ...base, mode: 2, position: 0, bendRange: 12,
    route1Source: 9, route1Target: 4, route1Depth: -100, ...overrides,
  })
  const s = settings()
  const bank = kit.buildTable(audio, rate, s)
  assert.ok(bank.usable)
  reader.receive({ type: 'load', s, bank, audio })
  reader.receive({ type: 'down', key: 'solo', midi: 57, velocity: 110 })
  read(14400)
  const held = read()
  assert.ok(held > 0.01)
  reader.receive({ type: 'set', s: settings({ sustain: 30 }) })
  const gain = read() / held
  assert.ok(Math.abs(gain - 0.3) < 0.003, 'Sustain was not applied to the held note')
  // Check the pitch of the sustained audio directly, independent of the
  // controller's encoded values. Each block contains a whole number of cycles.
  const pitches = []
  for (const bend of [0, 100, -100, 0]) {
    reader.receive({ type: 'expression', bend, wheel: 0 })
    const samples = frames(4800)
    reader.render(samples, frames(4800))
    let cycles = 0
    for (let i = 0; i < samples.length; i++) {
      if (samples[i] < 0 && samples[(i + 1) % samples.length] >= 0) cycles++
    }
    pitches.push(cycles * rate / samples.length)
  }
  assert.deepEqual(pitches, [220, 440, 110, 220])
  reader.receive({ type: 'expression', bend: 100, wheel: 0, pressure: 1 })
  const pressed = read()
  assert.ok(pressed < held * 0.05, 'Pressure did not close the volume route')
  reader.receive({ type: 'expression', bend: 0, wheel: 0, pressure: 0 })
  assert.ok(read() > held * 0.25)
  for (let i = 0; i < 40; i++) {
    reader.receive({ type: 'down', key: 'key' + i, midi: 40 + i, velocity: 127 })
    read(17)
    assert.ok(reader.voices.length <= 8 && reader.tail.length <= 8)
  }
  reader.receive({ type: 'stop' })
  read(500)
  assert.equal(read(), 0)
  assert.equal(reader.voices.length + reader.tail.length, 0)
  return { pitches, sustainGain: gain, pressureGain: pressed / held, strikes: 41 }
}

async function selectionTests(kit, device, audio) {
  const seq = new kit.StepSequence()
  for (const n of [1, 2]) seq.editChain(n, { add: device.id })
  const original = seq.chain(2)
  const state = new kit.WaveState(seq, 1)
  const rows = [0, 1, 2, 3].map(i => ({
    id: kit.idFor({ ...state.patch, assetLo: state.patch.assetLo + i }),
    title: 'Probe ' + i, family: 'Tone', root: 57, cents: 0, program: { mode: i % 3 },
  }))
  kit.bank.rows = rows
  for (const row of rows.slice(0, 3)) kit.bank.audio.set(row.id, audio)
  await state.hydrate()
  state.edit({
    cutoff: 1120, voices: 3, warp: 2, warpStyle: 1, warpBeats: 2.1875,
    grainMs: 78, warpAnchor: 33.3, warpTarget: 68.8,
  })
  const edited = state.patch
  // The first tap has a delayed decode. The second must win even when the
  // old request finishes last. A failed third tap must not consume undo.
  let finish
  kit.bank.delayed.set(rows[1].id, new Promise(resolve => { finish = resolve }))
  const late = state.select(rows[1])
  await Promise.resolve()
  await state.select(rows[2])
  finish()
  await late
  assert.equal(state.row.id, rows[2].id)
  await state.select(rows[3])
  assert.ok(state.error)
  assert.equal(state.row.id, rows[2].id)
  await state.undo()
  assert.deepEqual(state.patch, edited)
  await state.redo()
  assert.equal(state.row.id, rows[2].id)
  await state.select(rows[0])
  assert.deepEqual(state.patch, edited)
  state.reset()
  assert.equal(state.patch.mode, rows[0].program.mode)
  assert.equal(state.patch.cutoff, kit.defaultsFor(device).cutoff)
  assert.equal(state.patch.warp, 0)
  await state.undo()
  assert.deepEqual(state.patch, edited)
  const recalled = new kit.StepSequence()
  recalled.replaceFrom(seq)
  assert.deepEqual(recalled.chain(1).patches[device.id], edited)
  assert.deepEqual(recalled.chain(2), original)
  state.dispose()
  kit.bank.delayed.clear()
  kit.bank.audio.clear()
  return { lastSelectionWon: true, failedSelectionPreserved: true, restored: Object.keys(edited).length }
}

async function pianoTests({ StepSequence, PianoController, MidiOutput }) {
  const sequence = new StepSequence()
  const packets = [], sent = []
  const port = {
    id: 'test', state: 'connected', open: async () => {}, close: async () => {},
    send: bytes => sent.push(bytes),
  }
  const access = Object.assign(new EventTarget(), { outputs: new Map([[port.id, port]]) })
  const output = new MidiOutput(sequence)
  await output.connect(async () => access)
  await output.select(port.id)
  sequence.addEventListener('piano-midi', e => packets.push(e.detail))
  const piano = new PianoController(sequence, () => 440, output)
  let resets = 0
  piano.addEventListener('reset', () => resets++)
  const before = sequence.describe()
  for (let channel = 1; channel <= 16; channel++) {
    piano.choose(channel)
    packets.length = 0
    piano.note(60, 98)
    piano.note(60, 127)
    piano.cc(64, 127)
    piano.bend(-8192)
    piano.bend(8191)
    piano.cc(1, 97)
    piano.stop()
    const ch = channel - 1
    assert.deepEqual(packets, [
      [144 + ch, 60, 98], [176 + ch, 64, 127], [224 + ch, 0, 0], [224 + ch, 127, 127],
      [176 + ch, 1, 97], [128 + ch, 60, 0], [176 + ch, 64, 0], [224 + ch, 0, 64], [176 + ch, 1, 0],
    ])
  }
  assert.deepEqual(sequence.describe(), before, 'Piano gestures changed song data')
  assert.equal(resets, 16)
  assert.deepEqual(sent, [], 'Unarmed output received a packet')
  output.arm(1, true)
  piano.note(78, 92)
  piano.choose(1)
  assert.deepEqual(packets.at(-1), [143, 78, 0])
  sequence.editChain(1, { add: 'onewave' })
  piano.note(61, 96)
  sequence.editChain(1, { bypass: 'onewave', off: true })
  assert.deepEqual(packets.at(-1), [128, 61, 0], 'Bypass left a held key')
  sequence.setChannel(1, { mute: true })
  sent.length = 0
  piano.bend(-8192)
  piano.note(64, 127)
  assert.equal(sent.length, 0, 'Mute leaked a bend or note into the port')
  piano.stop()
  sequence.setChannel(1, { mute: false })
  piano.note(69, 112)
  output.arm(1, false)
  assert.deepEqual(sent.slice(-2), [[144, 69, 112], [128, 69, 0]], 'Disarm after note-on')
  output.arm(1, true)
  assert.deepEqual(packets.at(-1), [128, 69, 0])
  piano.note(60, 100)
  sequence.replaceFrom(new StepSequence())
  assert.deepEqual(packets.at(-1), [128, 60, 0])
  for (const invalid of [
    () => piano.choose(0), () => piano.choose(17), () => piano.note(63.5, 9), () => piano.note(70, 128),
    () => piano.cc(7, 90), () => piano.bend(8192), () => piano.bend(-8193),
  ]) assert.throws(invalid, RangeError)
  piano.note(57, 108)
  piano.close()
  assert.deepEqual(packets.at(-1), [128, 57, 0])
  output.disconnect()
  const total = packets.length
  piano.note(57, 108)
  piano.cc(1, 92)
  piano.bend(4096)
  assert.equal(packets.length, total, 'Closed keyboard still sends packets')
  return { channels: 16, resets }
}

export async function checkOneWave(kit, device, shard) {
  for (const { key, min, max, step } of device.dials) {
    for (const value of [Number.NaN, min - step, max + step])
      assert.throws(() => kit.patchFor(device, { [key]: value }), RangeError, key)
  }
  const audio = [recording()]
  kit.bank.audio.set(kit.idFor(kit.defaultsFor(device)), audio)
  const effects = effectTests(kit,device,audio)
  const grid = checkCross(kit, device, audio, shard)
  const render = renderTests(kit, device, audio)
  const warp = checkWarp(kit, device)
  const live = liveTests(kit, audio)
  const selection = await selectionTests(kit, device, audio)
  const piano = await pianoTests(kit)
  return { effects, grid, invalidValues: device.dials.length * 3, render, warp, live, selection, piano }
}
