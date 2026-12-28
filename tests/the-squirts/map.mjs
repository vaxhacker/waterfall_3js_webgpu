// One cell per ordered pair. Keep the ordinary probes and deliberate overload
// separate. A red cell opens a specific replay, never a score for sound quality.
import { probes } from './probes.mjs'
import { readFileSync, writeFileSync } from 'node:fs'

const [, , file, destination] = process.argv
const [header, ...trials] = readFileSync(file, 'utf8').trim().split('\n').map(line => JSON.parse(line))
const footer = trials.pop()
if (header.format !== 'TheSquirts/2' || header.suite !== 'deep' || footer?.summary?.trials !== trials.length)
  throw Error('Supply a completed deep run')
if (footer.summary.failures) throw Error('Resolve failed renders before mapping this run')

const { banks, columns } = header
const names = Object.entries(banks).flatMap(([family, labels]) =>
  labels.map((name, i) => ({ family, key: family + '/' + (i+1), name })))
const index = new Map(names.map(({ key }, i) => [key, i]))
const size = names.length
if (!Number.isSafeInteger(header.seed)) throw Error('Invalid seed')
const grid = Array.from({ length: size * size }, () => [])
for (const { id, probe, rate, chain, motion, field, seed, seconds, active, rows } of trials) {
  if (!Number.isSafeInteger(id) || id < 1) throw Error('Invalid trial number')
  if (chain.length !== 2) continue
  const [a, b] = chain.map(stage => index.get(stage.join('/')))
  if (a == null || b == null || rows.length !== 2 || rows[1].length !== columns.length || !rows[1].every(Number.isFinite))
    throw Error(`Invalid pair response in trial ${id}`)
  grid[a * size + b].push({ id, probe, rate, motion, field, seed, seconds, active, row: rows[1] })
}
const signals = probes.filter(p => p !== 'silence')
for (const [i, cell] of grid.entries()) {
  const opposite = grid[(i % size) * size + Math.floor(i / size)]
  if (cell.length !== signals.length) throw Error('Incomplete pair grid')
  for (const [pass, record] of cell.entries()) {
    if (record.probe !== signals[pass] ||
      ['probe', 'rate', 'motion', 'field', 'seed', 'seconds', 'active'].some(k => record[k] !== opposite[pass]?.[k]))
      throw Error(`Mismatched reverse trial for ${record.id}`)
  }
}

const page = readFileSync(new URL('./map.html', import.meta.url), 'utf8')
// The embedded data is plain JSON. Escape even an unexpected closing script tag.
const data = JSON.stringify({ names, grid, columns, seed: header.seed }).replaceAll('<', '\\u003c')
writeFileSync(destination, page.replace('/* map-data */', () => data), { flag: 'wx' })
