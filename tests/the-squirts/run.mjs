import { parseArgs } from 'node:util'
import { appendFileSync, writeFileSync } from 'node:fs'
import { prepare } from './rack.mjs'
import { cpuLanes } from '../cores.mjs'
import { plan } from './lab.mjs'
import { runTrials } from './trials.mjs'
import { columns } from './response.mjs'

const { values } = parseArgs({ options: {
  suite: { type: 'string', default: 'quick' }, seed: { type: 'string', default: '1973' },
  only: { type: 'string' }, out: { type: 'string' }, jobs: { type: 'string' },
} })
const { suite, out } = values, seed = Number(values.seed)
if (!['quick', 'survey', 'deep'].includes(suite) || !Number.isSafeInteger(seed)) throw Error('Bad suite or seed')
const requested = values.jobs ?? (suite === 'deep' ? '8' : '1')
if (!/^(?:[1-9]|1[0-6])$/.test(requested)) throw Error('Expected --jobs 1 to 16')
const jobs = values.only ? 1 : Math.min(cpuLanes(), Number(requested))
const bench = await prepare()
const patches = {}, failures = []
let trials = 0, stages = 0, highest = 0, maxTrial = 0, overload = 0, ordinary = 0
const header = { format: 'TheSquirts/2', suite, seed, banks: bench.banks, columns }
if (out) writeFileSync(out, JSON.stringify(header) + '\n', { flag: 'wx' })
const save = record => { if (out) appendFileSync(out, JSON.stringify(record) + '\n') }
function* selected() {
  for (const trial of plan(bench.banks, suite, seed)) {
    if (!values.only || trial.id === Number(values.only)) yield trial
  }
}
await runTrials(bench, selected(), jobs, (trial, result) => {
  trials++
  for (const [name, patch] of Object.entries(result.patches)) patches[name] ??= patch
  const { rows, failure } = result
  if (rows) {
    save({ ...trial, rows })
    for (const row of rows) {
      stages++
      if (row[0] > highest) { highest = row[0]; maxTrial = trial.id }
      if (row.at(-1)) {
        overload++
        if (trial.probe !== 'overload') ordinary++
      }
    }
  } else {
    save({ ...trial, failure })
    failures.push(failure)
    if (failures.length <= 5) console.error(failure)
  }
  if (trials % 1000 === 0) console.log('Completed', trials)
})
if (!trials) throw Error('No such trial')
const summary = { trials, stages, highest, maxTrial, stagesAboveFullScale: overload, ordinaryAboveFullScale: ordinary, failures: failures.length }
save({ patches, summary })
console.log('TheSquirts', suite, summary)
if (failures.length) process.exitCode = 1
