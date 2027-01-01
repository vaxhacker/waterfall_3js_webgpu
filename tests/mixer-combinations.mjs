/** Run separately with node tests/mixer-combinations.mjs. No audio device.
 * Exercise every pair of settings at low, factory and high across the three
 * movable units and the fixed limiter, in every insert order. This complements
 * one-control listening probes. Extreme combinations are often silent by design. */
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const names = ['undertow', 'riptide', 'fumarole', 'limiter']
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: names.flatMap(name => ['design', 'processor'].map(part =>
      `export * from './packages/waterfall-core/src/sim/${name}-${part}'`)).join('\n'),
  },
  bundle: true, minify: true, platform: 'node', format: 'esm', write: false,
})
const dsp = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const fields = names.flatMap(name => {
  const { defaults, controls } = dsp[name]
  return Object.keys(defaults).map(key => {
    const [, min, max] = controls[key]
    return [key, [min, defaults[key], max]]
  })
})
assert.equal(new Set(fields.map(([key]) => key)).size, fields.length)

// A base-three orthogonal array. Use one column for each direction
// (the first nonzero digit is 1). Two distinct directions independently
// cover every pair of levels. Check the actual generated rows below too.
const dimensions = Math.ceil(Math.log(2 * fields.length + 1) / Math.log(3))
const digits = n => Array.from({ length: dimensions }, (_, i) => Math.floor(n / 3 ** i) % 3)
const points = Array.from({ length: 3 ** dimensions }, (_, i) => digits(i))
const directions = points.filter(point => point.find(Boolean) === 1).slice(0, fields.length)
const cases = points.map(point => directions.map(column =>
  column.reduce((total, v, i) => total + point[i] * v, 0) % 3))
let pairs = 0
for (let i = 0; i < fields.length; i++) for (let j = 0; j < i; j++) {
  let seen = 0
  for (const row of cases) seen |= 1 << (row[i] * 3 + row[j])
  assert.equal(seen, 0x1ff, `${fields[i][0]} × ${fields[j][0]} missing levels`)
  pairs++
}

const orders = ['URF', 'UFR', 'RUF', 'RFU', 'FUR', 'FRU']
const rate = 48000, frames = 1024
const stereo = () => [new Float32Array(frames), new Float32Array(frames)]
const input = stereo()
for (let i = 0; i < frames; i++) {
  const t = 2 * Math.PI * i / rate
  input[0][i] = i === 0 ? 1 : .21 * Math.sin(160 * t) + .1 * Math.sin(7001 * t)
  input[1][i] = i === 83 ? -.95 : .11 * Math.sin(570 * t) + .18 * Math.sin(1731 * t)
}
function finite(output, tag) {
  for (const ear of output) {
    if (!ear.every(Number.isFinite)) assert.fail(tag + ' produced a non-finite sample')
  }
}
function insert(id, settings, source, tag) {
  // FUMAR0LE bypass and zero wet level live in the graph around its kernel.
  if (id === 'F' && (settings.audioVentBypass || !settings.audioVentMix)) return source
  const create = { U: dsp.makeUndertow, R: dsp.makeRiptide, F: dsp.makeVents }[id]
  const engine = create(rate, settings)
  const out = stereo()
  for (let i = 0; i < frames; i += 128) {
    const block = ear => ear.subarray(i, i + 128)
    engine.process(i / rate, ...source.map(block), ...out.map(block))
  }
  finite(out, tag + ' ' + id)
  if ((id === 'U' && (settings.audioTowBypass || !settings.audioTowMix)) ||
      (id === 'R' && (settings.audioRipBypass || !settings.audioRipMix))) assert.deepEqual(out, source, tag + ' dry ' + id)
  return out
}
const counts = { bypass: 0, limited: 0, reduced: 0 }
for (const [index, row] of cases.entries()) {
  const settings = { beatStep: 0, beatTime: 0, beatSeconds: .125, audioTempo: 120 }
  fields.forEach(([key, values], i) => { settings[key] = values[row[i]] })
  for (const order of orders) {
    const tag = `case ${index}, order ${order}`
    let source = input
    for (const id of order) source = insert(id, settings, source, tag)
    const out = stereo(), limiter = dsp.limiterKernel(rate)
    limiter.process(settings, ...source, ...out)
    finite(out, tag + ' limiter')
    if (settings.audioLimiterBypass) {
      // A dry/wet sum can change -0 to +0. Compare every amplitude
      // exactly, treating the two representations of silence as equal.
      for (const [channel, ear] of out.entries()) {
        assert.ok(ear.every((x, i) => x === source[channel][i]), tag + ' altered bypass on channel ' + channel)
      }
      counts.bypass++
    } else {
      const ceiling = 10 ** (settings.audioLimiterCeiling / 20)
      for (const ear of out) assert.ok(ear.every(x => Math.abs(x) <= ceiling + 1e-6), tag + ' above ceiling')
      counts.limited++
      if (limiter.meter.reduction > .01) counts.reduced++
    }
  }
}
assert.ok(counts.bypass && counts.reduced && counts.limited > counts.reduced)
console.log({ rate, frames, controls: fields.length, pairs, levelsPerPair: 9, cases: cases.length,
  orders, renders: cases.length * orders.length, ...counts })
