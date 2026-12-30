import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { isBuiltin } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test as nodeTest } from 'node:test'
import { deflateSync } from 'node:zlib'
import { transform } from 'esbuild'
import { handle } from './worker.mjs'

const test = isBuiltin('node:sqlite') ? nodeTest : nodeTest.skip
const origin = 'http://127.0.0.1:5197'
const id = n => 'pub-00000000-0000-4000-8000-' + String(n).padStart(12, '0')
const receipt = n => n.toString(16).padStart(64, '0')

nodeTest('leaving a Community view cancels its page, preview and totals without cancelling the next view', async () => {
  const source = readFileSync(new URL('../src/ui/community-client.ts', import.meta.url), 'utf8')
  const { code } = await transform(source, { loader: 'ts', format: 'esm' })
  const page = `
    const globalThis = { document: { querySelector: () => ({ content: '/v1' }) } }
    export const calls = []
    const fetch = (url, { signal }) => new Promise((resolve, reject) => {
      calls.push({ url, resolve: () => resolve(Response.json([])) })
      signal.addEventListener('abort', () => reject(signal.reason), { once: true })
    })
  `
  const client = await import('data:text/javascript;base64,' + Buffer.from(page + code).toString('base64'))
  const visit = new AbortController()
  const page2 = client.list('new', { id: id(1), created_ms: 123 }, visit.signal)
  const preview = client.getScene(id(1), visit.signal)
  const totals = client.totals([id(1)], visit.signal)
  const next = client.list('top', undefined, new AbortController().signal)
  assert.deepEqual(client.calls.map(call => call.url), [
    '/v1/presets?sort=new&after=123&id=' + id(1), '/v1/presets/' + id(1),
    '/v1/stats?ids=' + id(1), '/v1/presets?sort=top',
  ])
  visit.abort()
  client.calls.at(-1).resolve()
  await Promise.all([page2, preview, totals].map(value => assert.rejects(value, { name: 'AbortError' })))
  assert.deepEqual(await next, [])
})

async function fixture(t) {
  const { openDatabase } = await import('./local-db.mjs')
  const dir = mkdtempSync(join(tmpdir(), 'community-paging-'))
  let DB
  t.after(() => {
    DB?.close()
    rmSync(dir, { recursive: true, force: true })
  })
  DB = openDatabase(join(dir, 'paging.sqlite'))
  const env = { DB, LOCAL_PREVIEW: true, ORIGIN: origin }
  return async (path, method = 'GET', data, status = 200) => {
    const response = await handle(new Request(origin + '/v1/' + path, {
      method, headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(data),
    }), env)
    assert.equal(response.status, status, method + ' ' + path)
    return response.json()
  }
}

test('new and top pages resolve ties by descending ID and omit withdrawn scenes from pages and stats', async t => {
  const request = await fixture(t)
  // Publish the largest ID first and the smallest last. The middle 24 share a timestamp.
  const middle = Array.from({ length: 24 }, (_, i) => i + 2)
  let now = 1_800_000_000_000
  t.mock.method(Date, 'now', () => now)
  for (const n of [26, ...middle, 1]) {
    if (n === 2 || n === 1) now++
    const view = { target: [0, 1, 0], yaw: n / 100, pitch: 0.2, radius: 5, auto: false, clock: 0 }
    const scene = ['River Glass', { $mix: 1 }, view, 0, 0, 0, false]
    const body = '#scene=1.' + deflateSync(JSON.stringify(scene)).toString('base64url')
    await request('presets', 'POST', {
      id: id(n), title: 'River bend ' + n, body, app_version: '1.26.0', secret: receipt(n),
    })
    if (n < 25) await request('presets/' + id(n) + '/ratings/overall', 'PUT', {
      stars: n === 2 ? 5 : 4, secret: receipt(100 + n),
    })
  }
  for (const n of [23, 5]) await request('presets/' + id(n), 'DELETE', { secret: receipt(n) })

  async function pages(sort, key, expected) {
    const path = 'presets?sort=' + sort
    const next = last => request(path + '&after=' + last[key] + '&id=' + last.id)
    const first = await request(path)
    assert.deepEqual(first.map(row => row.id), expected.slice(0, 20).map(id), sort)
    const second = await next(first.at(-1))
    assert.deepEqual(second.map(row => row.id), expected.slice(20).map(id), sort)
    assert.equal(first.at(-1)[key], second[0][key], sort + ' tie across page boundary')
    assert.deepEqual(await next(second.at(-1)), [])
  }
  const visible = middle.filter(n => n !== 23 && n !== 5).reverse()
  await pages('new', 'created_ms', [1, ...visible, 26])
  // One five-star post, all four-star posts, then two unrated posts.
  await pages('top', 'score', [2, ...visible.filter(n => n !== 2 && n !== 25), 1, 26, 25])

  await request('presets/' + id(2) + '/actions', 'POST', { event: 'use', action_id: crypto.randomUUID() })
  const stats = ns => 'stats?ids=' + ns.map(id).join(',')
  const batch = middle.slice(0, 20)
  const rows = await request(stats(batch))
  rows.sort((a, b) => a.id.localeCompare(b.id))
  assert.deepEqual(rows, batch.filter(n => n !== 5).map(n => ({
    id: id(n), total: n === 2 ? 5 : 4, votes: 1, uses: n === 2 ? 1 : 0, downloads: 0,
  })))
  await request(stats(middle.slice(0, 21)), 'GET', undefined, 400)
})

test('browse rejects unknown orders and incomplete, malformed or unsafe cursors', async t => {
  const request = await fixture(t)
  for (const query of ['sort=other', 'after=0', 'id=' + id(1), 'after=1&id=bad!',
    'after=-1&id=' + id(1), 'after=1.5&id=' + id(1), 'after=9007199254740992&id=' + id(1)])
    await request('presets?' + query, 'GET', undefined, 400)
})
