import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { policy } from '../build/sdk-check.mjs'

// A clean checkout has no installed Studio, so resolve its public names to source.
const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
const alias = Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)]))

// Exercise the installed instrument and its actual generated sources without
// a browser, audio device, asset resolver or preview processor.
const consumer = process.env.WATERFALL_MUSIC_CONSUMER
const result = await build({
  absWorkingDir: consumer ?? process.cwd(),
  stdin: {
    resolveDir: consumer ?? resolve('examples/mixer'),
    contents: `
      export { oneWave, waveTones, toneAudio, initialWave, normalizeWave,
        deviceBank, defaultsFor, patchFor } from '@waterfallmusic/sdk/processors'
      export { Reader, settingsFor, buildTable, renderWave, wavePreview } from '@waterfallmusic/sdk/devices/one-engine'
      export { renderDevices } from '@waterfallmusic/sdk/devices/audio'
      export { StepSequence } from '@waterfallmusic/sdk/sequence'
    `,
  },
  // An installed consumer resolves its own packages.
  alias: consumer ? {} : alias,
  banner: {
    js: `class AudioBuffer {
      constructor({length}) { this.data = [new Float32Array(length), new Float32Array(length)] }
      getChannelData(n) { return this.data[n] }
    }`,
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  metafile: true,
  footer: { js: '//# sourceURL=music-one-wave.js' },
})
const {
  oneWave, waveTones, toneAudio, initialWave, normalizeWave,
  deviceBank, defaultsFor, patchFor, renderDevices, StepSequence, Reader, settingsFor, buildTable, renderWave, wavePreview,
} = await import(
  'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64')
)
const hit = { at: 0, length: 3, note: 48, velocity: 127 }
const silent = a => a.every(x => x === 0)
const active = a => a.some(x => Math.abs(x) > 1e-5)
const sample = { ...initialWave, mode: 0, level: 100, attack: 1, sustain: 100 }
function play(patch, { rate = 48000, seconds = 0.25, ...changes } = {}) {
  const count = Math.round(seconds * rate)
  const left = new Float32Array(count), right = new Float32Array(count)
  oneWave.render(Object.freeze({ ...patch }), {
    rate, root: 440, length: 4, channel: 1, tempo: 120, scheduled: true,
    notes: [hit], controls: [], sources: [], left, right, loop: true, ...changes,
  })
  for (const side of [left, right]) {
    assert.ok(side.every(x => Number.isFinite(x) && Math.abs(x) <= 1))
    if (changes.loop !== false && !changes.open) assert.equal(Math.abs(side.at(-1)), 0)
  }
  return [left, right]
}

test('One Wave publishes only numeric patch fields and the eight built-in mono tones', () => {
  assert.equal(deviceBank.get('onewave'), oneWave)
  assert.equal(oneWave.kind, 'instrument')
  assert.deepEqual(defaultsFor(oneWave), initialWave)
  assert.equal(oneWave.dials.length, 124)
  assert.equal(new Set(oneWave.dials.map(d => d.key)).size, oneWave.dials.length)
  for (const path of Object.keys(result.metafile.inputs)) {
    if (consumer && path !== '<stdin>') assert.ok(path.startsWith('node_modules/'), path)
    if (path.includes('/devices/one-'))
      assert.match(path, /\/one-(engine|filter|model|mod|tones|warp|wave)\.ts$/)
  }
  assert.deepEqual(waveTones.map(t => t.title), ['Round', 'Braid', 'Glass', 'Reed', 'Bell', 'Hush', 'Tine', 'Wire'])
  const buffers = new Set()
  for (const [index, { root }] of waveTones.entries()) {
    assert.equal(root, index < 4 ? 48 : 60)
    const audio = toneAudio(index)
    assert.equal(audio.length, 1)
    assert.equal(audio[0].length, 4 * 48000)
    assert.ok(audio[0].every(Number.isFinite) && active(audio[0]))
    buffers.add(audio[0].buffer)
    assert.equal(toneAudio(index), audio)
  }
  assert.equal(buffers.size, waveTones.length)
})

test('factory programs cover every playback mode and repeat on either output rate', () => {
  assert.deepEqual(new Set(oneWave.presets.map(p => p.patch.mode)), new Set([0, 1, 2]))
  for (const { patch, name } of oneWave.presets) {
    assert.equal(patch.root, waveTones[patch.tone].root)
    assert.deepEqual(patchFor(oneWave, patch), patch, name)
    assert.deepEqual(normalizeWave(patch), patch, name)
    const before = toneAudio(patch.tone)[0].slice()
    for (const rate of [44100, 48000]) {
      const first = play(patch, { rate })
      assert.ok(first.every(active), name)
      assert.deepEqual(play(patch, { rate }), first, name)
    }
    assert.deepEqual(toneAudio(patch.tone)[0], before)
  }
})

test('integer and fractional controls retain their four-place rounding, including negative zero', () => {
  for (const offset of [-1.5, -.5, -.01, 0, .5, 1.01, 2.5]) {
    const patch = {}, expected = {}
    for (const { key, value, min, max, step } of oneWave.dials) {
      const v = key === 'tone' ? value : value + offset * step
      patch[key] = v
      expected[key] = Math.min(max, Math.max(min, Number((Math.round(v / step) * step).toFixed(4))))
    }
    expected.start = Math.min(expected.start, Number((expected.end - 1).toFixed(1)))
    expected.loopStart = Math.min(expected.loopStart, expected.loopEnd - 2)
    assert.deepEqual(normalizeWave(patch), expected)
  }
})

test('unknown tones and foreign fields fail before replacing a valid saved patch', () => {
  const sequence = new StepSequence()
  sequence.editChain(1, { add: 'onewave' })
  const saved = sequence.chain(1)
  for (const tone of [-1, 0.5, waveTones.length, NaN, Infinity]) {
    assert.throws(() => toneAudio(tone), RangeError)
    assert.throws(() => normalizeWave({ tone }), RangeError)
    assert.throws(() => play({ ...sample, tone }), RangeError)
  }
  for (const patch of [{ tone: 8 }, { tone: 3.5 }, { assetHi: 1, assetLo: 2 }]) {
    assert.throws(() => patchFor(oneWave, patch), RangeError)
    assert.throws(() => play({ ...sample, ...patch }), RangeError)
    const copy = structuredClone(saved)
    Object.assign(copy.patches.onewave, patch)
    assert.throws(() => sequence.setChain(1, copy))
    assert.deepEqual(sequence.chain(1), saved)
  }
})

test('source pitch follows the frame clock, concert pitch and per-note bends', () => {
  const data = toneAudio(0)[0]
  for (const rate of [44100, 48000, 96000]) {
    const [left] = play(sample, { rate })
    // Every 10 ms both the output and the 48 kHz source land on integer frames.
    for (let i = 1; i < 20; ++i)
      assert.ok(Math.abs(left[rate / 100 * i] - data[480 * i]) < 1e-6)
  }
  const [octave] = play(sample, { notes: [{ ...hit, note: 60 }] })
  assert.equal(octave[1000], data[2000])
  assert.deepEqual(play(sample, { notes: [{ ...hit, bend: 12 }] })[0], octave)
  const [retuned] = play(sample, { root: 432 })
  assert.ok(Math.abs(retuned[1100] - data[1080]) < 1e-6)
})

test('unequal stereo sources fail before replacing a playable recording', () => {
  const audio = [new Float32Array(400), new Float32Array(100)]
  const s = settingsFor(sample)
  const reader = new Reader(48000)
  const bank = { table: new Float32Array(0), usable: false }
  reader.receive({ type: 'load', s, audio: toneAudio(0), bank })
  reader.receive({ type: 'down', key: 'a', midi: 48, velocity: 127 })
  assert.throws(() => reader.receive({ type: 'load', s, audio, bank }), RangeError)
  assert.equal(reader.audio, toneAudio(0))
  assert.equal(reader.voices.length, 1)
  assert.throws(() => buildTable(audio, 48000, s), RangeError)
  for (const mode of [0, 1, 2]) {
    const frame = { rate: 48000, tempo: 120, root: 440, notes: [hit], controls: [],
      left: new Float32Array(400), right: new Float32Array(400) }
    assert.throws(() => renderWave({ ...sample, mode }, frame, audio), RangeError)
  }
})

