// Reproduce the JS cost of preparing 2 live worlds for one draw. This does
// not measure GPU work, paint, audio or frames per second.
import { build } from 'esbuild'
import assert from 'node:assert/strict'
const { outputFiles } = await build({
  stdin: {
    contents: `
    export { Crossfader } from './packages/waterfall-core/src/sim/crossfader'
    export { morph } from './packages/waterfall-core/src/sim/slides'
    export { preset, presets } from './packages/waterfall-core/src/sim/settings'
  `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  platform: 'node',
  write: false,
  format: 'esm',
})
const { Crossfader, morph, preset, presets } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

const targets = ['Lunar Falls', 'Rain on the Desktop', 'First Draw', 'Nine Steps Under']
const pairs = targets.map((name, i) => {
  const id = presets.findIndex((p) => p.name === name)
  assert.notEqual(id, -1, name)
  const m = new Crossfader({ index: i, settings: preset(i) }, id)
  m.mode = i % 2 ? 'Cascade morph' : 'Soft morph'
  return m
})
const observations = { twoPasses: [], paired: [] }
let digest = 0
for (let frame = 0; frame < 1152; frame++) {
  const m = pairs[frame % pairs.length]
  const a = m.slot('A').settings
  const b = m.slot('B').settings
  const t = (((frame * 37) % 1000) + 0.5) / 1000
  m.seek(t)
  const twoPasses = () => {
    const stagger = m.mode === 'Cascade morph',
      lag = m.shape.stagger / 100
    const s = morph(a, b, t, stagger, lag, a)
    const r = morph(a, b, t, stagger, lag, b)
    return t > 0.5 ? [r, s] : [s, r]
  }
  const paired = () => {
    const { settings, target } = m.frame()
    return [settings, target]
  }
  const results = []
  for (const fn of frame & 4 ? [paired, twoPasses] : [twoPasses, paired]) {
    const start = performance.now()
    const result = fn()
    const dt = performance.now() - start
    if (frame >= 128) observations[fn.name].push(dt)
    results.push(result)
    digest += result[0].flow + result[1].focus
  }
  if (frame % 23 === 0) assert.deepEqual(results[0], results[1])
}
assert.ok(Number.isFinite(digest))
for (const [name, ms] of Object.entries(observations)) {
  ms.sort((a, b) => a - b)
  const percentile = (n) => Number(ms[Math.floor(ms.length * n)].toFixed(3))
  console.log(name, { frames: ms.length, medianMs: percentile(0.5), p95Ms: percentile(0.95) })
}
