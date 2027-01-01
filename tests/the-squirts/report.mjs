// The results of a full deep run as one page: every device at a glance, then
// charts for each one. It opens from disk and holds numbers only, no recordings.
//   node tests/the-squirts/report.mjs .cache/deep-devices .cache/results.html
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { bendNames } from './bends.mjs'
import { gear } from './gear.mjs'
import { page } from './page/page.mjs'
import { results } from './results.mjs'
import { soundList } from './tour.mjs'

const [from, out] = process.argv.slice(2)
if (!from || !out || existsSync(out))
  throw Error('Give the folder of a full run and a page name that does not exist yet')
// Only the last line end goes. The last cells of a row in tour.tsv may be empty.
const lines = name => readFileSync(join(from, name), 'utf8').replace(/\n$/, '').split('\n')
const data = results(
  lines('devices.jsonl').map(line => JSON.parse(line)),
  // Runs of one part have no table. The check of the devices says that better.
  existsSync(join(from, 'tour.tsv')) ? lines('tour.tsv') : [''],
  (await gear()).map(({ id }) => id),
  bendNames,
  soundList(),
)
writeFileSync(out, await page('results-page', 'squirts-results', 'TheSquirts · Results', data))
console.log(`${out}: ${data.devices.length} devices, ${data.sounds.length} sounds`)