test('filtered one-shots close at the trim without cutting a resonant tail at full level', () => {
  for (const [warp, end] of [[0, 1920], [1, 1920], [2, 3000], [3, 3000], [4, 3840]]) {
    const p = { ...sample, warp, warpBeats: 0.125, warpRatio: 200, end: 1, filter: 1, cutoff: 130, res: 4, level: 42 }
    const [out] = play(p, { seconds: 0.1 })
    assert.ok(active(out.subarray(end - 64, end)) && silent(out.subarray(end)), 'length ' + warp)
    let step = 0
    for (let i = 1; i < end; i++) step = Math.max(step, Math.abs(out[i] - out[i - 1]))
    assert.ok(Math.abs(out[end - 1]) <= step, 'edge ' + warp)
  }
})

test('fast samples attenuate the folded fourth harmonic and keep the fundamental', () => {
  for (const rate of [44100, 48000]) {
    const [out] = play({ ...sample, tone: 2, octave: 3 }, { rate, seconds: 0.05, notes: [{ ...hit, note: 88 }] })
    const f = 440 * 2 ** ((88 + 36 - 69) / 12)
    const mag = hz => {
      let real = 0, imag = 0
      const n = Math.round(0.04 * rate)
      for (let i = 0; i < n; i++) {
        const x = out[i] * (1 - Math.cos(2 * Math.PI * i / (n - 1)))
        const angle = 2 * Math.PI * hz * i / rate
        real += x * Math.cos(angle)
        imag += x * Math.sin(angle)
      }
      return 2 * Math.hypot(real, imag) / n
    }
    assert.ok(mag(f) > 0.05)
    assert.ok(mag(rate - 4 * f) < mag(f) * 0.01)
  }
})

test('fast samples and reversed loops suppress images near four times the output rate', () => {
  const rate = 48000
  for (const [stride, mode, base] of [[8, 0, 220], [12.5, 0, 160], [16, 0, 220], [32, 1, 220], [64, 1, 110]]) {
    // The high tone used to alias to 3840 Hz before the low-pass ran.
    const high = (4 * rate - 3840) / stride
    const source = Float32Array.from({ length: 48000 }, (_, i) =>
      .30 * Math.sin(2 * Math.PI * base * i / rate) + .15 * Math.sin(2 * Math.PI * high * i / rate))
    // Sound in the opposite channel lives entirely outside the trim.
    const excluded = new Float32Array(source.length).fill(1).fill(0, 4800, 43200)
    const s = settingsFor({ ...sample, mode, reverse: mode, root: 57, snap: 0,
      start: 10, end: 90, linkStart: 1, loopEnd: 100, seam: 0 })
    const reader = new Reader(rate)
    reader.receive({ type: 'load', s, audio: [source, excluded], bank: { table: new Float32Array(), usable: false } })
    reader.receive({ type: 'down', midi: 57 + 12 * Math.log2(stride), key: 'high', velocity: 127 })
    const left = new Float32Array(1300), right = left.slice()
    reader.render(left, right)
    assert.ok(silent(right), `trim at ${stride}`)
    // After the onset, both frequencies fit a whole number of cycles.
    const out = left.subarray(100)
    const magnitude = hz => {
      const sum = fn => out.reduce((a, x, i) => a + x * fn(2 * Math.PI * hz * i / rate), 0)
      return 2 * Math.hypot(sum(Math.cos), sum(Math.sin)) / out.length
    }
    assert.ok(magnitude(base * stride) > .25, `fundamental at ${stride}`)
    assert.ok(magnitude(3840) < .001, `folded image at ${stride}`)
  }
})

test('reloading the same PCM buffers discards filtered levels from the previous recording', () => {
  const reader = new Reader(48000)
  const s = settingsFor({ ...sample, root: 48, mode: 1, linkStart: 1, loopEnd: 100, seam: 0 })
  const audio = [new Float32Array(48000), new Float32Array(48000)]
  for (const channel of [0, 1]) {
    for (const [i, samples] of audio.entries()) samples.fill(i === channel ? .75 : 0)
    reader.receive({ type: 'load', audio, s, bank: { table: new Float32Array(), usable: false } })
    reader.receive({ type: 'down', midi: 108, key: 'high', velocity: 127 })
    const out = [new Float32Array(960), new Float32Array(960)]
    reader.render(...out)
    assert.ok(active(out[channel]))
    assert.ok(silent(out[1 - channel]))
  }
})

test('the fast Warp filter uses whole sample indices when a short loop limits its crossfade', () => {
  // The 256-frame loop caps a 12 ms crossfade at 115.2 frames.
  const audio = [new Float32Array(512).fill(.5)]
  for (const reverse of [0, 1]) {
    const s = settingsFor({ ...sample, root: 48, mode: 1, warp: 1, warpQuality: 0, warpProtect: 0,
      loopStart: 25, loopEnd: 75, linkStart: 0, snap: 0, seam: 12, reverse })
    const reader = new Reader(48000)
    reader.receive({ type: 'load', audio, s, bank: { table: new Float32Array(), usable: false } })
    reader.receive({ type: 'down', midi: 72, key: 'high', velocity: 127 })
    const left = new Float32Array(2048)
    reader.render(left, left.slice())
    assert.ok(active(left) && left.every(Number.isFinite))
  }
})

test('short high-pitched grains bound the splice work and never read beyond the trim', () => {
  const audio = new Float32Array(192000).fill(1, 1920)
  const s = settingsFor({ ...sample, end: 1, warp: 2, octave: 3, transpose: 24 })
  const reader = new Reader(48000)
  reader.receive({ type: 'load', audio: [audio], s, bank: { table: new Float32Array(0), usable: false } })
  reader.receive({ type: 'down', midi: 96, key: 'x', velocity: 127 })
  const warp = reader.voices[0].warp
  const splice = warp.splice
  let calls = 0
  warp.splice = function (...args) {
    calls++
    return splice.apply(this, args)
  }
  const out = new Float32Array(4096)
  reader.render(out, new Float32Array(out.length))
  assert.ok(silent(out))
  assert.ok(calls > 0 && calls <= out.length / 32)
})

test('a loop played high never draws on the recording before its start', () => {
  // The first quarter sounds and the loop, 25 to 75 percent, is silent. So are its repeats.
  const quiet = new Float32Array(4096).fill(1, 0, 1024)
  const tone = Float32Array.from({ length: 4096 }, (_, i) => Math.sin((i * Math.PI) / 32))
  const repeats = (pcm, midi, changes) => {
    const reader = new Reader(48000)
    reader.receive({
      type: 'load', audio: [changes.reverse ? pcm.slice().reverse() : pcm], bank: { table: new Float32Array(0), usable: false },
      s: settingsFor({ ...sample, root: 48, mode: 1, snap: 0, linkStart: 0, loopStart: 25, loopEnd: 75, seam: 0, ...changes }),
    })
    reader.receive({ type: 'down', midi, key: 'x', velocity: 127 })
    const out = new Float32Array(20000)
    reader.render(out, new Float32Array(out.length))
    // The sound before the loop is over by then, even in a stretched grain.
    return out.subarray(10000).reduce((high, x) => Math.max(high, Math.abs(x)), 0)
  }
  for (const changes of [{}, { pingPong: 1 }, { seam: 10 }, { warp: 1 }, { warp: 1, pingPong: 1 }, { warp: 1, seam: 10 }])
    for (const reverse of [0, 1])
      // The same pitch, and then two, four and eight times the recorded speed.
      for (const midi of [48, 60, 72, 84]) {
        const name = JSON.stringify({ ...changes, reverse, midi })
        assert.ok(repeats(quiet, midi, { ...changes, reverse }) < 1e-3, 'silent ' + name)
        assert.ok(repeats(tone, midi, { ...changes, reverse }) > 0.9, 'sounding ' + name)
      }
})

