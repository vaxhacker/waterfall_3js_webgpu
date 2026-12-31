// The results of a full deep run as one page: every device at a glance, then
// charts for each one. It opens from disk and holds numbers only, no recordings.
//   node tests/the-squirts/report.mjs .cache/deep-devices .cache/results.html
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [from, out] = process.argv.slice(2)
if (!from || !out || existsSync(out))
  throw Error('Give the folder of a full run and a page name that does not exist yet')
const lines = name => readFileSync(join(from, name), 'utf8').trim().split('\n')
const devices = lines('devices.jsonl')
  .map(line => JSON.parse(line))
  .filter(d => !d.failure)
if (!devices.length || !devices.every(d => d.sounds.length && d.exact.jump && d.flips?.speeds && d.tour?.shift))
  throw Error('The page needs a full run, without --flips, --tour or --tones')

// tour.tsv has a row per device and sound and a column per bend. Whole tenths of
// a dB keep the page small. An empty cell stays null: nothing was playing there.
const [head, ...rows] = lines('tour.tsv').map(line => line.split('\t'))
const gains = new Map(devices.map(d => [d.id, []]))
for (const [id, , ...cells] of rows)
  gains.get(id)?.push(...cells.map(cell => (cell === '' ? null : Math.round(10 * Number(cell)))))

const data = {
  bends: head.slice(2),
  sounds: devices[0].sounds.map(({ sound, family }) => ({ sound, family })),
  devices: devices.map(({ id, name, family, rate, exact, flips, tour, findings }) => ({
    id,
    name,
    family,
    rate,
    exact,
    speeds: flips.speeds,
    shift: tour.shift,
    gains: gains.get(id),
    findings: findings.map(f => f.text),
  })),
}
const page = readFileSync(new URL('./report.html', import.meta.url), 'utf8')
writeFileSync(
  out,
  page.replace('"__RESULTS__"', () => JSON.stringify(data).replaceAll('<', '\\u003c')),
)
console.log(`${out}: ${devices.length} devices, ${data.sounds.length} sounds`)
