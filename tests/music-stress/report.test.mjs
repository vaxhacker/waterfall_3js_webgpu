import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { formatSummary, summarize } from './report.mjs'
import { geckoHotspots } from './gecko.mjs'

function result(id, elapsedMs, p95) {
  const timing = { p95, count: 12 }
  return {
    id, browser: id.split('-')[0], version: '1', ok: true, replay: 'rerun ' + id,
    metrics: { elapsedMs, frames: timing, operations: { dial: timing, empty: { count: 0, p95: 100 } } },
  }
}

test('rank timings within each browser and retain the case behind each worst p95', () => {
  const results = [
    result('chrome-a', 300, 4), result('chrome-b', 200, 20), result('firefox-c', 400, 8),
    result('opera-d', null, null), result('opera-e', 0, 0),
    { id: 'opera-f', browser: 'opera', ok: true },
  ]
  const summary = summarize(results)
  const { chrome, firefox, opera } = summary.browsers
  assert.deepEqual(chrome.slowest.map(row => row.id), ['chrome-a', 'chrome-b'])
  assert.equal(chrome.frameGaps[0].id, 'chrome-b')
  assert.deepEqual(chrome.operations.map(op => [op.name, op.p95, op.id]), [['dial', 20, 'chrome-b']])
  assert.equal(firefox.slowest[0].elapsedMs, 400)
  assert.equal(opera.measured, 1)
  assert.deepEqual(opera.frameGaps.map(row => row.p95), [0])
  assert.deepEqual(opera.operations.map(row => row.p95), [0])
  assert.match(formatSummary(summary), /rerun chrome-a/)
})

test('missing audio counters are distinct from zero or positive loss', () => {
  const rows = [[0, 0], [0, 125], [1, 0], [null, null]].map(([underruns, lossMs], i) => ({
    ...result('chrome-' + i, 500, 2),
    metrics: { audio: { lossMs, underruns }, loopLag: { count: 10, max: 9 - i } },
  }))
  const report = summarize(rows)
  const { chrome } = report.browsers
  assert.equal(chrome.audioMeasured, 3)
  assert.equal(chrome.withUnderruns, 1)
  assert.equal(chrome.withAudioLoss, 2)
  assert.deepEqual(chrome.audioLoss.map(row => row.lossMs), [125, 0, 0])
  assert.match(formatSummary(report), /125\.00 ms · 0 new underruns .*3 measured · 2 cases with loss or new underruns/)
  assert.equal(chrome.stalls[0].id, 'chrome-0')
})

test('combine CPU samples across loopback ports while keeping different source lines distinct', () => {
  const results = [result('chrome-a', 1, 2), result('chrome-b', 2, 3)]
  for (const [index, row] of results.entries()) {
    const source = { name: 'play', url: 'http://127.0.0.1:' + (8000 + index) + '/main.js' }
    row.profile = { hotspots: [{ ...source, line: 1, samples: 3 }, { ...source, line: 2, samples: 5 }] }
  }
  const { chrome } = summarize(results).browsers
  assert.deepEqual(chrome.hotspots.map(hot => [hot.line, hot.samples]), [[2, 10], [1, 6]])
})

test('collect multiple shards and reject duplicates, failures and partial results', t => {
  const root = mkdtempSync(join(tmpdir(), 'music-report-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const write = (dir, row) => {
    const path = join(root, dir, row.id)
    mkdirSync(path, { recursive: true })
    writeFileSync(join(path, 'result.json'), JSON.stringify(row))
  }
  const cli = fileURLToPath(new URL('./report.mjs', import.meta.url))
  const run = () => spawnSync(process.execPath, [cli, '--json', 'one', 'two'], { cwd: root, encoding: 'utf8' })
  const first = result('chrome-a', 999, 0)
  write('one', first)
  write('two', result('chrome-b', 50, 2))
  assert.equal(run().status, 0)
  write('two', { ...first, ok: false, error: 'timeout' })
  const { status, stdout } = run()
  assert.equal(status, 1)
  const summary = JSON.parse(stdout)
  assert.deepEqual(summary.duplicates, [first.id])
  assert.match(formatSummary(summary), /timeout\n  rerun chrome-a/)
  assert.equal(summary.browsers.chrome.slowest[0].id, 'chrome-b')
  mkdirSync(join(root, 'one', 'interrupted'))
  assert.match(run().stderr, /interrupted.*result.json/)
})

test('shard reports refuse a missing worker even when all received cases completed', t => {
  const root = mkdtempSync(join(tmpdir(), 'music-shards-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const row = result('chrome-a', 100, 0)
  const path = join(root, row.id)
  mkdirSync(path)
  writeFileSync(join(path, 'result.json'), JSON.stringify(row))
  writeFileSync(join(root, 'plan.json'), JSON.stringify({
    build: 'x', harness: 'y', total: 2, part: 1, expected: 2, cases: [row],
  }))
  const cli = fileURLToPath(new URL('./report.mjs', import.meta.url))
  const run = spawnSync(process.execPath, [cli, root], { encoding: 'utf8' })
  assert.notEqual(run.status, 0)
  assert.match(run.stderr, /Incomplete batch/)
})

test('Gecko samples exclude startup, native leaves and other tabs outside the marked desk', () => {
  const mark = (name, ms) => [ms, { name }]
  const thread = {
    name: 'GeckoMain',
    markers: { schema: { data: 1, startTime: 0 }, data: [mark('music-stress-start', 10), mark('music-stress-end', 20)] },
    samples: { schema: { time: 1, stack: 0 }, data: [[1, 0], [2, 12], [1, 15], [0, 16], [1, 21]] },
    stackTable: { schema: { frame: 1, prefix: 0 }, data: [[null, 0], [0, 1], [1, 2]] },
    frameTable: { schema: { location: 0 }, data: [[0], [1], [2]] },
    stringTable: ['other', 'sweep (http://127.0.0.1:4188/main.js:120:22)[8]', '0x11223344'],
  }
  const other = { ...thread, markers: { ...thread.markers, data: [] } }
  assert.deepEqual(geckoHotspots({ processes: [{ threads: [thread, other] }] }), [
    { name: 'sweep', url: 'http://127.0.0.1:4188/main.js', line: 120, column: 22, samples: 2 },
  ])
})

test('surface mismatched counters and slow clocks independently', () => {
  const row = result('chrome-slow', 1000, 17)
  row.metrics.audio = { counterMismatch: true, rawCounters: { underruns: 1, lossMs: 1300 }, clockPercent: 24 }
  const report = summarize([row])
  assert.equal(report.browsers.chrome.audioMeasured, 0)
  assert.match(formatSummary(report), /24.0% of wall time/)
  assert.match(formatSummary(report), /inconsistent audio counters · 1/)
})