test('zero-detune unison is phase coherent across the handoff and a live count change', () => {
  const patch = { ...initialWave, detune: 0, motion: 0, handoff: 180 }
  const audio = toneAudio(0), s = settingsFor(patch)
  const bank = buildTable(audio, 48000, s)
  const output = change => {
    const reader = new Reader(48000)
    reader.receive({ type: 'load', audio, s, bank })
    reader.receive({ type: 'down', key: 'held', midi: 48, velocity: 127 })
    reader.render(new Float32Array(12000), new Float32Array(12000))
    if (change) reader.receive({ type: 'set', s: settingsFor({ ...patch, ...change }) })
    const left = new Float32Array(1024)
    reader.render(left, new Float32Array(1024))
    return left
  }
  const solo = output()
  assert.ok(active(solo))
  assert.deepEqual(output({ unison: 2 }), solo)
  assert.equal(output({ unison: 5, detune: 20 })[0], solo[0])
  assert.deepEqual(play({ ...patch, unison: 5 }), play(patch))
})

test('fractional attacks, key release, expression and zero velocity follow the delivered score', () => {
  for (const notes of [[], [{ ...hit, velocity: 0 }], [{ ...hit, length: 0 }]])
    assert.ok(play(initialWave, { notes }).every(silent))
  assert.ok(play({ ...sample, level: 0 }).every(silent))
  const [gated] = play({ ...sample, gate: 1, release: 10 }, {
    notes: [{ ...hit, at: 0.5, length: 0.5 }],
  })
  assert.ok(silent(gated.subarray(0, 3000)))
  assert.ok(active(gated.subarray(3000, 6000)))
  assert.ok(silent(gated.subarray(6480)))
  const [left, right] = play({ ...sample, route1Source: 8, route1Target: 5, route1Depth: 100 }, {
    controls: [{ at: 0.5, cc: 1, value: 127 }],
  })
  assert.ok(active(left.subarray(0, 3000)) && silent(left.subarray(3000)))
  assert.ok(active(right.subarray(3000)))
})

test('Bend range applies to normalized Reader input while scored bends stay in semitones', () => {
  const patch = { ...oneWave.presets[1].patch, mode: 0 }
  const score = (bendRange, curves) => {
    const left = new Float32Array(1024)
    oneWave.render({ ...patch, bendRange }, {
      left, right: new Float32Array(left.length), rate: 12000, root: 440, tempo: 120, length: 4,
      channel: 1, scheduled: true, controls: [], sources: [],
      notes: [{ at: 0, note: 60, velocity: 105, length: 2, bend: 3, curves }],
    })
    return left
  }
  const curves = { bend: [1, 5, 24] }
  assert.deepEqual(score(1), score(48))
  assert.deepEqual(score(1, curves), score(48, curves))
  assert.notDeepEqual(score(1), score(1, curves))
  const live = (bendRange, bend) => {
    const reader = new Reader(48000)
    const bank = { table: new Float32Array(0), usable: false }
    reader.receive({ type: 'load', s: settingsFor({ ...patch, bendRange }), audio: toneAudio(patch.tone), bank })
    reader.receive({ type: 'expression', bend, wheel: 0 })
    reader.receive({ type: 'down', key: 'live', midi: 48, velocity: 105 })
    const left = new Float32Array(1024)
    reader.render(left, new Float32Array(left.length))
    return left
  }
  assert.deepEqual(live(1, 0), live(48, 0))
  assert.notDeepEqual(live(1, 100), live(48, 100))
})

test('One Wave interpolates expression and keeps the same ramp when a note is trimmed', () => {
  const s = settingsFor({ ...sample, mode: 1, route1Source: 9, route1Target: 4, route1Depth: -100 })
  const bank = { table: new Float32Array(0), usable: false }
  const ramp = (length, bend, pressure) => {
    const reader = new Reader(48000)
    reader.receive({ type: 'load', s, audio: toneAudio(0), bank })
    const curves = { bend: [0, bend], pressure: [0, pressure] }
    reader.receive({ type: 'down', key: 'a', midi: 48, velocity: 127, hit: { ...hit, curves }, length })
    const left = new Float32Array(1201)
    reader.render(left, left.slice())
    const voice = reader.voices[0]
    assert.ok(Math.abs(voice.speed - 2 ** (3 / 12)) < 1e-10)
    assert.ok(Math.abs(voice.mod.volume - (1 - 30 / 127)) < 1e-10)
    return left
  }
  assert.deepEqual(ramp(4800, 12, 120), ramp(2400, 6, 60))
})

test('a held note outlives released notes when the voices run out', () => {
  const patch = { ...initialWave, ...oneWave.presets[0].patch, voices: 8, gate: 1, release: 1500 }
  // Hold one low note while eight very soft short ones pass above it.
  const held = { at: 0, length: 30, note: 48, velocity: 110 }
  const short = Array.from({ length: 8 }, (_, i) => ({ at: 2 + i * 0.5, length: 0.4, note: 72 + i, velocity: 1 }))
  const render = notes => play(patch, { seconds: 4, length: 32, notes })[0]
  const level = data => {
    const w = (2 * Math.PI * 440 * 2 ** ((48 - 69) / 12)) / 48000
    let c = 0, q = 0
    for (let i = 144000; i < 153600; i++) {
      c += data[i] * Math.cos(w * i)
      q += data[i] * Math.sin(w * i)
    }
    return Math.hypot(c, q) / 4800
  }
  const alone = level(render([held]))
  assert.ok(alone > 0.01)
  assert.ok(level(render([held, ...short])) > alone / 2, 'The held note was cut')
})

test('the last sample frees its slot before a simultaneous attack and silent steals keep the mono tail', () => {
  const notes = [hit, { ...hit, note: 72, at: 1 }, { ...hit, note: 84, at: 9 }]
  const run = { notes, seconds: 2, length: 16 }
  const [two] = play({ ...sample, voices: 2 }, run)
  assert.ok(active(two.subarray(80000, 92000)))
  assert.deepEqual(two, play({ ...sample, voices: 3 }, run)[0])
  const chord = n => play({ ...sample, voices: 1 }, {
    notes: [hit, ...Array.from({ length: n }, (_, i) => ({ ...hit, note: 72 - n + i, at: 1 }))],
  })
  assert.deepEqual(chord(9), chord(1))
})

test('Play tail releases the current splice and folded grains without jumping at key-up', () => {
  const p = { ...sample, mode: 1, playTail: 1, release: 1000, grainMs: 40, warpSpray: 0, warpDrift: 0, warpReverse: 0 }
  for (const [warp, warpStyle] of [[0, 0], [1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5]]) {
    for (const [loopStart, loopEnd, seam, length] of [[1, 3, 0, 3], [5, 22, 12, 7]]) {
      const at = length * 6000
      const [a] = play({ ...p, warp, warpStyle, loopStart, loopEnd, seam }, {
        notes: [{ ...hit, length }], seconds: length / 8 + 0.015, length: 8,
      })
      let step = 0
      for (let i = at - 400; i < at; i++) step = Math.max(step, Math.abs(a[i] - a[i - 1]))
      assert.ok(step > 0 && Math.abs(a[at] - a[at - 1]) < step * 1.5, [warp, warpStyle, seam].join(' '))
    }
  }
})

