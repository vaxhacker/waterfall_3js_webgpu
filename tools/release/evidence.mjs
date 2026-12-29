// Summarize completed jobs. This tool never launches a check or changes a release decision.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { lstat, readFile, readdir, realpath, writeFile } from 'node:fs/promises'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 })
const json = async file => JSON.parse(await readFile(file, 'utf8'))
const unique = values => {
  assert.ok(Array.isArray(values) && values.length > 0)
  assert.ok(values.every(name => typeof name === 'string' && name.trim()))
  assert.equal(new Set(values).size, values.length, 'Duplicate name')
  return values
}

export function intervals(rows) {
  assert.ok(rows.length)
  const sorted = [...rows].sort((a, b) => a.started - b.started)
  const first = sorted[0].started
  let end = first, occupied = 0, total = 0, queue = 0
  for (const row of sorted) {
    const { queued, started, ended } = row
    assert.ok([queued, started, ended].every(Number.isFinite) && queued <= started && started < ended)
    total += ended - started
    queue += started - queued
    occupied += Math.max(0, ended - Math.max(started, end))
    end = Math.max(end, ended)
  }
  const elapsed = end - first
  return { elapsed, occupied, overlap: total - occupied, gaps: elapsed - occupied, queue }
}

export function verifyLog(text, spec) {
  assert.doesNotMatch(text, /^(?:Failed in “|not ok |Browser page crashed|Finished .* status (?!0 at )|\s*✖ )/m)
  const expect = unique(spec.stages)
  const started = [...text.matchAll(/^Starting (.+?) at .+$/gm)].map(m => m[1])
  const ended = [...text.matchAll(/^Finished (.+?) status 0 at .+$/gm)].map(m => m[1])
  assert.deepEqual(started.sort(), [...expect].sort())
  assert.deepEqual(ended.sort(), [...expect].sort())
  const stages = expect.map(stage => {
    const begin = text.indexOf('Starting ' + stage + ' at ')
    const end = text.indexOf('Finished ' + stage + ' status 0 at ')
    assert.ok(begin < end, 'Stage finished before starting')
    return text.slice(begin, end)
  })
  if (spec.groups) {
    const groups = [...text.matchAll(/^Passed “(.+?)” in [0-9.]+ s$/gm)].map(m => m[1])
    assert.deepEqual(groups.sort(), [...unique(spec.groups)].sort())
  }
  const verifications = text.split('\n').filter(line => /^Verified \d+ browser package files /.test(line))
  if (verifications.length || spec.packageLine) {
    assert.equal(typeof spec.packageLine, 'string')
    assert.deepEqual(verifications, expect.map(() => spec.packageLine))
    for (const stage of stages) assert.equal(stage.split('\n').filter(line => line === spec.packageLine).length, 1)
  }
  const timings = text.split('\n').filter(line => line.startsWith('Browser timings ')).map(line => JSON.parse(line.slice(16)))
  if (spec.timings || timings.length) {
    assert.equal(timings.length, 1)
    const [sample] = timings
    assert.deepEqual(sample.failed, [])
    assert.deepEqual(sample.timings.map(group => group.name).sort(), [...unique(spec.groups)].sort())
    for (const count of [sample.workers, sample.requested, sample.cpuBudget])
      assert.ok(Number.isSafeInteger(count) && count >= 1 && count <= 16)
    assert.ok(sample.workers <= Math.min(sample.requested, sample.cpuBudget))
    if (spec.requested !== undefined) assert.equal(sample.requested, spec.requested)
    const solo = unique(spec.alone)
    assert.deepEqual(sample.timings.filter(g => g.isolated).map(g => g.name).sort(), [...solo].sort())
    const running = []
    for (const g of [...sample.timings].sort((a, b) => a.startMs - b.startMs)) {
      assert.ok(g.passed === true && Number.isFinite(g.startMs) && Number.isFinite(g.endMs) && g.startMs >= 0 && g.endMs >= g.startMs)
      while (running.length && running.at(-1).endMs <= g.startMs) running.pop()
      assert.ok(!running.some(x => x.isolated) && (!g.isolated || !running.length), 'Solo check overlapped')
      assert.ok(running.length < sample.workers, 'Browser limit exceeded')
      running.push(g)
      running.sort((a, b) => b.endMs - a.endMs)
    }
  }
  return timings[0]
}

export function snapshot(inputs, tree, spec) {
  const files = [...unique(inputs.files)].sort().map(path => {
    const entry = tree.get(path)
    assert.ok(entry && /^100(644|755) blob /.test(entry), 'Missing or indirect input ' + path)
    return [path, entry]
  })
  // Include the actual command, expected cases and reviewed external/tool identity.
  assert.ok(Array.isArray(inputs.argv) && inputs.argv.length && inputs.argv.every(s => typeof s === 'string'))
  assert.match(inputs.environmentDigest, /^[a-f0-9]{64}$/)
  const identity = [files, inputs.argv, inputs.environmentDigest, spec.stages, spec.groups, spec.alone, spec.packageLine, spec.requested]
  return { digest: hash(JSON.stringify(identity)), count: files.length, files, environmentDigest: inputs.environmentDigest }
}

