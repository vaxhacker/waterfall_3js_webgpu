// Offline, deterministic probes of the shipped processors. Only timings and
// the optional blind comparison vary between runs. No audio device is opened.
import { randomInt } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('packages/waterfall-core/music'),
    contents: `
      export { createProcessor, readPatch, renderEffect } from '@waterfallmusic/sdk/guitar/kernel'
      export { rigFields, rigOptions } from '@waterfallmusic/sdk/guitar/design'
      export { fourier } from '../src/audio/fourier'
      export { floatWaveHeader, floatWaveBlock } from '../src/audio/float-wave'
    `,
  },
  bundle: true,
  write: false,
  minify: true,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
})
const { createProcessor, readPatch, renderEffect, rigFields, rigOptions, fourier, floatWaveHeader, floatWaveBlock } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const rates = [44100, 48000, 96000]
const effects = ['Amp', 'Pedal']
const modes = rigOptions.audioAmpQuality
const tau = 2 * Math.PI
const cpu = process.threadCpuUsage ?? process.cpuUsage
const signal = (length, fn) => Float32Array.from({ length }, (_, i) => fn(i))
const db = x => {
  if (!Number.isFinite(x) || x < 0) throw RangeError('Invalid measurement')
  return 20 * Math.log10(Math.max(1e-12, x))
}
const stress = {
  Amp: { audioAmpGrid: 18 },
  Pedal: { audioPedalType: 1, audioPedalGain: 23, audioPedalWidth: 100, audioPedalValve: 1 },
}

function render(effect, patch, rate, input) {
  const left = input.slice()
  const right = input.slice()
  renderEffect(effect, patch, { rate, left, right })
  if (!left.every(Number.isFinite) || !right.every(Number.isFinite)) throw Error('Non-finite output')
  return left
}

// Each input completes an integer number of cycles in the measurement
// window. Bin amplitudes are sine peaks. Residual power excludes true
// harmonics, but still includes transient leakage and converter noise.
export function spectrum(samples) {
  if (samples.length < 4 || !Number.isInteger(Math.log2(samples.length))) throw RangeError('Expected a power of two')
  const re = Float64Array.from(samples)
  const im = new Float64Array(samples.length)
  fourier(samples.length)(re, im)
  return re.map((x, k) => (2 * Math.hypot(x, im[k])) / samples.length)
}

export function singleTone(bins, k, rate) {
  if (!rates.includes(rate) || !Number.isInteger(k) || k < 2 || k * rate / bins.length > 20000)
    throw RangeError('Invalid tone or sample rate')
  const hz = rate / bins.length
  const carrier = bins[k]
  const harmonics = []
  let distortion = 0, other = 0, strongest = 0
  for (let i = Math.ceil(20 / hz); i * hz <= 20000; i++) {
    if (i % k === 0) {
      if (i > k) distortion += bins[i] ** 2
      if (i > k && i <= 9 * k) harmonics.push(db(bins[i] / carrier))
    } else {
      other += bins[i] ** 2
      if (!strongest || bins[i] > bins[strongest]) strongest = i
    }
  }
  return {
    hz: k * hz,
    carrierDbfs: db(carrier),
    harmonicsDbc: harmonics,
    ...(harmonics.length ? { thdDbc: db(Math.sqrt(distortion) / carrier) } : {}),
    residualDb: db(Math.sqrt(other / (carrier ** 2 + distortion))),
    spurHz: strongest * hz,
    spurDbc: db(bins[strongest] / carrier),
  }
}

export function intermodulation(bins, low, high, rate) {
  const hz = rate / bins.length
  return {
    lowHz: low * hz,
    highHz: high * hz,
    differenceHz: (high - low) * hz,
    differenceDbc: db(bins[high - low] / bins[high]),
    lowerThirdDbc: db(bins[2 * low - high] / bins[high]),
    upperThirdDbc: db(bins[2 * high - low] / bins[high]),
  }
}

// Use the eighth period, with another full period available for the
// lookahead of a latency-compensated offline render.
function tones(play, rate) {
  const n = rate === 96000 ? 4096 : 2048
  const measure = (...frequencies) => {
    const peak = frequencies.length === 1 ? 0.6 : 0.18
    const x = signal(9 * n, i => {
      const angle = (tau * (i % n)) / n
      return peak * frequencies.reduce((v, k) => v + Math.sin(angle * k), 0)
    })
    const y = play(x)
    return period => spectrum(y.subarray((period - 1) * n, period * n))
  }
  const driven = measure(737)
  const bins = driven(8)
  const fold = Math.abs(((11 * 737 + n / 2) % n) - n / 2)
  return {
    fundamental: singleTone(measure(43)(8), 43, rate),
    treble: {
      ...singleTone(bins, 737, rate),
      previousResidualDb: singleTone(driven(7), 737, rate).residualDb,
      h11FoldHz: (fold * rate) / n,
      h11FoldDbc: db(bins[fold] / bins[737]),
    },
    imd: intermodulation(measure(693, 737)(8), 693, 737, rate),
  }
}