test('loop and wavetable sustain beyond the sample trim, and warp follows host tempo', () => {
  const trimmed = { ...sample, end: 2, handoff: 0 }
  const [plain, loop, wave] = [0, 1, 2].map(mode => play({ ...trimmed, mode })[0].subarray(4800))
  assert.ok(silent(plain))
  assert.ok(active(loop) && active(wave))
  assert.notDeepEqual(loop, wave)
  for (const warp of [2, 3]) {
    const patch = { ...trimmed, warp, warpBeats: 0.25 }
    const [slow] = play(patch, { tempo: 120 })
    const [fast] = play(patch, { tempo: 240 })
    assert.ok(active(fast.subarray(0, 2700)))
    assert.ok(silent(fast.subarray(3050)))
    assert.ok(active(slow.subarray(3200, 5600)) && silent(slow.subarray(6050)))
  }
})

test('a short One Wave strike between cursor samples has its own start and stop', () => {
  const player = new EventTarget()
  const patch = { ...sample, start: 0, end: 1, snap: 0, warp: 4, warpRatio: 25 }
  const run = { notes: [{ ...hit, at: 0.04 }] }
  const heard = play(patch, { ...run, player })
  assert.deepEqual(heard, play(patch, run))
  assert.ok(active(heard[0].subarray(300, 700)))
  const head = ms => oneWave.face({
    patch, tempo: 120, notes: run.notes, length: 4, player, channel: 1, now: () => ms / 125,
    audition: { events: player, root: 440 }, html: (strings, ...values) => values[strings.findIndex(s => s.endsWith('.playhead='))],
  })
  assert.equal(head(4), undefined)
  assert.equal(head(10)?.index, 0)
  assert.equal(head(17), undefined)
})

test('the cursor returns to a held loop as soon as an overlapping strike fades', () => {
  const player = new EventTarget()
  const patch = { ...sample, mode: 1, release: 1 }
  const notes = [{ ...hit, length: 1 }, { ...hit, note: 60, at: 0.04, length: 0.04 }]
  assert.deepEqual(play(patch, { notes, player }), play(patch, { notes }))
  const head = ms => oneWave.face({
    patch, tempo: 120, notes, length: 4, player, channel: 1, now: () => ms / 125,
    audition: { events: player, root: 440 }, html: (strings, ...values) => values[strings.findIndex(s => s.endsWith('.playhead='))],
  })
  assert.equal(head(4)?.index, 0)
  assert.equal(head(10)?.index, 1)
  assert.equal(head(11)?.index, 0)
  assert.equal(head(17)?.index, 0)
})

test('One Wave display tracks reflected loops and leaves every output frame unchanged', () => {
  const player = new EventTarget()
  const base = { ...sample, mode: 1, end: 10, loopStart: 10, loopEnd: 50, pingPong: 1, seam: 0 }
  for (const warp of [0, 1, 2, 3, 4]) {
    const patch = { ...base, warp, warpBeats: 0.8125, warpRatio: 100, warpStyle: 4 }
    const run = { seconds: 0.4, rate: 24000, notes: [hit] }
    assert.deepEqual(play(patch, { ...run, player }), play(patch, run))
    const head = t => oneWave.face({
      patch, tempo: 120, notes: run.notes, length: 4, player, channel: 1, now: () => t * 8,
      audition: { events: player, root: 440 }, html: (strings, ...values) => values[strings.findIndex(s => s.endsWith('.playhead='))],
    })
    assert.ok(head(0.1).source < head(0.2).source)
    assert.ok(head(0.3).source < head(0.2).source)
    assert.ok(head(0.3).source > 10)
  }
})

test('One Wave preserves a held note through the last frame of a print or a host join', () => {
  const patch = { ...sample, mode: 1 }
  for (const rate of [24000, 48000]) {
    const size = rate / 4
    const left = new Float32Array(size), right = new Float32Array(size)
    renderWave(patch, {
      rate, root: 440, length: 4, channel: 1, tempo: 120, scheduled: true,
      notes: [hit], controls: [], sources: [], left, right,
    }, toneAudio(patch.tone))
    const edge = Math.round(rate * 0.002)
    const print = play(patch, { rate, loop: false })
    const joined = play(patch, { rate, loop: true, open: true })
    const closed = play(patch, { rate, loop: true })
    for (const [ear, raw] of [left, right].entries()) {
      assert.ok(active(raw.subarray(-edge)))
      assert.deepEqual(print[ear].subarray(-edge), raw.subarray(-edge))
      assert.deepEqual(joined[ear].subarray(-edge), raw.subarray(-edge))
      assert.deepEqual(closed[ear].subarray(0, -edge), raw.subarray(0, -edge))
      assert.equal(Math.abs(closed[ear].at(-1)), 0)
    }
  }
})

test('a fresh strike can steal the ringing One Wave voice on the next lap without losing the cursor', () => {
  const player = new EventTarget()
  const sequence = new StepSequence()
  sequence.clock(120, 4)
  const notes = [{ ...hit, at: .5, length: .5 }, { ...hit, at: 3.5, length: .5, note: 55 }]
  sequence.setNotes(1, { length: 4, notes })
  sequence.editChain(1, { add: 'onewave' })
  const song = { sequence, receiver: { tuning: 440 }, clips: { events: player } }
  const lap = 24000
  for (const mode of [0, 1, 2]) {
    const patch = { ...initialWave, mode, voices: 1, release: 500 }
    sequence.editChain(1, { configure: 'onewave', patch })
    const live = renderDevices(song, song, [], true).find(p => p.source === 'Synth')
    const score = sequence.score(1)
    const head = oneWave.face({
      ...score, patch, player, now: () => 3.6, audition: { events: player, root: 440 },
      html: (strings, ...values) => values[strings.findIndex(s => s.endsWith('.playhead='))],
    })
    assert.equal(head?.index, 1, 'the panel follows the last strike of the first lap')
    const longer = new StepSequence()
    longer.replaceFrom(sequence)
    // Write the next strike out explicitly so the reference never loops.
    longer.setNotes(1, { length: 8, notes: [...notes, { ...notes[0], at: 4.5 }] })
    const copy = { ...song, sequence: longer }
    const next = renderDevices(copy, copy, [], false).find(p => p.source === 'Synth')
    assert.equal(next.opening, undefined)
    for (const side of [0, 1]) {
      const data = live.buffer.getChannelData(side)
      assert.ok(active(data.subarray(lap, lap + 480)))
      const end = lap + 6000
      assert.deepEqual(data.subarray(0, end), next.buffer.getChannelData(side).subarray(0, end))
    }
  }
})

test('Music loop and print use the same strip, patch, sound, mute and bypass', () => {
  const sequence = new StepSequence()
  sequence.clock(240, 2)
  sequence.setStep(1, 1, { note: 48, velocity: 100, gate: 90 })
  sequence.editChain(1, { add: 'onewave' })
  const song = { sequence, receiver: { tuning: 440 } }
  const render = loop => renderDevices(song, song, [], loop)
  const signal = loop => render(loop).find(p => p.channel === 1 && p.source === 'Synth').buffer.data
  const saved = JSON.stringify(sequence.chain(1))
  const first = signal(false)
  assert.ok(first.every(active))
  // The first pass plays uncut. Its last note is still sounding as the
  // transport starts the next pass, before the next strike.
  const repeating = signal(true)
  for (const [ear, printed] of first.entries()) {
    const loop = repeating[ear]
    assert.deepEqual(loop.subarray(0, printed.length), printed)
    assert.ok(active(loop.subarray(printed.length, printed.length + 480)))
  }
  sequence.editChain(1, { configure: 'onewave', patch: oneWave.presets[1].patch })
  assert.notDeepEqual(signal(false), first)
  sequence.setChain(1, JSON.parse(saved))
  assert.deepEqual(signal(false), first)
  sequence.setChannel(1, { expression: 0 })
  assert.ok(signal(true).every(silent))
  sequence.setChannel(1, { expression: 127, mute: true })
  assert.equal(render(false).length, 0)
  sequence.setChannel(1, { mute: false })
  sequence.editChain(1, { bypass: 'onewave', off: true })
  assert.equal(render(true).length, 0)
})

