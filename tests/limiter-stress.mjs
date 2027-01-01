// Silent, offline integration bench. Pass local dry stereo PCM16 WAV paths
// after the script name to add recordings. No keys, playback or network.
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { basename } from 'node:path'
import { build } from 'esbuild'
import { reference } from './limiter-reference.mjs'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export * from './packages/waterfall-core/src/sim/limiter-processor'
    export * from './packages/waterfall-core/src/sim/limiter-design'
    export * from './packages/waterfall-core/src/audio/pcm-master'
    export * from './packages/waterfall-core/src/audio/output-guard'
  ` },
  bundle: true, minify: true, format: 'esm', platform: 'neutral', target: 'es2022', write: false,
})
const { limiterKernel, limiter, limiterAhead, limiterPresets, outputGuardCurve, createPcmMaster } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const reconstruct = reference(64)
const table = outputGuardCurve()
const db = x => 20 * Math.log10(Math.max(1e-10, x))
const peak = x => x.reduce((p, v) => Math.max(p, Math.abs(v)), 0)
function guard(x) {
  const t = 2048 * (1 + Math.min(1, Math.max(-1, x)))
  const i = Math.min(4095, Math.floor(t))
  return table[i] + (table[i+1] - table[i]) * (t - i)
}
async function pcm16(path) {
  const wav = await readFile(path)
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF')
  assert.equal(wav.toString('ascii', 8, 12), 'WAVE')
  let rate
  for (let i = 12; i + 8 <= wav.length;) {
    const id = wav.toString('ascii', i, i+4)
    const size = wav.readUInt32LE(i+4)
    i += 8
    assert.ok(i+size <= wav.length, 'Truncated WAV chunk')
    if (id === 'fmt ') {
      assert.equal(wav.readUInt16LE(i), 1)
      assert.equal(wav.readUInt16LE(i+2), 2)
      assert.equal(wav.readUInt16LE(i+14), 16)
      rate = wav.readUInt32LE(i+4)
    }
    if (id === 'data') {
      assert.ok(rate >= 8000 && rate <= 192000 && size && !(size%4))
      const plane = offset => Float32Array.from({ length: size/4 }, (_, j) => wav.readInt16LE(i+4*j+offset)/32768)
      return { rate, left: plane(0), right: plane(2) }
    }
    i += size % 2 + size
  }
  throw Error('Missing WAV data')
}

const failures = []
function render(rate, settings, left, right, trace) {
  const dsp = limiterKernel(rate)
  const delay = Math.round(rate * limiterAhead), n = left.length + delay + 64
  const l = new Float32Array(n), r = new Float32Array(n)
  l.set(left)
  r.set(right)
  const a = new Float32Array(n), b = new Float32Array(n)
  for (let i = 0; i < n; i += 128) {
    const part = x => x.subarray(i, i+128)
    dsp.process(settings,part(l),part(r),part(a),part(b))
    if (trace) trace(i, dsp.meter)
  }
  assert.ok(Object.values(dsp.meter).every(Number.isFinite))
  assert.equal(peak(a.subarray(n-64)), 0)
  assert.equal(peak(b.subarray(n-64)), 0)
  return { a, b, delay }
}

// Gain masks are measured from paired renders. Use one nonzero carrier
// on each side so there is an observable gain before and after the hit.
// Store each frame within 2 ms, then one per ms through the release.
function captureMasks(rate, at, settings) {
  const dry = Float32Array.from({ length: rate }, (_, i) => i % 2 ? .0625 : -.0625)
  const hit = dry.slice()
  hit[at] = 1
  const { a, b, delay } = render(rate, settings, hit, dry)
  const reversed = render(rate, settings, dry, hit)
  assert.deepEqual(a, reversed.b)
  assert.deepEqual(b, reversed.a)
  const ms = rate / 1000
  const samples = []
  for (let i = at - 2 * ms; i <= at + 400 * ms; i += i < at + 2 * ms ? 1 : ms) {
    const l = a[i + delay], r = b[i + delay]
    const left = l / hit[i], right = r / dry[i]
    assert.ok(left > 0 && right > 0)
    samples.push([i - at, l, r, db(left), db(right)])
  }
  return { settings, delay, samples }
}

function impulses(record) {
  const rate = 48000, left = new Float32Array(rate)
  const right = Float32Array.from(left, (_, i) => .1 * Math.sin(2 * Math.PI * i * 997 / rate))
  const at = rate / 2
  left[at] = 1
  const traces = []
  // Time-align the reference and measure attenuation over five windows.
  for (let mode = 0; mode <= 3; mode++) {
    const settings = { ...limiter.defaults, audioLimiterAlgorithm: mode, audioLimiterBypass: 0,
      audioLimiterOversample: 3, audioLimiterGain: 0, audioLimiterCeiling: -6, audioLimiterRelease: 160 }
    const { a, b, delay } = render(rate, settings, left, right)
    assert.equal(a.findIndex(Boolean), at + delay)
    const energy = (x, start) => x.subarray(start,start+48).reduce((p,v) => p+v*v,0)
    const readings = [0,20,50,100,250].map(ms => {
      const start = at + 48*ms
      return Number((db(energy(b,start+delay)/energy(right,start))/2).toFixed(5))
    })
    assert.ok(mode === 3 ? readings[0] > -.1 : readings[0] < -6)
    console.log(JSON.stringify({ algorithm: mode, rightDb: readings }))
    if (record) traces.push(captureMasks(rate, at, settings))
  }
  return {
    rate, length: rate, impulseFrame: at, impulseL: 1, pilot: 'both channels, even frames -1/16, odd +1/16',
    tap: 'limiter before output guard', columns: ['relativeFrame', 'L', 'R', 'gainDbL', 'gainDbR'], traces,
  }
}

function masks() {
  let seed = 9
  const noise = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2147483648 - 1
  }
  const fast = reference(24)
  let count = 0, worst = -Infinity
  for (const rate of [8000,16000,32000,44100,48000,96000,192000]) {
    const waves = [
      i => i%4 < 2 ? .46 : -.46, i => i%93 < 6 ? Math.sin(i*1.21) : 0,
      i => i%109 < 23 ? Math.sin(i*2.64+.2) : 0, i => i===128 || i===129 ? 1 : 0,
      i => Math.sin(i*2.93), noise, i => i%76 < 15 ? noise() : 0,
      i => .85*Math.cos(i*1.22+.014*i*i), i => i%100===0 ? 2 : Math.sin(i*2)*.42,
    ].map(w => Float32Array.from({length:1536},(_,i)=>i<80 || i>1300 ? 0 : w(i)))
    for (const mode of [0,1,2]) for (const os of [1,2,3]) for (const [i, x] of waves.entries()) {
      const y = waves[(i+3)%waves.length]
      const { a, b } = render(rate, { ...limiter.defaults, audioLimiterGain: 0, audioLimiterBypass: 0,
        audioLimiterCeiling: -6, audioLimiterAlgorithm: 3, audioLimiterHold: 0, audioLimiterRelease: 10,
        audioLimiterOversample: os, audioLimiterTransient: mode, audioLimiterEnhance: 125, audioLimiterSafe: 0,
        audioLimiterRecovery: .05 }, x, y)
      const overDb = db(Math.max(fast(a),fast(b),reconstruct(a),reconstruct(b))) + 6
      if (!(overDb <= .0001)) failures.push({ rate, mode, os, i, overDb })
      worst = Math.max(worst,overDb)
      count++
    }
  }
  console.log(JSON.stringify({ count, worst, failures: failures.length }))
}

// Project coherent bins over the final quarter second. The two-tone run
// reports specific modulation sidebands, not an overall distortion rating.
function distortion() {
  const rate = 48000, n = rate / 4
  function amplitude(samples, hz) {
    let x = 0, y = 0
    for (let i = 0; i < n; i++) {
      const phase = 2 * Math.PI * i * hz / rate
      x += samples[i] * Math.cos(phase)
      y += samples[i] * Math.sin(phase)
    }
    return 2 * Math.hypot(x, y) / n
  }
  const sine = (hz, i) => Math.sin(2 * Math.PI * i * hz / rate)
  const bass = Float32Array.from({length: rate}, (_, i) => .75 * sine(60, i))
  const pair = bass.map((x,i) => x + .1875 * sine(7000, i))
  for (const mode of [0, 1, 2]) {
    const s = { ...limiter.defaults, audioLimiterBypass: 0, audioLimiterAlgorithm: 3, audioLimiterTransient: mode,
      audioLimiterCeiling: -6, audioLimiterOversample: 3, audioLimiterGain: 0, audioLimiterHold: 1 }
    function last(input) {
      const { a, delay } = render(rate, s, input, input)
      return a.subarray(rate - n + delay, rate + delay)
    }
    const tone = last(bass), mix = last(pair)
    const harmonics = Array.from({length: 9}, (_, i) => amplitude(tone, 60 * (i + 2)))
    const sidebands = [-120, -60, 60, 120].map(f => amplitude(mix, 7000 + f))
    const thdDb = db(Math.hypot(...harmonics) / amplitude(tone, 60))
    const sidebandDb = db(Math.hypot(...sidebands) / amplitude(mix, 7000))
    assert.ok(Number.isFinite(thdDb) && Number.isFinite(sidebandDb))
    console.log(JSON.stringify({ mode, thdDb, sidebandDb }))
  }
}

async function recording(path) {
  const { rate, left, right } = await pcm16(path)
  const scale = Math.max(peak(left), peak(right))
  assert.ok(scale > 0)
  const settings = limiterPresets.find(p => p.name === 'Studio master').patch
  const highs = { levelDb: 0, mainDb: 0, catchLDb: 0, catchRDb: 0, correctionDb: 0, enhancementDb: 0, exposureDb: -120 }
  const { a, b, delay } = render(rate, settings, left.map(x => x/scale), right.map(x => x/scale), (_, meter) => {
    for (const k of Object.keys(highs)) highs[k] = Math.max(highs[k], meter[k])
  })
  const l = a.map(guard), r = b.map(guard)
  const pcm = createPcmMaster(rate, {bits:16, curve:'B', depth:1, autoBlack:true})
  const words = pcm.write(l,r)
  pcm.finish()
  assert.equal(pcm.meter.clipped + pcm.meter.invalid, 0)
  const view = new DataView(words.buffer)
  const plane = off => Float32Array.from(a, (_,i) => view.getInt16(i*4+off,true)/32768)
  const overDb = db(Math.max(reconstruct(plane(0)),reconstruct(plane(2)))) - settings.audioLimiterCeiling
  if (!(overDb <= .001)) failures.push({ file: basename(path), overDb })
  console.log(JSON.stringify({ file: basename(path), rate, frames: left.length, delay, scale, overDb, ...highs }))
}

const args = process.argv.slice(2)
const target = args[0]?.startsWith('--impulses=') ? args.shift().slice('--impulses='.length) : ''
const capture = impulses(!!target)
if (target) await writeFile(target, JSON.stringify(capture) + '\n')
masks()
distortion()
for (const path of args) await recording(path)
assert.deepEqual(failures, [])
