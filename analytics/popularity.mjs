import { readFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { analyticsQuery } from './query.mjs'
import { rankings } from './rankings.mjs'

const { version } = JSON.parse(await readFile('package.json', 'utf8'))
const local = process.argv.includes('--local')
const days = Number(process.argv.find(arg => arg.startsWith('--days='))?.slice(7) ?? 7)
const dataset = process.env.WATERFALL_ANALYTICS_DATASET
if (!Number.isInteger(days) || days < 1 || days > 90) throw Error('Choose 1 to 90 days')
if (!/^\d+\.\d+\.\d+$/.test(version)) throw Error('Expected a release version')
if (!local && (!dataset || !/^[a-zA-Z_][a-zA-Z_0-9]*$/.test(dataset))) throw Error('Set WATERFALL_ANALYTICS_DATASET')
const rows = local ?
  JSON.parse(await readFile('.cache/analytics-events.json', 'utf8'))
    .filter(row => row[1] === version && row[5] >= 0)
    .map(row => ({ blob1: row[0], blob5: row[6], double3: row[5], double4: row[7], total: 1 })) :
  await analyticsQuery()(`SELECT blob1, blob5, double3, double4, SUM(_sample_interval) AS total
    FROM ${dataset} WHERE blob4 = 'live' AND blob2 = '${version}' AND double3 >= 0
    AND timestamp >= NOW() - INTERVAL '${days}' DAY
    GROUP BY blob1, blob5, double3, double4 FORMAT JSON`)

// Resolve positions using exactly the catalog for this checkout's version.
const { outputFiles } = await build({
  stdin: { contents: `
    export { appDirectory } from './packages/waterfall-core/src/ui/app-directory'
    export { presets } from './packages/waterfall-core/src/sim/settings'
    export { tours } from './packages/waterfall-core/src/sim/tours'`, resolveDir: process.cwd() },
  bundle: true, format: 'esm', platform: 'node', write: false, loader: { '.bin': 'binary' },
})
const { appDirectory, presets, tours } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const results = rankings(rows, {
  scenes: presets.map(p => p.name), apps: Object.values(appDirectory).map(a => a.title), tours: tours.map(t => t.name),
})
console.log('WaterfallSim', version, local ? '· Local browser test' : `· Extended analytics · Last ${days} days`)
for (const [group, items] of Object.entries(results)) {
  console.log(group.toUpperCase())
  if (items.length) console.table(process.argv.includes('--all') ? items : items.slice(0, 20))
  else console.log('No activity recorded')
}