test('One Wave edits keep stretch neutral by default and check its ranges', () => {
  const patch = { mode: 1, warp: 2, warpStyle: 1, warpAnchor: 21.3, grainMs: 25 }
  const sequence = new StepSequence()
  sequence.editChain(1, { add: 'onewave' })
  sequence.editChain(1, { configure: 'onewave', patch })
  const full = sequence.chain(1).patches.onewave
  assert.deepEqual(full, { ...initialWave, ...patch })
  assert.equal(full.warpRatio, 100)
  assert.equal(settingsFor({ ...full, warpRatio: 50.1 }).patch.warpRatio, 50.1)
  assert.deepEqual(play(full), play(patchFor(oneWave, patch)))
  for (const invalid of [{ warp: 5 }, { warpStyle: 6 }, { warpRatio: 801 }, { warpDensity: 1 }])
    assert.throws(() => patchFor(oneWave, invalid), RangeError)
})

test('free stretch changes trim length independently of project tempo, with six distinct outputs', () => {
  const notes = [{ ...hit, length: 32 }]
  const p = { ...sample, warp: 4, start: 25, end: 27.5, snap: 0, grainMs: 12 }
  for (const warpRatio of [25, 73.5, 100, 325, 800]) {
    const frames = Math.round(4800 * warpRatio / 100)
    const render = tempo => play({ ...p, warpRatio }, { notes, seconds: (frames + 1024) / 48000, tempo })[0]
    const slow = render(77)
    assert.deepEqual(slow, render(193))
    assert.ok(active(slow.subarray(frames - 128, frames)), 'premature stop at ' + warpRatio)
    assert.ok(silent(slow.subarray(frames + 1)), 'tail at ' + warpRatio)
  }
  const sounds = Array.from({ length: 6 }, (_, warpStyle) => {
    const patch = { ...p, end: 48, warpRatio: 325, warpStyle, warpAnchor: 26, warpTarget: 64 }
    const [out] = play(patch, { notes })
    assert.ok(active(out))
    assert.deepEqual(out, play(patch, { notes })[0])
    return out
  })
  for (const [i, s] of sounds.entries()) for (let j = 0; j < i; ++j) {
    const delta = s.reduce((sum, v, k) => sum + Math.abs(v - sounds[j][k]), 0) / s.length
    assert.ok(delta > 0.001, 'warp styles ' + i + ' and ' + j)
  }
})

test('Mirror and Cloud start without a click where the second grain takes over', () => {
  for (const mode of [0, 1]) for (const [warpStyle, warpDensity] of [[5, 4], [4, 2]]) for (let tone = 0; tone < waveTones.length; tone++) {
    const { root } = waveTones[tone]
    const [out] = play({ ...initialWave, mode, tone, root, warp: 4, warpStyle, warpDensity }, { notes: [{ at: 0, length: 4, note: root, velocity: 100 }] })
    // Two 45 ms grains overlap, so the next one takes over after 22.5 ms.
    const hop = 1080
    const step = (from, to) => {
      let most = 0
      for (let i = from; i < to; i++) most = Math.max(most, Math.abs(out[i] - out[i - 1]))
      return most
    }
    // Bright tones have steep edges of their own, so compare with the rest of the note.
    const usual = step(hop + 100, hop + 4000)
    assert.ok(usual > 0 && step(hop - 3, hop + 4) < 2 * usual, [mode, warpStyle, waveTones[tone].title, step(hop - 3, hop + 4) / usual].join(' '))
  }
})

test('the reader keeps a single held note through warp changes at three output rates', () => {
  for (const rate of [44100, 48000, 96000]) {
    const reader = new Reader(rate)
    const s = settingsFor({ ...sample, mode: 1, warp: 4, release: 2, reverse: 1, pingPong: 1 })
    reader.receive({ type: 'load', s, audio: toneAudio(0), bank: { table: new Float32Array(0), usable: false } })
    reader.receive({ type: 'down', midi: 48, velocity: 127, key: 'held' })
    const voice = reader.voices[0]
    const render = () => {
      const left = new Float32Array(4096)
      reader.render(left, new Float32Array(left.length))
      assert.ok(left.every(Number.isFinite))
      return left
    }
    render()
    for (const warpStyle of [3, 4, 5, 0, 1, 2]) {
      const { pos, time } = voice
      const patch = { ...s.patch, warpStyle, warpRatio: 45 + 80 * warpStyle, warpAnchor: 24,
        warpTarget: 76 - warpStyle * 7, warpDensity: 8, warpDrift: 100, warpSpray: 200 }
      reader.receive({ type: 'set', s: settingsFor(patch) })
      assert.equal(reader.voices.length, 1)
      assert.equal(reader.voices[0], voice)
      assert.equal(voice.time, time)
      assert.ok(Math.abs(voice.pos - pos) < 1e-6)
      assert.ok(active(render()), 'silent warp style ' + warpStyle)
      assert.equal(voice.time, time + 4096)
    }
    reader.receive({ type: 'up', key: 'held' })
    render()
    assert.equal(reader.voices.length, 0)
  }
})

test('free stretch follows keyboard pitch instead of coupling it to duration', () => {
  const source = Float32Array.from({ length: 24000 }, (_, i) => 0.3 * Math.sin(2 * Math.PI * 220 * i / 48000))
  for (const [warpRatio, transpose] of [[25, 12], [73.5, 0], [225, -12], [800, 7]]) {
    const reader = new Reader(48000)
    const s = settingsFor({ ...sample, root: 57, transpose, warp: 4, warpRatio, start: 10, end: 90, snap: 0 })
    reader.receive({ type: 'load', s, audio: [source], bank: { table: new Float32Array(0), usable: false } })
    reader.receive({ type: 'down', midi: 57, velocity: 127, key: 'test' })
    const count = Math.round(19200 * warpRatio / 100)
    const out = new Float32Array(count + 512)
    reader.render(out, new Float32Array(out.length))
    assert.ok(active(out.subarray(count - 128, count)) && silent(out.subarray(count + 1)))
    const rising = []
    for (let i = Math.floor(0.15 * count); i < 0.85 * count; ++i) {
      if (out[i - 1] <= 0 && out[i] > 0) rising.push(i - out[i] / (out[i] - out[i - 1]))
    }
    assert.ok(rising.length > 6)
    const hz = 48000 * (rising.length - 1) / (rising.at(-1) - rising[0])
    assert.ok(Math.abs(hz / (220 * 2 ** (transpose / 12)) - 1) < 0.01, String(hz))
  }
})

test('only a closed repeating pass fades the last two milliseconds', () => {
  for (const rate of [44100, 48000, 96000]) for (const mode of [0, 1, 2]) {
    const patch = { ...sample, mode, handoff: 0 }
    const n = Math.round(rate * 0.25)
    const frame = { rate, root: 440, length: 4, channel: 1, tempo: 120, scheduled: true,
      notes: [hit], controls: [], sources: [], left: new Float32Array(n), right: new Float32Array(n) }
    renderWave(patch, frame, toneAudio(patch.tone))
    const raw = [frame.left, frame.right]
    const edge = Math.round(rate * 0.002)
    assert.ok(raw.every(x => active(x.subarray(n - edge))))
    assert.deepEqual(play(patch, { rate, loop: false }), raw)
    assert.deepEqual(play(patch, { rate, loop: true, open: true }), raw)
    const loop = play(patch, { rate, loop: true })
    for (const i of [0, 1]) {
      assert.deepEqual(loop[i].subarray(0, n - edge), raw[i].subarray(0, n - edge))
      assert.ok(loop[i].subarray(n - edge).some((x, j) => Math.abs(x) < Math.abs(raw[i][n - edge + j])))
    }
  }
})

