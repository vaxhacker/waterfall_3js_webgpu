import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compare, fromAudit, intervals, snapshot, verifyLog } from '../tools/release/evidence.mjs'

test('release intervals measure occupied time once even across nested jobs', () => {
  const row = (started, ended) => ({ queued: started - 1, started, ended })
  assert.deepEqual(intervals([row(8, 12), row(1, 5), row(2, 3), row(4, 6)]),
    { elapsed: 11, occupied: 9, overlap: 2, gaps: 2, queue: 4 })
  assert.throws(() => intervals([row(4, 1)]))
})

test('release evidence requires an exact group inventory and isolated audio', () => {
  const plan = { stages: ['ui'], groups: ['sound', 'a', 'b'], alone: ['sound'], timings: true }
  const group = (name, startMs, endMs) => ({ name, isolated: name === 'sound', passed: true, startMs, endMs })
  const good = [group('sound', 0, 3), group('b', 3, 5), group('a', 3, 6)]
  const log = (timings, workers = 2) => [
    'Starting ui at begin', ...timings.map(t => 'Passed “' + t.name + '” in 1 s'),
    'Browser timings ' + JSON.stringify({ workers, requested: 2, cpuBudget: 2, timings, failed: [] }),
    'Finished ui status 0 at end',
  ].join('\n')
  assert.equal(verifyLog(log(good), plan).workers, 2)
  assert.throws(() => verifyLog(log(good), { ...plan, requested: 1 }))
  for (const invalid of [log(good.slice(0, 2)), log([good[0], good[1], good[1]]),
    log([group('sound', 0, 4), good[1], good[2]]), log(good, 1),
    log(good).replace('status 0', 'status 1'), log(good).replace('Passed “b”', 'Failed in “b”')])
    assert.throws(() => verifyLog(invalid, plan))
})

test('release inputs are observation only, including when both executions agree', () => {
  const sample = digest => ({ version: 1, jobs: [{ name: 'mix', inputs: { digest }, logDigest: 'result' }] })
  const a = sample('a'.repeat(64))
  const b = sample('b'.repeat(64))
  assert.equal(compare(a, a)[0].declaredInputsMatch, true)
  assert.equal(compare(a, b)[0].declaredInputsMatch, false)
  assert.equal(compare(a, a)[0].skip, false)
  assert.equal(compare(a, b)[0].skip, false)
  const missing = { version: 1, jobs: [{ name: 'mix' }] }
  assert.equal(compare(missing, missing)[0].declaredInputsMatch, false)
  assert.equal(compare(missing, a)[0].declaredInputsMatch, false)
})

test('release audit import rejects a stale receipt or incomplete review', () => {
  const plan = { head: 'one', tree: 'tree', jobs: [{ name: 'ui', stages: ['ui'] }] }
  const proof = { ui: { revision: 'one', check: 'original', sha: 'log' } }
  const audit = { ...plan, proof, remaining: [] }
  assert.equal(fromAudit(plan, audit).jobs[0].check, 'original')
  assert.throws(() => fromAudit(plan, { ...audit, tree: 'other' }))
  assert.throws(() => fromAudit(plan, { ...audit, remaining: ['sound'] }))
  proof.ui.revision = 'older'
  assert.throws(() => fromAudit(plan, audit))
})

test('release observations change with tracked inputs, tools, options and expected cases', () => {
  const spec = { stages: ['offline'], groups: ['gain'] }
  const tree = new Map([['audio.mjs', '100644 blob first'], ['ignored', '100644 blob other']])
  const inputs = { files: ['audio.mjs'], argv: ['node', 'audio.mjs'], environmentDigest: 'a'.repeat(64) }
  const initial = snapshot(inputs, tree, spec).digest
  tree.delete('ignored')
  assert.equal(snapshot(inputs, tree, spec).digest, initial)
  for (const change of [{ argv: [...inputs.argv, '--new'] }, { environmentDigest: 'b'.repeat(64) }])
    assert.notEqual(snapshot({ ...inputs, ...change }, tree, spec).digest, initial)
  assert.notEqual(snapshot(inputs, tree, { ...spec, groups: ['gain', 'pan'] }).digest, initial)
  tree.set('audio.mjs', '100644 blob second')
  assert.notEqual(snapshot(inputs, tree, spec).digest, initial)
  tree.set('audio.mjs', '120000 blob second')
  assert.throws(() => snapshot(inputs, tree, spec))
  tree.clear()
  assert.throws(() => snapshot(inputs, tree, spec))
})

test('release package verification belongs to every required stage', () => {
  const packageLine = 'Verified 15 browser package files 1.2.3 stamp head pin'
  const spec = { stages: ['windows', 'toolbar'], packageLine }
  const log = spec.stages.flatMap(name => ['Starting ' + name + ' at start', packageLine,
    'Finished ' + name + ' status 0 at end']).join('\n')
  verifyLog(log, spec)
  assert.throws(() => verifyLog(log.replace(packageLine, ''), spec))
  const bothInSecond = log.replace(packageLine, '').replace(packageLine, packageLine + '\n' + packageLine)
  assert.throws(() => verifyLog(bothInSecond, spec))
  assert.throws(() => verifyLog(log.replace('stamp', 'wrong'), spec))
  assert.throws(() => verifyLog(log.split('\n').reverse().join('\n'), spec))
})
