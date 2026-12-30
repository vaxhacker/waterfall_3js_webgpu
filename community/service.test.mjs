import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { test as nodeTest } from 'node:test'
import { isBuiltin } from 'node:module'
import { tmpdir } from 'node:os'
import { deflateSync } from 'node:zlib'
import { handle } from './worker.mjs'

const test = isBuiltin('node:sqlite') ? nodeTest : nodeTest.skip

// All requests go directly to the Worker handler. No network or shared database.
const origin = 'http://127.0.0.1:5197'
const receipt = n => n.toString(16).repeat(64)
const view = { target: [0, 1, 0], yaw: 0, pitch: 0.2, radius: 5, auto: false, clock: 0 }
function fragment(patch = {}, tail = []) {
  const data = ['River Glass', { $mix: 1, ...patch }, view, 0, 0, 0, false, ...tail]
  return '#scene=1.' + deflateSync(JSON.stringify(data)).toString('base64url')
}

async function fixture(t, options = {}) {
  const { openDatabase } = await import('./local-db.mjs')
  const dir = mkdtempSync(join(tmpdir(), 'community-test-'))
  let DB
  t.after(async () => {
    await DB?.close()
    rmSync(dir, { recursive: true, force: true })
  })
  const restart = () => {
    DB?.close()
    DB = openDatabase(join(dir, 'test.sqlite'))
  }
  restart()
  const post = { id: 'pub-' + crypto.randomUUID(), title: 'Rain in the forest',
    body: fragment(), app_version: '1.25.0', secret: receipt(1) }
  async function request(path, method = 'GET', data, status = 200, from = origin, headers = {}) {
    const response = await handle(new Request(origin + '/v1/' + path, {
      method, headers: { Origin: from, 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(data),
    }), { ORIGIN: origin, DB, LOCAL_PREVIEW: true, ...options })
    assert.equal(response.status, status, method + ' ' + path)
    const text = await response.text()
    assert.doesNotMatch(text, /"(?:secret|byline|author|owner|userId|voter|removal_digest|receipt_digest)"\s*:/)
    if (data?.secret) assert.ok(!text.includes(data.secret), 'receipt leaked in response')
    return JSON.parse(text)
  }
  return { post, path: 'presets/' + post.id, request, restart, get db() { return DB } }
}

test('filter obvious spam and profanity while preserving ordinary place names and safe retries', async t => {
  const { request, post } = await fixture(t)
  for (const title of ['Buy now', 'visit example.com', 'www.example.test', 'abc@test.example',
    'ShIt falls', 'ＦＵＣＫ', 'sh\u200bit', 'wow wow wow wow', '!!!!!!!!!!!!'])
    await request('presets', 'POST', { ...post, title }, 422)
  assert.deepEqual(await request('presets'), [])
  const safe = { ...post, title: 'Scunthorpe waterfall · 水の音' }
  const result = await request('presets', 'POST', safe)
  assert.deepEqual(await request('presets', 'POST', safe), result)
  await request('presets', 'POST', { ...safe, id: 'pub-' + crypto.randomUUID() }, 429)
  assert.equal((await request('presets')).length, 1)
})

test('only explicitly opted-in loopback previews can publish without a challenge secret', async t => {
  const hosted = 'https://sim.example.test'
  for (const env of [{ LOCAL_PREVIEW: false }, { LOCAL_PREVIEW: undefined },
    { ORIGIN: hosted }, { TURNSTILE_SECRET: '' }, { TURNSTILE_SECRET: '  ' }]) {
    const { request, post } = await fixture(t, env)
    await request('presets', 'POST', post, 503, env.ORIGIN ?? origin)
    assert.deepEqual(await request('presets'), [])
  }
})

test('publishing check rejects missing, expired or mismatched tokens without affecting other actions', async t => {
  const { request, post, path } = await fixture(t, { TURNSTILE_SECRET: 'unit-test-only' })
  let reply = { success: false }
  const verify = t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify')
    assert.deepEqual(Object.fromEntries(init.body), { secret: 'unit-test-only', response: 'local-test-token' })
    if (!reply) throw Error('offline')
    return Response.json(reply)
  })
  const send = status => request('presets', 'POST', post, status, origin, { 'X-Turnstile-Token': 'local-test-token' })
  await request('presets', 'POST', post, 403)
  await request('presets', 'POST', post, 403, origin, { 'X-Turnstile-Token': 'x'.repeat(2049) })
  assert.equal(verify.mock.callCount(),0)
  await send(403)
  reply = { success: true, action: 'other', hostname: '127.0.0.1' }
  await send(403)
  reply = { success: true, action: 'publish_scene', hostname: 'other.test' }
  await send(403)
  reply = undefined
  await send(503)
  assert.deepEqual(await request('presets'), [])
  reply = { success: true, action: 'publish_scene', hostname: '127.0.0.1' }
  await send(200)
  const edit = { secret: post.secret, title: 'Blue water', tags: ['river'] }
  await request(path, 'PUT', edit, 403)
  assert.equal((await request(path, 'GET')).title, post.title)
  await request(path, 'PUT', edit, 200, origin, { 'X-Turnstile-Token': 'local-test-token' })
  assert.equal((await request(path, 'GET')).title, edit.title)
  await request(path + '/ratings/overall', 'PUT', { secret: receipt(3), stars: 5 })
  await request(path + '/actions', 'POST', { event: 'use', action_id: crypto.randomUUID() })
  await request(path, 'DELETE', { secret: post.secret })
  assert.equal(verify.mock.callCount(),6)
})

