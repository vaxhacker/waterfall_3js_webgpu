// The results of a full deep run as one page: every device at a glance, then
// charts for each one. It opens from disk and holds numbers only, no recordings.
//   node tests/the-squirts/report.mjs .cache/deep-devices .cache/results.html
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { page } from './page/page.mjs'

const [from, out] = process.argv.slice(2)
if (!from || !out || existsSync(out))
  throw Error('Give the folder of a full run and a page name that does not exist yet')
const lines = name => readFileSync(join(from, name), 'utf8').trim().split('\n')
const devices = lines('devices.jsonl').map(line => JSON.parse(line))
// A page that leaves a device out would look like a clean result. Say which and why.
// An error counts because it is there. Old runs can have one without any text.
const why = error => (error === undefined ? undefined : error || 'it failed without a message')
for (const { id, failure, exact, sounds, flips, tour } of devices) {
  const wrong =
    why(failure) ??
    why(flips?.error) ??
    why(tour?.error) ??
    why(sounds?.find(s => s.error !== undefined)?.error) ??
    (sounds?.length && exact.jump?.curve?.length && flips?.speeds && tour?.shift
      ? undefined
      : 'needs a full run of this version, without --flips, --tour or --tones')
  if (wrong) throw Error(`No page, because of ${id}: ${wrong}`)
}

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
writeFileSync(out, await page('results-page', 'squirts-results', 'TheSquirts · Results', data))
console.log(`${out}: ${devices.length} devices, ${data.sounds.length} sounds`)
