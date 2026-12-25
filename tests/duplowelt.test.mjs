import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: ['duplowelt', 'duplowelt-kernel', 'duplowelt-design', 'duplowelt-sounds', 'local-samples']
      .map(file => `export * from './src/sim/${file}'`).join('\n'),
  },
  bundle: true, minify: true, write: false, target: 'es2022', format: 'esm', platform: 'node',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const base = { ...m.duplowelt.defaults, audioDuplowelt: 67, audioTempo: 120, audioRoot: 110, audioSwing: 15 }
const sounds = () => m.tracks.map((_, i) => m.factoryHit(i))
const rms = x => Math.sqrt(x.reduce((v, y) => v + y * y, 0) / x.length)
const tone = (hz, frames = 32000) => Float32Array.from({ length: frames }, (_, i) => Math.sin(2 * Math.PI * hz * i / 32000))

test('sample preparation handles anti-phase stereo, tuning, empty and damaged recordings', async () => {
  const wave = tone(261.625)
  const clip = m.prepareSample('A', wave, wave.map(n => -n))
  assert.ok(clip.estimated && Math.abs(clip.pitch - 261.625) < 0.4)
  assert.ok(rms(clip.pcm) > 0.55 && clip.pcm.every(n => Math.abs(n) < 0.841))
  assert.throws(() => m.prepareSample('silent', new Float32Array(1000)), /audible/)
  assert.throws(() => m.prepareSample('incomplete', wave, wave.slice(1)))
  assert.throws(() => m.prepareSample('long', new Float32Array(32000 * 30 + 1)))
  wave[320] = NaN
  assert.throws(() => m.prepareSample('invalid', wave), /Invalid/)
  await assert.rejects(m.readSample(new File(['other'], 'x.wav')), /WAV/)
  await assert.rejects(m.readSample({ size: 17 * 1024 * 1024 }), /16 MiB/)
})

test('a bright bell between integer sample periods avoids a false lower octave', () => {
  for (const hz of [130.9, 261.3, 262.1, 318, 523.3, 750, 873.2]) {
    const bell = tone(hz)
    for (let i = 0; i < bell.length; i++) {
      const p = 2 * Math.PI * hz * i / 32000
      bell[i] += Math.sin(2 * p) + Math.sin(4 * p) + Math.sin(8 * p) + 0.45 * Math.sin(1.41 * p)
    }
    const { pitch } = m.prepareSample('bell', bell)
    assert.ok(Math.abs(pitch - hz) < 0.5, [pitch, hz])
  }
})

test('one card swaps atomically and an ejected or older decode cannot replace the current set', async () => {
  const card = new m.SampleCard(['one', 'two'])
  const [a, b, c] = sounds()
  let changes = 0
  const stop = card.watch(() => { changes++ })
  card.replace(0, a)
  let release
  const delayed = () => new Promise(resolve => { release = resolve })
  const slow = card.load([0], 0, delayed)
  await card.load([0, 1], 0, i => [b, c][i])
  release(a)
  await slow
  assert.equal(changes, 2)
  assert.equal(card.playing(0), b)
  assert.equal(card.playing(1), c)
  await assert.rejects(card.load([0, 1], 0, i => { if (i) throw Error('bad'); return a }), /bad/)
  assert.equal(card.playing(0), b)
  await assert.rejects(card.load([1, 2], 1), /up to 1/)
  card.compare()
  assert.equal(card.playing(0), undefined)
  assert.equal(card.at(0), b)
  card.compare()
  const cancelled = card.load([0], 0, delayed)
  stop()
  card.eject()
  release(a)
  await cancelled
  assert.equal(changes, 4)
  assert.equal(card.loaded, 0)
})

test('steps wrap at sixteen and the printed phrase follows the swing of the shared clock', () => {
  for (const bits of [0, 1, 0x8000, 0xabcd, 0xffff]) assert.equal(m.rotate(m.rotate(bits, true), false), bits)
  assert.equal(m.rotate(1, false), 32768)
  const s = { ...base, audioDuploweltA: 2, audioDuploweltMute: 14, audioSwing: 50 }
  const bar = m.printBar(s)
  assert.equal(bar.pcm.length, 64000)
  assert.ok(bar.pcm.subarray(0, 6000).every(v => !v))
  assert.ok(rms(bar.pcm.subarray(6010, 8000)) > 0.01)
  assert.equal(bar.pcm.at(-1), 0)
  assert.throws(() => m.printBar({ ...base, audioDuploweltMute: 15 }), /Unmute/)
  const results = m.duploGrooves.map(g => rms(m.printBar({ ...base, ...g.patch }).pcm))
  assert.ok(results.every(n => n > 0.02 && n < 0.55))
  assert.equal(new Set(results).size, 3)
})