const heldWave = { ...sample, mode: 2, motion: 0, filter: 0, handoff: 0 }

test('changing to a stretched sample leaves held wavetable voices and their fallback untouched', () => {
  const audio = toneAudio(0)
  const s = settingsFor({ ...heldWave, end: 2 })
  const bank = buildTable(audio, 48000, s)
  assert.ok(bank.usable)
  for (const usable of [true, false]) {
    const reader = new Reader(48000)
    reader.receive({ type: 'load', audio, s, bank: { ...bank, usable } })
    reader.receive({ type: 'down', key: 'held', midi: 48, velocity: 127 })
    reader.render(new Float32Array(1200), new Float32Array(1200))
    const held = reader.voices[0]
    assert.equal(held.mode, usable ? 'wave' : 'sample')
    reader.receive({ type: 'set', s: settingsFor({ ...s.patch, mode: 0, warp: 4, warpRatio: 25 }) })
    assert.equal(held.warp, undefined)
    const left = new Float32Array(4096)
    reader.render(left, left.slice())
    assert.ok(active(left.subarray(1600, 2000)))
    assert.equal(active(left.subarray(3000)), usable)
    reader.receive({ type: 'down', key: 'sample', midi: 52, velocity: 127 })
    assert.ok(reader.voices.at(-1).warp)
  }
})

test('a release ending at note-on cannot start a glide or occupy a voice', () => {
  const patch = { ...heldWave, glide: 100, release: 10 }
  for (const rate of [44100, 48000, 96000]) {
    const first = { ...hit, note: 45, length: .8 }
    for (const offset of [-1, 0, 1]) {
      const start = Math.round(rate * .11) + offset
      const next = { ...hit, note: 81, at: 8 * start / rate }
      const render = notes => play(patch, { rate, notes })[0].subarray(start)
      const solo = render([next])
      assert.ok(active(solo))
      const together = render([first, next])
      if (offset < 0) assert.ok(together.some((x, i) => Math.abs(x - solo[i]) > .1))
      else assert.ok(together.every((x, i) => x === solo[i]))
    }
  }
})

test('unison at zero detune follows the center oscillator through the handoff', () => {
  for (const handoff of [0, 170]) {
    const patch = { ...heldWave, handoff, detune: 0, width: 100 }
    const notes = [{ ...hit, note: 69 }]
    const mono = play({ ...patch, unison: 1 }, { notes })
    for (const unison of [2, 5]) {
      const pair = play({ ...patch, unison }, { notes })
      assert.ok(pair.every((x, i) => x.every((v, j) => v === mono[i][j])))
    }
  }
})

test('live pressure reaches a bent key until the note supplies its own pressure', () => {
  const s = settingsFor({ ...heldWave, route1Source: 9, route1Target: 4, route1Depth: -100 })
  const audio = toneAudio(0)
  const bank = buildTable(audio, 48000, s)
  const playHit = values => {
    const reader = new Reader(48000)
    reader.receive({ type: 'load', s, audio, bank })
    reader.receive({ type: 'expression', bend: 0, pressure: 1, wheel: 0 })
    reader.receive({ type: 'down', key: 'a', midi: 60, velocity: 127, hit: { ...hit, ...values } })
    const left = new Float32Array(4096)
    reader.render(left, left.slice())
    return left
  }
  assert.ok(silent(playHit({ bend: 1 })))
  assert.ok(silent(playHit({ curves: { bend: [1, 2] } })))
  assert.ok(active(playHit({ bend: 1, pressure: 0 })))
  assert.ok(active(playHit({ curves: { pressure: [0] } })))
})

test('fresh passes share only the trimmed built-in attack levels, never the reader output or editable audio', t => {
  const patch = { ...heldWave, root: 48, handoff: 170, start: 10, end: 90 }
  const audio = toneAudio(patch.tone)
  const render = Reader.prototype.renderBlock
  let attack
  t.mock.method(Reader.prototype, 'renderBlock', function (...args) {
    attack ??= this.voices[0]?.onset
    return render.apply(this, args)
  })
  function pass(source, controls = {}, rate = 48000) {
    const left = new Float32Array(2048), right = left.slice()
    attack = undefined
    renderWave({ ...patch, ...controls }, {
      rate, root: 440, tempo: 120, notes: [{ ...hit, note: 84 }], left, right,
    }, source)
    assert.ok(attack?.left.length > 1)
    return { attack, left, right }
  }
  const first = pass(audio)
  const saved = [first.attack.a, first.attack.b]
  const second = pass(audio, { unison: 3, filter: 1 }, 44100)
  assert.notEqual(second.attack, first.attack)
  assert.equal(second.attack.left, first.attack.left)
  assert.equal(second.attack.right, second.attack.left)
  assert.deepEqual([first.attack.a, first.attack.b], saved)

  const reversed = pass(audio, { root: 51, tune: 13, reverse: 1 })
  assert.equal(reversed.attack.left, first.attack.left)

  const trimmed = pass(audio, { start: 30, reverse: 1 })
  assert.notEqual(trimmed.attack.left, first.attack.left)
  const again = pass(audio)
  assert.notEqual(again.attack.left, first.attack.left, 'only the most recent bank is retained')
  assert.deepEqual(again.left, first.left)
  assert.deepEqual(again.right, first.right)

  const editable = [audio[0].slice(), audio[0].slice()]
  const original = pass(editable)
  assert.deepEqual(original.left, first.left)
  editable[0].fill(0)
  const changed = pass(editable)
  assert.notEqual(changed.attack.left, original.attack.left)
  assert.ok(silent(changed.left) && active(changed.right))
  assert.deepEqual(changed.right, original.right)
})

test('One Wave shares the matching panel and playback extraction and keeps their trim caches independent', t => {
  const patch = { ...initialWave, tone: 7, root: 62, start: 11.3, end: 82.6 }
  const other = { ...patch, start: 24.7 }
  const audio = toneAudio(patch.tone)
  const frame = {
    rate: 48000, root: 440, tempo: 120, notes: [hit],
    left: new Float32Array(512), right: new Float32Array(512),
  }
  const hypot = t.mock.method(Math, 'hypot', Math.hypot)
  function builds(run, expected) {
    hypot.mock.resetCalls()
    run()
    assert.equal(hypot.mock.callCount(), expected * 32 * 64)
  }

  let preview
  builds(() => { preview = wavePreview(audio, settingsFor(patch)) }, 1)
  assert.equal(preview.table.length, 32 * 512)
  const display = preview.table.slice()
  preview.table.fill(0)
  builds(() => renderWave(patch, frame, audio), 0)
  const sound = frame.left.slice()
  assert.ok(active(sound))

  builds(() => renderWave(other, frame, audio), 1)
  builds(() => {
    assert.deepEqual(wavePreview(audio, settingsFor(patch)).table, display)
  }, 0)
  builds(() => renderWave(other, frame, audio), 0)
  builds(() => wavePreview(audio, settingsFor(other)), 0)
  builds(() => renderWave(patch, frame, audio), 1)
  assert.deepEqual(frame.left, sound)

  const editable = [audio[0].slice()]
  assert.ok(wavePreview(editable, settingsFor(patch)).usable)
  editable[0].fill(0)
  assert.equal(wavePreview(editable, settingsFor(patch)).usable, false)
})

