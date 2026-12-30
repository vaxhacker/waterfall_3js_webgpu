// Local SQLite smoke test only. No network. The test body is deliberately opaque.
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, mkdtempSync, unlinkSync, rmdirSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
import * as q from './queries.mjs'

const tmp = mkdtempSync(join(tmpdir(), 'ratings-'))
const file = join(tmp, 'fixture.db')
const db = new DatabaseSync(file)
const run = (sql, ...args) => db.prepare(sql).run(...args).changes
const all = (sql, ...args) => db.prepare(sql).all(...args)
function publish(id, body = 'dummy') {
  db.exec('BEGIN')
  try {
    run(q.post, id, 'removal-' + id, 'Same title', '1.25.0', 100, null, '')
    run(q.storeBody, id, body)
    db.exec('COMMIT')
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
}
const checkTotals = (total, votes) =>
  assert.deepEqual({ ...all(q.summary, 'item20')[0] }, { total, votes, uses: 1, downloads: 2 })
try {
  db.exec('PRAGMA foreign_keys = ON')
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
  for (let n = 10; n < 35; n++) publish('item' + n)
  assert.throws(() => publish('tooBig', 'x'.repeat(32769)), /CHECK/)
  assert.equal(all(q.summary, 'tooBig').length, 0)
  assert.throws(() => publish('item20'), /UNIQUE/)
  assert.equal(all(q.detail, 'item20')[0].body, 'dummy')
  assert.equal(all(q.detail, 'item20')[0].downloads, 0)
  assert.equal(run(q.count, 'download', 'a', 100, 'item20'), 1)
  assert.equal(run(q.count, 'download', 'a', 110, 'item20'), 0)
  assert.equal(run(q.count, 'download', 'b', 120, 'item20'), 1)
  assert.equal(run(q.count, 'use', 'c', 130, 'item20'), 1)
  assert.equal(run(q.count, 'use', 'c', 131, 'item20'), 0)
  assert.equal(run(q.expireReceipts, 115), 1)
  assert.equal(all(q.detail, 'item20')[0].downloads, 2)
  assert.throws(() => q.summaries(21), RangeError)
  assert.equal(run(q.rate, 'sound', 'receipt-s', 4, 'item20'), 1)
  checkTotals(0, 0)
  assert.equal(run(q.rate, 'overall', 'receipt-1', 5, 'item20'), 1)
  assert.equal(run(q.rate, 'overall', 'receipt-1', 5, 'item20'), 0)
  checkTotals(5, 1)
  run(q.rate, 'overall', 'receipt-2', 4, 'item20')
  checkTotals(9, 2)
  run(q.rate, 'overall', 'receipt-1', 2, 'item20')
  checkTotals(6, 2)
  assert.deepEqual(all(q.breakdown, 'item20').map(row => ({ ...row })), [
    { criterion: 'overall', total: 6, votes: 2 },
    { criterion: 'sound', total: 4, votes: 1 },
  ])
  const scoresPlan = all('EXPLAIN QUERY PLAN ' + q.breakdown, 'item20').map(row => row.detail).join(' ')
  assert.match(scoresPlan, /SEARCH criterion_totals USING PRIMARY KEY/)
  assert.doesNotMatch(scoresPlan, /SCAN|TEMP B-TREE|ratings/)
  console.log('scores', scoresPlan)
  for (const bad of [0, 6, 2.5]) assert.throws(() => run(q.rate, 'overall', 'receipt-2', bad, 'item20'), /CHECK|INTEGER/)
  checkTotals(6, 2)
  for (const order of ['new', 'top']) {
    const first = all(q.browse(order))
    assert.equal(first.length, 20)
    assert.equal(first[0].id, order === 'new' ? 'item34' : 'item20')
    for (const key of ['owner', 'voter', 'byline', 'removal_digest', 'receipt_digest', 'body']) assert.ok(!(key in first[0]))
    const { created_ms, score, id } = first.at(-1)
    const values = [order === 'new' ? created_ms : score, id]
    const next = all(q.browse(order, true), ...values)
    assert.equal(next.length, 5)
    assert.equal(new Set([...first, ...next].map(x => x.id)).size, 25)
    const plan = all('EXPLAIN QUERY PLAN ' + q.browse(order, true), ...values).map(r => r.detail).join(' ')
    assert.match(plan, order === 'new' ? /USING INDEX recent/ : /USING INDEX popular/)
    assert.doesNotMatch(plan, /TEMP B-TREE|SCAN presets/)
    console.log(order, plan)
  }
  run(q.clear, 'item20', 'overall', 'receipt-1')
  checkTotals(4, 1)
  assert.equal(run(q.clear, 'item20', 'overall', 'receipt-1'), 0)
  run(q.clear, 'item20', 'overall', 'receipt-2')
  checkTotals(0, 0)
  assert.deepEqual(all(q.breakdown, 'item20').map(row => row.criterion), ['sound'])
  assert.equal(run(q.unpublish, 'item20', 'wrong'), 0)
  assert.equal(run(q.unpublish, 'item20', 'removal-item20'), 1)
  assert.equal(run(q.count, 'download', 'c', 130, 'item20'), 0)
  assert.equal(all(q.detail, 'item20').length, 0)
  assert.equal(all(q.summaries(2), 'item20', 'item21').length, 1)
  assert.equal(all(q.breakdown, 'item20').length, 0)
  assert.equal(run(q.count, 'use', 'd', 200, 'item20'), 0)
  assert.equal(run(q.rate, 'overall', 'receipt-1', 5, 'item20'), 0)
  assert.equal(run(q.rate, 'overall', 'receipt-1', 5, 'absent'), 0)
  assert.equal(all('PRAGMA foreign_key_check').length, 0)
  console.log('PASS • local SQLite storage and ratings checks')
} finally {
  db.close()
  unlinkSync(file)
  rmdirSync(tmp)
}
