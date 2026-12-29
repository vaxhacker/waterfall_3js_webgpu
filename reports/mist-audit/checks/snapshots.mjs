import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'

const report = new URL('../', import.meta.url)
const read = (name) => readFileSync(new URL(name, report), 'utf8')
export const evidence = JSON.parse(read('evidence.json'))

// The two tables contain plain fields without embedded tabs or newlines.
function table(name) {
  const [columns, ...rows] = read(name)
    .trimEnd()
    .split(/\r?\n/)
    .map((line) => line.split('\t'))
  return rows.map((row) => {
    assert.equal(row.length, columns.length)
    return Object.fromEntries(columns.map((key, i) => [key, row[i]]))
  })
}
export const presets = table('presets.tsv')
export const controls = table('controls.tsv')
assert.equal(controls.length, 197)
assert.equal(new Set(controls.map((c) => c.key)).size, controls.length)
assert.equal(presets.length, 519)

// Keep the HTML portable over file://, with one compact data row per line.
function block(id, rows, fields, strings) {
  const keys = fields.split(' ')
  const raw = new Set(strings.split(' '))
  function field(row, key) {
    const v = row[key]
    assert.notEqual(v, undefined, key)
    if (raw.has(key) || v === '') return v
    if (v === 'True' || v === 'False') return v === 'True'
    assert.ok(Number.isFinite(Number(v)), key)
    return Number(v)
  }
  const data = [keys, ...rows.map((row) => keys.map((k) => field(row, k)))]
  const json = data.map((values) => JSON.stringify(values).replaceAll('<', '\\u003c')).join(',\n')
  return '<script type="application/json" id="' + id + '">[\n' + json + '\n]</script>'
}
const embedded = [
  '<!-- BEGIN SNAPSHOTS -->',
  block(
    'preset-data',
    presets,
    'name idx look wind mist realHeight realVeil realPlume mistRise mistOpacity moteWind fanPower fog impact fogClouds fogJetOpacity groundFog impactMist outlet tested measuredDraw estimatedLive weatherCycle flow plumeDensity',
    'name look',
  ),
  block(
    'control-data',
    controls,
    'key label group jump indexed_path other_paths default unit min max',
    'key label group jump indexed_path other_paths default unit min max',
  ),
  '<!-- END SNAPSHOTS -->',
].join('\n')
const html = read('sources.html')
const region = /<!-- BEGIN SNAPSHOTS -->[\s\S]*?<!-- END SNAPSHOTS -->/
assert.ok(region.test(html))
if (process.argv.includes('--embed')) {
  writeFileSync(
    new URL('sources.html', report),
    html.replace(region, () => embedded),
  )
} else {
  assert.ok(
    html.includes(embedded),
    'Viewer data differs from the tables. Refresh with snapshots.mjs --embed',
  )
}
