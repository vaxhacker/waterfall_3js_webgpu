import assert from 'node:assert/strict'
import { test } from 'node:test'
import { spawnSync } from 'node:child_process'
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const cli = (args, input = '') => spawnSync(process.execPath, ['tools/waterfallmusic.mjs', ...args],
  { input, encoding: 'utf8' })

test('WaterfallMusic CLI exchanges real song files, preserves per-tab names and never saves a failed script', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'music-script-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const file = join(dir, 'edit.ws')
  const song = join(dir, 'song.json')
  const failed = join(dir, 'failed.json')
  await writeFile(file, 'let saved = 146\nclock(saved,12,15); channel(1,{pan:48}); clock().tempo')
  const run = cli(['-e', 'add_track({kind:"midi"})', file, '-e', 'set_dial({id:"@midi1.pan",value:39})', '-', '--out', song],
    'print("Saved", saved); channel(1).pan')
  assert.equal(run.status, 0, run.stderr)
  assert.equal(run.stdout.trim(), 'true\n146\ntrue\nSaved 146\n39')
  const data = JSON.parse(await readFile(song, 'utf8'))
  assert.equal(data.format, 'WaterfallMusic')
  assert.deepEqual(data.trackLayout.midi, [1])
  const interactive = cli(['--song', song, '-i'], [
    'let bpm = clock().tempo', '.new', 'let bpm = 90', 'clock(bpm).tempo',
    '.tabs', '.tab 1', 'print(bpm, clock().tempo, channel(1).pan)',
    '.close', 'bpm', '.reopen', 'function twice(n) {', 'return n*2', '}', 'twice(bpm)', '.exit',
  ].join('\n'))
  assert.equal(interactive.status, 0, interactive.stderr)
  assert.match(interactive.stdout, /\* Terminal 2\n146 90 39\n90\n292/)
  const broken = cli(['--song', song, '--out', failed], 'clock(211); track(0)')
  assert.equal(broken.status, 1)
  assert.match(broken.stderr, /Line 1, column/)
  await assert.rejects(readFile(failed), { code: 'ENOENT' })
  assert.equal(JSON.parse(await readFile(song, 'utf8')).tempo, 146)
})

test('WaterfallMusic says what is wrong with a value out of range', () => {
  const track = 'add_track({kind: "midi"})'
  for (const [reason, ...lines] of [
    ['Expected an integer from 30 to 300', 'clock(400)'],
    ['Expected an integer from 0 to 127', 'channel(1, {pan: 200})'],
    ['Expected an integer from 1 to 16', 'track(17)'],
    ['Unknown device', track, 'add_device({channel: 1, key: "chain:nothing"})'],
    ['All MIDI channels are in use', ...Array(17).fill(track)],
  ]) {
    const { status, stderr } = cli(lines.flatMap(line => ['-e', line]))
    assert.equal(status, 1, reason)
    assert.ok(stderr.includes('· ' + reason), reason + ' expected, but it says: ' + stderr)
  }
})

test('WaterfallMusic refuses an unusable output before reading the first prompt line', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'music-script-out-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const existing = join(dir, 'song.json')
  await writeFile(existing, 'keep me')
  for (const [file, reason] of [[existing, /EEXIST/], [join(dir, 'missing', 'take.json'), /ENOENT/]]) {
    const result = cli(['-i', '--out', file], 'clock(137).tempo\n.exit\n')
    assert.equal(result.status, 1)
    assert.match(result.stderr, reason)
    assert.equal(result.stdout, '', 'No editing session should have started')
  }
  assert.equal(await readFile(existing, 'utf8'), 'keep me')
})
