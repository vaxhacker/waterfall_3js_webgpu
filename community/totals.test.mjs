import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { isBuiltin } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test as nodeTest } from 'node:test'
import * as q from './queries.mjs'

const test = isBuiltin('node:sqlite') ? nodeTest : nodeTest.skip
const scores = (db, id) => db.prepare(q.breakdown).bind(id).all().results.map(row => ({ ...row }))

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'community-totals-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return join(dir, 'test.sqlite')
}

test('a busy scene reads at most six totals and keeps other scenes independent', async t => {
  const { openDatabase } = await import('./local-db.mjs')
  const db = openDatabase(fixture(t))
  try {
    for (const id of ['a', 'b']) db.prepare(q.post).bind(id, 'owner', 'Falls', '1.26.0', 1, null, '').run()
    const categories = ['camera', 'originality', 'overall', 'picture', 'sound', 'water']
    for (const criterion of categories) db.prepare(q.rate).bind(criterion, 'my-vote', 4, 'a').run()
    db.prepare(q.rate).bind('water', 'my-vote', 1, 'b').run()
    db.prepare(`WITH RECURSIVE voters(n) AS (
        VALUES(1) UNION ALL SELECT n + 1 FROM voters WHERE n < 1000
      ) INSERT INTO ratings SELECT 'a', 'water', CAST(n AS TEXT), 1 + n % 5 FROM voters`).run()
    const expected = categories.map(criterion => criterion === 'water'
      ? { criterion, total: 3004, votes: 1001 }
      : { criterion, total: 4, votes: 1 })
    assert.deepEqual(scores(db, 'a'), expected)
    const plan = db.prepare('EXPLAIN QUERY PLAN ' + q.breakdown).bind('a').all().results
      .map(row => row.detail).join(' ')
    assert.match(plan, /SEARCH criterion_totals USING PRIMARY KEY/)
    assert.doesNotMatch(plan, /ratings|SCAN|TEMP B-TREE/)

    assert.throws(() => db.batch([
      db.prepare(q.rate).bind('overall', 'my-vote', 1, 'a'),
      db.prepare(q.clear).bind('a', 'water', 'my-vote'),
      db.prepare(q.rate).bind('picture', 'invalid', 6, 'a'),
    ]), /CHECK/)
    assert.deepEqual(scores(db, 'a'), expected)
    assert.equal(db.prepare(q.summary).bind('a').first().total, 4)
    assert.throws(() => db.prepare('UPDATE ratings SET criterion = ? WHERE preset = ?')
      .bind('camera', 'b').run(), /Cannot move/)
    db.prepare('DELETE FROM presets WHERE id = ?').bind('a').run()
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM criterion_totals').first().n, 1)
    assert.deepEqual(scores(db, 'b'), [{ criterion: 'water', total: 1, votes: 1 }])
  } finally {
    db.close()
  }
})

test('a version 1 database gains editable totals once and retains scenes, counts and receipts', async t => {
  const { DatabaseSync } = await import('node:sqlite')
  const { openDatabase } = await import('./local-db.mjs')
  const file = fixture(t)
  const old = new DatabaseSync(file)
  try {
    const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')
    old.exec(schema.split('-- Migration 2')[0])
    old.exec('PRAGMA user_version=1')
    old.prepare('INSERT INTO presets(id,removal_digest,title,app_version,created_ms) VALUES(?,?,?,?,?)')
      .run('scene', 'owner', 'Falls', '1.25.0', 1)
    old.prepare(q.storeBody).run('scene', 'original')
    old.prepare(q.count).run('use', 'event', Date.now(), 'scene')
    old.prepare(q.rate).run('overall', 'one', 4, 'scene')
    old.prepare(q.rate).run('sound', 'two', 5, 'scene')
    old.prepare(q.rate).run('sound', 'three', 2, 'scene')
  } finally {
    old.close()
  }

  const db = openDatabase(file)
  try {
    assert.equal(db.prepare('PRAGMA user_version').first().user_version, 4)
    assert.deepEqual(scores(db, 'scene'), [
      { criterion: 'overall', total: 4, votes: 1 },
      { criterion: 'sound', total: 7, votes: 2 },
    ])
    db.prepare(q.rate).bind('sound', 'two', 3, 'scene').run()
    db.prepare(q.clear).bind('scene', 'sound', 'three').run()
    db.prepare(q.clear).bind('scene', 'overall', 'one').run()
  } finally {
    db.close()
  }
  const reopened = openDatabase(file)
  try {
    assert.deepEqual(scores(reopened, 'scene'), [{ criterion: 'sound', total: 3, votes: 1 }])
    reopened.prepare(q.count).bind('use', 'event', Date.now(), 'scene').run()
    const { body, uses, total, votes } = reopened.prepare(q.detail).bind('scene').first()
    assert.deepEqual([body, uses, total, votes], ['original', 1, 0, 0])
    assert.equal(reopened.prepare(q.unpublish).bind('scene', 'owner').run().meta.changes, 1)
    assert.deepEqual(scores(reopened, 'scene'), [])
  } finally {
    reopened.close()
  }
})