test('fast wavetable attacks stay inside their trim, including stereo and reverse playback', () => {
  const audio = [1, -1].map(sign => {
    const side = new Float32Array(32000).fill(sign)
    side.fill(0, 8000, 24000)
    return side
  })
  // Use an active table so the raw attack must exercise the wavetable filter.
  const bank = buildTable(toneAudio(0), 48000, settingsFor(heldWave))
  for (const reverse of [0, 1]) {
    const s = settingsFor({ ...heldWave, root: 48, snap: 0, start: 25, end: 75, handoff: 170, reverse })
    const reader = new Reader(48000)
    reader.receive({ type: 'load', s, audio, bank })
    reader.receive({ type: 'down', midi: 96, key: 'test', velocity: 127 })
    const left = new Float32Array(600), right = left.slice()
    reader.render(left, right)
    assert.ok(silent(left) && silent(right))
  }
})

test('dropping a detuned stack near Nyquist sounds the same across render block sizes', () => {
  const patch = { ...heldWave, octave: 2, unison: 5, detune: 50, width: 100 }
  const s = settingsFor(patch), audio = toneAudio(patch.tone)
  const bank = buildTable(audio, 48000, s)
  for (const rate of [44100, 48000, 96000]) {
    const output = block => {
      const reader = new Reader(rate)
      reader.receive({ type: 'load', audio, bank, s })
      reader.receive({ type: 'down', key: 'top', midi: 127, velocity: 127 })
      reader.render(new Float32Array(8192), new Float32Array(8192))
      reader.receive({ type: 'set', s: settingsFor({ ...patch, unison: 1 }) })
      const left = new Float32Array(1024), right = left.slice()
      for (let i = 0; i < left.length; i += block)
        reader.render(left.subarray(i, i + block), right.subarray(i, i + block))
      assert.ok(active(left) && active(right))
      return [left, right]
    }
    assert.deepEqual(output(31), output(1024))
  }
})

test('rapid unison edits finish the current fade and keep only the last change', () => {
  const patch = { ...heldWave, root: 57, position: 0, unison: 5, detune: 50, width: 100 }
  const s = settingsFor(patch)
  const audio = [Float32Array.from({ length: 48000 }, (_, i) => .65 * Math.sin(2 * Math.PI * 220 * i / 48000))]
  const bank = buildTable(audio, 48000, s)
  for (const rate of [44100, 48000, 96000]) {
    const fade = Math.round(rate * .004)
    const playEdits = (rapid, last) => {
      const reader = new Reader(rate)
      reader.receive({ type: 'load', s, audio, bank })
      reader.receive({ type: 'down', key: 'held', midi: 57, velocity: 127 })
      const warm = new Float32Array(Math.floor(.23 * rate))
      reader.render(warm, warm.slice())
      const set = unison => reader.receive({ type: 'set', s: settingsFor({ ...patch, unison }) })
      const left = new Float32Array(3 * fade), right = left.slice()
      const part = (a, b) => reader.render(left.subarray(a, b), right.subarray(a, b))
      set(2)
      if (rapid) {
        part(0, 31)
        set(3)
        part(31, 62)
        set(last)
        part(62, left.length)
      } else {
        part(0, fade)
        set(last)
        part(fade, left.length)
      }
      assert.ok(active(left) && active(right))
      return [left, right]
    }
    for (const last of [1, 4]) assert.deepEqual(playEdits(true, last), playEdits(false, last))
  }
})

test('a pitched stereo attack matches separate mono reads of each channel', () => {
  const audio = [181, 307].map(hz => Float32Array.from({ length: 32000 },
    (_, i) => .5 * Math.sin(2 * Math.PI * hz * i / 48000)))
  const bank = buildTable(toneAudio(0), 48000, settingsFor(heldWave))
  for (const reverse of [0, 1]) {
    const s = settingsFor({ ...heldWave, root: 48, snap: 0, start: 10, end: 90, handoff: 170, reverse })
    for (const midi of [55, 76]) {
      const play = channels => {
        const reader = new Reader(48000)
        reader.receive({ type: 'load', s, audio: channels, bank })
        reader.receive({ type: 'down', key: 'held', midi, velocity: 127 })
        const left = new Float32Array(1024), right = left.slice()
        reader.render(left, right)
        return [left, right]
      }
      const pair = play(audio)
      assert.ok(pair.every(active))
      for (const i of [0, 1]) assert.deepEqual(pair[i], play([audio[i]])[i])
    }
  }
})

test('a streaming trim edit refreshes new notes and preserves the wavetable on a held key', () => {
  const audio = [toneAudio(0)[0].slice(0, 24000)]
  audio[0].fill(0, 12000)
  const s = settingsFor({ ...heldWave, end: 50 })
  const quiet = settingsFor({ ...heldWave, start: 50 })
  const bank = buildTable(audio, 48000, s)
  const playKeys = edit => {
    const reader = new Reader(48000)
    reader.receive({ type: 'load', audio, s, bank })
    reader.receive({ type: 'down', key: 'held', midi: 48, velocity: 127 })
    reader.render(new Float32Array(4000), new Float32Array(4000))
    if (edit) {
      reader.receive({ type: 'set', s: quiet })
      reader.receive({ type: 'down', key: 'quiet', midi: 60, velocity: 127 })
      assert.equal(reader.voices.at(-1).mode, 'sample')
    }
    const out = new Float32Array(7000)
    reader.render(out, out.slice())
    assert.ok(active(out.subarray(6000)))
    return out
  }
  assert.deepEqual(playKeys(true), playKeys(false))
})

test('unison changes crossfade the original harmonic band on high notes', () => {
  const patch = { ...heldWave, tone: 2, position: 0, width: 100, detune: 50 }
  const audio = toneAudio(2), bank = buildTable(audio, 48000, settingsFor(patch))
  const playKey = (unison, next) => {
    const reader = new Reader(48000)
    reader.receive({ type: 'load', audio, bank, s: settingsFor({ ...patch, unison }) })
    reader.receive({ type: 'down', midi: 112, key: 'top', velocity: 127 })
    reader.render(new Float32Array(4614), new Float32Array(4614))
    if (next) reader.receive({ type: 'set', s: settingsFor({ ...patch, unison: next }) })
    const left = new Float32Array(256), right = left.slice()
    reader.render(left, right)
    return [left, right]
  }
  const solo = playKey(1), stack = playKey(5)
  const adding = playKey(1, 5), dropping = playKey(5, 1)
  for (const i of [0, 1]) {
    assert.equal(adding[i][0], solo[i][0])
    assert.notDeepEqual(adding[i].subarray(192), solo[i].subarray(192))
    // The center oscillator stays in phase while the detuned copies play.
    for (let j = 0; j < 192; j++) {
      const expected = stack[i][j] + (solo[i][j] - stack[i][j]) * j / 192
      assert.ok(Math.abs(dropping[i][j] - expected) < 1e-7)
    }
    assert.deepEqual(dropping[i].subarray(192), solo[i].subarray(192))
  }
})

test('the cursor returns to the older key at the natural end of a short sample', () => {
  const notes = [hit, { ...hit, note: 84, at: .04 }]
  const patch = { ...sample, end: 1 }
  const trace = { stride: 960, frames: [], points: [] }
  const render = display => {
    const left = new Float32Array(2100), right = left.slice()
    renderWave(patch, { left, right, notes, rate: 48000, root: 440, tempo: 120 }, toneAudio(0), display)
    return [left, right]
  }
  assert.deepEqual(render(trace), render())
  assert.deepEqual(trace.frames.slice(0, 4), [0, 240, 480, 960])
  assert.deepEqual(trace.points.slice(0, 4).map(p => p?.index), [0, 1, 0, 0])
  assert.equal(trace.points[2].source, 25)
  assert.equal(trace.points[2].waveform, .25)
})