test('a restart preserves public totals, withdrawal rights and withdrawn status', async t => {
  const { request, post, path, restart } = await fixture(t)
  await request('presets', 'POST', post)
  await request(path + '/ratings/overall', 'PUT', { secret: receipt(2), stars: 4 })
  await request(path + '/actions', 'POST', { event: 'download', action_id: crypto.randomUUID() })
  restart()
  const [scene] = await request('presets')
  assert.deepEqual([scene.id, scene.votes, scene.total, scene.downloads], [post.id, 1, 4, 1])
  await request(path, 'DELETE', { secret: post.secret })
  restart()
  assert.deepEqual(await request('presets'), [])
  await request(path, 'GET', undefined, 404)
})

test('reject malformed, oversized or private uploads without creating a listing', async t => {
  const { request, post } = await fixture(t)
  await request('presets', 'POST', post, 403, 'https://other.test')
  await request('presets', 'POST', { ...post, author: 'Private' }, 400)
  await request('presets', 'POST', { ...post, votes: 100 }, 400)
  await request('presets', 'POST', { ...post, body: 'x'.repeat(35001) }, 413)
  for (const body of [
    'https://other.test/scene', '#scene=1.invalid', fragment({ explorerFolders: ['Private'] }),
    fragment({ deviceId: 'private' }), fragment({ notes: 'x'.repeat(65537) }),
    fragment({}, [{}]), fragment({}, [...Array(12).fill(null), ['Title', 'Private']]),
  ]) await request('presets', 'POST', { ...post, body }, 400)
  assert.deepEqual(await request('presets'), [])
})

test('publish, preview, count actions once per retry and withdraw with the original receipt', async t => {
  const { request, post, path } = await fixture(t)
  const card = await request('presets', 'POST', post)
  assert.equal(card.id, post.id)
  assert.ok(!('body' in card))
  assert.deepEqual(await request('presets', 'POST', post), card)
  await request('presets', 'POST', { ...post, title: 'Changed' }, 409)
  await request('presets', 'POST', { ...post, secret: receipt(2) }, 409)
  const { scores, ...listing } = card
  assert.deepEqual(scores, [])
  assert.deepEqual(await request('presets?sort=top'), [listing])
  assert.deepEqual(await request(path), { ...card, body: post.body })
  assert.equal(card.uses, 0)
  assert.equal(card.downloads, 0)
  for (const event of ['use', 'download', 'use']) {
    const action = { event, action_id: crypto.randomUUID() }
    await request(path + '/actions', 'POST', action)
    await request(path + '/actions', 'POST', action)
  }
  const stats = 'stats?ids=' + post.id
  assert.deepEqual(await request(stats), [{ id: post.id, votes: 0, total: 0, uses: 2, downloads: 1 }])
  await request(path, 'DELETE', { secret: receipt(2) }, 404)
  assert.equal((await request(path)).uses, 2)
  await request(path, 'DELETE', { secret: post.secret })
  await request(path, 'DELETE', { secret: post.secret })
  await request('presets', 'POST', post, 409)
  await request(path, 'GET', undefined, 404)
  await request(path + '/actions', 'POST', { event: 'use', action_id: crypto.randomUUID() }, 404)
  await request(path + '/ratings/overall', 'PUT', { secret: receipt(3), stars: 3 }, 404)
  assert.deepEqual(await request('presets'), [])
  assert.deepEqual(await request(stats), [])
})

