// Replay the full CPU simulation without terrain or GPU filtering.
import { studyInputs, showcase } from './lab-showcase.mjs'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const {
  outputFiles: [script],
} = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    export { Simulation, STEP } from './src/sim/dynamics'
    export { dyeRecipes } from './src/sim/dye'
    export { preset } from './src/sim/settings'
    export { dyeTravel } from './src/sim/dye-current'
    export { dyeEddyLimit, chance } from './src/sim/dye-eddies'
  `,
  },
  // Measure attempts before truncation using the engine's actual roll function.
  plugins: [
    {
      name: 'read-eddy-chance',
      setup(b) {
        b.onLoad({ filter: /\/dye-eddies\.ts$/ }, async ({ path }) => ({
          loader: 'ts',
          contents: (await readFile(path, 'utf8')) + '\nexport { chance }',
        }))
      },
    },
  ],
  loader: { '.wgsl': 'text', '.bin': 'binary', '.webp': 'empty' },
  bundle: true,
  target: 'es2022',
  platform: 'node',
  format: 'esm',
  write: false,
})
const { Simulation, STEP, preset, dyeRecipes, dyeTravel, dyeEddyLimit, chance } = await import(
  'data:text/javascript;base64,' + Buffer.from(script.contents).toString('base64')
)
const { controls, eddy } = studyInputs(dyeRecipes.Kingfisher)
const [key, value, , overrides, extras] = showcase(eddy).lagoon
const s = { ...preset(0), ...controls, ...overrides, ...extras, [key]: value }
const sim = new Simulation()
let peak = 0,
  maximum = 0,
  at
const samples = {}
for (let i = 1; i <= Math.round(60 / STEP); i++) {
  sim.tick(s)
  const dye = sim.dye
  const travel = dye.landing && dyeTravel(dye.landing)
  let attempts = 0,
    all = 0
  for (const row of dye.rows) {
    let rolls = 0
    for (let j = 0; j < 4; j++) if (chance(row.mark, j) * 100 < s.dyeCurlCount) rolls++
    all += rolls
    if (
      rolls &&
      travel &&
      row.points.every((p) => p.stage === 1) &&
      row.points.some((p) => travel.distance(p) < s.dyeCurlReach)
    )
      attempts += rolls
  }
  maximum = Math.max(maximum, all)
  if (attempts > peak) {
    peak = attempts
    at = i * STEP
  }
  if ([792, 1200, 1752, 3600, 5400, 7200].includes(i)) samples[i * STEP] = { rows: dye.rows.length, attempts, all }
}
console.log({ dyeCurlCount: s.dyeCurlCount, peak, at, maximum, limit: dyeEddyLimit, samples })
assert(peak > 0)
assert(peak <= dyeEddyLimit - 40, 'a late roll enters the 40-slot fade')
assert(maximum < dyeEddyLimit, 'even all unlanded rows together must fit the budget')