test('the streaming reader uses its recording rate and reuses prepared banks across performance edits', () => {
  const reader = new Reader(48000, 440, 32000)
  const audio = [toneAudio(0)[0].slice(0, 12000)]
  const s = settingsFor(heldWave)
  const bank = buildTable(audio, reader.sourceRate, s)
  reader.receive({ type: 'load', s: settingsFor(sample), audio, bank: { table: new Float32Array(), usable: false } })
  reader.receive({ type: 'set', s })
  assert.ok(reader.usable)
  assert.deepEqual(reader.table, bank.table)
  const reverse = settingsFor({ ...heldWave, reverse: 1, root: 51, tune: 35 })
  const prepared = buildTable(audio, reader.sourceRate, reverse)
  reader.receive({ type: 'set', s: reverse, bank: prepared })
  assert.equal(reader.table, prepared.table)
  reader.receive({ type: 'set', s: settingsFor({ ...reverse.patch, position: 44, unison: 3 }) })
  assert.equal(reader.table, prepared.table)
  reader.receive({ type: 'set', s })
  assert.deepEqual(reader.table, bank.table)
})

test('FM shape edits refresh both ends of the phase interval on the first frame', () => {
  const audio = toneAudio(0)
  const patch = {
    ...heldWave, root: 57, tune: 0, transpose: 0, octave: 0, fine: 0, fm: 1,
    fmAmount: 73, fmFixed: 1, fmHz: 763, fmFine: 0, fmEnv: 0, pitchEnv: 0, modAmount: 0,
  }
  const s = settingsFor(patch)
  const bank = buildTable(audio, 48000, s)
  const reader = new Reader(48000)
  reader.receive({ type: 'load', s, audio, bank })
  reader.receive({ type: 'down', key: 'a', midi: 57, velocity: 121 })
  reader.render(new Float32Array(127), new Float32Array(127))
  const v = reader.voices[0]
  const step = patch.fmHz / 48000
  for (const [shape, area] of [
    [3, t => Math.min(t, 1 - t)],
    [2, t => t * (t - 1)],
    [1, t => Math.min(t, 1 - t) * (2 * t - 1)],
    [0, t => -Math.cos(t * 2 * Math.PI) / (2 * Math.PI)],
  ]) {
    reader.receive({ type: 'set', s: settingsFor({ ...patch, fmShape: shape }) })
    const at = v.fmPhase
    const mean = (area((at + step) % 1) - area(at)) / step
    reader.render(new Float32Array(1), new Float32Array(1))
    assert.ok(Math.abs(v.speed - (1 + 0.73 * mean)) < 1e-12, 'shape ' + shape)
  }
})

test('held notes follow pitch and volume routes sample by sample across live edits', () => {
  const audio = toneAudio(0)
  const patch = {
    ...heldWave, root: 57, route1Source: 9, route1Target: 1, route1Depth: 50,
    route2Source: 11, route2Target: 4, route2Depth: 40, modAmount: 100,
  }
  const s = settingsFor(patch)
  const bank = buildTable(audio, 48000, s)
  const run = (block, curves) => {
    const reader = new Reader(48000)
    reader.receive({ type: 'load', s, audio, bank })
    reader.receive({ type: 'down', key: 'a', midi: 57, velocity: 121, hit: { ...hit, bend: 2, curves }, length: 319 })
    const left = new Float32Array(480), right = left.slice()
    const render = (start, end) => {
      for (let i = start; i < end; i += block) {
        const stop = Math.min(end, i + block)
        reader.render(left.subarray(i, stop), right.subarray(i, stop))
      }
    }
    render(0, 127)
    // The static key route sets pitch while a slide curve can still affect volume.
    reader.receive({ type: 'set', s: settingsFor({ ...patch, route1Source: 7 }) })
    render(127, 255)
    reader.receive({ type: 'set', s: settingsFor({ ...patch, pitchEnv: 1, route1Source: 2 }) })
    render(255, left.length)
    return [left, right]
  }
  const pressure = [0, 115, 72], timbre = [63, 8, 125]
  for (const curves of [{ pressure }, { timbre }, { pressure, timbre }]) {
    assert.deepEqual(run(1, curves), run(480, curves))
  }
})

test('starting the noise index directly sounds like advancing through silent frames', () => {
  const s = settingsFor({ ...sample, route1Source: 10, route1Target: 5, route1Depth: 100 })
  const sound = (seed, warm) => {
    const reader = new Reader(48000)
    reader.receive({ type: 'load', s, audio: toneAudio(0), bank: { usable: false, table: new Float32Array() },
      seedFrame: warm ? 0 : seed })
    if (warm) reader.render(new Float32Array(seed), new Float32Array(seed))
    reader.clockFrame = 881
    reader.receive({ type: 'down', key: 'pad', midi: 48, velocity: 121 })
    const out = [new Float32Array(256), new Float32Array(256)]
    reader.render(...out)
    return out
  }
  for (const seed of [0, 1, 17, 128, 256]) assert.deepEqual(sound(seed, false), sound(seed, true))
  assert.notDeepEqual(sound(0, false), sound(17, false))
})

test('fixed voice pan is read once per block and a live slide route still moves on each frame', () => {
  const patch = { ...sample, root: 48, pan: -50, route1Source: 8, route1Target: 5, route1Depth: 100 }
  const settings = settingsFor(patch)
  let reads = 0
  const s = { ...settings, get voicePan() { reads++; return settings.voicePan } }
  const reader = new Reader(48000)
  const audio = [new Float32Array(2048).fill(.25), new Float32Array(2048).fill(.5)]
  reader.receive({ type: 'load', s, audio, bank: { usable: false, table: new Float32Array() } })
  reader.receive({ type: 'down', key: 'a', midi: 48, velocity: 127,
    hit: { ...hit, curves: { timbre: [0, 0, 0, 64, 127] } }, length: 512 })
  const left = new Float32Array(514), right = left.slice()
  reader.render(left.subarray(0, 128), right.subarray(0, 128))
  reader.receive({ type: 'expression', bend: 0, wheel: 100 })
  reader.render(left.subarray(128, 256), right.subarray(128, 256))
  assert.ok(reads <= 2, 'static pan must not be fetched per sample')
  reader.receive({ type: 'set', s: settingsFor({ ...patch, pan: 0, route1Source: 11 }) })
  reader.render(left.subarray(256), right.subarray(256))
  for (let i = 48; i < left.length; i++) {
    const pan = i < 128 ? -50 : i < 256 ? 50 : (Math.min(i, 512) - 384) / 128 * 100
    const angle = Math.abs(pan) * Math.PI / 200
    const kept = Math.abs(pan) === 100 ? 0 : Math.cos(angle)
    const moved = Math.sin(angle)
    assert.equal(left[i], Math.fround(pan > 0 ? .25 * kept : .25 + .5 * moved), 'left ' + i)
    assert.equal(right[i], Math.fround(pan < 0 ? .5 * kept : .5 + .25 * moved), 'right ' + i)
  }
})

test('retiring or stealing a middle voice keeps the order of held keys without splicing on the audio thread', () => {
  const reader = new Reader(48000)
  const s = settingsFor({ ...sample, voices: 3, gate: 1, release: 1 })
  reader.receive({ type: 'load', s, audio: toneAudio(0), bank: { usable: false, table: new Float32Array() } })
  const down = key => reader.receive({ type: 'down', key, midi: 48, velocity: 127 })
  const play = n => reader.render(new Float32Array(n), new Float32Array(n))
  const keys = () => reader.voices.map(v => v.key)
  for (const voices of [reader.voices, reader.tail])
    voices.splice = () => { throw Error('allocated a discarded voices array') }
  for (const key of ['a', 'b', 'c']) down(key)
  play(128)
  reader.receive({ type: 'up', key: 'b' })
  down('d')
  assert.deepEqual(keys(), ['a', 'c', 'd'])
  assert.deepEqual(reader.tail.map(v => v.key), ['b'])
  play(48)
  assert.equal(reader.tail.length, 0)
  reader.receive({ type: 'up', key: 'c' })
  play(48)
  assert.deepEqual(keys(), ['a', 'd'])
})
