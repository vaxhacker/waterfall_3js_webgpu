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
  deviceBank, defaultsFor, patchFor, renderDevices, StepSequence,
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
    notes: [hit], controls: [], sources: [], left, right, ...changes,
  })
  for (const side of [left, right]) {
    assert.ok(side.every(x => Number.isFinite(x) && Math.abs(x) <= 1))
    assert.equal(Math.abs(side.at(-1)), 0)
  }
  return [left, right]
}

test('One Wave publishes only numeric patch fields and the eight built-in mono tones', () => {
  assert.equal(deviceBank.get('onewave'), oneWave)
  assert.equal(oneWave.kind, 'instrument')
  assert.deepEqual(defaultsFor(oneWave), initialWave)
  assert.equal(oneWave.dials.length, 115)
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
  assert.deepEqual(signal(true), first)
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
