// Offline microphone bench. Run from the repo root with Node 24.
// The experiment never writes preferences, presets or processor parameters.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'
import { meter } from '../../build/sound-levels.mjs'

const directory = '.cache/mic-study'
const source = name => readFile(new URL(name, import.meta.url), 'utf8')
await mkdir(directory, { recursive: true })

// Use both published source paths, as in the Field and guitar SDK tests.
// The browser meter needs a window, but no AudioContext for an existing buffer.
const { outputFiles } = await build({
  stdin: { resolveDir: resolve('examples/mixer'), contents: `
    export { createProcessor } from '@waterfallmusic/sdk/guitar/kernel'
    export { fieldCapture, deskPatch } from '@waterfallmusic/sdk/guitar/design'
    export { fieldFrame, fieldMics } from '../../src/sim/field-mic-design'
    export { channelWeights } from '../../src/audio/field/pickup'
    export { splitHigh } from '../../src/audio/field/voicing'
  ` },
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022',
})
const sdk = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const loudness = runInNewContext(`(${meter.toString()})(); window.loudness`, { window: {} })
const rate = 48000
const settings = { ...sdk.fieldMics.defaults, audioFieldRigResponse: 1, audioFieldMic1Model: 5 }
const mic = sdk.fieldFrame(settings).mics[0]
assert.equal(mic.model.name, 'Studio condenser')
const rad = Math.PI / 180

// A level, centred mic sees front left at -45 degrees. Summing power in
// the two ears removes pan. The experiment only changes the low endpoint
// behind the mic. Preserve the existing high endpoint and 3 kHz split.
function pickup(azimuth, elevation = 0) {
  const w = new Float64Array(28)
  sdk.channelWeights(w, {
    ...mic, x: 0.5, depth: 0.5, height: 1.85, aim: azimuth - 45, tilt: elevation,
  }, 1, mic.voice.shade)
  const c = Math.cos(elevation * rad) * Math.cos(azimuth * rad)
  const scale = Math.hypot(w[8], w[10])
  const low = scale / onAxis
  const q = Math.max(0, Math.min(1, -2 * c))
  const floor = Math.sqrt(0.01 + 0.99 * ((1 + c) / 2) ** 2)
  return { low, trial: low + (floor - low) * q * q * (3 - 2 * q), high: low * (1 + w[18]) }
}
const onAxis = 0.94 * 1.37 / Math.SQRT2
function gain(p, key, hz, sampleRate) {
  const s = Math.tan(Math.PI * hz / sampleRate) / Math.tan(Math.PI * 3000 / sampleRate)
  return Math.hypot(p[key], s * p.high) / Math.hypot(1, s)
}
const db = x => 20 * Math.log10(x)
const measured = (await source('c414-relative.csv')).trim().split('\n').slice(1)
const points = measured.map(line => {
  const [hz, tilt, angle, target] = line.split(',').map(Number)
  const p = pickup(angle, tilt)
  const ref = gain(pickup(0, tilt), 'low', hz, rate)
  const values = ['low', 'trial'].map(key => db(gain(p, key, hz, rate) / ref))
  if (angle <= 90) assert.equal(values[0], values[1])
  assert.ok([target, ...values].every(Number.isFinite))
  return { hz, tilt, angle, target, values }
})
assert.equal(new Set(points.map(p => [p.hz, p.tilt, p.angle].join('/'))).size, 630)
function report(label, rows) {
  const error = [0, 1].map(i => rows.map(p => Math.abs(p.values[i] - p.target)))
  const means = error.map(a => a.reduce((sum, v) => sum + v, 0) / a.length)
  const worst = error.map(a => Math.max(...a))
  console.log(label, rows.length, 'mean absolute error', ...means.map(db => db.toFixed(3)),
    'worst', ...worst.map(db => db.toFixed(3)))
}
report('All', points)
const rear = points.filter(p => p.angle >= 120)
report('Rear', rear)
for (const hz of [500, 1500, 3000, 8000, 10000, 12000]) report(hz, rear.filter(p => p.hz === hz))
const header = 'frequency_hz,elevation_deg,azimuth_deg,reference_db,studio_db,experiment_db'
await writeFile(directory + '/comparison.csv', [header, ...points.map(p =>
  [p.hz, p.tilt, p.angle, p.target, ...p.values].join(','))].join('\n') + '\n')