function line(y, rate, hz, origin = 0) {
  let real = 0, imag = 0
  for (let i = 0; i < y.length; i++) {
    const phase = (tau * hz * (i - origin)) / rate
    real += y[i] * Math.cos(phase)
    imag -= y[i] * Math.sin(phase)
  }
  return { real, imag, value: Math.hypot(real, imag) }
}

function phase(play, rate) {
  // Leave space for pre-ringing before the impulse. Compare at identical
  // timestamps, including any compensation provided by renderEffect.
  const origin = 512
  const impulse = new Float32Array(origin + Math.round(rate * 0.12))
  impulse[origin] = 0.001
  const wet = play(impulse, 100), mix = play(impulse, 50), trace = play(impulse, 1)
  return [1000, 6000, 16000].map(hz => {
    const direct = impulse[origin]
    const a = line(wet, rate, hz, origin)
    const b = line(mix, rate, hz, origin)
    const c = line(trace, rate, hz, origin)
    return {
      hz,
      wetDb: db(a.value / direct),
      wetDegrees: (360 * Math.atan2(a.imag, a.real)) / tau,
      mix50DeficitDb: db((2 * b.value) / (direct + a.value)),
      mix1PlusDryDb: db(Math.hypot(direct + c.real, c.imag) / (2 * direct)),
    }
  })
}

// A short impulse includes recovery transients. Measure steady bass with
// separate small signals after 500 ms, keeping the end of the FIR away.
function bass(play, rate) {
  const from = rate / 2
  const count = rate / 5
  return [30, 50, 55].map(hz => {
    const x = signal(from + count + 512, i => 0.001 * Math.sin((tau * i * hz) / rate))
    const y = play(x)
    const level = data => line(data.subarray(from, from + count), rate, hz).value
    return { hz, gainDb: db(level(y) / level(x)) }
  })
}

function burst(x, start, rate, ms, peak) {
  const n = Math.round((rate * ms) / 1000)
  for (let i = 0; i < n; i++) {
    const ramp = Math.min(1, (1000 * i) / rate, (1000 * (n - i)) / rate)
    x[start + i] = peak * ramp * Math.sin((tau * i * 1000) / rate)
  }
}

// Subtract the burst-only response *in time* before estimating the probe.
// This separates gain loss from any tail also landing on the 1 kHz bin.
export function recovery(play, rate) {
  const ms = t => Math.round((rate * t) / 1000)
  const alone = new Float32Array(ms(160))
  burst(alone, ms(40), rate, 10, 0.0078)
  const ref = line(play(alone).subarray(ms(40), ms(50)), rate, 1000).value
  const masker = new Float32Array(alone.length)
  burst(masker, 0, rate, 35, 0.78)
  const tail = play(masker)
  return [5, 20, 100].map(gapMs => {
    const start = ms(35 + gapMs)
    const x = masker.slice()
    burst(x, start, rate, 10, 0.0078)
    const y = play(x)
    const difference = y.subarray(start, start + ms(10)).map((v, i) => v - tail[start + i])
    return { gapMs, changeDb: db(line(difference, rate, 1000).value / ref) }
  })
}

function timing(effect, patch, rate) {
  const processor = createProcessor(effect, patch, rate)
  const n = 128 * Math.ceil(rate / 1280)
  const x = signal(n, i => 0.3 * Math.sin((tau * i * 101) / n))
  const blocks = Array.from({ length: n / 128 }, (_, i) => {
    const source = x.subarray(i * 128, i * 128 + 128)
    return [source.slice(), source.slice(), source]
  })
  function pass() {
    for (const [a, b, source] of blocks) {
      a.set(source)
      b.set(source)
    }
    const before = cpu()
    for (const [a, b] of blocks) processor.process(a, b)
    const { user, system } = cpu(before)
    return ((user + system) * rate) / (1000 * n)
  }
  pass()
  return {
    streamingLatencyFrames: processor.latency ?? 0,
    medianCpuMsPerStereoSecond: [pass(), pass(), pass()].sort((a, b) => a - b)[1],
  }
}

function checkPatch(effect, patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw TypeError('Expected a patch object')
  for (const key of Object.keys(patch)) {
    if (!rigFields[effect].includes(key)) throw RangeError(`Unknown ${effect} control ${key}`)
  }
  readPatch(effect, patch)
}

function measure(effect, rate, quality, patch) {
  const key = `audio${effect}`
  const settings = { ...patch, [`${key}Quality`]: quality }
  const driven = { ...stress[effect], ...settings }
  const play = x => render(effect, driven, rate, x)
  return {
    effect, rate, quality, mode: modes[quality],
    phase: phase((x, mix) => render(effect, { ...settings, [`${key}Mix`]: mix }, rate, x), rate),
    bass: bass(x => render(effect, settings, rate, x), rate),
    driven,
    ...tones(play, rate),
    recovery: recovery(play, rate),
    ...timing(effect, driven, rate),
  }
}

