import { parseArgs } from 'node:util'
import { appendFileSync, writeFileSync } from 'node:fs'
import { prepare } from './rack.mjs'
import { plan, render } from './lab.mjs'
import { columns } from './response.mjs'

const { values } = parseArgs({ options: {
  suite: { type: 'string', default: 'quick' }, seed: { type: 'string', default: '1973' },
  only: { type: 'string' }, out: { type: 'string' },
} })
const { suite, out } = values, seed = Number(values.seed)
if (!['quick', 'survey', 'deep'].includes(suite) || !Number.isSafeInteger(seed)) throw Error('Bad suite or seed')
const bench = await prepare()
const patches = {}, failures = []
let trials = 0, stages = 0, highest = 0, maxTrial = 0, overload = 0, ordinary = 0
const header = { format: 'TheSquirts/2', suite, seed, banks: bench.banks, columns }
if (out) writeFileSync(out, JSON.stringify(header) + '\n', { flag: 'wx' })
const save = record => { if (out) appendFileSync(out, JSON.stringify(record) + '\n') }
for (const trial of plan(bench.banks, suite, seed)) {
  if (values.only && trial.id !== Number(values.only)) continue
  trials++
  try {
    const { rows } = render(bench, trial, patches)
    save({ ...trial, rows })
    for (const row of rows) {
      stages++
      if (row[0] > highest) { highest = row[0]; maxTrial = trial.id }
      if (row.at(-1)) {
        overload++
        if (trial.probe !== 'overload') ordinary++
      }
    }
  } catch (error) {
    save({ ...trial, failure: error.message })
    failures.push(error.message)
    if (failures.length <= 5) console.error(error.message)
  }
  if (trials % 1000 === 0) console.log('Completed', trials)
}
if (!trials) throw Error('No such trial')
const summary = { trials, stages, highest, maxTrial, stagesAboveFullScale: overload, ordinaryAboveFullScale: ordinary, failures: failures.length }
save({ patches, summary })
console.log('TheSquirts', suite, summary)
if (failures.length) process.exitCode = 1
