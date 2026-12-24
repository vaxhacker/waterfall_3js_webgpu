import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

// Regenerate the measured columns from two studio-levels passes. Keep the
// listening notes tied to scene titles so a changed order cannot move them.
const [before, after = '.cache'] = process.argv.slice(2)
assert.ok(before, 'Pass the old and new recording folders, each containing levels.csv and listening/')
const read = (file) => readFile(file, 'utf8')
const notes = (await read('tests/fixtures/score-13.tsv')).trimEnd().split('\n').slice(1)
const cell = (s) => /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s
async function recordings(directory) {
  const rows = (await read(`${directory}/levels.csv`)).trimEnd().split('\n').slice(1)
  const mixes = new Map()
  for (const row of rows) {
    const id = Number.parseInt(row, 10)
    const take = JSON.parse(await read(`${directory}/listening/${id}.json`))
    const { name, index, seconds, rate, settings, master } = take
    assert.deepEqual([index, seconds, rate, settings.audioLevel], [id, 12, 32000, 55], name)
    // Skip the exact quoted title before reading the numeric columns.
    const prefix = `${id},${id + 1},${cell(name)},`
    assert.ok(row.startsWith(prefix), name)
    const [rms, peak, lufs, truePeak, balance, floor, , treble] = row.slice(prefix.length).split(',')
    assert.deepEqual([Number(rms), Number(peak)], [master.rms, master.peak], name)
    assert.ok(!mixes.has(name), name)
    mixes.set(name, { id, settings, rms, lufs, truePeak, balance, floor, treble })
  }
  return mixes
}

const old = await recordings(before)
const current = await recordings(after)
const rows = [[
  'ID', 'Scene', 'Listening note', 'Decision', 'Controls (before → after)',
  'Before RMS dBFS', 'RMS dBFS', 'Before LUFS', 'LUFS', 'Peak dBTP', 'R-L dB', 'Min 100 ms dBFS', 'Max treble 100 ms dBFS',
]]
for (const line of notes) {
  const [, name, note] = line.split('\t')
  const a = old.get(name), b = current.get(name)
  assert.ok(a && b && note, name)
  const changes = []
  for (const key of Object.keys(b.settings)) {
    if (!key.startsWith('audio')) continue
    const x = a.settings[key], y = b.settings[key]
    assert.ok(Number.isFinite(x) && Number.isFinite(y), `${name} · ${key}`)
    if (x !== y) changes.push(`${key} ${x} → ${y}`)
  }
  rows.push([b.id, name, note, changes.length ? 'Revised' : 'Retained', changes.join(' · '),
    a.rms, b.rms, a.lufs, b.lufs, b.truePeak, b.balance, b.floor, b.treble])
  current.delete(name)
}
assert.equal(current.size, 0, 'Add listening notes for the remaining scenes')
console.log(rows.map((row) => row.join('\t')).join('\n'))
