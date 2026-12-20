// Standalone CPU study. No pass/fail timing cutoff. Compare the same
// machine, build and CPU load when looking for regressions.
import assert from 'node:assert/strict'
import { m } from './gpu-commands.mjs'

const frameCount = 20000
const base = { ...m.defaults, ...m.orreryPrograms[0].patch, orreryTide: 0.32 }
const partial = {
  ...base,
  orreryRate: 0,
  orrerySun: 2,
  orreryMoonRadius: 1.2,
  orreryPlanetRadius: 1.5,
  orreryMoonNode: -0.4,
  orreryPlanetNode: 0.6,
  orreryMoonMean: 0,
  orreryPlanetMean: 0,
}
const year = { ...base, ...m.orreryPrograms.find((x) => x.name === 'Earth clock').patch }
const off = { ...base, orreryEnabled: false }
const rows = {}
for (const [name, run] of [
  ['Disabled pool', (t) => m.poolTide(off, t)],
  ['Moving pool', (t) => m.poolTide(base, t)],
  ['Companions', (t) => m.orreryAt(base, t).planet.azimuth],
  ['Heliocentric', (t) => m.orreryAt(year, t).planet.azimuth],
  ['Double eclipse', (t) => m.orreryAt(partial, t).hidden],
]) {
  let sum = 0
  const times = []
  for (let trial = 0; trial < 6; ++trial) {
    const start = performance.now()
    for (let i = 0; i < frameCount; ++i) sum += run(i / 60)
    if (trial) times.push(((performance.now() - start) * 1000) / frameCount)
  }
  assert.ok(Number.isFinite(sum))
  times.sort((a, b) => a - b)
  rows[name] = { medianUs: times[2].toFixed(3), minUs: times[0].toFixed(3), maxUs: times[4].toFixed(3) }
}
console.log(process.version, frameCount, 'evaluations per batch after warm-up')
console.table(rows)
