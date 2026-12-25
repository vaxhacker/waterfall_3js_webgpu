import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: ['src/sim/local-samples.ts'],
  bundle: true, minify: true, write: false, target: 'es2022', format: 'esm', platform: 'node',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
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
  const [a, b, c] = [220, 330, 440].map(hz => m.prepareSample(String(hz), tone(hz)))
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
