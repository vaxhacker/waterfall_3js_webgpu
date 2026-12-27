// Amplitude and distortion at the *same* operating point. Input levels
// are sine peaks in dBFS. Measure the last quarter second on a DFT bin.
import { build } from 'esbuild'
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

export function calibrate(engine, unit, reference, rate = 48000) {
  if (!Array.isArray(reference) || reference.length < 3 || reference.some((r) => !Number.isFinite(r.gain)))
    throw Error('Need at least three measured gains')
  const readings = reference.map((r) => probe(engine, unit, r.hz, r.input, rate))
  const diff = readings.map((r, i) => reference[i].gain - r.gain)
  const mean = diff.reduce((a, b) => a + b, 0) / diff.length
  const trim = Math.max(-24, Math.min(12, Math.round((unit.values.trim + mean) * 10) / 10))
  const residuals = readings.map((r, i) => ({
    ...r,
    error: r.gain + trim - unit.values.trim - reference[i].gain,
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
        .map((k) => 'export * from "./src/sim/' + k + '"')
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
