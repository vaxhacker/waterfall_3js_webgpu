// Shared offline fixture. Compile the path used in a minified page, including
// its worklet factories. Never open a sound device or load a recording.
import { build } from 'esbuild'
import { pathToFileURL } from 'node:url'
import { performance } from 'node:perf_hooks'
const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: [
    'audio/cassette-model', 'sim/tape-kernel', 'sim/tape-design', 'sim/tape-processor', 'sim/tape-stage',
    'sim/tape-probe', 'audio/tape-deck', 'audio/tape-flange', 'sim/space-echo', 'sim/space-design', 'audio/tape-rate', 'audio/tape-head', 'audio/tape-compander',
  ].map(name => `export * from './packages/waterfall-core/src/${name}'`).join('\n') },
  minify: true, bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
})
export const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
export const flat = { ...m.neutralTape, Group: 0 }
export const reference = { ...flat, ...m.tapePresets.find(p => p.name === '911 · 15').patch, Hiss: 0 }
export const db = x => 20 * Math.log10(x)
export const amplitude = m.toneAmplitude
export function run(settings, hz = 1000, rms = -18, rate = 48000, seed = 10493, duration = .2, options = {}) {
  const deck = m.createTapeDeck(rate, { stripSeed: seed, ...options })
  const s = { ...flat, ...settings }
  const n = Math.round(duration * rate), peak = Math.SQRT2 * 10 ** (rms / 20)
  const l = new Float32Array(n), r = new Float32Array(n)
  const signal = Float32Array.from(l, (_,i) => peak * Math.sin(i * 2 * Math.PI * hz / rate))
  for (let j = 0; j < n; j += 128) {
    const x = signal.subarray(j, j + 128)
    deck.process(s, x, x, l.subarray(j, j + 128), r.subarray(j, j + 128))
  }
  const last = l.subarray(n - rate / 20)
  const fundamental = amplitude(last, hz, rate)
  return { l, r, gain: db(fundamental / peak), dbc: f => db(amplitude(last, f, rate) / fundamental) }
}
// Estimate A-weighted power by summing positive-frequency bins of
// disjoint blocks. Squared DFT amplitudes carry twice RMS power.
// This is for stationary bench noise, never the realtime signal path.
export function weightedNoise(data, rate) {
  const size = 1024, count = Math.floor(data.length / size)
  let sum = 0
  for (let k = 1; k < size / 2; k++) {
    const f = rate * k / size, q = f * f
    const a = 10 ** .1 * 12194 ** 2 * q * q /
      ((q + 20.6 ** 2) * Math.sqrt((q + 107.7 ** 2) * (q + 737.9 ** 2)) * (q + 12194 ** 2))
    const c = 2 * Math.cos(2 * Math.PI * k / size)
    for (let i = 0; i < count; i++) {
      let x = 0, y = 0
      for (let n = i * size; n < (i + 1) * size; n++) {
        const v = data[n] + c * x - y
        y = x
        x = v
      }
      sum += a * a * (x * x + y * y - c * x * y)
    }
  }
  return Math.sqrt(2 * sum / count) / size
}

// Measure the complete in-band spectrum for each coherent high tone.
// 50 ms gives an integral 20 Hz grid at both rates. Remove the wanted
// fundamental and its two neighboring bins (residual settling). Every
// harmonic of these inputs lies above Nyquist, so any large remaining
// peak in the audible band is unwanted. Use Goertzel to avoid an FFT
// dependency or allocating arrays inside the frequency sweep.
export function worstSpur(samples, rate, hz) {
  const n = rate / 20, data = samples.subarray(-n)
  const fundamental = amplitude(data,hz,rate)
  let level = 0, frequency = 0
  for (let f = 40; f <= 20000; f += 20) {
    if (Math.abs(f - hz) <= 20) continue
    let x = 0, y = 0
    const c = 2 * Math.cos(2 * Math.PI * f / rate)
    for (let i = 0; i < n; i++) {
      const v = data[i] + c * x - y
      y = x
      x = v
    }
    const bin = 2 * Math.sqrt(x*x + y*y - c*x*y) / n
    if (bin > level) {
      level = bin
      frequency = f
    }
  }
  return { hz, frequency, dbc: db(level / fundamental) }
}

// Exercise the same channel and 128-frame quantum with an arbitrary
// probe. Use RMS dBFS levels for each input component independently.
export function printProbe(settings, sample, rate = 48000, duration = .3) {
  const deck = m.createTapeDeck(rate)
  const x = Float32Array.from({ length: rate * duration }, (_,i) => sample(i / rate))
  const y = new Float32Array(x.length), z = new Float32Array(128)
  for (let j = 0; j < x.length; j += 128) {
    const block = x.subarray(j,j+128)
    deck.process(settings,block,block,y.subarray(j,j+128),z)
  }
  return y
}

