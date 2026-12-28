import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { test } from 'node:test'
import { batch, historyFiles, validateWalk } from '../tools/release/batches.mjs'

test('release batches preserve input order when phone finishes first', async () => {
  const started = [], ended = []
  let resume
  const wait = new Promise(resolve => { resume = resolve })
  const results = await batch([{ name: 'all' }, { name: 'phone' }], 2, async ({ name }) => {
    started.push(name)
    if (name === 'all') await wait
    else resume()
    ended.push(name)
    return name
  })
  assert.deepEqual(started, ['all', 'phone'])
  assert.deepEqual(ended, ['phone', 'all'])
  assert.deepEqual(results, started)
})

test('failed batch waits for the sibling and stops starting more checks', async () => {
  const ended = []
  await assert.rejects(batch([{ name: 'a' }, { name: 'b' }, { name: 'c' }], 2, async ({ name }) => {
    if (name === 'a') throw Error('failed child')
    await new Promise(setImmediate)
    ended.push(name)
  }), AggregateError)
  assert.deepEqual(ended, ['b'])
  await assert.rejects(batch([], 1, () => {}))
  await assert.rejects(batch([{ name: 'a' }, { name: 'a' }], 2, () => {}))
})

test('Explorer requires every key in order and unchanged state', () => {
  const fields = { entries: { a: 1, b: 1 }, diff: ['b'] }
  const a = { key: 'a', same: true, found: 'a' }
  const b = { key: 'b', same: true, hint: 'install', focused: true, covered: false, explorer: true, around: true }
  assert.deepEqual(validateWalk(fields, [a, b]), { count: 2, direct: 1 })
  for (const rows of [[a], [b, a], [a, a], [a, { ...b, covered: true }], [a, { ...b, focused: false }],
    [{ ...a, same: false }, b], [a, { ...b, hint: '' }]]) assert.throws(() => validateWalk(fields, rows))
})

test('history requires the exact nonempty split inventory on this revision', async t => {
  await mkdir('.cache', { recursive: true })
  const dir = await mkdtemp('.cache/history-')
  t.after(() => rm(dir, { recursive: true, force: true }))
  const hash = data => createHash('sha256').update(data).digest('hex')
  const names = ['0-old.test.mjs', '1-tours.test.mjs']
  const files = Object.fromEntries(names.map(name => [name, hash(name)]))
  const manifest = JSON.stringify({ commit: 'current', tests: 3, files })
  await writeFile(dir + '/coverage.json', manifest)
  const check = (head = 'current', pin = hash(manifest)) => historyFiles(dir, head, pin)
  await assert.rejects(check())
  for (const name of names) await writeFile(dir + '/' + name, name)
  assert.deepEqual((await check()).paths, names.map(name => dir + '/' + name))
  await assert.rejects(check('different'))
  await assert.rejects(check('current', 'stale'))
  await writeFile(dir + '/' + names[0], 'modified')
  await assert.rejects(check())
  await writeFile(dir + '/' + names[0], names[0])
  await writeFile(dir + '/2-extra.test.mjs', '')
  await assert.rejects(check())
})
