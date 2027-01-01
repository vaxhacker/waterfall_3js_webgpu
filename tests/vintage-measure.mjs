// Amplitude and distortion at the *same* operating point. Input levels
// are sine peaks in dBFS. Measure the last quarter second on a DFT bin.
import { build } from 'esbuild'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

export function probe(engine, unit, hz, input, rate = 48000) {
  if (
    !Number.isInteger(hz) ||
    hz % 4 ||
    hz < 20 ||
    hz * 3 >= rate / 2 ||
    !Number.isFinite(input) ||
    input < -80 ||
    input > 0 ||
    ![32000, 44100, 48000, 96000].includes(rate)
  )
    throw Error('Use 4 Hz bins above 16 Hz, 3 f below Nyquist and −80 through 0 dBFS')
  const plan = engine.vintagePlan(unit, rate)
  const size = (rate * 3) / 4
  const pcm = Float32Array.from(
    { length: size },
    (_, i) => 10 ** (input / 20) * Math.sin((i * 2 * Math.PI * hz) / rate),
  )
  const y = new Float32Array(size)
  engine.makeVintage(rate, plan).process(0, pcm, undefined, y, new Float32Array(size))
  function bin(n) {
    let a = 0,
      b = 0
    const w = (2 * Math.PI * n * hz) / rate
    for (let i = rate / 2; i < size; i++) {
      a += y[i] * Math.sin(w * i)
      b += y[i] * Math.cos(w * i)
    }
    return 20 * Math.log10(Math.max(1e-9, (Math.hypot(a, b) * 8) / rate))
  }
  const fundamental = bin(1)
  return { hz, input, gain: fundamental - input, h2: bin(2) - fundamental, h3: bin(3) - fundamental }
}

// Separate folded components from ordinary harmonic distortion. Drive an
// exact 64-sample period and average 64 aligned periods after settling.
// Non-harmonic bins omit DC and every in-band multiple of the source.
// This misses aliases that land on those multiples and noncoherent noise.
export function foldProbe(engine, unit, rate, bin) {
  if (!Number.isInteger(bin) || bin < 2 || bin >= 32) throw Error('Choose an integer bin between 2 and 31')
  const tone = Float32Array.from({ length: 64 }, (_, i) => 0.25 * Math.sin((2 * Math.PI * bin * i) / 64))
  const start = 64 * Math.ceil(rate / 512)
  const x = Float32Array.from({ length: start + 4096 }, (_, i) => tone[i % 64])
  const left = new Float32Array(x.length)
  engine.makeVintage(rate, engine.vintagePlan(unit, rate)).process(0, x, undefined, left, new Float32Array(x.length))
  const period = new Float64Array(64)
  for (let i = start; i < left.length; i++) period[i % 64] += left[i] / 64
  function power(k) {
    let a = 0,
      b = 0
    for (let i = 0; i < 64; i++) {
      const w = (2 * Math.PI * k * i) / 64
      a += period[i] * Math.cos(w)
      b += period[i] * Math.sin(w)
    }
    return ((a * a + b * b) * (k === 32 ? 1 : 2)) / (64 * 64)
  }
  let folded = 0
  for (let k = 1; k <= 32; k++) if (k % bin) folded += power(k)
  const main = power(bin)
  return { hz: (rate * bin) / 64, gain: 10 * Math.log10(32 * main), foldedDbc: 10 * Math.log10(folded / main) }
}

function sweepFolds(engine, rate) {
  if (![32000, 44100, 48000, 96000].includes(rate)) throw Error('Choose 32000, 44100, 48000 or 96000 Hz')
  const rows = []
  for (const model of engine.vintageUnits)
    for (const oversample of [2, 4])
      for (const drive of [9, 24]) {
        const board = { id: model.id, on: true, values: { ...engine.starting(model), oversample, drive } }
        for (let bin = 5; bin <= 29 && (rate * bin) / 64 <= 21000; bin += 2)
          rows.push({ id: model.id, rate, oversample, drive, ...foldProbe(engine, board, rate, bin) })
      }
  return rows
}