function characterization(round) {
  const noise = run({ ...reference, Noise: 2, Hiss: m.tapePresets.find(x => x.name === '911 · 15').patch.Hiss },0,-18,48000,10493,.5)
  console.log('A-weighted dB relative to reference',round(db(weightedNoise(noise.l.subarray(4800),48000)) - reference.Reference))
  const sine = (hz,t,vu) => Math.SQRT2 * 10 ** ((vu - 18) / 20) * Math.sin(2 * Math.PI * hz * t)
  const pair = printProbe(reference,t => sine(9000,t,-6) + sine(10000,t,-6)).subarray(-4800)
  const primary = amplitude(pair,9000,48000)
  console.log('9 + 10 kHz, each −6 VU, IMD 1/8/11 kHz dBc', ...[1000,8000,11000].map(f => round(db(amplitude(pair,f,48000) / primary))))
  const burst = printProbe(reference,t => sine(1000,t,t >= .1 && t < .15 ? 14 : -20))
  // 49 frames of transport delay at the preset's 4× rate and head.
  const level = start => amplitude(burst.subarray(start+49,start+49+960),1000,48000)
  console.log('20 ms recovery windows relative to quiet probe, dB',...[7200,8160,9120].map(n => round(db(level(n)/level(3360)))))
  console.log('−20 VU gain (dB) and phase (degrees) after removing known delay')
  for (const hz of [60,80,100,200,1000,5000,10000,15000,20000]) {
    const a = run(reference,hz,-38)
    let x = 0, y = 0
    for (let i = a.l.length - 2400; i < a.l.length; i++) {
      const angle = (i - 49) * 2 * Math.PI * hz / 48000
      x += a.l[i] * Math.sin(angle)
      y += a.l[i] * Math.cos(angle)
    }
    console.log(hz,round(a.gain),round(Math.atan2(y,x)*180/Math.PI))
  }
  for (const rate of [44100,48000]) for (const Quality of [0,1,2]) {
    const spurs = [12600,13600,14600,15500,16600,17600,18600,19600].map(hz => {
      const a = run({ Quality,Stock:1,Saturation:46 },hz,-18,rate)
      return worstSpur(a.l,rate,hz)
    })
    const {hz,frequency,dbc} = spurs.sort((a,b) => b.dbc - a.dbc)[0]
    console.log('worst',rate,2 << Quality,hz,frequency,round(dbc))
  }
}

// Run steady-state work on a single calling thread. Warm all channels
// before timing and process exactly 0.2 s per pass. A fixed clock limit
// makes sense only on a known runner, so the normal unit tests assert
// signal quality while the explicit --budget mode checks local CPU cost.
const cases = {
  flat,
  ferric: { Stock: 1, Saturation: 46 },
  reference,
  valves: m.tapePresets.find(x => x.name === 'Valve reel').patch,
}
function cpu(s, count) {
  const blocks = Array.from({ length: count }, () => m.createTapeDeck(48000))
  const x = Float32Array.from({length:128}, (_,i)=>.22 * Math.sin(i * Math.PI * 3 / 64))
  const y = new Float32Array(128), z = new Float32Array(128)
  const clock = () => {
    if (!process.threadCpuUsage) return performance.now()
    const t = process.threadCpuUsage()
    return (t.user + t.system) / 1000
  }
  function measure() {
    const begin = clock()
    for (let i = 0; i < 75; i++) for (const deck of blocks) deck.process(s, x, x, y, z)
    return Math.round((clock() - begin) * 5)
  }
  measure()
  return [measure(), measure(), measure()].sort((a,b)=>a-b)[1]
}
function main() {
  if (process.argv[2] === '--budget') {
    const [, , , name, factor, count, limit] = process.argv
    if (!Object.hasOwn(cases,name) || ![2,4,8].includes(+factor) ||
        !Number.isInteger(+count) || +count < 1 || +count > 33 || !Number.isFinite(+limit) || +limit <= 0) {
      throw Error('Expected --budget flat|ferric|reference|valves 2|4|8 deckCount msPerSecond')
    }
    const Quality = Math.log2(+factor) - 1
    const time = cpu({ ...flat, ...cases[name], Quality }, +count)
    console.log(name, factor + '×', count, 'decks', time, 'ms/s', process.threadCpuUsage ? 'thread CPU' : 'wall time',
      'budget', limit, time <= +limit ? 'PASS' : 'OVER')
    process.exitCode = time <= +limit ? 0 : 1
    // Avoid the spectrum sweep in a targeted timing run.
    return
  }
  const round = x => Number(x.toFixed(3))
  console.log('911 · 15, input relative to 0 VU, 1k out, H3 dBc, THD %, 10k out')
  for (const level of [-20,0,4,9,12,13,13.5,14,15,20,30,40]) {
    const a = run(reference,1000,level-18)
    let power = 0
    for (let h = 2; h <= 20; h++) power += 10 ** (a.dbc(h * 1000) / 10)
    console.log(...[level,a.gain+level,a.dbc(3000),100*Math.sqrt(power),run(reference,10000,level-18).gain+level].map(round))
  }
  for (const Speed of [7.5,15,30]) console.log('bias',Speed, ...[-100,-50,0,50,100].map(Bias=>round(run({...reference,Speed,Bias},10000,-38).gain)))
  console.log('Quality, host rate, fold bin in dBc for 15.5 kHz at −18 dBFS RMS')
  for (const Quality of [0,1,2]) for (const rate of [44100,48000]) {
    const a = run({Quality,Stock:1,Saturation:46},15500,-18,rate)
    console.log(2 << Quality,rate,round(a.dbc(Math.abs(rate-46500))))
  }
  if (!process.argv.includes('--quick')) {
    characterization(round)
    console.log('48k ms/second, mode, quality, 1 and 3 active decks,', process.threadCpuUsage?'thread CPU':'wall time')
    for (const [name,patch] of Object.entries(cases)) {
      for (const Quality of [0,1,2]) {
        const s = { ...flat,...patch,Quality }
        console.log(name,2 << Quality,cpu(s,1),cpu(s,3))
      }
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main()