// The existing release audit has several labels per job. Select each receipt
// once, and keep the required stages independent of the log being verified.
export function fromAudit(plan, audit) {
  assert.equal(audit.head, plan.head)
  assert.equal(audit.tree, plan.tree)
  assert.deepEqual(audit.remaining, [])
  const jobs = plan.jobs.map(spec => {
    const recorded = audit.proof[spec.name]
    assert.equal(recorded.revision, plan.head)
    const job = { ...spec, check: recorded.check, sha256: recorded.sha, log: recorded.log, mask: recorded.mask }
    if (spec.browser) {
      assert.match(recorded.pin, /^package-[0-9a-f]{64}$/)
      assert.equal(recorded.verified, spec.stages.length)
      assert.ok(Number.isSafeInteger(spec.browser.files) && spec.browser.files > 0)
      job.packageLine = ['Verified', spec.browser.files, 'browser package files', spec.browser.version,
        audit.build, plan.head, recorded.pin].join(' ')
      if (spec.groups) assert.deepEqual([...unique(spec.groups)].sort(), [...unique(recorded.groups)].sort())
      job.groups = recorded.groups
      unique(job.groups)
    }
    return job
  })
  return { ...plan, jobs }
}

export async function collect(plan) {
  const { head, tree, checkout, jobs } = plan
  assert.match(head, /^[a-f0-9]{40}$/)
  assert.equal(git('rev-parse', head + '^{tree}').trim(), tree)
  const catalog = new Map(git('ls-tree', '-rz', head).split('\0').filter(Boolean).map(row => {
    const tab = row.indexOf('\t')
    return [row.slice(tab + 1), row.slice(0, tab)]
  }))
  assert.ok(typeof checkout === 'string' && checkout === resolve(checkout))
  const folder = await realpath(plan.receipts)
  const files = await readdir(folder)
  unique(jobs.map(j => j.name))
  unique(jobs.map(j => j.check))
  const rows = []
  for (const spec of jobs) {
    assert.match(spec.check, /^(?:[a-f0-9]{12}|[a-f0-9]{32}|[a-f0-9]{64})$/)
    const matches = files.filter(name => name.startsWith(spec.check) && /^[a-f0-9]+\.json$/.test(name))
    assert.equal(matches.length, 1, spec.name)
    const file = join(folder, matches[0])
    assert.ok((await lstat(file)).isFile())
    const job = await json(file)
    const id = basename(file, '.json')
    assert.equal(job.revision, head)
    assert.equal(job.tree, tree)
    assert.equal(job.checkout, checkout)
    assert.ok(job.state === 'passed' && job.code === 0 && job.execution === 'direct')
    assert.ok(dirname(job.log) === folder && await realpath(job.log) === job.log)
    assert.ok(basename(job.log).startsWith(id + '.') && basename(job.log).endsWith('.log'))
    if (spec.log !== undefined) assert.equal(basename(job.log), spec.log)
    if (spec.mask !== undefined) assert.equal(job.mask, spec.mask)
    const bytes = await readFile(job.log)
    assert.equal(hash(bytes), spec.sha256)
    if (spec.browser) assert.ok(spec.packageLine)
    const timings = verifyLog(bytes.toString('utf8'), spec)
    const inputs = spec.inputs && snapshot(spec.inputs, catalog, spec)
    rows.push({ name: spec.name, check: id, logDigest: spec.sha256, queued: job.queued, started: job.started,
      ended: job.ended, mask: job.mask, timings, inputs })
  }
  unique(rows.map(row => row.check))
  return { version: 1, head, tree, seconds: intervals(rows), jobs: rows }
}

export function compare(before, after) {
  assert.equal(before.version, 1)
  assert.equal(after.version, 1)
  for (const run of [before, after]) unique(run.jobs.map(job => job.name))
  const previous = new Map(before.jobs.map(job => [job.name, job]))
  return after.jobs.map(job => {
    const old = previous.get(job.name)
    const match = !!old?.inputs && !!job.inputs && /^[a-f0-9]{64}$/.test(job.inputs.digest) && job.inputs.digest === old?.inputs?.digest
    return { name: job.name, previousHead: before.head, currentHead: after.head, previous: old?.check,
      current: job.check, declaredInputsMatch: match,
      identicalLogs: !!old && !!job.logDigest && old.logDigest === job.logDigest, skip: false }
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [mode, source, next, ...extra] = process.argv.slice(2)
  assert.ok(['collect', 'compare'].includes(mode) && source && next && !extra.length,
    'Use collect PLAN NEW_REPORT or compare EARLIER_REPORT LATER_REPORT')
  if (mode === 'collect') {
    const plan = await json(source)
    const report = await collect(plan.audit ? fromAudit(plan, await json(plan.audit)) : plan)
    await writeFile(resolve(next), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' })
    console.log('Verified recorded jobs', report.jobs.length, report.seconds)
  } else console.log(JSON.stringify(compare(await json(source), await json(next)), null, 2))
}