// Verify the closed form against the real high-pass impulse, including
// angles near both ends of the blend and both sides of the rear axis.
for (const sampleRate of [44100, 48000, 96000]) {
  const split = sdk.splitHigh(sampleRate)
  const high = Float64Array.from({ length: 256 }, (_, i) => split(0, Number(i === 0)))
  for (const angle of [0, 60, 89, 90, 91, 119, 120, 121, 144, 156, 180, -180]) {
    const p = pickup(angle)
    for (const key of ['low', 'trial']) for (const hz of [500, 3000, 12000]) {
      let re = 0, im = 0
      for (let i = 0; i < high.length; i++) {
        const y = (i ? 0 : p[key]) + (p.high - p[key]) * high[i]
        const phase = 2 * Math.PI * hz * i / sampleRate
        re += y * Math.cos(phase)
        im -= y * Math.sin(phase)
      }
      assert.ok(re > 0 && Math.abs(Math.hypot(re, im) - gain(p, key, hz, sampleRate)) < 1e-10)
    }
  }
}

// Three identical pitch excitations at increasing levels expose pick
// noise, edge and decay without importing an instrument or performance.
const frames = rate * 3.2
function plucks(frequency, offset, seed) {
  return Float32Array.from({ length: frames }, (_, i) => {
    const time = i / rate - offset
    if (time < 0 || time >= 3) return 0
    const t = time % 1
    const phase = 2 * Math.PI * frequency * t
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const pick = (seed / 2 ** 32 - 0.5) * Math.exp(-125 * t)
    const body = Math.sin(phase) + 0.34 * Math.sin(2 * phase) + 0.17 * Math.sin(5 * phase)
    return [0.07, 0.21, 0.63][Math.floor(time)] * (body * Math.exp(-5 * t) + pick)
  })
}
const dry = plucks(110, 0.04, 107)
const bleed = plucks(165, 0.15, 251)
function cabinet(response) {
  const patch = {
    ...sdk.deskPatch(settings), audioCabCapture: sdk.fieldCapture, audioCabRoom: 0,
    audioCabResponse: response, audioCabMix: 100, audioCabBypass: 0,
  }
  const pair = [dry.slice(), dry.slice()]
  sdk.createProcessor('Cabinet', patch, rate).process(...pair)
  return pair
}
function spill(key) {
  const p = pickup(156)
  const split = sdk.splitHigh(rate)
  // This isolates directional pickup before capsule colour and saturation.
  const mono = dry.map((x, i) => x + bleed[i] * p[key] + (p.high - p[key]) * split(0, bleed[i]))
  return [mono, mono]
}

const hash = value => createHash('sha256').update(value).digest('hex')
function encode(pair) {
  const measure = data => loudness({ getChannelData: i => data[i] }, 0)
  const raw = measure(pair)
  const trim = -26 - raw.whole
  const scaled = pair.map(ear => ear.map(x => x * 10 ** (trim / 20)))
  const { whole, peak } = measure(scaled)
  assert.ok(Math.abs(whole + 26) < 0.05 && peak < -1, JSON.stringify({ whole, peak }))
  const pcm = Buffer.alloc(frames * 8)
  for (let ear = 0; ear < 2; ear++) for (let i = 0; i < frames; i++) {
    pcm.writeFloatLE(scaled[ear][i], 4 * (i + frames * ear))
  }
  return { meta: { sha256: hash(pcm), trim, whole, peak }, bytes: pcm.toString('base64') }
}

const template = await source('study-player.html')
const original = encode(cabinet(0))
const studio = encode(cabinet(1))
for (const [id, names, pair] of [
  ['cabinet', ['Original', 'Studio'], [original, studio]],
  ['spill', ['Current', 'Rear experiment'], [encode(spill('low')), encode(spill('trial'))]],
  ['control', ['Repeat 1', 'Repeat 2'], [studio, studio]],
]) {
  assert.equal(pair[0].meta.sha256 === pair[1].meta.sha256, id === 'control')
  const files = pair.map(take => take.meta)
  const study = { id, names, files, frames, rate, version: 1 }
  console.log(id, JSON.stringify(files))
  const html = template.replace('/*STUDY*/null', () => JSON.stringify(study))
    .replace('/*AUDIO*/null', () => JSON.stringify(pair.map(take => take.bytes)))
  await writeFile(directory + '/' + id + '.html', html)
}
