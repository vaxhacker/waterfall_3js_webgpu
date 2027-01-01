import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { cues } from './packages/waterfall-core/src/sim/count-tour'
      export { airTime, askedTime } from './packages/waterfall-core/src/sim/nappe'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { cues, airTime, askedTime } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const stops = cues.map((cue) => {
  const index = m.presets.findIndex((p) => p.name === cue.scene)
  assert.ok(index >= 0, cue.scene)
  return { cue, s: { ...m.preset(index), ...cue.patch } }
})

test('the drum strikes once for every fall of the water', () => {
  for (const { cue, s } of stops) {
    if (!s.audioRing1Pulses) continue
    const strike = s.audioRing1Steps * 15 / s.audioTempo / s.audioRing1Pulses
    assert.ok(Math.abs(strike - airTime(s)) < .06, `${cue.scene}: a strike every ${strike} s, a fall of ${airTime(s).toFixed(2)} s`)
    assert.equal(airTime(s), askedTime(s), `${cue.scene} takes the time of its height`)
    assert.ok(cue.hold >= 3 * strike, `${cue.scene}: time to count three`)
  }
})

test('every fall is higher than the one before, with a deeper drum and a later echo', () => {
  for (let i = 1; i < stops.length; i++) {
    assert.ok(stops[i].s.realHeight > stops[i - 1].s.realHeight, stops[i].cue.scene)
    assert.ok(stops[i].s.audioPredelay > stops[i - 1].s.audioPredelay, stops[i].cue.scene)
    if (stops[i].s.audioRing1Pulses) assert.ok(stops[i].s.audioRing1Pitch < stops[i - 1].s.audioRing1Pitch, stops[i].cue.scene)
  }
})
