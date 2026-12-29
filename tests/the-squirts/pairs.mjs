// One cell per ordered pair. Keep the ordinary probes and deliberate overload
// separate. A red cell opens a specific replay, never a score for sound quality.
import { probes } from './probes.mjs'
import { columns as expected } from './response.mjs'
import { readFileSync, writeFileSync } from 'node:fs'

export function makeMap(file, destination) {
  const [header, ...trials] = readFileSync(file, 'utf8').trim().split('\n').map(line => JSON.parse(line))
  const footer = trials.pop()
  if (header.format !== 'TheSquirts/2' || header.suite !== 'deep' || footer?.summary?.trials !== trials.length)
    throw Error('Supply a completed deep run')
  if (footer.summary.failures) throw Error('Resolve failed renders before mapping this run')

  const { banks, columns } = header
  if (JSON.stringify(columns) !== JSON.stringify(expected)) throw Error('Unexpected response columns')
  const names = Object.entries(banks).flatMap(([family, labels]) =>
    labels.map((name, i) => ({ family, key: family + '/' + (i+1), name })))
  const index = new Map(names.map(({ key }, i) => [key, i]))
  const size = names.length
  if (!Number.isSafeInteger(header.seed)) throw Error('Invalid seed')
  const overs = []
  const grid = Array.from({ length: size * size }, () => [])
  for (const { id, probe, rate, chain, motion, field, seed, seconds, active, rows } of trials) {
    if (!Number.isSafeInteger(id) || id < 1) throw Error('Invalid trial number')
    if (probe !== 'overload') {
      for (const [i, row] of rows.entries()) {
        if (row.at(-1)) overs.push({
          id, stage: i + 1, chain, probe, field, rate, motion,
          peakDbFS: 20 * Math.log10(row[0]), overFrames: row.at(-1),
        })
      }
    }
    if (chain.length !== 2) continue
    const [a, b] = chain.map(stage => index.get(stage.join('/')))
    if (a == null || b == null || rows.length !== 2 || rows[1].length !== columns.length || !rows[1].every(Number.isFinite))
      throw Error(`Invalid pair response in trial ${id}`)
    grid[a * size + b].push({ id, probe, rate, motion, field, seed, seconds, active, row: rows[1], hot: rows.some(r => r.at(-1)) })
  }
  if (overs.length !== footer.summary.ordinaryAboveFullScale) throw Error('Inconsistent count of ordinary peaks')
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
  writeFileSync(destination, page.replace('"__PAIR_DATA__"', () => data), { flag: 'wx' })
  return { names, grid, overs, summary: footer.summary }
}

// These ratios discount output gain. Only compare an identical input with
// the order reversed. A large change is a reason to listen, not a rating.
const features = {
  'tail / overall RMS': row => row[8] / row[1],
  'side / overall RMS': row => row[6] / row[1],
  'crest factor (dB)': row => 20 * Math.log10(row[0] / row[1]),
}

export function discoveries({ names, grid }, perFeature = 3) {
  const picks = [], used = new Set(), size = names.length
  for (const [feature, read] of Object.entries(features)) {
    const candidates = []
    for (let a = 0; a < size; a++) for (let b = a + 1; b < size; b++) {
      const pair = a * size + b
      if (used.has(pair)) continue
      for (const [k, x] of grid[pair].entries()) {
        const y = grid[b * size + a][k]
        if (x.motion !== 'fixed' || x.rate !== 48000 || x.probe === 'overload' ||
            !['stereo', 'mono'].includes(x.field) || x.hot || y.hot || Math.min(x.row[1], y.row[1]) < .003) continue
        const high = read(x.row) >= read(y.row) ? x : y
        const low = high === x ? y : x
        const delta = read(high.row) - read(low.row)
        if (delta < .01) continue
        const units = (high === x ? [a, b] : [b, a]).map(i => names[i])
        candidates.push({ pair, feature, delta, value: read(high.row), reverse: read(low.row),
          names: units.map(u => u.name), chain: units.map(u => [u.family, Number(u.key.split('/')[1])]),
          trial: high.id, reverseTrial: low.id, probe: x.probe, field: x.field, seed: x.seed, active: x.active })
      }
    }
    let count = 0
    for (const candidate of candidates.sort((a, b) => b.delta - a.delta)) {
      if (used.has(candidate.pair)) continue
      used.add(candidate.pair)
      picks.push(candidate)
      if (++count === perFeature) break
    }
  }
  return picks
}