// A fixed EQ must scale its output with the input even when its bands
// interact. Fit just one shared gain to a quieter take. The remainder
// measures level dependence without assuming a particular harmonic law.
function fieldTest(m, clip, oversample) {
  if (!['waterfall', 'cistern', 'spillway'].includes(clip) || ![2, 4].includes(oversample))
    throw Error('Choose waterfall, cistern or spillway, followed by 2 or 4')
  const rate = 48000
  const file = execFileSync(
    'ffmpeg',
    [
      '-threads',
      '1',
      '-nostdin',
      '-loglevel',
      'error',
      '-i',
      `packages/waterfall-core/public/audio/field/${clip}.mp3`,
      '-ss',
      '5',
      '-t',
      '6',
      '-ac',
      '2',
      '-ar',
      '48000',
      '-f',
      'f32le',
      'pipe:1',
    ],
    { maxBuffer: 4096000 },
  )
  if (file.length !== rate * 6 * 8) throw Error('Expected six seconds of stereo audio')
  const channels = [0, 1].map((c) =>
    Float32Array.from({ length: rate * 6 }, (_, i) => file.readFloatLE((2 * i + c) * 4)),
  )
  m.prepareLoop(channels, true)
  const full = channels.map((ch) => ch.slice(rate, 2 * rate))
  const quiet = full.map((ch) => ch.map((x) => x / 8))
  function dot(a, b) {
    let sum = 0
    for (let c = 0; c < 2; c++) for (let i = 0; i < a[c].length; i++) sum += a[c][i] * b[c][i]
    return sum
  }
  function nullTest(board, color, drive) {
    const unit = { ...board, values: { ...board.values, color, drive } }
    const [y, z] = [full, quiet].map((input) => {
      const out = input.map(() => new Float32Array(rate))
      m.makeVintage(rate, m.vintagePlan(unit, rate)).process(0, ...input, ...out)
      return out
    })
    const g = dot(y, z) / dot(z, z)
    let error = 0
    for (let c = 0; c < 2; c++) for (let i = 0; i < rate; i++) error += (y[c][i] - g * z[c][i]) ** 2
    return { residualDb: 10 * Math.log10(Math.max(1e-24, error / dot(y, y))), gainChangeDb: 20 * Math.log10(g / 8) }
  }
  return m.vintageUnits.map((model) => {
    const board = { id: model.id, on: true, values: { ...m.starting(model), ...model.example, oversample } }
    const [a, b] = m.matchedPair(rate, board, channels)
    const peak = [...a, ...b].reduce((max, ch) => ch.reduce((p, x) => Math.max(p, Math.abs(x)), max), 0)
    const mismatchDb = Math.abs(10 * Math.log10(dot(a, a) / dot(b, b)))
    const clean = nullTest(board, 0, 0),
      circuit = nullTest(board, 5, 0),
      driven = nullTest(board, 5, 12)
    if (
      !(
        mismatchDb < 0.00001 &&
        peak <= 0.280001 &&
        clean.residualDb < -119 &&
        circuit.residualDb > clean.residualDb &&
        Number.isFinite(driven.residualDb)
      )
    )
      throw Error(`Check input and levels for ${model.name}`)
    return { clip, oversample, id: model.id, peak, mismatchDb, clean, circuit, driven }
  })
}

export function calibrate(engine, unit, reference, rate = 48000) {
  if (!Array.isArray(reference) || reference.length < 3 || reference.some((r) => !Number.isFinite(r.gain)))
    throw Error('Need at least three measured gains')
  const output = engine.vintageUnits.find((u) => u.id === unit.id).dials.find((d) => d.key === 'trim')
  const measure = (board) => reference.map((r) => probe(engine, board, r.hz, r.input, rate))
  const readings = measure(unit)
  const diff = readings.map((r, i) => reference[i].gain - r.gain)
  const mean = diff.reduce((a, b) => a + b, 0) / diff.length
  const trim = Math.max(output.min, Math.min(output.max, Math.round((unit.values.trim + mean) * 10) / 10))
  // On Albion EX the output potentiometer drives the transformer and
  // optional saturation. Measure the proposed setting before reporting it.
  const nonlinear = unit.id === 'classicEx' && (unit.values.color || unit.values.sat)
  const check = nonlinear ? measure({ ...unit, values: { ...unit.values, trim } }) : readings
  const residuals = check.map((r, i) => ({
    ...r,
    error: r.gain + (nonlinear ? 0 : trim - unit.values.trim) - reference[i].gain,
    ...Object.fromEntries(
      ['h2', 'h3'].filter((k) => Number.isFinite(reference[i][k])).map((k) => [k + 'Error', r[k] - reference[i][k]]),
    ),
  }))
  const rms = Math.sqrt(residuals.reduce((a, b) => a + b.error ** 2, 0) / diff.length)
  return { trim, rms, residuals }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const { outputFiles } = await build({
    stdin: {
      contents: ['vintage-design', 'vintage-filter', 'vintage-kernel']
        .map((k) => 'export * from "./packages/waterfall-core/src/sim/' + k + '"')
        .concat('export {matchedPair,prepareLoop} from "./tests/vintage-abx.mjs"')
        .join('\n'),
      resolveDir: process.cwd(),
    },
    platform: 'node',
    format: 'esm',
    bundle: true,
    write: false,
    target: 'es2022',
  })
  const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
  const [, , id = 'program', file] = process.argv
  if (id === '--folds') {
    console.log(JSON.stringify(sweepFolds(m, Number(file ?? 48000))))
  } else if (id === '--field') {
    console.log(JSON.stringify(fieldTest(m, file ?? 'waterfall', Number(process.argv[4] ?? 2)), null, 2))
  } else {
    const model = m.vintageUnits.find((u) => u.id === id)
    if (!model) throw Error('Unknown model')
    const ref = file ? JSON.parse(await readFile(file, 'utf8')) : undefined
    const unit = m.readVintage({
      Master: { id, on: true, values: { ...m.starting(model), ...model.example, ...ref?.values } },
    }).Master
    const data = ref
      ? calibrate(m, unit, ref.readings, ref.rate)
      : [-36, -18, -6].flatMap((level) => [64, 252, 1000, 4000, 7200].map((f) => probe(m, unit, f, level)))
    console.log(JSON.stringify(data, null, 2))
  }
}
