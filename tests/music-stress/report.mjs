// node tests/music-stress/report.mjs [--json] shard-dir ...
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

function top(rows, key) {
  return [...rows].sort((a, b) => b[key] - a[key]).slice(0, 5)
}

// Keep the worst individual p95. Averaging percentiles across runs would
// hide stalls and cannot recover a percentile of the combined observations.
function rank(cases) {
  const elapsed = []
  const frames = []
  const stalls = []
  let resizeDeferrals = 0
  const audio = []
  const clocks = []
  let counterMismatches = 0
  const operations = new Map()
  const hotspots = new Map()
  for (const { id, metrics, profile, replay, config } of cases) {
    const ref = { id, replay, config }
    if (Number.isFinite(metrics?.elapsedMs)) elapsed.push({ ...ref, elapsedMs: metrics.elapsedMs })
    resizeDeferrals += metrics?.resizeDeferrals ?? 0
    const gaps = metrics?.frames
    if (gaps?.count > 0 && Number.isFinite(gaps.p95)) frames.push({ ...ref, p95: gaps.p95 })
    const lag = metrics?.loopLag
    if (lag?.count > 0 && Number.isFinite(lag.max)) stalls.push({ ...ref, max: lag.max })
    const sound = metrics?.audio
    if (Number.isFinite(sound?.clockPercent)) clocks.push({ ...ref, percent: sound.clockPercent })
    if (sound?.counterMismatch) counterMismatches++
    if (!sound?.counterMismatch && Number.isFinite(sound?.lossMs) && sound.lossMs >= 0 &&
        Number.isSafeInteger(sound.underruns) && sound.underruns >= 0)
      audio.push({ ...ref, lossMs: sound.lossMs, underruns: sound.underruns })
    for (const [name, op] of Object.entries(metrics?.operations ?? {})) {
      if (!(op?.count > 0) || !Number.isFinite(op.p95)) continue
      if (!operations.has(name) || operations.get(name).p95 < op.p95)
        operations.set(name, { ...ref, name, p95: op.p95, count: op.count })
    }
    for (const { name, url, line: generated, samples, source: original, sourceLine } of profile?.hotspots ?? []) {
      if (!Number.isFinite(samples) || samples <= 0) continue
      // A fresh loopback server can have a different port on every shard.
      const line = sourceLine ?? generated
      const source = original ?? url?.replace(/^https?:\/\/(?:localhost|127\.0\.0\.1):\d+\//, '/')
      const key = JSON.stringify([name, source, line])
      const row = hotspots.get(key) ?? { name, source, line, samples: 0 }
      row.samples += samples
      hotspots.set(key, row)
    }
  }
  return {
    counterMismatches, slowClocks: clocks.sort((a, b) => a.percent - b.percent).slice(0, 5),
    measured: elapsed.length, slowest: top(elapsed, 'elapsedMs'), frameGaps: top(frames, 'p95'),
    resizeDeferrals, stalls: top(stalls, 'max'), audioMeasured: audio.length,
    withUnderruns: audio.filter(a => a.underruns > 0).length,
    withAudioLoss: audio.filter(a => a.underruns > 0 || a.lossMs > 0).length,
    audioLoss: top(audio, 'lossMs'),
    operations: top(operations.values(), 'p95'), hotspots: top(hotspots.values(), 'samples'),
  }
}

export function summarize(results) {
  const unique = new Map()
  const repeated = new Set()
  const failures = []
  for (const result of results) {
    const { id, ok, error, replay } = result
    if (unique.has(id)) repeated.add(id)
    unique.set(id, result)
    if (!ok) failures.push({ id, error: error || 'Unknown failure', replay })
  }
  // A retry cannot hide an earlier failure. Exclude both copies from rankings.
  const groups = new Map()
  for (const result of unique.values()) {
    if (repeated.has(result.id)) continue
    const { browser, version } = result
    if (!groups.has(browser)) groups.set(browser, { versions: new Set(), passed: [], failed: 0 })
    const group = groups.get(browser)
    if (version) group.versions.add(version)
    if (result.ok) group.passed.push(result)
    else group.failed++
  }
  const browsers = {}
  for (const [browser, { passed, failed, versions }] of groups) {
    browsers[browser] = { versions: [...versions], passed: passed.length, failed, ...rank(passed) }
  }
  return { total: results.length, duplicates: [...repeated], failures, browsers }
}

export function formatSummary({ total, duplicates, failures, browsers }) {
  const lines = [`${total} results · ${failures.length} failures · ${duplicates.length} duplicate IDs`]
  if (duplicates.length) lines.push('Excluded repeated cases · ' + duplicates.slice(0, 5).join(', '))
  for (const { id, error, replay } of failures.slice(0, 5)) {
    lines.push(`FAIL ${id} · ${error.split('\n')[0]}`)
    if (replay) lines.push(`  ${replay}`)
  }
  for (const [browser, group] of Object.entries(browsers)) {
    const { versions, passed, failed, measured, slowest, frameGaps, operations, hotspots } = group
    lines.push(`${browser} ${versions.join(', ')} · ${passed} completed · ${failed} failed · ${measured} timed`)
    for (const row of slowest.slice(0, 3)) lines.push(`  ${row.elapsedMs.toFixed(1)} ms elapsed · ${row.id}`)
    if (frameGaps.length) lines.push(`  Worst frame gap p95 ${frameGaps[0].p95.toFixed(1)} ms · ${frameGaps[0].id}`)
    if (group.resizeDeferrals) lines.push('  Deferred ResizeObserver notifications · ' + group.resizeDeferrals)
    const stall = group.stalls[0]
    if (stall) lines.push(`  Longest timer delay ${stall.max.toFixed(1)} ms · ${stall.id}`)
    const clock = group.slowClocks[0]
    if (clock) lines.push(`  Slowest audio clock ${clock.percent.toFixed(1)}% of wall time · ${clock.id}`)
    if (group.counterMismatches) lines.push(`  Excluded inconsistent audio counters · ${group.counterMismatches}`)
    const sound = group.audioLoss[0]
    if (sound) lines.push(
      `  Largest reported audio loss ${sound.lossMs.toFixed(2)} ms · ${sound.underruns} new underruns · ${sound.id}` +
      ` · ${group.audioMeasured} measured · ${group.withAudioLoss} cases with loss or new underruns`,
    )
    else lines.push('  Audio loss unavailable')
    for (const op of operations.slice(0, 3))
      lines.push(`  ${op.name} p95 ${op.p95.toFixed(2)} ms over ${op.count} calls · ${op.id}`)
    for (const hot of hotspots.slice(0, 3))
      lines.push(`  ${hot.samples} reported CPU samples · ${hot.name} ${hot.source ?? ''}:${hot.line ?? '?'}`)
    if (slowest[0]?.replay) lines.push(`  ${slowest[0].replay}`)
  }
  return lines.join('\n')
}

function readShard(dir, batch) {
  const file = join(dir, 'plan.json')
  let expected
  if (existsSync(file)) {
    const plan = JSON.parse(readFileSync(file, 'utf8'))
    const { build, harness, total, part } = plan
    const tag = JSON.stringify([build, harness, total, plan.expected])
    if (batch.tag && batch.tag !== tag) throw Error('Mixed builds or batch sizes at ' + dir)
    if (batch.parts.has(part)) throw Error('Repeated shard ' + part)
    batch.parts.add(part)
    Object.assign(batch, { tag, total, expected: plan.expected })
    expected = new Map(plan.cases.map(c => [c.id, c]))
  }
  const children = readdirSync(dir, { withFileTypes: true }).filter(entry => entry.isDirectory())
  if (!children.length) throw Error(`No case directories in ${dir}`)
  const rows = children.map(entry => {
    const path = join(dir, entry.name, 'result.json')
    try {
      const row = JSON.parse(readFileSync(path, 'utf8'))
      if (typeof row?.id !== 'string' || !row.id || typeof row.ok !== 'boolean' ||
          !['chrome', 'firefox', 'opera'].includes(row.browser))
        throw Error('Invalid case record')
      if (expected && (entry.name !== row.id || expected.get(row.id)?.replay !== row.replay || !expected.delete(row.id)))
        throw Error('Unexpected case ' + row.id)
      return row
    } catch (error) {
      throw Error(`Cannot read ${path} · ${error.message}`)
    }
  })
  if (expected?.size) throw Error('Missing ' + expected.size + ' planned cases at ' + dir)
  return rows
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { values, positionals } = parseArgs({ options: { json: { type: 'boolean' } }, allowPositionals: true })
  if (!positionals.length) throw Error('Usage: node tests/music-stress/report.mjs [--json] shard-dir ...')
  const batch = { parts: new Set() }
  const summary = summarize(positionals.flatMap(dir => readShard(dir, batch)))
  if (batch.tag && (batch.parts.size !== batch.total || summary.total !== batch.expected))
    throw Error('Incomplete batch · ' + summary.total + ' of ' + batch.expected + ' planned cases')
  console.log(values.json ? JSON.stringify(summary, null, 2) : formatSummary(summary))
  if (summary.failures.length || summary.duplicates.length) process.exitCode = 1
}