test('anonymous vote receipts allow independent changes and removal without changing other criteria', async t => {
  const { request, post, path } = await fixture(t)
  await request('presets', 'POST', post)
  const overall = path + '/ratings/overall'
  const vote = (n, stars) => request(overall, 'PUT', { secret: receipt(n), stars })
  const clear = n => request(overall, 'DELETE', { secret: receipt(n) })
  const summary = (total, votes, water = false) => ({
    id: post.id, total, votes, uses: 0, downloads: 0,
    scores: [...(votes ? [{ criterion: 'overall', total, votes }] : []),
      ...(water ? [{ criterion: 'water', total: 4, votes: 1 }] : [])],
  })
  assert.deepEqual(await vote(2, 5), summary(5, 1))
  assert.deepEqual(await vote(2, 5), summary(5, 1))
  assert.deepEqual(await vote(3, 3), summary(8, 2))
  const aggregate = 'stats?ids=' + post.id + '&scores=1'
  assert.deepEqual(await request(aggregate), [summary(8, 2)])
  await request('stats?ids=' + post.id + ',' + post.id + '&scores=1', 'GET', undefined, 400)
  assert.deepEqual(await vote(2, 1), summary(4, 2))
  for (const stars of [0, 2.5, 6, '5']) await request(overall, 'PUT', { secret: receipt(3), stars }, 400)
  await request(path + '/ratings/water', 'PUT', { secret: receipt(4), stars: 4 })
  assert.deepEqual(await clear(2), summary(3, 1, true))
  assert.deepEqual(await clear(2), summary(3, 1, true))
  assert.deepEqual(await clear(3), summary(0, 0, true))
  assert.deepEqual((await request(path)).scores, [{ criterion: 'water', total: 4, votes: 1 }])
  assert.deepEqual(await request(aggregate), [summary(0, 0, true)])
  assert.deepEqual(await request(path + '/ratings'), [{ criterion: 'water', total: 4, votes: 1 }])
  await request(path, 'DELETE', { secret: post.secret })
  assert.deepEqual(await request(aggregate), [])
  await request(path + '/ratings', 'GET', undefined, 404)
})

test('reversing a moderation decision cannot restore a scene withdrawn while hidden', async t => {
  const { request, post, path, db } = await fixture(t)
  await request('presets', 'POST', post)
  const change = sql => db.prepare(sql).bind(post.id).run().meta.changes
  const hide = () => change('UPDATE presets SET visible = 0 WHERE id = ? AND visible = 1')
  const restore = () => change('UPDATE presets SET visible = 1 WHERE id = ? AND visible = 0 AND withdrawn = 0')
  assert.equal(hide(), 1)
  await request(path, 'GET', undefined, 404)
  assert.deepEqual(await request('stats?ids=' + post.id), [])
  assert.deepEqual(await request('presets'), [])
  assert.equal(restore(), 1)
  await request(path)
  assert.equal(hide(), 1)
  await request(path, 'DELETE', { secret: post.secret })
  await request(path, 'DELETE', { secret: post.secret })
  assert.equal(restore(), 0)
  assert.throws(() => change('UPDATE presets SET visible = 1 WHERE id = ?'), /CHECK/)
  await request(path, 'GET', undefined, 404)
})

test('listing tags are moderated and only the original publisher can edit without losing votes or the date', async t => {
  const { request, post, path } = await fixture(t)
  for (const tags of [['shit'], ['bad.com'], ['x'.repeat(25)], ['1','2','3','4','5','6'], ['test@example.com']])
    await request('presets', 'POST', { ...post, tags }, 422)
  const published = await request('presets', 'POST', { ...post, tags: ['Forest', 'forest', 'after-rain'] })
  assert.equal(published.tags, 'forest after-rain')
  assert.equal(published.base, 'River Glass')
  await request(path + '/ratings/overall', 'PUT', { secret: receipt(3), stars: 5 })
  const edit = { title: 'Dusk', tags: ['rain'], secret: post.secret }
  await request(path, 'PUT', { ...edit, secret: receipt(2) }, 404)
  await request(path, 'PUT', { ...edit, tags: ['spam.com'] }, 422)
  assert.equal((await request(path)).title, post.title)
  const next = await request(path, 'PUT', edit)
  assert.equal(next.created_ms, published.created_ms)
  assert.deepEqual([next.title, next.tags, next.total, next.votes], ['Dusk', 'rain', 5, 1])
  assert.equal((await request(path)).body, post.body)
  assert.deepEqual(await request('presets'), [next])
  await request(path, 'DELETE', { secret: post.secret })
  await request(path, 'PUT', edit, 404)
})

test('built-in scenes and apps cannot receive shared votes or counts', async t => {
  const { request } = await fixture(t)
  for (const id of ['scene-river-glass', 'app-color']) {
    const path = 'presets/' + id
    await request(path + '/ratings/overall', 'PUT', { secret: receipt(5), stars: 4 }, 404)
    await request(path + '/actions', 'POST', { event: 'use', action_id: crypto.randomUUID() }, 404)
    assert.deepEqual(await request('stats?ids=' + id), [])
  }
})