test('print and undo are shared across windows, including bypass, and eject forgets both', t => {
  const card = m.duploCard
  t.after(() => card.eject())
  const original = m.prepareSample('D', tone(327))
  card.replace(3, original)
  card.compare()
  const bar = m.printBar(base)
  card.print(bar)
  assert.equal(m.duploSound(3), bar)
  assert.equal(card.canUndo, true)
  card.undo()
  assert.equal(card.at(3), original)
  assert.equal(m.duploSound(3), m.factoryHit(3))
  card.print(bar)
  card.eject()
  card.undo()
  assert.equal(card.loaded, 0)
  assert.equal(card.canUndo, false)
})

test('the time, direction, speed and duration controls move the playback head', () => {
  const pcm = new Float32Array(32000)
  pcm.set(tone(440, 3200), 3200)
  const play = (changes) => {
    const s = { ...base, audioDuploweltEcho: 0, audioDuploweltWear: 0, audioDuploweltGateA: 2000, ...changes }
    const reader = m.duploKernel(32000, 32000, m.duploFrame(s), [{ pitch: 0, pcm }, ...sounds().slice(1)])
    const l = new Float32Array(32000)
    reader.hit(0, 1)
    reader.render(l, new Float32Array(l.length))
    return l.findIndex(v => Math.abs(v) > 0.01)
  }
  assert.ok(Math.abs(play({}) - 3200) < 10)
  assert.ok(Math.abs(play({ audioDuploweltReverse: 1 }) - 25600) < 10)
  assert.ok(Math.abs(play({ audioDuploweltPitchA: 12 }) - 1600) < 10)
  assert.ok(Math.abs(play({ audioDuploweltStartA: 5 }) - 1600) < 10)
  assert.equal(play({ audioDuploweltGateA: 45 }), -1)
})

test('the bundled processor starts on a sample, survives dense hits, rests and retires', () => {
  for (const rate of [32000, 44100, 48000, 96000]) {
    let Processor
    const time = new Function('sampleRate', 'AudioWorkletProcessor', 'registerProcessor',
      `let currentTime = 0; ${m.duploSource()}; return t => { currentTime = t }`)(
      rate, class { port = {} }, (_, made) => { Processor = made })
    const frame = m.duploFrame({ ...base, audioDuploweltWear: 100, audioDuploweltEcho: 100, audioTempo: 40 })
    const node = new Processor({ processorOptions: { rate: 32000, samples: sounds(), frame, beats: [] } })
    const send = data => node.port.onmessage({ data })
    const l = new Float32Array(128), r = new Float32Array(128)
    const play = () => node.process([], [[l, r]])
    send({ step: 0, when: 65 / rate })
    assert.ok(play())
    assert.ok(l.subarray(0, 65).every(v => !v))
    assert.ok(l.subarray(65).some(v => v !== 0))
    let stereo = 0
    for (let i = 1; i < 800; i++) {
      time(i * 128 / rate)
      if (i % 6 === 0) send({ pad: i % 4, velocity: 0.85 })
      if (i % 43 === 0) send({ slot: 1, sample: m.factoryHit(i % 2) })
      if (i % 80 === 0) send({ frame: { ...frame, sweep: i % 160 ? 120 : 5600 } })
      assert.ok(play())
      assert.ok(l.every(v => Math.abs(v) <= 0.591) && r.every(v => Math.abs(v) <= 0.591))
      stereo += Math.abs(l[96] - r[96])
    }
    assert.ok(stereo > 0.1)
    send('rest')
    assert.ok(play() && !l.some(Boolean) && !r.some(Boolean))
    send({ frame })
    send({ pad: 2, velocity: 1 })
    assert.ok(play() && l.some(Boolean))
    send('close')
    assert.equal(play(), false)
  }
})