// One gain over each entire excerpt, including its quiet probes. Never
// normalize individual attacks. Leave room for peaks in both renditions.
export function matchLevels(pair) {
  const stats = pair.map(x => {
    let sum = 0, peak = 0
    for (const v of x) {
      peak = Math.max(peak, Math.abs(v))
      sum += v * v
    }
    const rms = Math.sqrt(sum / x.length)
    if (!Number.isFinite(rms) || rms < 1e-8) throw Error('Invalid or silent listening sample')
    return { rms, peak }
  })
  const target = Math.min(0.05, ...stats.map(({ rms, peak }) => (0.25 * rms) / peak))
  return pair.map((x, i) => x.map(v => (v * target) / stats[i].rms))
}

async function blind(directory, effect, rate, patch, compare) {
  const first = { ...stress[effect], [`audio${effect}Quality`]: 0, ...patch }
  const second = { ...first, ...compare }
  for (const settings of [first, second]) checkPatch(effect, settings)
  const ms = n => Math.round((rate * n) / 1000)
  const input = new Float32Array(ms(1300))
  for (const [i, gap] of [5, 20, 100].entries()) {
    const start = 80 + i * 270
    burst(input, ms(start), rate, 35, 0.78)
    burst(input, ms(start + 35 + gap), rate, 10, 0.0078)
  }
  for (let i = 0; i < ms(300); i++) {
    const ramp = Math.min(1, i / ms(5), (ms(300) - i) / ms(5))
    const angle = (tau * i) / rate
    input[ms(850) + i] = 0.18 * ramp * (Math.sin(2500 * angle) + Math.sin(4180 * angle))
  }
  const patches = randomInt(2) ? [first, second] : [second, first]
  const pair = matchLevels(patches.map(settings => {
    const y = render(effect, settings, rate, input)
    for (let i = 0; i < ms(5); i++) y[y.length - 1 - i] *= i / ms(5)
    return y
  }))
  const files = pair.map(x => Buffer.concat([floatWaveHeader(rate, x.length), floatWaveBlock(x, x).bytes]))
  if (files[0].equals(files[1])) throw Error('Both patches produced identical audio')
  // A new directory avoids mixing trials or overwriting an existing key.
  await mkdir(directory)
  const save = (name, data) => writeFile(join(directory, name), data, { flag: 'wx' })
  await save('A.wav', files[0])
  await save('B.wav', files[1])
  const answers = {}
  for (let i = 1; i <= 8; i++) {
    const name = `X${i}.wav`
    const index = randomInt(2)
    answers[name] = index ? 'B' : 'A'
    await save(name, files[index])
  }
  await save('key.json', JSON.stringify({ effect, rate, A: patches[0], B: patches[1], answers }, null, 2))
  return { directory, effect, rate, trials: 8 }
}

function list(value, allowed) {
  if (value === undefined) return allowed
  const items = value.split(',').map(x => x.trim() ? Number(x) : NaN)
  if (items.some(x => !allowed.includes(x)))
    throw RangeError(`Choose from ${allowed.join(', ')}`)
  return items
}

export async function run(args) {
  const text = { type: 'string' }
  const { values } = parseArgs({
    args,
    options: { rates: text, effect: text, quality: text, patch: text, abx: text, compare: text },
  })
  const effect = values.effect ?? 'Amp'
  if (!effects.includes(effect)) throw RangeError('Choose Amp or Pedal')
  const patch = JSON.parse(values.patch ?? '{}')
  checkPatch(effect, patch)
  if (values.abx !== undefined) {
    if (!values.compare || values.quality !== undefined) throw Error('Use --compare and set quality in the patches')
    const selected = list(values.rates ?? '48000', rates)
    if (selected.length !== 1) throw RangeError('Choose a single listening rate')
    const compare = JSON.parse(values.compare)
    checkPatch(effect, compare)
    return blind(values.abx, effect, selected[0], patch, compare)
  }
  if (values.compare !== undefined) throw Error('--compare requires --abx')
  for (const field of ['Mix', 'Quality', 'Bypass']) {
    if (Object.hasOwn(patch, `audio${effect}${field}`)) throw Error(`The benchmark controls ${field}`)
  }
  const selected = list(values.rates, rates)
  const quality = list(values.quality, modes.map((_, i) => i))
  return {
    version: 1,
    node: process.version,
    cpuScope: process.threadCpuUsage ? 'thread' : 'process',
    patch,
    rows: selected.flatMap(rate => quality.map(q => measure(effect, rate, q, patch))),
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.includes('--help')) {
      console.log(`node tests/valves/bench.mjs [--effect Amp|Pedal] [--rates 44100,48000,96000] [--quality 0,1,2] [--patch JSON]
node tests/valves/bench.mjs --abx NEW_DIRECTORY --compare JSON [--patch JSON] [--effect Amp|Pedal] [--rates 48000]
See docs/audio/TUBE-LAB.md for units, operating points and listening instructions.`)
    } else console.log(JSON.stringify(await run(process.argv.slice(2)), null, 2))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
